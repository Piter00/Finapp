'use client';

import { useState } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { debtMovement, debtStates, openDebts } from '@/lib/debts';
import { money, relativeDay } from '@/lib/format';
import type { Debt } from '@/lib/types';
import { AmountInput, Chips, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

/** Nouvelle dette ou créance, ou modification : qui, pour quoi, combien, quand ; remboursements liés. */
export function DebtEdit({
  app,
  data,
  ledger,
  go,
  back,
  run,
  editId,
  direction: forDirection,
}: ViewProps & { editId?: string; direction?: Debt['direction'] }) {
  const editing = editId ? data.debts.find((d) => d.id === editId) : undefined;
  const [direction, setDirection] = useState<Debt['direction']>(editing?.direction || forDirection || 'owe');
  const [name, setName] = useState(editing?.name || '');
  const [reason, setReason] = useState(editing?.reason || '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [estimated, setEstimated] = useState(editing?.amount_estimated || false);
  const [due, setDue] = useState(editing?.due_date || '');
  const [roomId, setRoomId] = useState<string | null>(editing ? editing.room_id : ledger.personal?.id || null);
  const [note, setNote] = useState(editing?.note || '');
  // Nouvel emprunt (ou prêt) : l'argent arrive (ou part) maintenant sur un lieu.
  const [moved, setMoved] = useState(false);
  const [placeId, setPlaceId] = useState<string | null>(ledger.places[0]?.place.id || null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const owe = direction === 'owe';
  const state = editing ? debtStates(data).get(editing.id) : undefined;
  const repayments = editing
    ? data.movements
        .filter((m) => m.kind === 'debt' && m.debt_id === editing.id)
        .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    : [];
  const valid = name.trim() && Number(amount) > 0 && (!moved || placeId);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    const fields = {
      direction,
      name: name.trim().slice(0, 80),
      reason: reason.trim().slice(0, 120),
      amount: Number(amount),
      amount_estimated: estimated,
      due_date: due || null,
      room_id: roomId,
      note: note.trim().slice(0, 500),
    };
    const ok = editing
      ? await run(() => app.updateRow('debts', editing.id, fields), 'C’est enregistré')
      : await run(
          async () => {
            const others = openDebts(data, direction);
            const debt = await app.insertRow<Omit<Debt, 'id'>>('debts', {
              ...fields,
              position: others.length ? Math.max(...others.map((d) => d.position)) + 1 : 0,
              settled_at: null,
              archived_at: null,
            });
            if (moved)
              await app.saveMovements([debtMovement({ debt, amount: fields.amount, placeId, roomId, start: true })]);
          },
          owe ? 'Dette ajoutée' : 'Créance ajoutée',
        );
    setBusy(false);
    if (ok) back();
  };

  const toggleSettled = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(
      () => app.updateRow('debts', editing.id, { settled_at: editing.settled_at ? null : new Date().toISOString() }),
      editing.settled_at ? 'Remise en cours' : 'Soldée, bravo !',
    );
    setBusy(false);
    if (ok) back();
  };

  const remove = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(() => app.deleteRow('debts', editing.id), 'Supprimée');
    setBusy(false);
    if (ok) back();
  };

  const kindWord = owe ? 'la dette' : 'la créance';

  return (
    <div className="stack">
      <form className="stack" onSubmit={save}>
        <ScreenHeader
          title={editing ? `Modifier ${kindWord}` : owe ? 'Nouvelle dette' : 'Nouvelle créance'}
          onBack={back}
        />
        {!editing && (
          <Segmented
            label="Sens"
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'owe', label: 'Je dois' },
              { value: 'owed', label: 'On me doit' },
            ]}
          />
        )}
        <label className="field">
          <span>{owe ? 'À qui ?' : 'Qui te doit ?'}</span>
          <input
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={owe ? 'Moussa, Banque Atlantique, la tontine…' : 'Prénom ou nom du client'}
          />
        </label>
        <label className="field">
          <span>Pour quoi ? (facultatif)</span>
          <input
            maxLength={120}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={owe ? 'Avance sur loyer, achat de la moto…' : 'Prêt dépannage, facture…'}
          />
        </label>
        <AmountInput
          label={editing ? 'Montant de départ' : owe ? 'Combien tu dois encore' : 'Combien on te doit'}
          value={amount}
          onChange={setAmount}
        />
        <label className="check-line">
          <input type="checkbox" checked={estimated} onChange={(e) => setEstimated(e.target.checked)} />
          <span>Je ne suis pas sûr du montant exact</span>
        </label>
        <label className="field">
          <span>{owe ? 'À rembourser avant le (facultatif)' : 'Prévu pour le (facultatif)'}</span>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        {ledger.rooms.length > 1 && (
          <div className="field">
            <span>Room concernée</span>
            <Chips
              label="Room"
              value={roomId}
              onChange={setRoomId}
              options={ledger.rooms.map((r) => ({ value: r.id, label: r.name }))}
            />
          </div>
        )}
        <label className="field">
          <span>Note (facultatif)</span>
          <textarea
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ce qui a été convenu, un rappel…"
          />
        </label>
        {!editing && ledger.places.length > 0 && (
          <>
            <label className="check-line">
              <input type="checkbox" checked={moved} onChange={(e) => setMoved(e.target.checked)} />
              <span>
                {owe
                  ? 'L’argent vient d’arriver sur un de mes lieux (nouvel emprunt)'
                  : 'L’argent vient de sortir d’un de mes lieux (je viens de prêter)'}
              </span>
            </label>
            {moved ? (
              <Chips
                label="Lieu"
                value={placeId}
                onChange={setPlaceId}
                options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
              />
            ) : (
              <small className="muted">
                {owe
                  ? 'Pour une dette ancienne, laisse décoché : tes soldes ne changent pas.'
                  : 'Pour un prêt ancien, laisse décoché : tes soldes ne changent pas.'}
              </small>
            )}
          </>
        )}
        <button type="submit" className="primary full big" disabled={busy || !valid}>
          {editing ? 'Enregistrer' : owe ? 'Ajouter la dette' : 'Ajouter la créance'}
        </button>
      </form>

      {editing && state && (
        <section className="card stack-sm">
          <span className="label">{owe ? 'Remboursements' : 'Ce qui est rentré'}</span>
          <strong>
            {money(state.paid)} sur {money(editing.amount)} · reste {money(state.left)}
          </strong>
          {repayments.length === 0 && <small className="muted">Rien pour l’instant.</small>}
          {repayments.map((m) => {
            const entries = ledger.entriesOf.get(m.id) || [];
            const value = entries.reduce((n, e) => n + e.amount, 0);
            const place = entries[0]?.place_id ? ledger.placeById.get(entries[0].place_id)?.place.name : null;
            return (
              <button type="button" key={m.id} className="due-row" onClick={() => go({ name: 'complete', id: m.id })}>
                <span className="grow">
                  {relativeDay(m.occurred_at)}
                  {place ? ` · ${place}` : ''}
                </span>
                <b>
                  {value > 0 ? '+' : '−'}
                  {money(Math.abs(value))}
                </b>
              </button>
            );
          })}
        </section>
      )}

      {editing && (
        <button type="button" className="outline" onClick={toggleSettled} disabled={busy}>
          <CheckCircle2 size={16} aria-hidden="true" />{' '}
          {editing.settled_at ? 'Remettre en cours' : 'Marquer comme soldée'}
        </button>
      )}

      {editing &&
        (!confirmDelete ? (
          <button type="button" className="ghost danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            <Trash2 size={16} aria-hidden="true" /> Supprimer {kindWord}
          </button>
        ) : (
          <div className="note-card danger-card stack-sm" role="alert">
            <strong>Supprimer « {editing.name} » ?</strong>
            <span>Les remboursements déjà notés restent dans tes opérations.</span>
            <div className="two">
              <button type="button" className="outline small" onClick={() => setConfirmDelete(false)}>
                Annuler
              </button>
              <button type="button" className="primary small danger-btn" onClick={remove} disabled={busy}>
                Supprimer
              </button>
            </div>
          </div>
        ))}
    </div>
  );
}
