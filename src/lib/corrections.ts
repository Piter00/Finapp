/**
 * Corriger un solde mal saisi : le solde de départ d'un lieu, ou un contrôle (le solde tapé dans
 * « Vérifier un solde »). Ce ne sont ni des dépenses ni des entrées : la correction change les chiffres
 * à la source, et l'écart se recalcule tout seul.
 *
 * Un mouvement daté une seconde avant un contrôle lui est « attaché » (voir `justBefore`) : le solde de
 * départ noté à la création du lieu, celui rangé à la première vérification, la correction d'un solde
 * estimé, ou ce qu'on a rangé pour expliquer l'écart de ce contrôle. Changer un solde de départ attaché
 * change son contrôle du même montant (et inversement), sinon un faux écart apparaîtrait.
 */
import { splitInputs } from './demo';
import { buildLedger, type Ledger } from './treasury';
import type { BalanceCheck, Data, Movement, MovementInput } from './types';

const time = (iso: string) => new Date(iso).getTime();

/** Ce qu'il faut écrire pour appliquer une correction. */
export type Correction = {
  /** Mouvements à remplacer. */
  items: MovementInput[];
  /** Mouvements à supprimer. */
  remove: string[];
  /** Nouveaux montants de contrôles. */
  checks: { id: string; amount: number }[];
  /** Contrôle à supprimer. */
  deleteCheck: string | null;
};

const tied = (m: Movement, c: BalanceCheck) => {
  const d = time(c.checked_at) - time(m.occurred_at);
  return d > 0 && d <= 2000;
};

const entriesOn = (ledger: Ledger, m: Movement, placeId: string) =>
  (ledger.entriesOf.get(m.id) || []).filter((e) => e.place_id === placeId);

/** Solde de départ d'un lieu : un mouvement `opening` à une seule écriture, sur ce lieu. */
const isOpeningOf = (ledger: Ledger, m: Movement, placeId: string) => {
  const entries = ledger.entriesOf.get(m.id) || [];
  return m.kind === 'opening' && entries.length === 1 && entries[0].place_id === placeId;
};

/** Soldes de départ d'un lieu (corrections comprises), du plus ancien au plus récent. */
export function placeOpenings(ledger: Ledger, placeId: string) {
  return ledger.data.movements
    .filter((m) => isOpeningOf(ledger, m, placeId))
    .sort((a, b) => time(a.occurred_at) - time(b.occurred_at))
    .map((m) => ({ m, amount: ledger.entriesOf.get(m.id)![0].amount }));
}

/** Solde de départ total d'un lieu, ou nul s'il n'en a pas. */
export function startOf(ledger: Ledger, placeId: string) {
  const list = placeOpenings(ledger, placeId);
  return list.length ? list.reduce((n, o) => n + o.amount, 0) : null;
}

/** Contrôle auquel un solde de départ est attaché, s'il y en a un. */
export function tiedCheck(ledger: Ledger, opening: Movement) {
  const placeId = (ledger.entriesOf.get(opening.id) || [])[0]?.place_id;
  if (!placeId) return null;
  return ledger.data.checks.find((c) => c.place_id === placeId && c.status !== 'unknown' && tied(opening, c)) || null;
}

/** Nouveau montant du contrôle attaché quand un solde de départ passe de `before` à `after`. */
export function tiedCheckUpdate(ledger: Ledger, opening: Movement, before: number, after: number) {
  const check = tiedCheck(ledger, opening);
  if (!check || before === after) return null;
  return { id: check.id, amount: (check.amount || 0) + after - before };
}

