'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { expenseCategories, incomeCategories, motives } from '@/lib/constants';
import { hour, money, relativeDay, today } from '@/lib/format';
import { operation, type FundingAnswer } from '@/lib/movements';
import { missingFields, movementAmount } from '@/lib/treasury';
import type { Movement } from '@/lib/types';
import { AmountInput, Chips, ScreenHeader, Segmented } from '../ui';
import { kindLabels, movementTitle } from './MovementList';
import type { ViewProps } from './types';

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Compléter une opération : lieu, room, argent utilisé, catégorie, motif, personne, note, date. */
export function Complete({ app, data, ledger, back, run, id }: ViewProps & { id: string }) {
  const m = ledger.movement.get(id);
  if (!m) return <p className="empty">Cette opération n’existe plus.</p>;
  if (m.kind !== 'expense' && m.kind !== 'income') return <Summary {...{ app, data, ledger, back, run, m }} />;
  return <CompleteForm {...{ app, data, ledger, back, run, m }} />;
}

type Inner = Pick<ViewProps, 'app' | 'data' | 'ledger' | 'back' | 'run'> & { m: Movement };

/** Mouvements liés (transfert et ses frais, prêt et dépense…). */
const siblings = (data: Inner['data'], m: Movement) =>
  m.group_id ? data.movements.filter((x) => x.group_id === m.group_id && x.id !== m.id) : [];

