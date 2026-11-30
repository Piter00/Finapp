'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { expenseCategories, incomeCategories } from '@/lib/constants';
import { openDebts } from '@/lib/debts';
import { frequencyLabels, localDay } from '@/lib/schedules';
import type { Frequency, Schedule } from '@/lib/types';
import { AmountInput, Chips, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

/** Nouvelle échéance ou modification : nom, montant, sortie ou entrée, fréquence, date, room et lieu. */
export function ScheduleEdit({
  app,
  data,
  ledger,
  back,
  replace,
  run,
  editId,
  roomId: forRoom,
}: ViewProps & { editId?: string; roomId?: string }) {
  const editing = editId ? data.schedules.find((s) => s.id === editId) : undefined;
  const [direction, setDirection] = useState<Schedule['direction']>(editing?.direction || 'out');
  const [name, setName] = useState(editing?.name || '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [estimated, setEstimated] = useState(editing?.amount_estimated || false);
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency || 'monthly');
  const [due, setDue] = useState(editing?.next_due || localDay());
  const [endsOn, setEndsOn] = useState(editing?.ends_on || '');
  const [category, setCategory] = useState<string | null>(editing?.category || null);
  const [roomId, setRoomId] = useState<string | null>(
    editing ? editing.room_id : forRoom || ledger.personal?.id || null,
  );
  const [placeId, setPlaceId] = useState<string | null>(editing?.place_id || null);
  const [debtId, setDebtId] = useState<string | null>(editing?.debt_id || null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const categories = direction === 'out' ? expenseCategories : incomeCategories;
  // Dettes (à payer) ou créances (à recevoir) que cette échéance peut rembourser.
  const debts = openDebts(data, direction === 'out' ? 'owe' : 'owed');
  const linked = editing?.debt_id ? data.debts.find((d) => d.id === editing.debt_id) : undefined;
  const debtOptions = linked && !debts.includes(linked) ? [...debts, linked] : debts;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !Number(amount) || !due) return;
    setBusy(true);
    const fields = {
      direction,
      name: name.trim().slice(0, 80),
      amount: Number(amount),
      amount_estimated: estimated,
      category,
      room_id: roomId,
      place_id: placeId,
      frequency,
      // Le jour du mois sert de repère : « le 31 » reste « le 31 » (ou le dernier jour du mois).
      anchor_day: frequency === 'monthly' || frequency === 'yearly' ? Number(due.slice(8, 10)) : null,
      next_due: due,
      ends_on: frequency === 'once' ? null : endsOn || null,
      debt_id: debtId,
    };
    const ok = editing
      ? await run(() => app.updateRow('schedules', editing.id, fields), 'Échéance enregistrée')
      : await run(
          () => app.insertRow<Omit<Schedule, 'id'>>('schedules', { ...fields, archived_at: null }),
          'Échéance ajoutée',
        );
    setBusy(false);
    if (ok) back();
  };

  const remove = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(() => app.deleteRow('schedules', editing.id), 'Échéance supprimée');
    setBusy(false);
    if (ok) back();
  };

  return (
    <div className="stack">
      <form className="stack" onSubmit={save}>
        <ScreenHeader title={editing ? 'Modifier l’échéance' : 'Nouvelle échéance'} onBack={back} />
        <Segmented
          label="Sens"
          value={direction}
          onChange={(d) => {
            setDirection(d);
            setCategory(null);
            setDebtId(null);
          }}
          options={[
            { value: 'out', label: 'À payer' },
            { value: 'in', label: 'À recevoir' },
          ]}
        />
        {!editing && (
          <p className="note-card small">
            {direction === 'in'
              ? 'Quelqu’un te doit de l’argent ? Ce n’est pas une échéance mais une créance.'
              : 'Tu dois de l’argent à quelqu’un ? Note-le plutôt comme une dette.'}{' '}
            Avec une date, elle apparaîtra ici toute seule.{' '}
            <button
              type="button"
              className="link inline"
              onClick={() => replace({ name: 'debt', direction: direction === 'in' ? 'owed' : 'owe' })}
            >
              {direction === 'in' ? 'Noter une créance' : 'Noter une dette'}
            </button>
          </p>
        )}
        <label className="field">
          <span>Nom</span>
          <input
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={direction === 'out' ? 'Loyer, Canal+, électricité, remboursement…' : 'Salaire, loyer perçu…'}
          />
        </label>
        {debtOptions.length > 0 && (
          <div className="field">
            <span>
              {direction === 'out' ? 'Rembourse une dette (facultatif)' : 'Remboursement d’une créance (facultatif)'}
            </span>
            <Chips
              label="Dette"
              value={debtId}
              onChange={(id) => {
                setDebtId(id);
                const d = data.debts.find((x) => x.id === id);
                if (d && !name.trim()) setName(`Remboursement ${d.name}`.slice(0, 80));
              }}
              allowNone
              options={debtOptions.map((d) => ({ value: d.id, label: d.name }))}
            />
            {debtId && <small className="muted">Quand tu diras « C’est payé », le reste de la dette baissera.</small>}
          </div>
        )}
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
        <label className="check-line">
          <input type="checkbox" checked={estimated} onChange={(e) => setEstimated(e.target.checked)} />
          <span>Le montant varie (environ)</span>
        </label>
        <div className="field">
          <span>Fréquence</span>
          <Chips
            label="Fréquence"
            value={frequency}
            onChange={(f) => f && setFrequency(f)}
            options={(Object.keys(frequencyLabels) as Frequency[]).map((f) => ({
              value: f,
              label: frequencyLabels[f],
            }))}
          />
        </div>
        <label className="field">
          <span>{frequency === 'once' ? 'Date' : 'Prochaine date'}</span>
          <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        {frequency !== 'once' && (
          <label className="field">
            <span>Jusqu’au (facultatif)</span>
            <input type="date" value={endsOn} min={due} onChange={(e) => setEndsOn(e.target.value)} />
          </label>
        )}
        <div className="field">
          <span>Catégorie (facultatif)</span>
          <Chips
            label="Catégorie"
            value={category}
            onChange={setCategory}
            allowNone
            options={categories.map((c) => ({ value: c, label: c }))}
          />
        </div>
        {ledger.rooms.length > 1 && (
          <div className="field">
            <span>Room</span>
            <Chips
              label="Room"
              value={roomId}
              onChange={setRoomId}
              options={ledger.rooms.map((r) => ({ value: r.id, label: r.name }))}
            />
          </div>
        )}
        {ledger.places.length > 0 && (
          <div className="field">
            <span>{direction === 'out' ? 'Payé avec (facultatif)' : 'Reçu sur (facultatif)'}</span>
            <Chips
              label="Lieu"
              value={placeId}
              onChange={setPlaceId}
              allowNone
              options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
            />
          </div>
        )}
        <button type="submit" className="primary full big" disabled={busy || !name.trim() || !Number(amount) || !due}>
          {editing ? 'Enregistrer' : 'Ajouter l’échéance'}
        </button>
      </form>
      {editing &&
        (!confirmDelete ? (
          <button type="button" className="ghost danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            <Trash2 size={16} aria-hidden="true" /> Supprimer cette échéance
          </button>
        ) : (
          <div className="note-card danger-card stack-sm" role="alert">
            <strong>Supprimer « {editing.name} » ?</strong>
            <span>Les opérations déjà notées restent.</span>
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
