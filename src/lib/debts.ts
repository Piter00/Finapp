/**
 * Dettes et créances (docs/MODELE_PRODUIT.md, « Dettes et créances »).
 * Une dette garde son montant de départ ; le reste se calcule à partir des mouvements de genre `debt` liés :
 * pour « je dois », l'argent qui sort rembourse ; pour « on me doit », l'argent qui rentre rembourse.
 * L'argent reçu lors d'un emprunt (ou prêté lors d'une créance) ne change pas le reste.
 */
import { blankMovement } from './movements';
import type { Data, Debt, MovementInput } from './types';

export type DebtState = {
  debt: Debt;
  /** Déjà remboursé (positif). */
  paid: number;
  /** Reste à rembourser (jamais négatif). */
  left: number;
};

/** Reste et remboursements de chaque dette, à partir des mouvements liés. */
export function debtStates(data: Pick<Data, 'debts' | 'movements' | 'entries'>): Map<string, DebtState> {
  const linked = new Map<string, string>();
  for (const m of data.movements) if (m.kind === 'debt' && m.debt_id) linked.set(m.id, m.debt_id);
  const paid = new Map<string, number>();
  const direction = new Map(data.debts.map((d) => [d.id, d.direction]));
  for (const e of data.entries) {
    const debtId = linked.get(e.movement_id);
    if (!debtId) continue;
    const repays = direction.get(debtId) === 'owe' ? e.amount < 0 : e.amount > 0;
    if (repays) paid.set(debtId, (paid.get(debtId) || 0) + Math.abs(e.amount));
  }
  return new Map(
    data.debts.map((debt) => {
      const p = paid.get(debt.id) || 0;
      return [debt.id, { debt, paid: p, left: Math.max(0, debt.amount - p) }];
    }),
  );
}

/** Dettes en cours d'un sens, dans l'ordre choisi (priorité), puis par date prévue. */
export function openDebts(data: Pick<Data, 'debts'>, direction: Debt['direction']) {
  return data.debts
    .filter((d) => d.direction === direction && !d.settled_at && !d.archived_at)
    .sort((a, b) => a.position - b.position || (a.due_date || '9999').localeCompare(b.due_date || '9999'));
}

/** Total de départ, déjà remboursé et reste, pour un sens (toutes les dettes non archivées, soldées comprises). */
export function debtTotals(data: Pick<Data, 'debts' | 'movements' | 'entries'>, direction: Debt['direction']) {
  const states = debtStates(data);
  let total = 0;
  let paid = 0;
  for (const d of data.debts) {
    if (d.direction !== direction || d.archived_at) continue;
    const s = states.get(d.id)!;
    total += d.amount;
    paid += Math.min(s.paid, d.amount);
  }
  return { total, paid, left: total - paid };
}

/**
 * Argent qui bouge pour une dette : remboursement (sortie pour « je dois », entrée pour « on me doit »)
 * ou argent reçu / prêté au départ (`start`).
 */
export function debtMovement(p: {
  debt: Pick<Debt, 'id' | 'direction' | 'name'>;
  amount: number;
  placeId: string | null;
  roomId: string | null;
  start?: boolean;
  note?: string;
  at?: string;
}): MovementInput {
  const owe = p.debt.direction === 'owe';
  // Remboursement : je dois → l'argent sort ; on me doit → l'argent rentre. Départ : l'inverse.
  const incoming = p.start ? owe : !owe;
  const at = p.at || new Date().toISOString();
  return {
    ...blankMovement('debt', {
      debt_id: p.debt.id,
      occurred_at: at,
      created_at: at,
      note:
        p.note ??
        (p.start ? (owe ? `Emprunt · ${p.debt.name}` : `Prêt à ${p.debt.name}`) : `Remboursement · ${p.debt.name}`),
    }),
    entries: [{ place_id: p.placeId, room_id: p.roomId, amount: incoming ? p.amount : -p.amount }],
  };
}

/**
 * Ce que tes rooms se doivent entre elles (prêts moins remboursements), par paire.
 * `borrower` doit `amount` à `lender`. Ces dettes s'annulent dans la vue d'ensemble.
 */
