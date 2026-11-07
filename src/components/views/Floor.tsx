'use client';

import { Plus } from 'lucide-react';
import { money, monthName, shortMoney, signedMoney } from '@/lib/format';
import { floorSummary, roomMonth } from '@/lib/treasury';
import { Avatar, ScreenHeader } from '../ui';
import type { ViewProps } from './types';

/** Floor : libre, entrées, sorties et résultat cumulés, une tuile par room. Les prêts internes s'annulent. */
export function FloorView({ app, data, ledger, go, back, id }: ViewProps & { id: string }) {
  const floor = data.floors.find((f) => f.id === id);
  if (!floor) return <p className="empty">Ce floor n’existe plus.</p>;
  const s = floorSummary(ledger, floor.id);
  const ids = new Set(s.rooms.map((r) => r.id));
  const internalLoans = data.movements.filter((m) => {
    if (m.kind !== 'room_loan' && m.kind !== 'room_repayment') return false;
    const entries = ledger.entriesOf.get(m.id) || [];
    return entries.length > 0 && entries.every((e) => e.room_id && ids.has(e.room_id));
  });

  return (
    <div className="stack">
      <ScreenHeader
        title={floor.name}
        subtitle={`Floor · ${s.rooms.length} room${s.rooms.length > 1 ? 's' : ''} · ${monthName()}`}
        onBack={back}
      />
      <section className="card stack-sm">
        <span className="label">Libre du floor</span>
        <strong className="figure xl green">{money(s.free)}</strong>
        <div className="three">
          <div>
            <span className="label">Entrées</span>
            <strong>{shortMoney(s.income)}</strong>
          </div>
          <div>
            <span className="label">Sorties</span>
            <strong>{shortMoney(s.expense)}</strong>
          </div>
          <div>
            <span className="label">Résultat</span>
            <strong className={s.income - s.expense >= 0 ? 'green' : ''}>{signedMoney(s.income - s.expense)}</strong>
          </div>
        </div>
      </section>

      <div className="stack-sm">
        {s.rooms.map((r) => {
          const m = roomMonth(ledger, r.id);
          return (
            <button key={r.id} className="card row tap" onClick={() => go({ name: 'room', id: r.id })}>
              <Avatar name={r.name} color={r.color} src={app.imageSrc(r.image_path)} />
              <span className="grow">
                <strong>{r.name}</strong>
                <small className="muted">Résultat du mois {signedMoney(m.income - m.expense)}</small>
              </span>
              <strong className="figure md">{money(ledger.roomFree.get(r.id) || 0)}</strong>
            </button>
          );
        })}
        <button className="outline full" onClick={() => go({ name: 'newRoom', floorId: floor.id })}>
          <Plus size={18} aria-hidden="true" /> Ajouter une room
        </button>
      </div>

      {internalLoans.length > 0 && (
        <section className="note-card">
          <strong>Entre les rooms du floor</strong>
          <p>
            {internalLoans.length === 1
              ? 'Un prêt ou remboursement'
              : `${internalLoans.length} prêts ou remboursements`}{' '}
            entre rooms de ce floor : dans cette vue, ils s’annulent, c’est le même argent. Chaque room le voit dans son
            libre.
          </p>
        </section>
      )}
    </div>
  );
}
