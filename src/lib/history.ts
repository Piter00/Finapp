/**
 * Historique de toutes les opérations : filtres de l'écran « Toutes les opérations » et opérations
 * qu'on propose de corriger quand un écart vient d'une erreur de saisie.
 */
import type { Ledger } from './treasury';
import type { Movement } from './types';

export type OperationKindFilter = 'expense' | 'income' | 'transfer' | 'loan' | 'other';

export type OperationFilter = {
  roomId?: string | null;
  placeId?: string | null;
  kind?: OperationKindFilter | null;
  /** Mois au format AAAA-MM. */
  month?: string | null;
  query?: string;
};

const time = (iso: string) => new Date(iso).getTime();

export const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const kindGroup = (m: Movement): OperationKindFilter => {
  if (m.kind === 'expense' || m.kind === 'income') return m.kind;
  if (m.kind === 'place_transfer') return 'transfer';
  if (m.kind === 'room_loan' || m.kind === 'room_repayment' || m.kind === 'room_payment') return 'loan';
  return 'other';
};

/** Sans accents ni majuscules, pour une recherche tolérante. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Opérations filtrées, de la plus récente à la plus ancienne. `title` donne le texte cherché. */
export function filterOperations(ledger: Ledger, filter: OperationFilter, title: (m: Movement) => string) {
  const query = fold((filter.query || '').trim());
  return [...ledger.data.movements]
    .filter((m) => {
      const entries = ledger.entriesOf.get(m.id) || [];
      if (filter.roomId && !entries.some((e) => e.room_id === filter.roomId) && m.for_room_id !== filter.roomId)
        return false;
      if (filter.placeId && !entries.some((e) => e.place_id === filter.placeId)) return false;
      if (filter.kind && kindGroup(m) !== filter.kind) return false;
      if (filter.month && monthKey(m.occurred_at) !== filter.month) return false;
      if (query) {
        const text = fold([title(m), m.note, m.category || '', String(Math.abs(entries[0]?.amount || 0))].join(' '));
        if (!text.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => time(b.occurred_at) - time(a.occurred_at));
}

/** Mois qui ont au moins une opération, du plus récent au plus ancien. */
export const operationMonths = (ledger: Ledger) =>
  [...new Set(ledger.data.movements.map((m) => monthKey(m.occurred_at)))].sort().reverse();

/**
 * Opérations d'un lieu qui peuvent expliquer un écart par une erreur de saisie : celles datées avant le
 * contrôle qui a révélé l'écart (corriger une opération plus récente changerait le solde, pas l'écart).
 * D'abord celles de la période du contrôle, puis celles dont le montant est le plus proche de l'écart.
 */
export function gapCandidates(ledger: Ledger, placeId: string, gap: number, since: string | null, limit = 8) {
  const state = ledger.placeById.get(placeId);
  if (!state?.knownCheck) return [];
  const until = time(state.knownCheck.checked_at);
  const from = since ? time(since) : -Infinity;
  return ledger.data.movements
    .map((m) => {
      const amount = (ledger.entriesOf.get(m.id) || [])
        .filter((e) => e.place_id === placeId)
        .reduce((n, e) => n + e.amount, 0);
      return { m, amount };
    })
    .filter(({ m, amount }) => amount !== 0 && time(m.occurred_at) <= until)
    .map((x) => ({
      ...x,
      inPeriod: time(x.m.occurred_at) > from,
      distance: Math.abs(Math.abs(x.amount) - Math.abs(gap)),
    }))
    .sort((a, b) =>
      a.inPeriod !== b.inPeriod
        ? a.inPeriod
          ? -1
          : 1
        : a.distance !== b.distance
          ? a.distance - b.distance
          : time(b.m.occurred_at) - time(a.m.occurred_at),
    )
    .slice(0, limit);
}
