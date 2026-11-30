import { blankMovement, justBefore } from './movements';
import type { PlaceState } from './treasury';
import type { MovementInput } from './types';

/**
 * Range le reste d'un écart dans une room. Pour la toute première vérification d'un lieu, c'est un solde
 * de départ ; juste après un solde estimé, une correction de ce solde de départ ; sinon une dépense (écart négatif) ou une entrée (écart positif) non identifiée.
 * Le mouvement est daté juste avant le contrôle : le solde vérifié ne bouge pas, la part de la room oui.
 */
export function gapRest(p: PlaceState, roomId: string, amount: number): MovementInput {
  const at = justBefore(p.knownCheck!.checked_at);
  const movement = p.firstKnown
    ? blankMovement('opening', { occurred_at: at, source: 'gap', note: 'Solde de départ' })
    : p.afterEstimate
      ? blankMovement('opening', { occurred_at: at, source: 'gap', note: 'Correction du solde de départ estimé' })
      : blankMovement(amount < 0 ? 'expense' : 'income', { occurred_at: at, source: 'gap', unidentified: true });
  return { ...movement, entries: [{ place_id: p.place.id, room_id: roomId, amount }] };
}

/** Nom de la ligne enregistrée par « Je repars de ce solde ». */
export const RESTART_NOTE = 'Remise à niveau';

/**
 * « Je repars de ce solde » : tout l'écart d'un lieu est rangé d'un coup, sans justification, par exemple
 * après une longue pause. C'est une ligne « Remise à niveau » (non identifiée : hors entrées et sorties
 * du mois) dans la room qui a le plus d'argent sur ce lieu.
 */
export function restartFrom(p: PlaceState, roomId: string): MovementInput {
  const item = gapRest(p, roomId, p.gap);
  return item.kind === 'opening' ? item : { ...item, note: RESTART_NOTE };
}
