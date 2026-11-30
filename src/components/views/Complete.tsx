'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { expenseCategories, incomeCategories, motives } from '@/lib/constants';
import { hour, money, relativeDay, today } from '@/lib/format';
import { operation, type FundingAnswer } from '@/lib/movements';
import { tiedCheckUpdate } from '@/lib/corrections';
import { missingFields, movementAmount } from '@/lib/treasury';
import type { Movement } from '@/lib/types';
import { actionOf, actionStarts, debtActions } from '@/lib/debts';
import { choiceReady, DebtNature, saveDebtOperation, type DebtChoice } from '../DebtNature';
import { AmountInput, Chips, ScreenHeader, Segmented } from '../ui';
import { kindLabels, movementTitle } from './MovementList';
import type { ViewProps } from './types';

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Compléter une opération : lieu, room, argent utilisé, catégorie, motif, personne, note, date. */
export function Complete({ app, data, ledger, go, back, run, id }: ViewProps & { id: string }) {
  const m = ledger.movement.get(id);
  if (!m) return <p className="empty">Cette opération n’existe plus.</p>;
  if (m.kind !== 'expense' && m.kind !== 'income' && m.kind !== 'debt')
    return <Summary key={m.id} {...{ app, data, ledger, go, back, run, m }} />;
  return <CompleteForm key={m.id} {...{ app, data, ledger, go, back, run, m }} />;
}

type Inner = Pick<ViewProps, 'app' | 'data' | 'ledger' | 'go' | 'back' | 'run'> & { m: Movement };

/** Mouvements liés (transfert et ses frais, prêt et dépense…). */
const siblings = (data: Inner['data'], m: Movement) =>
  m.group_id ? data.movements.filter((x) => x.group_id === m.group_id && x.id !== m.id) : [];

