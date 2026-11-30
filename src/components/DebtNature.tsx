'use client';

import type { FinAppState } from '@/hooks/useFinApp';
import {
  actionDirection,
  actionStarts,
  debtActions,
  debtMovement,
  debtStates,
  leftAfter,
  newDebtRow,
  openDebts,
  type DebtAction,
} from '@/lib/debts';
import { money } from '@/lib/format';
import type { Data, Debt, Movement } from '@/lib/types';
import { Chips } from './ui';

/** Choix « C'est… » d'une opération : normale, ou liée à une dette (rembourser, prêter, emprunter…). */
export type Nature = 'plain' | DebtAction;

export type DebtChoice = {
  nature: Nature;
  /** Dette ou créance choisie pour un remboursement ; `new` = une personne pas encore notée. */
  debtId: string | null;
  /** Nom de la personne pour une nouvelle dette ou créance. */
  who: string;
};

const plainLabel = { expense: 'Une dépense', income: 'Une entrée' };

const hints: Record<DebtAction, string> = {
  repay: 'Le reste de ta dette baisse. Ce n’est pas compté comme une dépense du mois.',
  lend: 'Une créance est créée : on te doit cet argent. Ce n’est pas une dépense du mois.',
  borrow: 'Une dette est créée : tu dois cet argent. Ce n’est pas un revenu du mois.',
  repaid: 'Ce qu’on te doit baisse. Ce n’est pas compté comme un revenu du mois.',
};

const whoLabels: Record<DebtAction, string> = {
  repay: 'À qui tu rembourses ?',
  lend: 'À qui tu prêtes ?',
  borrow: 'Qui te prête ?',
  repaid: 'Qui te rembourse ?',
};

/** Vrai quand le choix est complet : une opération normale, ou une dette choisie, ou un nom tapé. */
export const choiceReady = (c: DebtChoice) =>
  c.nature === 'plain' || (!!c.debtId && c.debtId !== 'new') || !!c.who.trim();

/**
 * Ligne « C'est… » sous le montant, puis la dette concernée : la liste des dettes (ou créances) en cours
 * pour un remboursement, ou « À qui ? » pour une nouvelle.
 */
export function DebtNature({
  data,
  kind,
  choice,
  onChange,
  locked,
}: {
  data: Data;
  kind: 'expense' | 'income';
  choice: DebtChoice;
  onChange: (c: DebtChoice) => void;
  /** Dette déjà liée à l'opération qu'on modifie (emprunt ou prêt de départ) : on ne la recrée pas. */
  locked?: Debt;
}) {
  const { nature, debtId, who } = choice;
  const states = debtStates(data);
  const action = nature === 'plain' ? null : nature;
  const list = action && !actionStarts(action) ? openDebts(data, actionDirection(action)) : [];
  const current = debtId && debtId !== 'new' ? data.debts.find((d) => d.id === debtId) : undefined;
  // Une dette soldée reste visible si c'est celle de l'opération qu'on modifie.
  const options = current && !list.includes(current) ? [...list, current] : list;
  const askName = action && (actionStarts(action) ? !locked : !options.length || debtId === 'new');

  return (
    <div className="stack-xs">
      <Chips
        label="C’est…"
        value={nature}
        onChange={(v) =>
          onChange({
            nature: v || 'plain',
            debtId: v && v !== 'plain' && !actionStarts(v) ? openDebts(data, actionDirection(v))[0]?.id || null : null,
            who,
          })
        }
        options={[{ value: 'plain' as Nature, label: plainLabel[kind] }, ...debtActions[kind]]}
      />
      {action && !actionStarts(action) && options.length > 0 && (
        <Chips
          label={action === 'repay' ? 'Quelle dette ?' : 'Quelle créance ?'}
          value={debtId}
          onChange={(v) => onChange({ ...choice, debtId: v })}
          options={[
            ...options.map((d) => ({
              value: d.id,
              label: `${d.name} · reste ${money(states.get(d.id)?.left || 0)}`,
            })),
            { value: 'new', label: 'Quelqu’un d’autre' },
          ]}
        />
      )}
      {action && actionStarts(action) && locked && (
        <small className="muted">
          {action === 'borrow' ? 'Dette envers' : 'Créance sur'} <strong>{locked.name}</strong>
        </small>
      )}
      {action && askName && (
        <label className="field">
          <span>{whoLabels[action]}</span>
          <input
            value={who}
            maxLength={80}
            onChange={(e) => onChange({ ...choice, who: e.target.value })}
            placeholder="Koffi, Awa, la tontine…"
          />
        </label>
      )}
      {action && !locked && <small className="muted">{hints[action]}</small>}
    </div>
  );
}

const defaultNote = /^(Remboursement · |Emprunt · |Prêt à )/;

/**
 * Enregistre une opération liée à une dette : crée la dette (ou la créance) si besoin, puis le mouvement
 * de genre `debt`. Un remboursement qui ne laisse plus rien solde la dette.
 * `base` est l'opération qu'on modifie (son identifiant, sa date et sa note sont gardés).
 */
export async function saveDebtOperation(
  app: Pick<FinAppState, 'insertRow' | 'updateRow' | 'saveMovements'>,
  data: Data,
  p: {
    choice: DebtChoice;
    amount: number;
    placeId: string | null;
    roomId: string | null;
    base?: Movement;
    /** Montant de l'opération avant modification (pour faire suivre le montant d'un emprunt). */
    oldAmount?: number;
    locked?: Debt;
    remove?: string[];
  },
) {
  const action = p.choice.nature as DebtAction;
  const starts = actionStarts(action);
  let debt: Debt | undefined = starts
    ? p.locked
    : data.debts.find((d) => d.id === p.choice.debtId && p.choice.debtId !== 'new');
  const created = !debt;
  if (!debt)
    debt = await app.insertRow<Omit<Debt, 'id'>>(
      'debts',
      newDebtRow(data, {
        direction: actionDirection(action),
        name: p.choice.who,
        amount: p.amount,
        roomId: p.roomId,
        // Rembourser une dette jamais notée : elle est créée déjà soldée, pour garder la trace.
        settled: !starts,
      }),
    );
  else if (starts && p.oldAmount !== undefined && debt.amount === p.oldAmount && p.amount !== p.oldAmount)
    await app.updateRow('debts', debt.id, { amount: p.amount });

  const note = p.base?.note && !defaultNote.test(p.base.note) ? p.base.note : undefined;
  const movement = debtMovement({
    debt,
    amount: p.amount,
    placeId: p.placeId,
    roomId: p.roomId,
    start: starts,
    note,
    at: p.base?.occurred_at,
  });
  const item = p.base
    ? { ...movement, id: p.base.id, person_id: p.base.person_id, created_at: p.base.created_at || movement.created_at }
    : { ...movement, source: 'quick' as const };
  await app.saveMovements([item], p.remove || []);
  if (!starts && !created && !debt.settled_at && leftAfter(data, debt.id, p.amount, p.base?.id) <= 0)
    await app.updateRow('debts', debt.id, { settled_at: new Date().toISOString() });
  return debt;
}
