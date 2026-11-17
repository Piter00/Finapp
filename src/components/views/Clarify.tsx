'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { gapRest } from '@/lib/gap';
import { money, relativeDay, signedMoney } from '@/lib/format';
import { missingFields, type SortItem } from '@/lib/treasury';
import type { MovementInput } from '@/lib/types';
import { Avatar, ScreenHeader } from '../ui';
import { movementTitle } from './MovementList';
import type { ViewProps } from './types';

type Undo = { label: string; items: MovementInput[]; remove: string[] };

/** À clarifier : écarts et opérations sans room à ranger, puis opérations à compléter. */
export function Clarify({ app, ledger, back, go, run }: ViewProps) {
  const [undo, setUndo] = useState<Undo | null>(null);

  const sortInto = async (item: SortItem, roomId: string) => {
    const room = ledger.roomById.get(roomId)?.name || 'la room';
    if (item.type === 'gap') {
      const rest = gapRest(item.place, roomId, item.amount);
      const ok = await run(() => app.saveMovements([rest]));
      if (ok) setUndo({ label: `Écart rangé dans ${room}`, items: [], remove: [rest.id] });
      return;
    }
    const m = item.movement;
    const entries = ledger.entriesOf.get(m.id) || [];
    const before: MovementInput = {
      ...m,
      entries: entries.map(({ place_id, room_id, amount }) => ({ place_id, room_id, amount })),
    };
    const after: MovementInput = {
      ...before,
      entries: before.entries.map((e) => ({ ...e, room_id: e.room_id || roomId })),
    };
    const ok = await run(() => app.saveMovements([after]));
    if (ok) setUndo({ label: `Rangé dans ${room}`, items: [before], remove: [] });
  };

  const cancel = async () => {
    if (!undo) return;
    const ok = await run(() => app.saveMovements(undo.items, undo.remove), 'Annulé');
    if (ok) setUndo(null);
  };

  return (
    <div className="stack">
      <ScreenHeader title="À clarifier" onBack={back} />
      <section className="card amber-card stack-xs">
        <strong className="figure xl">{money(ledger.clarifyTotal)}</strong>
        <p>
          De l’argent dont on ne sait pas encore à quelle room il appartient. Il n’est compté dans aucun libre tant que
          tu ne l’as pas rangé.
        </p>
      </section>

      {undo && (
        <div className="undo" role="status">
          <span className="grow">{undo.label}</span>
          <button type="button" className="link" onClick={cancel}>
            Annuler
          </button>
        </div>
      )}

      <h2>À ranger dans une room</h2>
      {ledger.toSort.length === 0 && <p className="empty">Rien à ranger. Tout ton argent a une room.</p>}
      {ledger.toSort.map((item) => {
        const place =
          item.type === 'gap' ? item.place.place : item.placeId ? ledger.placeById.get(item.placeId)?.place : null;
        const key = item.type === 'gap' ? `gap-${item.place.place.id}` : item.movement.id;
        return (
          <section key={key} className="card stack-sm">
            <div className="row">
              {place ? (
                <Avatar name={place.name} color={place.color} size={36} />
              ) : (
                <Avatar name="?" color="#7B8C88" size={36} />
              )}
              <div className="grow">
                {item.type === 'gap' ? (
                  <>
                    <strong>Écart sur {item.place.place.name}</strong>
                    <small className="muted">
                      {item.place.firstKnown
                        ? 'Première vérification : c’est ton solde de départ.'
                        : item.place.afterEstimate
                          ? `Ton solde de départ était estimé : l’écart le corrige. Vérifié ${relativeDay(item.place.knownCheck!.checked_at)}.`
                          : `${item.amount > 0 ? 'Une entrée' : 'Une sortie'} oubliée ? Vérifié ${relativeDay(item.place.knownCheck!.checked_at)}.`}
                    </small>
                  </>
                ) : (
                  <>
                    <strong>
                      {item.movement.note ||
                        item.movement.category ||
                        (item.amount < 0 ? 'Sortie sans room' : 'Entrée sans room')}
                    </strong>
                    <small className="muted">
                      {relativeDay(item.movement.occurred_at)} · {place?.name || 'sans lieu'}
                    </small>
                  </>
                )}
              </div>
              <strong className={item.amount > 0 ? 'figure md green' : 'figure md'}>{signedMoney(item.amount)}</strong>
            </div>
            <div className="chips">
              {ledger.rooms.map((r) => (
                <button type="button" key={r.id} className="chip" onClick={() => sortInto(item, r.id)}>
                  {r.name}
                </button>
              ))}
            </div>
            {item.type === 'gap' && !item.place.firstKnown && (
              <button
                type="button"
                className="link-row"
                onClick={() => go({ name: 'gap', placeId: item.place.place.id })}
              >
                Retrouver ce qui manque <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
            {item.type === 'movement' && (
              <button type="button" className="link-row" onClick={() => go({ name: 'complete', id: item.movement.id })}>
                Compléter en détail <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
          </section>
        );
      })}

      <h2>À compléter</h2>
      {ledger.toComplete.length === 0 && <p className="empty">Rien à compléter.</p>}
      {ledger.toComplete.length > 0 && (
        <ul className="card list">
          {ledger.toComplete.map((m) => {
            const entries = ledger.entriesOf.get(m.id) || [];
            const missing = missingFields(m, entries);
            const forRoom = m.for_room_id ? ledger.roomById.get(m.for_room_id)?.name : null;
            const from = entries[0]?.room_id ? ledger.roomById.get(entries[0].room_id)?.name : null;
            return (
              <li key={m.id}>
                <button type="button" onClick={() => go({ name: 'complete', id: m.id })}>
                  <span className="grow">
                    <strong>{movementTitle(ledger, m)}</strong>
                    <small className="amber">
                      {m.clarify_answer === 'later' && forRoom
                        ? `Payée avec l’argent de ${from} pour ${forRoom}`
                        : `Il manque : ${missing.join(', ')}`}
                    </small>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
