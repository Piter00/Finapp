'use client';

import { ArrowLeftRight, CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import { money, monthName, shortMoney } from '@/lib/format';
import { activeSchedules, dueLabel, localDay, plannedUntil } from '@/lib/schedules';
import { roomPosition } from '@/lib/roomLoans';
import { recentMovements, roomMonth } from '@/lib/treasury';
import { Avatar } from '../ui';
import { MovementList } from './MovementList';
import { LoanLine } from './RoomLoans';
import type { ViewProps } from './types';

/** Room : libre, répartition par lieu, entrées et sorties du mois, dernières opérations. */
export function RoomView({ app, ledger, data, go, back, id }: ViewProps & { id: string }) {
  const room = ledger.roomById.get(id);
  if (!room) return <p className="empty">Cette room n’existe plus.</p>;
  const position = roomPosition(ledger, room.id);
  const free = position.free;
  const roomName = (rid: string) => ledger.roomById.get(rid)?.name || '?';
  const month = roomMonth(ledger, room.id);
  const byPlace = ledger.places
    .map((p) => ({ p, v: p.shares.get(room.id) || 0 }))
    .filter((x) => x.v !== 0)
    .sort((a, b) => b.v - a.v);
  // Le bandeau garde les trois lieux qui pèsent le plus ; le détail complet est dans Lieux.
  const shownPlaces = byPlace.length > 4 ? byPlace.slice(0, 3) : byPlace;
  const hiddenPlaces = byPlace.length - shownPlaces.length;
  const inPlaces = byPlace.reduce((n, x) => n + Math.max(0, x.v), 0);
  const verified = byPlace.filter((x) => x.p.fresh).reduce((n, x) => n + Math.max(0, x.v), 0);
  const floor = room.floor_id ? data.floors.find((f) => f.id === room.floor_id) : null;
  const unplaced = free - byPlace.reduce((n, x) => n + x.v, 0);
  const schedules = activeSchedules(data.schedules).filter((s) => s.room_id === room.id);
  const now = new Date();
  const dueThisMonth = plannedUntil(schedules, localDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)));

  return (
    <div className="stack">
      <section className="room-banner" style={{ background: room.color }}>
        <div className="row">
          <button type="button" className="icon-btn on-color" onClick={back} aria-label="Retour">
            <ChevronLeft size={22} />
          </button>
          <Avatar name={room.name} color="#FFFFFF33" src={app.imageSrc(room.image_path)} size={36} />
          <div className="grow">
            <h1>{room.name}</h1>
            <span className="small">
              {room.kind === 'personal' ? 'Ta room perso' : floor ? `Floor ${floor.name}` : 'Room activité'} ·{' '}
              {monthName()}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn on-color"
            aria-label="Modifier la room"
            onClick={() => go({ name: 'newRoom', editId: room.id })}
          >
            <Pencil size={18} />
          </button>
        </div>
        <div>
          <span className="small">{position.owesTotal ? 'Solde, prêts déduits' : 'Libre'}</span>
          <strong className="figure xxl">{money(position.net)}</strong>
          {position.owesTotal > 0 && (
            <span className="loan-note">
              {money(free)} sur tes lieux · doit{' '}
              {position.owes.map((l) => `${money(l.amount)} à ${roomName(l.room)}`).join(', ')}
            </span>
          )}
          {position.owedTotal > 0 && (
            <span className="loan-note">
              On lui doit {money(position.owedTotal)} ({position.owed.map((l) => roomName(l.room)).join(', ')})
            </span>
          )}
        </div>
        <div className="chips">
          {shownPlaces.map((x) => (
            <span key={x.p.place.id} className="chip glass">
              {x.p.place.name} {shortMoney(x.v)}
            </span>
          ))}
          {hiddenPlaces > 0 && (
            <button type="button" className="chip glass" onClick={() => go({ name: 'places' })}>
              +{hiddenPlaces} autres lieux
            </button>
          )}
          {unplaced !== 0 && <span className="chip glass">Sans lieu {shortMoney(unplaced)}</span>}
          {inPlaces > 0 && <span className="chip glass">{Math.round((verified / inPlaces) * 100)}&nbsp;% vérifié</span>}
        </div>
      </section>

      <div className="stack">
        <div className="two">
          <div className="card stack-xs">
            <span className="label">Entrées du mois</span>
            <strong className="figure md green">{month.income ? `+${shortMoney(month.income)}` : '0'}&nbsp;F</strong>
          </div>
          <div className="card stack-xs">
            <span className="label">Sorties du mois</span>
            <strong className="figure md">{month.expense ? `−${shortMoney(month.expense)}` : '0'}&nbsp;F</strong>
          </div>
        </div>
        {(month.unidentifiedIn > 0 || month.unidentifiedOut > 0) && (
          <p className="muted small">
            Non identifié ce mois, compté à part :{' '}
            {[
              month.unidentifiedIn > 0 && `+${money(month.unidentifiedIn)} d’entrées`,
              month.unidentifiedOut > 0 && `−${money(month.unidentifiedOut)} de sorties`,
            ]
              .filter(Boolean)
              .join(' et ')}
            .
          </p>
        )}

        {ledger.rooms.length > 1 && (
          <button
            type="button"
            className="outline full"
            onClick={() => go({ name: 'transfer', mode: 'rooms', roomId: room.id })}
          >
            <ArrowLeftRight size={18} aria-hidden="true" /> Déplacer de l’argent vers une autre room
          </button>
        )}

        <section className="card stack-sm">
          <div className="row">
            <CalendarDays size={18} aria-hidden="true" />
            <h2 className="grow">Échéances</h2>
            <button
              type="button"
              className="icon-btn small"
              aria-label={`Ajouter une échéance à ${room.name}`}
              onClick={() => go({ name: 'schedule', roomId: room.id })}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
          {schedules.length ? (
            <>
              {schedules.slice(0, 4).map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className="due-row"
                  onClick={() => go({ name: 'schedule', editId: s.id })}
                >
                  <span className="grow">
                    <strong>{s.name}</strong>
                    <small className="muted">{dueLabel(s.next_due)}</small>
                  </span>
                  <strong className={s.direction === 'in' ? 'green' : ''}>
                    {s.direction === 'out' ? '−' : '+'}
                    {money(s.amount)}
                  </strong>
                </button>
              ))}
              <button type="button" className="ghost small" onClick={() => go({ name: 'soon', roomId: room.id })}>
                {dueThisMonth.out ? `${money(dueThisMonth.out)} à payer d’ici la fin du mois · ` : ''}Tout voir
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <p className="muted small">
              Abonnements, loyer, factures de cette room : ajoute-les pour les voir arriver.
            </p>
          )}
        </section>

        {(position.owesTotal > 0 || position.owedTotal > 0) && (
          <section className="card stack-sm">
            <div className="section-head">
              <h2>Prêts entre rooms</h2>
              <button type="button" className="link" onClick={() => go({ name: 'roomLoans' })}>
                Tout voir
              </button>
            </div>
            {position.owes.map((l) => (
              <LoanLine
                key={l.room}
                ledger={ledger}
                go={go}
                loan={{ borrower: room.id, lender: l.room, amount: l.amount }}
              />
            ))}
            {position.owed.map((l) => (
              <LoanLine
                key={l.room}
                ledger={ledger}
                go={go}
                loan={{ borrower: l.room, lender: room.id, amount: l.amount }}
              />
            ))}
          </section>
        )}

        <div className="section-head">
          <h2>Dernières opérations</h2>
          <button type="button" className="link" onClick={() => go({ name: 'operations', roomId: room.id })}>
            Tout voir
          </button>
        </div>
        <MovementList
          ledger={ledger}
          movements={recentMovements(ledger, room.id, 12)}
          roomId={room.id}
          onOpen={(mid) => go({ name: 'complete', id: mid })}
        />
      </div>
    </div>
  );
}
