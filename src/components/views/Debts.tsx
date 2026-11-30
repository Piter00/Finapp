'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, HandCoins, Pencil, Plus } from 'lucide-react';
import { debtMovement, debtStates, debtTotals, openDebts, roomDebts, type DebtState } from '@/lib/debts';
import { money, percent } from '@/lib/format';
import { activeSchedules, dueLabel } from '@/lib/schedules';
import type { Debt } from '@/lib/types';
import { AmountInput, Avatar, Chips, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

/** Barre de progression : part déjà remboursée. */
export function DebtProgress({ paid, total }: { paid: number; total: number }) {
  const p = percent(paid, total);
  return (
    <span className="progress" role="img" aria-label={`${p} % remboursé`}>
      <span style={{ width: `${Math.min(100, p)}%` }} />
    </span>
  );
}

/** Rembourser (ou être remboursé) : montant, lieu et room ; la dette est soldée quand il ne reste rien. */
function RepayPanel({ app, ledger, run, state, onDone }: ViewProps & { state: DebtState; onDone: () => void }) {
  const { debt, left } = state;
  const owe = debt.direction === 'owe';
  const [amount, setAmount] = useState(String(left));
  const [placeId, setPlaceId] = useState<string | null>(ledger.places[0]?.place.id || null);
  const [roomId, setRoomId] = useState<string | null>(
    debt.room_id && ledger.roomById.has(debt.room_id) ? debt.room_id : ledger.personal?.id || null,
  );
  const [busy, setBusy] = useState(false);
  const value = Number(amount) || 0;
  const settles = value >= left;

  const confirm = async () => {
    setBusy(true);
    const ok = await run(
      async () => {
        await app.saveMovements([debtMovement({ debt, amount: value, placeId, roomId })]);
        if (settles) await app.updateRow('debts', debt.id, { settled_at: new Date().toISOString() });
      },
      settles ? (owe ? 'Dette soldée, bravo !' : 'Tout est rentré, c’est noté') : 'Remboursement noté',
    );
    setBusy(false);
    if (ok) onDone();
  };

  return (
    <div className="stack-sm pay-panel">
      <AmountInput label={owe ? 'Montant remboursé' : 'Montant reçu'} value={amount} onChange={setAmount} />
      {ledger.places.length > 0 && (
        <>
          <span className="label">{owe ? 'Payé avec' : 'Reçu sur'}</span>
          <Chips
            label="Lieu"
            value={placeId}
            onChange={setPlaceId}
            options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
          />
        </>
      )}
      {ledger.rooms.length > 1 && (
        <>
          <span className="label">{owe ? 'Avec l’argent de' : 'Pour la room'}</span>
          <Chips
            label="Room"
            value={roomId}
            onChange={setRoomId}
            options={ledger.rooms.map((r) => ({ value: r.id, label: r.name }))}
          />
        </>
      )}
      {settles && value > 0 && (
        <p className="muted small">
          {owe ? 'Il ne restera rien : la dette sera soldée.' : 'Il ne restera rien : la créance sera soldée.'}
        </p>
      )}
      <button type="button" className="primary" onClick={confirm} disabled={busy || !value || !placeId}>
        {owe ? 'C’est remboursé' : 'C’est reçu'}
      </button>
    </div>
  );
}

/** Dettes (ce que je dois) et créances (ce qu'on me doit), dans l'ordre de priorité choisi. */
export function Debts(props: ViewProps & { direction?: Debt['direction'] }) {
  const { app, data, ledger, go, back, run } = props;
  const [direction, setDirection] = useState<Debt['direction']>(props.direction || 'owe');
  const [open, setOpen] = useState<string | null>(null);
  const [showSettled, setShowSettled] = useState(false);
  const owe = direction === 'owe';
  const states = debtStates(data);
  const list = openDebts(data, direction);
  const totals = debtTotals(data, direction);
  const settled = data.debts.filter((d) => d.direction === direction && d.settled_at && !d.archived_at);
  const internal = owe ? roomDebts(data) : [];
  const schedules = activeSchedules(data.schedules);
  const roomName = (id: string) => ledger.roomById.get(id)?.name || 'Room archivée';

  /** Déplace une dette dans la liste puis renumérote les positions. */
  const move = async (index: number, delta: number) => {
    const next = [...list];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    await run(
      async () => {
        for (const [i, d] of next.entries()) if (d.position !== i) await app.updateRow('debts', d.id, { position: i });
      },
      index + delta === 0 ? `${item.name} passe en premier` : undefined,
    );
  };

  return (
    <div className="stack">
      <ScreenHeader
        title="Dettes et créances"
        subtitle="Ce que tu dois et ce qu’on te doit"
        onBack={back}
        action={
          <button type="button" className="pill-btn" onClick={() => go({ name: 'debt', direction })}>
            <Plus size={16} strokeWidth={2.6} aria-hidden="true" /> Ajouter
          </button>
        }
      />
      <Segmented
        label="Sens"
        value={direction}
        onChange={(d) => {
          setDirection(d);
          setOpen(null);
        }}
        options={[
          { value: 'owe', label: 'Je dois' },
          { value: 'owed', label: 'On me doit' },
        ]}
      />

      {totals.total > 0 && (
        <section className="card stack-sm">
          <span className="label">{owe ? 'Il te reste à rembourser' : 'On te doit encore'}</span>
          <strong className={owe ? 'figure xl' : 'figure xl green'}>{money(totals.left)}</strong>
          <DebtProgress paid={totals.paid} total={totals.total} />
          <small className="muted">
            {owe ? 'Déjà remboursé' : 'Déjà reçu'} : {money(totals.paid)} sur {money(totals.total)} (
            {percent(totals.paid, totals.total)} %)
          </small>
        </section>
      )}

      {list.length > 1 && (
        <p className="muted small">
          {owe
            ? 'Range tes dettes dans l’ordre où tu veux les rembourser : la première est ta priorité.'
            : 'La première est celle que tu veux récupérer en priorité.'}
        </p>
      )}

      {list.map((d, i) => {
        const s = states.get(d.id)!;
        const next = schedules.find((x) => x.debt_id === d.id);
        const dates = [
          d.due_date ? `${owe ? 'À rendre' : 'Prévu'} : ${dueLabel(d.due_date).toLowerCase()}` : '',
          next ? `prochaine échéance : ${dueLabel(next.next_due).toLowerCase()}` : '',
        ].filter(Boolean);
        return (
          <section key={d.id} className={i === 0 && list.length > 1 ? 'card stack-sm objective main' : 'card stack-sm'}>
            <div className="schedule-row">
              <Avatar name={d.name} color={owe ? '#8A5A2B' : '#0E7C66'} size={38} round />
              <button
                type="button"
                className="grow objective-body"
                onClick={() => setOpen(open === d.id ? null : d.id)}
              >
                <strong>{d.name}</strong>
                {d.reason && <span className="muted small">{d.reason}</span>}
              </button>
              <span className="debt-figure">
                <strong className="figure md">
                  {d.amount_estimated ? '~' : ''}
                  {money(s.left)}
                </strong>
                {s.paid > 0 && <small className="muted">sur {money(d.amount)}</small>}
              </span>
              {list.length > 1 && (
                <span className="reorder">
                  <button
                    type="button"
                    className="icon-btn small"
                    aria-label={`Monter ${d.name}`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn small"
                    aria-label={`Descendre ${d.name}`}
                    disabled={i === list.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </span>
              )}
              <button
                type="button"
                className="icon-btn plain"
                aria-label={`Modifier ${d.name}`}
                onClick={() => go({ name: 'debt', editId: d.id })}
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            </div>
            {s.paid > 0 && <DebtProgress paid={s.paid} total={d.amount} />}
            {dates.length > 0 && <span className="due-tag">{dates.join(' · ')}</span>}
            {open === d.id ? (
              <RepayPanel {...props} state={s} onDone={() => setOpen(null)} />
            ) : (
              <button type="button" className="outline small" onClick={() => setOpen(d.id)}>
                {owe ? 'Je rembourse' : 'On m’a remboursé'}
              </button>
            )}
          </section>
        );
      })}

      {list.length === 0 && (
        <section className="card stack-sm center">
          <span className="big-icon">
            <HandCoins size={32} aria-hidden="true" />
          </span>
          <h2>{owe ? 'Aucune dette en cours' : 'Personne ne te doit rien'}</h2>
          <p className="muted">
            {owe
              ? 'Note ce que tu dois, à qui et pour quoi. Chaque remboursement fera baisser le reste.'
              : 'Note l’argent que tu as prêté pour ne pas l’oublier. Il n’est jamais compté comme disponible.'}
          </p>
          <button type="button" className="primary" onClick={() => go({ name: 'debt', direction })}>
            {owe ? 'Ajouter une dette' : 'Ajouter une créance'}
          </button>
        </section>
      )}

      {internal.length > 0 && (
        <section className="card stack-sm">
          <span className="label">Entre tes rooms</span>
          {internal.map((l) => (
            <span key={`${l.borrower}-${l.lender}`} className="due-line">
              <b>{roomName(l.borrower)}</b> doit {money(l.amount)} à <b>{roomName(l.lender)}</b>
            </span>
          ))}
          <small className="muted">Ces prêts restent dans ta maison : ils ne comptent pas dans le total.</small>
          <button type="button" className="outline small" onClick={() => go({ name: 'roomLoans' })}>
            Voir et rembourser
          </button>
        </section>
      )}

      {settled.length > 0 && (
        <section className="stack-sm">
          <button type="button" className="ghost small" onClick={() => setShowSettled(!showSettled)}>
            {showSettled ? 'Masquer' : 'Voir'} les {owe ? 'dettes soldées' : 'créances soldées'} ({settled.length})
          </button>
          {showSettled &&
            settled.map((d) => (
              <button
                type="button"
                key={d.id}
                className="card row archived-place"
                onClick={() => go({ name: 'debt', editId: d.id })}
              >
                <span className="grow">
                  <strong>{d.name}</strong>
                  <span className="status green">
                    <CheckCircle2 size={14} aria-hidden="true" /> Soldée · {money(d.amount)}
                  </span>
                </span>
              </button>
            ))}
        </section>
      )}
    </div>
  );
}