function CompleteForm({ app, data, ledger, back, run, m }: Inner) {
  const entries = ledger.entriesOf.get(m.id) || [];
  const link = siblings(data, m).find((x) => x.kind === 'room_loan' || x.kind === 'room_payment');
  const linkFrom = link ? (ledger.entriesOf.get(link.id) || []).find((e) => e.amount < 0)?.room_id || null : null;
  const isFee = siblings(data, m).some((x) => x.kind === 'place_transfer');

  const signed = entries.reduce((n, e) => n + e.amount, 0);
  // Opération liée à une dette : on retrouve « C'est… » à partir du sens de la dette et de l'argent.
  const linkedDebt = m.kind === 'debt' ? data.debts.find((d) => d.id === m.debt_id) : undefined;
  const initialNature = linkedDebt ? actionOf(linkedDebt.direction, signed > 0) : 'plain';
  const [kind, setKind] = useState<'expense' | 'income'>(
    m.kind === 'debt' ? (signed > 0 ? 'income' : 'expense') : (m.kind as 'expense' | 'income'),
  );
  const [choice, setChoice] = useState<DebtChoice>({ nature: initialNature, debtId: linkedDebt?.id || null, who: '' });
  const oldAmount = movementAmount(m, entries);
  const [amount, setAmount] = useState(String(oldAmount));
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

  const debtOp = choice.nature !== 'plain';
  const locked =
    linkedDebt && choice.nature !== 'plain' && choice.nature === initialNature && actionStarts(choice.nature)
      ? linkedDebt
      : undefined;
  const expense = kind === 'expense';
  const differs = !debtOp && expense && !!roomId && !!funding && roomId !== funding;
  const name = (rid: string | null) => (rid && ledger.roomById.get(rid)?.name) || '';
  const draftEntries = [
    { place_id: placeId, room_id: differs && answer !== 'loan' && answer !== 'payment' ? funding : roomId },
  ];
  const missing = debtOp
    ? missingFields({ ...m, kind: 'debt', clarify_answer: null }, draftEntries)
    : missingFields(
        { ...m, kind, category, clarify_answer: differs && (!answer || answer === 'later') ? 'later' : null },
        draftEntries,
      );
  const ready = !!Number(amount) && (!debtOp || (choiceReady(choice) && !!placeId));
  const rooms = ledger.rooms.map((r) => ({ value: r.id, label: r.name }));
  const categories = (expense ? expenseCategories : incomeCategories).map((c) => ({ value: c, label: c }));

  const save = async () => {
    const value = Number(amount);
    if (!value || !ready) return;
    setBusy(true);
    const ok = await run(async () => {
      if (debtOp) {
        const occurred_at = pickedDate(date, original, m.occurred_at);
        await saveDebtOperation(app, data, {
          choice,
          amount: value,
          placeId,
          roomId,
          base: { ...m, note: note.trim(), occurred_at },
          oldAmount,
          locked,
          remove: link ? [link.id] : [],
        });
        return;
      }
      let person_id: string | null = null;
      const first = person.trim();
      if (first) {
        const found = data.people.find((p) => p.first_name.toLowerCase() === first.toLowerCase());
        person_id = found
          ? found.id
          : (await app.insertRow('people', { first_name: first.slice(0, 60), nickname: null })).id;
      }
      const occurred_at = pickedDate(date, original, m.occurred_at);
      const base: Movement = {
        ...m,
        kind,
        debt_id: null,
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
        title={debtOp ? debtActions[kind].find((a) => a.value === choice.nature)!.label : kindLabels[kind]}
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
              setChoice({ nature: 'plain', debtId: null, who: '' });
            }}
            options={[
              { value: 'expense', label: 'Sortie' },
              { value: 'income', label: 'Entrée' },
            ]}
          />
        )}
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
        {m.amount_estimated && <small className="muted">Montant estimé.</small>}
        {!isFee && !m.unidentified && !link && (
          <DebtNature data={data} kind={kind} choice={choice} onChange={setChoice} locked={locked} />
        )}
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
        {!debtOp && expense && ledger.rooms.length > 1 && (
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
                type="button"
                key={value}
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

      {!debtOp && (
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
      )}

      <section className="card stack-sm">
        {!debtOp && (
          <label className="field">
            <span>
              Personne <small className="muted">(facultatif, prénom seulement)</small>
            </span>
            <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={60} placeholder="Koffi" />
          </label>
        )}
        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Déjeuner client" />
        </label>
        <label className="field">
          <span>Date</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || original)} />
        </label>
      </section>

      <button type="button" className="primary full big" onClick={save} disabled={busy || !ready}>
        {busy ? 'Un instant…' : 'Enregistrer'}
      </button>
      <button type="button" className="ghost full danger" onClick={remove} disabled={busy}>
        <Trash2 size={16} aria-hidden="true" /> Supprimer
      </button>
    </div>
  );
}

/** Date choisie dans le champ : garde l'heure d'origine si le jour ne change pas. */
const pickedDate = (date: string, original: string, occurredAt: string) =>
  date === original
    ? occurredAt
    : date === today()
      ? new Date().toISOString()
      : new Date(`${date}T12:00:00`).toISOString();

/**
 * Transferts, mouvements entre rooms et soldes de départ : montant, date, sens, note, ou suppression.
 * Un prêt ou une rémunération créé avec une dépense se corrige depuis cette dépense.
 */