export function roomDebts(data: Pick<Data, 'movements' | 'entries'>) {
  const byMovement = new Map<string, { room_id: string | null; amount: number }[]>();
  for (const e of data.entries) {
    const list = byMovement.get(e.movement_id) || [];
    list.push(e);
    byMovement.set(e.movement_id, list);
  }
  const net = new Map<string, number>();
  for (const m of data.movements) {
    if (m.kind !== 'room_loan' && m.kind !== 'room_repayment') continue;
    const entries = byMovement.get(m.id) || [];
    const giver = entries.find((e) => e.amount < 0)?.room_id;
    const receiver = entries.find((e) => e.amount > 0)?.room_id;
    const amount = entries.filter((e) => e.amount > 0).reduce((n, e) => n + e.amount, 0);
    if (!giver || !receiver || giver === receiver) continue;
    // Prêt : celui qui reçoit doit à celui qui donne. Remboursement : la dette inverse diminue.
    const [borrower, lender] = m.kind === 'room_loan' ? [receiver, giver] : [giver, receiver];
    net.set(
      `${borrower}|${lender}`,
      (net.get(`${borrower}|${lender}`) || 0) + (m.kind === 'room_loan' ? amount : -amount),
    );
  }
  const result: { borrower: string; lender: string; amount: number }[] = [];
  for (const [key, amount] of net) {
    const [borrower, lender] = key.split('|');
    const reverse = net.get(`${lender}|${borrower}`) || 0;
    const left = amount - reverse;
    if (left > 0) result.push({ borrower, lender, amount: left });
  }
  return result.sort((a, b) => b.amount - a.amount);
}

/**
 * Nature d'une sortie ou d'une entrée liée à une dette, choisie dès la saisie (« C'est… ») :
 * - sortie : `repay` (je rembourse ce que je dois) ou `lend` (je prête, nouvelle créance) ;
 * - entrée : `borrow` (j'emprunte, nouvelle dette) ou `repaid` (on me rembourse une créance).
 */
export type DebtAction = 'repay' | 'lend' | 'borrow' | 'repaid';

/** Choix proposés sous le montant, selon le sens de l'opération. */
export const debtActions: Record<'expense' | 'income', { value: DebtAction; label: string }[]> = {
  expense: [
    { value: 'repay', label: 'Je rembourse' },
    { value: 'lend', label: 'Je prête' },
  ],
  income: [
    { value: 'borrow', label: 'J’emprunte' },
    { value: 'repaid', label: 'On me rembourse' },
  ],
};

/** Sens de la dette concernée : je dois (`owe`) ou on me doit (`owed`). */
export const actionDirection = (a: DebtAction): Debt['direction'] => (a === 'repay' || a === 'borrow' ? 'owe' : 'owed');

/** Vrai si l'action crée une nouvelle dette ou créance (l'argent part ou arrive au départ). */
export const actionStarts = (a: DebtAction) => a === 'borrow' || a === 'lend';

/** Sens de l'argent pour une action : sortie ou entrée. */
export const actionKind = (a: DebtAction): 'expense' | 'income' =>
  a === 'repay' || a === 'lend' ? 'expense' : 'income';

/** Action d'un mouvement de dette déjà enregistré (à partir du sens de la dette et du signe de l'argent). */
export function actionOf(direction: Debt['direction'], incoming: boolean): DebtAction {
  if (direction === 'owe') return incoming ? 'borrow' : 'repay';
  return incoming ? 'repaid' : 'lend';
}

/** Nouvelle dette ou créance créée depuis une opération : rangée en dernier dans les priorités. */
export function newDebtRow(
  data: Pick<Data, 'debts'>,
  p: { direction: Debt['direction']; name: string; amount: number; roomId: string | null; settled?: boolean },
): Omit<Debt, 'id'> {
  const others = openDebts(data, p.direction);
  return {
    direction: p.direction,
    name: p.name.trim().slice(0, 80),
    reason: '',
    amount: p.amount,
    amount_estimated: false,
    due_date: null,
    room_id: p.roomId,
    position: others.length ? Math.max(...others.map((d) => d.position)) + 1 : 0,
    note: '',
    settled_at: p.settled ? new Date().toISOString() : null,
    archived_at: null,
  };
}

/**
 * Reste d'une dette après un remboursement de `amount`, en ne comptant pas le mouvement `replacing`
 * (quand on modifie un remboursement déjà noté).
 */
export function leftAfter(
  data: Pick<Data, 'debts' | 'movements' | 'entries'>,
  debtId: string,
  amount: number,
  replacing?: string,
) {
  const others = { ...data, movements: data.movements.filter((m) => m.id !== replacing) };
  const state = debtStates(others).get(debtId);
  return state ? state.left - amount : 0;
}

/** Dettes et créances en cours avec une date prévue, pour les montrer avec les échéances. */
export function datedDebts(data: Pick<Data, 'debts' | 'movements' | 'entries' | 'schedules'>) {
  const states = debtStates(data);
  const followed = new Set(data.schedules.filter((s) => !s.archived_at && s.debt_id).map((s) => s.debt_id));
  return data.debts
    .filter((d) => d.due_date && !d.settled_at && !d.archived_at && !followed.has(d.id))
    .map((d) => ({ debt: d, left: states.get(d.id)!.left, due: d.due_date! }))
    .filter((x) => x.left > 0)
    .sort((a, b) => a.due.localeCompare(b.due));
}
