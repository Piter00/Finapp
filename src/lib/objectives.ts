import type { Ledger } from './treasury';
import type { Objective } from './types';

export type ObjectivePlan = {
  /** Déjà mis de côté (libre de la room liée), si l'objectif est lié à une room d'épargne. */
  saved: number | null;
  /** Avancement de 0 à 100, quand on sait le mesurer. */
  progress: number | null;
  /** Ce qu'il reste à réunir (ou à rembourser), si un montant est fixé. */
  remaining: number | null;
  /** Mois restants jusqu'à la date visée (au moins 1), si une date est fixée. */
  months: number | null;
  /** Effort mensuel pour tenir la date, arrondi aux 500 F supérieurs. */
  perMonth: number | null;
};

/**
 * Plan d'un objectif à partir de ce que l'app connaît déjà : le montant visé, la date et, pour un objectif
 * lié à une room, le libre de cette room. Pour « Sortir de mes dettes », l'avancement vient des dettes notées.
 */
export function objectivePlan(
  o: Objective,
  ledger: Ledger,
  now = new Date(),
  /** Avancement mesuré ailleurs, par exemple le remboursé et le total des dettes notées. */
  measured?: { done: number; total: number },
): ObjectivePlan {
  const saved = measured
    ? measured.done
    : o.room_id && o.kind !== 'debts'
      ? Math.max(0, ledger.roomFree.get(o.room_id) || 0)
      : null;
  const target = measured ? measured.total : o.target_amount;
  const remaining = target ? Math.max(0, target - (saved || 0)) : null;
  const progress = target && saved !== null ? Math.min(100, Math.round((saved / target) * 100)) : null;
  let months: number | null = null;
  if (o.target_date) {
    const end = new Date(o.target_date + 'T12:00');
    months = Math.max(1, (end.getFullYear() - now.getFullYear()) * 12 + end.getMonth() - now.getMonth());
  }
  const perMonth = remaining && months ? Math.ceil(remaining / months / 500) * 500 : null;
  return { saved, progress, remaining, months, perMonth };
}
