'use client';

import { money, relativeDay, signedMoney } from '@/lib/format';
import { missingFields, movementAmount, movementEffect, type Ledger } from '@/lib/treasury';
import type { Movement } from '@/lib/types';

export const kindLabels: Record<Movement['kind'], string> = {
  expense: 'Sortie',
  income: 'Entrée',
  place_transfer: 'Transfert',
  room_payment: 'Rémunération',
  room_loan: 'Prêt entre rooms',
  room_repayment: 'Remboursement entre rooms',
  opening: 'Solde de départ',
  debt: 'Dette',
};

/** Titre lisible d'une opération : note, catégorie, sinon « Sortie de 12 000 F ». */
export function movementTitle(ledger: Ledger, m: Movement) {
  const entries = ledger.entriesOf.get(m.id) || [];
  if (m.kind === 'place_transfer') {
    const from = entries.find((e) => e.amount < 0)?.place_id;
    const to = entries.find((e) => e.amount > 0)?.place_id;
    const name = (id?: string | null) => (id && ledger.placeById.get(id)?.place.name) || '?';
    return `${name(from)} → ${name(to)}`;
  }
  if (m.kind === 'room_payment' || m.kind === 'room_loan' || m.kind === 'room_repayment') {
    const from = entries.find((e) => e.amount < 0)?.room_id;
    const to = entries.find((e) => e.amount > 0)?.room_id;
    const name = (id?: string | null) => (id && ledger.roomById.get(id)?.name) || '?';
    return `${kindLabels[m.kind]} · ${name(from)} → ${name(to)}`;
  }
  if (m.unidentified) return m.note || (m.kind === 'income' ? 'Entrée non identifiée' : 'Dépense non identifiée');
  return m.note || m.category || `${kindLabels[m.kind]} de ${money(movementAmount(m, entries))}`;
}

/** Liste d'opérations, avec le badge « à compléter ». Toucher une ligne ouvre l'opération pour la modifier. */
export function MovementList({
  ledger,
  movements,
  roomId,
  onOpen,
  empty = 'Aucune opération pour l’instant. Touche + pour en noter une.',
}: {
  ledger: Ledger;
  movements: Movement[];
  roomId: string | null;
  onOpen: (id: string) => void;
  empty?: string;
}) {
  if (!movements.length) return <p className="empty">{empty}</p>;
  return (
    <ul className="card list">
      {movements.map((m) => {
        const entries = ledger.entriesOf.get(m.id) || [];
        const missing = m.kind === 'expense' || m.kind === 'income' ? missingFields(m, entries) : [];
        const effect = movementEffect(ledger, m, roomId);
        const between = m.kind === 'room_loan' || m.kind === 'room_repayment' || m.kind === 'room_payment';
        const placeName = entries[0]?.place_id ? ledger.placeById.get(entries[0].place_id)?.place.name : null;
        return (
          <li key={m.id}>
            <button type="button" onClick={() => onOpen(m.id)}>
              <span className="grow">
                <strong>{movementTitle(ledger, m)}</strong>
                {missing.length ? (
                  <small className="amber">
                    À compléter · {missing.join(', ')} manquant{missing.length > 1 ? 's' : ''}
                  </small>
                ) : (
                  <small>
                    {relativeDay(m.occurred_at)}
                    {placeName && m.kind !== 'place_transfer' ? ` · ${placeName}` : ''}
                    {effect === 0 ? ` · ${money(movementAmount(m, entries))}` : ''}
                    {between && m.note ? ` · ${m.note}` : ''}
                  </small>
                )}
              </span>
              {effect !== 0 && <b className={effect > 0 ? 'in' : ''}>{signedMoney(effect)}</b>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
