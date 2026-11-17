'use client';

import { useState } from 'react';
import { CalendarDays, ChevronRight, HandCoins, Pencil, Plus } from 'lucide-react';
import { debtMovement, debtStates, debtTotals } from '@/lib/debts';
import { money } from '@/lib/format';
import { blankMovement, operation } from '@/lib/movements';
import {
  activeSchedules,
  daysUntil,
  dueLabel,
  frequencyLabels,
  localDay,
  nextOccurrence,
  plannedUntil,
} from '@/lib/schedules';
import type { Schedule } from '@/lib/types';
import { AmountInput, Avatar, Chips } from '../ui';
import type { ViewProps } from './types';

/** Champs à enregistrer pour passer une échéance à sa prochaine date (ou la terminer). */
export function advance(s: Schedule) {
  const next = nextOccurrence(s.next_due, s.frequency, s.anchor_day);
  if (!next || (s.ends_on && next > s.ends_on)) return { archived_at: new Date().toISOString() };
  return { next_due: next };
}

/** Confirmer une échéance : crée l'opération (montant et lieu modifiables) et passe à la suivante. */
function PayPanel({
  app,
  data,
  ledger,
  run,
  schedule,
  onDone,
}: ViewProps & { schedule: Schedule; onDone: () => void }) {
  const [amount, setAmount] = useState(String(schedule.amount));
  const [placeId, setPlaceId] = useState<string | null>(
    schedule.place_id && ledger.places.some((p) => p.place.id === schedule.place_id) ? schedule.place_id : null,
  );
  const [busy, setBusy] = useState(false);
  const out = schedule.direction === 'out';

  const confirm = async () => {
    setBusy(true);
    const ok = await run(
      async () => {
        const value = Number(amount) || 0;
        // Échéance liée à une dette : l'argent rembourse la dette (soldée s'il ne reste rien).
        const state = schedule.debt_id ? debtStates(data).get(schedule.debt_id) : undefined;
        if (value > 0 && state) {
          await app.saveMovements([
            debtMovement({ debt: state.debt, amount: value, placeId, roomId: schedule.room_id, note: schedule.name }),
          ]);
          if (value >= state.left && !state.debt.settled_at)
            await app.updateRow('debts', state.debt.id, { settled_at: new Date().toISOString() });
        } else if (value > 0) {
          const base = blankMovement(out ? 'expense' : 'income', {
            category: schedule.category,
            note: schedule.name,
            amount_estimated: false,
          });
          await app.saveMovements(
            operation({
              base,
              amount: value,
              placeId,
              roomId: schedule.room_id,
              fundingRoomId: null,
              answer: null,
            }),
          );
        }
        await app.updateRow('schedules', schedule.id, advance(schedule));
      },
      out ? 'Payé, c’est noté' : 'Reçu, c’est noté',
    );
    setBusy(false);
    if (ok) onDone();
  };

  const skip = async () => {
    setBusy(true);
    const ok = await run(() => app.updateRow('schedules', schedule.id, advance(schedule)), 'Échéance passée');
    setBusy(false);
    if (ok) onDone();
  };

  return (
    <div className="stack-sm pay-panel">
      <AmountInput label={out ? 'Montant payé' : 'Montant reçu'} value={amount} onChange={setAmount} />
      {ledger.places.length > 0 && (
        <>
          <span className="label">{out ? 'Payé avec' : 'Reçu sur'}</span>
          <Chips
            label="Lieu"
            value={placeId}
            onChange={setPlaceId}
            options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
          />
        </>
      )}
      <button type="button" className="primary" onClick={confirm} disabled={busy || !Number(amount)}>
        {out ? 'C’est payé' : 'C’est reçu'}
      </button>
      <button type="button" className="ghost small" onClick={skip} disabled={busy}>
        {schedule.frequency === 'once' ? 'Ne plus suivre' : 'Pas cette fois, passer à la suivante'}
      </button>
    </div>
  );
}