function CompleteForm({ app, data, ledger, back, run, m }: Inner) {
  const entries = ledger.entriesOf.get(m.id) || [];
  const link = siblings(data, m).find((x) => x.kind === 'room_loan' || x.kind === 'room_payment');
  const linkFrom = link ? (ledger.entriesOf.get(link.id) || []).find((e) => e.amount < 0)?.room_id || null : null;
  const isFee = siblings(data, m).some((x) => x.kind === 'place_transfer');

  const [kind, setKind] = useState<'expense' | 'income'>(m.kind as 'expense' | 'income');
  const [amount, setAmount] = useState(String(movementAmount(m, entries)));
  const [placeId, setPlaceId] = useState<string | null>(entries[0]?.place_id || null);
  const [roomId, setRoomId] = useState<string | null>(m.for_room_id || entries[0]?.room_id || null);
  const [funding, setFunding] = useState<string | null>(linkFrom || entries[0]?.room_id || null);
  const [answer, setAnswer] = useState<FundingAnswer | null>(
    link ? (link.kind === 'room_loan' ? 'loan' : 'payment') : m.clarify_answer === 'later' ? 'later' : null,
  );
  const [category, setCategory] = useState<string | null>(m.category);
  const [motive, setMotive] = useState<string | null>(m.motive);
  const [person, setPerson] = useState(data.people.find((p) => p.id === m.person_id)?.first_name || '');
  const [note, setNote] = useState(m.note);
  const original = new Date(m.occurred_at).toLocaleDateString('en-CA');
  const [date, setDate] = useState(original);
  const [busy, setBusy] = useState(false);

  const expense = kind === 'expense';
  const differs = expense && !!roomId && !!funding && roomId !== funding;
  const name = (rid: string | null) => (rid && ledger.roomById.get(rid)?.name) || '';
  const draftEntries = [
    { place_id: placeId, room_id: differs && answer !== 'loan' && answer !== 'payment' ? funding : roomId },
  ];
  const missing = missingFields(
    { ...m, kind, category, clarify_answer: differs && (!answer || answer === 'later') ? 'later' : null },
    draftEntries,
  );
  const rooms = ledger.rooms.map((r) => ({ value: r.id, label: r.name }));
  const categories = (expense ? expenseCategories : incomeCategories).map((c) => ({ value: c, label: c }));

  const save = async () => {
    const value = Number(amount);
    if (!value) return;
    setBusy(true);
    const ok = await run(async () => {
      let person_id: string | null = null;
      const first = person.trim();
      if (first) {
        const found = data.people.find((p) => p.first_name.toLowerCase() === first.toLowerCase());
        person_id = found
          ? found.id
          : (await app.insertRow('people', { first_name: first.slice(0, 60), nickname: null })).id;
      }
      const occurred_at =
        date === original
          ? m.occurred_at
          : date === today()
            ? new Date().toISOString()
            : new Date(`${date}T12:00:00`).toISOString();
      const base: Movement = {
        ...m,
        kind,
        category,
        motive: expense ? motive : null,
        person_id,
        note: note.trim(),
        occurred_at,
        source: m.source === 'quick' ? 'quick' : m.source,
      };
      const items = operation({
        base,
        amount: value,
        placeId,
        roomId,
        fundingRoomId: expense ? funding : null,
        answer: differs ? answer || 'later' : null,
      });
      await app.saveMovements(items, link ? [link.id] : []);
    }, 'Opération enregistrée');
    setBusy(false);
    if (ok) back();
  };

  const remove = async () => {
    if (!confirm(isFee ? 'Supprimer ces frais ?' : 'Supprimer cette opération ?')) return;
    const ok = await run(() => app.saveMovements([], [m.id, ...(link ? [link.id] : [])]), 'Opération supprimée');
    if (ok) back();
  };

  return (
    <div className="stack">
      <ScreenHeader
        title={kindLabels[kind]}
        subtitle={`${capital(relativeDay(m.occurred_at))}, ${hour(m.occurred_at)}`}
        onBack={back}
        action={
          <span className={missing.length ? 'badge amber' : 'badge green'}>
            {missing.length ? 'À compléter' : 'Complète'}
          </span>
        }
      />
      <section className="card stack-sm">
        {!isFee && !m.unidentified && (
          <Segmented
            label="Type"
            value={kind}
            onChange={(k) => {
              setKind(k);
              setCategory(null);
            }}
            options={[
              { value: 'expense', label: 'Sortie' },
              { value: 'income', label: 'Entrée' },
            ]}
          />
        )}
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
        {m.amount_estimated && <small className="muted">Montant estimé.</small>}
      </section>

      <section className="card stack-sm">
        <h2>Lieu</h2>
        <Chips
          label="Lieu"
          value={placeId}
          onChange={setPlaceId}
          options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
        />
        <h2>Pour quelle room</h2>
        <Chips
          label="Room"
          value={roomId}
          onChange={(v) => {
            if (funding === roomId) setFunding(v);
            setRoomId(v);
          }}
          options={rooms}
        />
        {expense && ledger.rooms.length > 1 && (
          <>
            <h2>Avec l’argent de</h2>
            <Chips label="Avec l’argent de" value={funding} onChange={setFunding} options={rooms} />
          </>
        )}
        {differs && (
          <div className="ask stack-sm">
            <p>
              Une dépense de <strong>{name(roomId)}</strong> payée avec l’argent de <strong>{name(funding)}</strong>.
              C’est quoi pour toi ?
            </p>
            {(
              [
                [
                  'loan',
                  `Un prêt de ${name(funding)}`,
                  `${name(roomId)} doit ${money(Number(amount) || 0)} à ${name(funding)}. Il apparaîtra dans les dettes.`,
                ],
                ['payment', 'Une rémunération', `Dépense pour ${name(funding)}, revenu pour ${name(roomId)}.`],
                ['later', 'Je verrai plus tard', 'Elle reste dans « à compléter ».'],
              ] as const
            ).map(([value, label, effect]) => (
              <button
                key={value}
                type="button"
                className={answer === value ? 'option on' : 'option'}
                aria-pressed={answer === value}
                onClick={() => setAnswer(value)}
              >
                <strong>{label}</strong>
                <span>{effect}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card stack-sm">
        <h2>Catégorie {m.unidentified && <small className="muted">(facultatif)</small>}</h2>
        <Chips label="Catégorie" value={category} onChange={setCategory} options={categories} allowNone />
        {expense && (
          <>
            <h2>
              Pourquoi cet achat <small className="muted">(facultatif)</small>
            </h2>
            <Chips
              label="Motif d’achat"
              value={motive}
              onChange={setMotive}
              options={motives.map((v) => ({ value: v, label: capital(v) }))}
              allowNone
            />
          </>
        )}
      </section>

      <section className="card stack-sm">
        <label className="field">
          <span>
            Personne <small className="muted">(facultatif, prénom seulement)</small>
          </span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={60} placeholder="Koffi" />
        </label>
        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Déjeuner client" />
        </label>
        <label className="field">
          <span>Date</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || original)} />
        </label>
      </section>

      <button className="primary full big" onClick={save} disabled={busy || !Number(amount)}>
        {busy ? 'Un instant…' : 'Enregistrer'}
      </button>
      <button className="ghost full danger" onClick={remove} disabled={busy}>
        <Trash2 size={16} aria-hidden="true" /> Supprimer
      </button>
    </div>
  );
}

/** Transferts, mouvements entre rooms et soldes de départ : résumé et suppression. */
function Summary({ app, data, ledger, back, run, m }: Inner) {
  const group = [m, ...siblings(data, m)];
  const remove = async () => {
    if (!confirm('Supprimer cette opération et ce qui lui est lié ?')) return;
    const ok = await run(
      () =>
        app.saveMovements(
          [],
          group.map((x) => x.id),
        ),
      'Opération supprimée',
    );
    if (ok) back();
  };
  return (
    <div className="stack">
      <ScreenHeader
        title={kindLabels[m.kind]}
        subtitle={`${capital(relativeDay(m.occurred_at))}, ${hour(m.occurred_at)}`}
        onBack={back}
      />
      {group.map((x) => (
        <section key={x.id} className="card stack-xs">
          <strong>{movementTitle(ledger, x)}</strong>
          <ul className="plain">
            {(ledger.entriesOf.get(x.id) || []).map((e) => (
              <li key={e.id}>
                {(e.place_id && ledger.placeById.get(e.place_id)?.place.name) || 'Sans lieu'} ·{' '}
                {(e.room_id && ledger.roomById.get(e.room_id)?.name) || 'sans room'} : <b>{money(e.amount)}</b>
              </li>
            ))}
          </ul>
          {x.note && <small className="muted">{x.note}</small>}
        </section>
      ))}
      <button className="ghost full danger" onClick={remove}>
        <Trash2 size={16} aria-hidden="true" /> Supprimer
      </button>
    </div>
  );
}