/** Le solde de départ total d'un lieu devient `total` : on corrige le plus ancien, et son contrôle attaché. */
export function changeStart(ledger: Ledger, placeId: string, total: number): Correction {
  const list = placeOpenings(ledger, placeId);
  const empty: Correction = { items: [], remove: [], checks: [], deleteCheck: null };
  if (!list.length) return empty;
  const delta = total - list.reduce((n, o) => n + o.amount, 0);
  if (!delta) return empty;
  const { m, amount } = list[0];
  const entry = ledger.entriesOf.get(m.id)![0];
  const update = tiedCheckUpdate(ledger, m, amount, amount + delta);
  return {
    items: [{ ...m, entries: [{ place_id: entry.place_id, room_id: entry.room_id, amount: amount + delta }] }],
    remove: [],
    checks: update ? [update] : [],
    deleteCheck: null,
  };
}

/** Mouvements attachés à un contrôle sur son lieu : soldes de départ, et ce qui a été rangé pour son écart. */
export function tiedToCheck(ledger: Ledger, check: BalanceCheck) {
  const list = ledger.data.movements.filter((m) => tied(m, check) && entriesOn(ledger, m, check.place_id).length > 0);
  return {
    openings: list.filter((m) => isOpeningOf(ledger, m, check.place_id)),
    /** Rangé pour l'écart (sorties retrouvées, non identifié), hors soldes de départ. */
    sorted: list.filter((m) => m.source === 'gap' && !isOpeningOf(ledger, m, check.place_id)),
  };
}

/**
 * Le solde tapé lors d'un contrôle devient `amount`. Un solde de départ attaché suit du même montant ;
 * ce qui avait été rangé pour l'ancien écart est retiré, puisque cet écart n'existait pas.
 */
export function changeCheck(ledger: Ledger, check: BalanceCheck, amount: number): Correction {
  const delta = amount - (check.amount || 0);
  if (!delta) return { items: [], remove: [], checks: [], deleteCheck: null };
  const { openings, sorted } = tiedToCheck(ledger, check);
  const items: MovementInput[] = [];
  const first = openings[0];
  if (first) {
    const entry = ledger.entriesOf.get(first.id)![0];
    items.push({
      ...first,
      entries: [{ place_id: entry.place_id, room_id: entry.room_id, amount: entry.amount + delta }],
    });
  }
  return {
    items,
    remove: first ? [] : sorted.map((m) => m.id),
    checks: [{ id: check.id, amount }],
    deleteCheck: null,
  };
}

/** Un contrôle peut être supprimé s'il reste un autre solde connu pour son lieu. */
export function canDeleteCheck(ledger: Ledger, check: BalanceCheck) {
  return ledger.data.checks.some((c) => c.place_id === check.place_id && c.id !== check.id && c.status !== 'unknown');
}

/**
 * Supprimer un contrôle tapé par erreur, avec ce qui avait été rangé pour son écart (soldes de départ rangés
 * à ce moment compris). Le solde de départ noté à la création du lieu, lui, reste.
 */
export function deleteCheck(ledger: Ledger, check: BalanceCheck): Correction {
  const { openings, sorted } = tiedToCheck(ledger, check);
  return {
    items: [],
    remove: [...openings.filter((m) => m.source === 'gap'), ...sorted].map((m) => m.id),
    checks: [],
    deleteCheck: check.id,
  };
}

/** État d'un lieu si la correction était enregistrée : pour montrer l'effet avant de valider. */
export function previewCorrection(data: Data, c: Correction, placeId: string) {
  const replaced = new Set([...c.remove, ...c.items.map((i) => i.id)]);
  const { movements, entries } = splitInputs(c.items);
  const amounts = new Map(c.checks.map((x) => [x.id, x.amount]));
  const next: Data = {
    ...data,
    movements: [...data.movements.filter((m) => !replaced.has(m.id)), ...movements],
    entries: [...data.entries.filter((e) => !replaced.has(e.movement_id)), ...entries],
    checks: data.checks
      .filter((x) => x.id !== c.deleteCheck)
      .map((x) => (amounts.has(x.id) ? { ...x, amount: amounts.get(x.id)! } : x)),
  };
  return buildLedger(next).placeById.get(placeId) || null;
}