/** Échéances : abonnements, factures, entrées attendues, de la plus proche à la plus lointaine. */
export function Soon(props: ViewProps & { roomId?: string }) {
  const { app, data, ledger, go } = props;
  const [open, setOpen] = useState<string | null>(null);
  // Filtre par room : toutes, ou une seule (ex. les abonnements de l'activité).
  const [roomFilter, setRoomFilter] = useState<string | null>(props.roomId || null);
  const all = activeSchedules(data.schedules);
  const roomsWithSchedules = ledger.rooms.filter((r) => all.some((s) => s.room_id === r.id));
  const list = roomFilter ? all.filter((s) => s.room_id === roomFilter) : all;
  const now = new Date();
  const endOfMonth = localDay(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const month = plannedUntil(list, endOfMonth);
  const filterName = roomFilter ? ledger.roomById.get(roomFilter)?.name : null;
  const debts = debtTotals(data, 'owe');

  return (
    <div className="stack">
      <header className="home-header">
        <div>
          <span className="muted small">Ce qui arrive</span>
          <h1>Échéances</h1>
        </div>
        <button
          type="button"
          className="pill-btn"
          onClick={() => go({ name: 'schedule', roomId: roomFilter || undefined })}
        >
          <Plus size={16} strokeWidth={2.6} aria-hidden="true" /> Ajouter
        </button>
      </header>

      {roomsWithSchedules.length > 1 && (
        <Chips
          label="Room"
          value={roomFilter || 'all'}
          onChange={(v) => setRoomFilter(!v || v === 'all' ? null : v)}
          options={[
            { value: 'all', label: 'Toutes' },
            ...roomsWithSchedules.map((r) => ({ value: r.id, label: r.name })),
          ]}
        />
      )}

      {list.length > 0 && (
        <section className="card split">
          <div>
            <span className="label">À payer d’ici la fin du mois{filterName ? ` · ${filterName}` : ''}</span>
            <strong className="figure lg">{money(month.out)}</strong>
          </div>
          <div className="split-right">
            <span className="label">À recevoir</span>
            <strong className="figure lg green">{money(month.in)}</strong>
          </div>
        </section>
      )}

      <button type="button" className="card objective-card" onClick={() => go({ name: 'debts' })}>
        <span className="banner-icon">
          <HandCoins size={18} aria-hidden="true" />
        </span>
        <span className="grow">
          <strong>Dettes et créances</strong>
          <small className="muted">
            {debts.left > 0
              ? `Il te reste ${money(debts.left)} à rembourser`
              : 'Note ce que tu dois et ce qu’on te doit'}
          </small>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>

      {list.map((s) => {
        const days = daysUntil(s.next_due);
        const place = s.place_id ? ledger.placeById.get(s.place_id)?.place : null;
        const room = s.room_id ? ledger.roomById.get(s.room_id) : null;
        return (
          <section key={s.id} className="card stack-sm">
            <div className="schedule-row">
              {place ? (
                <Avatar name={place.name} color={place.color} src={app.imageSrc(place.image_path)} size={38} />
              ) : (
                <span className="banner-icon">
                  <CalendarDays size={16} aria-hidden="true" />
                </span>
              )}
              <button
                type="button"
                className="grow objective-body"
                onClick={() => setOpen(open === s.id ? null : s.id)}
              >
                <strong>{s.name}</strong>
                <span className={days < 0 ? 'due-tag late' : days === 0 ? 'due-tag today' : 'due-tag'}>
                  {dueLabel(s.next_due)} · {frequencyLabels[s.frequency]}
                  {room && ledger.rooms.length > 1 && !roomFilter ? ` · ${room.name}` : ''}
                </span>
              </button>
              <strong className={s.direction === 'in' ? 'figure md in' : 'figure md'}>
                {s.direction === 'out' ? '−' : '+'}
                {s.amount_estimated ? '~' : ''}
                {money(s.amount)}
              </strong>
              <button
                type="button"
                className="icon-btn plain"
                aria-label={`Modifier ${s.name}`}
                onClick={() => go({ name: 'schedule', editId: s.id })}
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            </div>
            {open === s.id ? (
              <PayPanel {...props} schedule={s} onDone={() => setOpen(null)} />
            ) : (
              days <= 3 && (
                <button
                  type="button"
                  className={days <= 0 ? 'primary small' : 'outline small'}
                  onClick={() => setOpen(s.id)}
                >
                  {s.direction === 'out' ? 'Je l’ai payé' : 'Je l’ai reçu'}
                </button>
              )
            )}
          </section>
        );
      })}

      {list.length === 0 && (
        <section className="card stack-sm center">
          <span className="big-icon">
            <CalendarDays size={32} aria-hidden="true" />
          </span>
          <h2>Rien de prévu pour l’instant</h2>
          <p className="muted">
            Loyer, abonnements, factures, remboursements, salaire attendu… Ajoute ce qui revient chaque mois pour le
            voir arriver.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => go({ name: 'schedule', roomId: roomFilter || undefined })}
          >
            Ajouter une échéance
          </button>
        </section>
      )}

      <div className="note-card">
        Bientôt : un rappel sur ton téléphone quand une échéance approche, avec une alerte si le lieu prévu n’a pas
        assez.
      </div>
    </div>
  );
}