function Summary({ app, data, ledger, go, back, run, m }: Inner) {
  const group = [m, ...siblings(data, m)];
  const entries = ledger.entriesOf.get(m.id) || [];
  const out = entries.find((e) => e.amount < 0);
  const into = entries.find((e) => e.amount > 0);
  const parent =
    m.kind === 'room_loan' || m.kind === 'room_payment'
      ? siblings(data, m).find((x) => x.kind === 'expense' || x.kind === 'income')
      : undefined;
  const betweenRooms = m.kind === 'room_loan' || m.kind === 'room_repayment' || m.kind === 'room_payment';
  const editable = !parent && (betweenRooms || m.kind === 'place_transfer' || m.kind === 'opening');

  const [amount, setAmount] = useState(String(movementAmount(m, entries)));
  const [from, setFrom] = useState<string | null>(
    (betweenRooms ? out?.room_id : m.kind === 'place_transfer' ? out?.place_id : entries[0]?.room_id) || null,
  );
  const [to, setTo] = useState<string | null>((betweenRooms ? into?.room_id : into?.place_id) || null);
  const [note, setNote] = useState(m.note);
  const original = new Date(m.occurred_at).toLocaleDateString('en-CA');
  const [date, setDate] = useState(original);
  const [busy, setBusy] = useState(false);
  const value = Number(amount) || 0;
  const rooms = ledger.rooms.map((r) => ({ value: r.id, label: r.name }));
  const places = ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }));
  const ready = value > 0 && !!from && (m.kind === 'opening' || (!!to && to !== from));

  const save = async () => {
    if (!ready || !from) return;
    setBusy(true);
    const base = { ...m, note: note.trim(), occurred_at: pickedDate(date, original, m.occurred_at) };
    const placeId = entries[0]?.place_id || null;
    const roomId = entries[0]?.room_id || null;
    const sign = (entries[0]?.amount || 0) < 0 ? -1 : 1;
    const newEntries =
      m.kind === 'opening'
        ? [{ place_id: placeId, room_id: from, amount: sign * value }]
        : betweenRooms
          ? [
              { place_id: out?.place_id ?? placeId, room_id: from, amount: -value },
              { place_id: into?.place_id ?? placeId, room_id: to, amount: value },
            ]
          : [
              { place_id: from, room_id: out?.room_id ?? roomId, amount: -value },
              { place_id: to, room_id: into?.room_id ?? roomId, amount: value },
            ];
    // Un solde de départ attaché à un contrôle (création du lieu, première vérification) le fait suivre :
    // sinon corriger le solde de départ ferait apparaître un faux écart.
    const check = m.kind === 'opening' ? tiedCheckUpdate(ledger, m, entries[0]?.amount || 0, sign * value) : null;
    const ok = await run(
      () =>
        app.applyCorrection({
          items: [{ ...base, entries: newEntries }],
          remove: [],
          checks: check ? [check] : [],
          deleteCheck: null,
        }),
      'Opération enregistrée',
    );
    setBusy(false);
    if (ok) back();
  };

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
      {editable ? (
        <>
          <section className="card stack-sm">
            <AmountInput label="Montant" value={amount} onChange={setAmount} />
            {m.kind === 'opening' ? (
              <>
                <h2>Room</h2>
                <Chips label="Room" value={from} onChange={setFrom} options={rooms} />
              </>
            ) : (
              <>
                <h2>De</h2>
                <Chips label="De" value={from} onChange={setFrom} options={betweenRooms ? rooms : places} />
                <h2>Vers</h2>
                <Chips
                  label="Vers"
                  value={to}
                  onChange={setTo}
                  options={(betweenRooms ? rooms : places).filter((o) => o.value !== from)}
                />
              </>
            )}
          </section>
          <section className="card stack-sm">
            <label className="field">
              <span>{m.kind === 'room_loan' ? 'Motif du prêt' : 'Note'}</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                placeholder={m.kind === 'room_loan' ? 'Investissement pour le projet boutique' : ''}
              />
            </label>
            <label className="field">
              <span>Date</span>
              <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || original)} />
            </label>
          </section>
          {group.length > 1 && (
            <p className="muted small">
              Les frais liés à ce transfert se corrigent à part, dans la liste des opérations.
            </p>
          )}
          <button type="button" className="primary full big" onClick={save} disabled={busy || !ready}>
            {busy ? 'Un instant…' : 'Enregistrer'}
          </button>
        </>
      ) : (
        <>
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
          {parent && (
            <button type="button" className="primary full big" onClick={() => go({ name: 'complete', id: parent.id })}>
              Modifier la dépense liée
            </button>
          )}
        </>
      )}
      <button type="button" className="ghost full danger" onClick={remove} disabled={busy}>
        <Trash2 size={16} aria-hidden="true" /> Supprimer
      </button>
    </div>
  );
}
