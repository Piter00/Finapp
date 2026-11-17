'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import { placeTransfer, roomTransfer, type RoomTransferKind } from '@/lib/movements';
import { feeFor, feeRuleFor, richestRoom, splitDebited } from '@/lib/treasury';
import { AmountInput, Chips, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

type Props = ViewProps & {
  mode: 'places' | 'rooms';
  from?: string;
  roomId?: string;
  to?: string;
  kind?: RoomTransferKind;
  amount?: number;
};

/** Déplacer de l'argent : entre deux lieux (avec les frais) ou entre deux rooms. */
export function Transfer(props: Props) {
  const [mode, setMode] = useState(props.mode);
  return (
    <div className="stack">
      <ScreenHeader title="Déplacer de l’argent" onBack={props.back} />
      <Segmented
        label="Type de déplacement"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'places', label: 'Entre mes lieux' },
          { value: 'rooms', label: 'Entre mes rooms' },
        ]}
      />
      {mode === 'places' ? <BetweenPlaces {...props} /> : <BetweenRooms {...props} />}
    </div>
  );
}

const pctValues = [0.5, 1, 1.5, 2];
const fixedValues = [100, 250, 500, 1000];
const pct = (v: number) => `${String(v).replace('.', ',')} %`;

function BetweenPlaces({ app, data, ledger, back, run, from: initialFrom, roomId: initialRoom }: Props) {
  const places = ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }));
  const [from, setFrom] = useState<string | null>(initialFrom || ledger.places[0]?.place.id || null);
  const [to, setTo] = useState<string | null>(
    ledger.places.find((p) => p.place.id !== (initialFrom || ledger.places[0]?.place.id))?.place.id || null,
  );
  const [roomId, setRoomId] = useState<string | null>(initialRoom || richestRoom(ledger, from));
  const [input, setInput] = useState<'sent' | 'debited'>('sent');
  const [amount, setAmount] = useState('');
  const rule = feeRuleFor(data.feeRules, from, to);
  const [answer, setAnswer] = useState<'yes' | 'no' | 'unknown' | null>(rule ? 'yes' : null);
  const [unit, setUnit] = useState<'percent' | 'fixed'>(rule?.mode === 'fixed' ? 'fixed' : 'percent');
  const [value, setValue] = useState(rule && rule.mode !== 'brackets' ? Number(rule.value) : 1);
  const [remember, setRemember] = useState(!rule);
  const [busy, setBusy] = useState(false);

  /** Changer de trajet recharge la règle retenue pour ce trajet. */
  const route = (f: string | null, t: string | null) => {
    setFrom(f);
    setTo(t);
    if (!initialRoom) setRoomId(richestRoom(ledger, f));
    const r = feeRuleFor(data.feeRules, f, t);
    setAnswer(r ? 'yes' : null);
    if (r && r.mode !== 'brackets') {
      setUnit(r.mode);
      setValue(Number(r.value));
    }
    setRemember(!r);
  };

  const typed = Number(amount) || 0;
  const withFees = answer === 'yes';
  const { sent, fee } = !withFees
    ? { sent: typed, fee: 0 }
    : input === 'sent'
      ? { sent: typed, fee: feeFor(typed, unit, value) }
      : splitDebited(typed, unit, value);
  const fromState = from ? ledger.placeById.get(from) : null;
  const toState = to ? ledger.placeById.get(to) : null;
  const name = (id: string | null) => (id && ledger.placeById.get(id)?.place.name) || '';
  const ready = from && to && from !== to && sent > 0 && answer;

  const save = async () => {
    if (!ready) return;
    setBusy(true);
    const ok = await run(async () => {
      await app.saveMovements(placeTransfer({ from, to, roomId, sent, fee, feesAnswer: answer }));
      if (withFees && remember) {
        const exact = data.feeRules.find((r) => r.place_id === from && r.to_place_id === to && r.operation === 'send');
        const fields = { mode: unit, value, confirmed: true };
        if (exact) await app.updateRow('place_fee_rules', exact.id, fields);
        else
          await app.insertRow('place_fee_rules', {
            place_id: from,
            to_place_id: to,
            operation: 'send',
            min_fee: null,
            max_fee: null,
            ...fields,
          });
      }
    }, 'Transfert noté');
    setBusy(false);
    if (ok) back();
  };

  if (ledger.places.length < 2) return <p className="empty">Ajoute au moins deux lieux pour transférer de l’argent.</p>;

  return (
    <>
      <section className="card stack-sm">
        <h2>De</h2>
        <Chips label="De" value={from} onChange={(v) => route(v, to === v ? null : to)} options={places} />
        <h2>Vers</h2>
        <Chips
          label="Vers"
          value={to}
          onChange={(v) => route(from, v)}
          options={places.filter((p) => p.value !== from)}
        />
      </section>

      <section className="card stack-sm">
        <Segmented
          label="Montant saisi"
          value={input}
          onChange={setInput}
          options={[
            { value: 'sent', label: 'Montant envoyé' },
            { value: 'debited', label: 'Total débité (SMS)' },
          ]}
        />
        <AmountInput
          label={input === 'sent' ? 'Montant envoyé' : 'Total débité, frais compris'}
          value={amount}
          onChange={setAmount}
        />
        {ledger.rooms.length > 1 && (
          <>
            <h2>L’argent de</h2>
            <Chips
              label="L’argent de"
              value={roomId}
              onChange={setRoomId}
              options={ledger.rooms.map((r) => ({ value: r.id, label: r.name }))}
            />
          </>
        )}
      </section>

      <section className="card stack-sm">
        <h2>Il y a eu des frais ?</h2>
        <Chips
          label="Frais"
          value={answer}
          onChange={setAnswer}
          options={[
            { value: 'yes', label: 'Oui' },
            { value: 'no', label: 'Non' },
            { value: 'unknown', label: 'Je ne sais pas' },
          ]}
        />
        {withFees && (
          <>
            <Segmented
              label="Frais en"
              value={unit}
              onChange={(u) => {
                setUnit(u);
                setValue(u === 'percent' ? 1 : 500);
              }}
              options={[
                { value: 'percent', label: 'En %' },
                { value: 'fixed', label: 'En F' },
              ]}
            />
            <div className="chips">
              {(unit === 'percent' ? pctValues : fixedValues).map((v) => (
                <button type="button" key={v} className={v === value ? 'chip on' : 'chip'} onClick={() => setValue(v)}>
                  {unit === 'percent' ? pct(v) : money(v)}
                </button>
              ))}
              <label className="chip input">
                <span className="sr-only">Autre valeur</span>
                <input
                  inputMode="decimal"
                  value={String(value).replace('.', ',')}
                  onChange={(e) =>
                    setValue(Math.max(0, Number(e.target.value.replace(',', '.').replace(/[^\d.]/g, '')) || 0))
                  }
                />
                {unit === 'percent' ? '%' : 'F'}
              </label>
            </div>
            <p className="calc">
              {unit === 'percent'
                ? `${pct(value)} de ${money(sent)} = ${money(fee)} de frais`
                : `${money(fee)} de frais`}
              {input === 'debited' && typed > 0 && ` · envoyé ${money(sent)}`}
            </p>
            <label className="check-line">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Retenir pour mes prochains transferts {name(from)} → {name(to)}
            </label>
          </>
        )}
        {answer === 'unknown' && (
          <p className="muted small">
            Rien n’est inventé. Si le solde de {name(from)} montre un écart, on te proposera ces frais.
          </p>
        )}
      </section>

      {from && to && sent > 0 && (
        <p className="note-card">
          Après : {name(from)} {fromState?.balance !== null && fromState ? money(fromState.balance - sent - fee) : '?'},{' '}
          {name(to)} {toState?.balance !== null && toState ? money(toState.balance + sent) : '?'}.{' '}
          {fee ? `Le total de tes lieux baisse de ${money(fee)} de frais.` : 'Le total de tes lieux ne change pas.'}
        </p>
      )}
      <button type="button" className="primary full big" onClick={save} disabled={busy || !ready}>
        {!answer ? 'Réponds à la question des frais' : `Transférer ${money(sent)}`}
      </button>
    </>
  );
}

const roomKinds: { value: RoomTransferKind; label: string }[] = [
  { value: 'room_payment', label: 'Une rémunération' },
  { value: 'room_repayment', label: 'Un remboursement' },
  { value: 'room_loan', label: 'Un prêt' },
];

function BetweenRooms(props: Props) {
  const { app, ledger, back, run } = props;
  const rooms = ledger.rooms.map((r) => ({ value: r.id, label: r.name }));
  const firstFrom = props.roomId || ledger.rooms.find((r) => r.kind === 'activity')?.id || ledger.rooms[0]?.id || null;
  const [from, setFrom] = useState<string | null>(firstFrom);
  const [to, setTo] = useState<string | null>(
    (props.to && props.to !== firstFrom ? props.to : null) || ledger.rooms.find((r) => r.id !== firstFrom)?.id || null,
  );
  const [amount, setAmount] = useState(props.amount ? String(props.amount) : '');
  const [kind, setKind] = useState<RoomTransferKind>(props.kind || 'room_payment');
  const [note, setNote] = useState('');
  const bestPlace = (roomId: string | null) =>
    [...ledger.places].sort((a, b) => (b.shares.get(roomId || '') || 0) - (a.shares.get(roomId || '') || 0))[0]?.place
      .id || null;
  const [placeId, setPlaceId] = useState<string | null>(bestPlace(firstFrom));
  const [busy, setBusy] = useState(false);
  const value = Number(amount) || 0;
  const name = (id: string | null) => (id && ledger.roomById.get(id)?.name) || '…';
  const placeName = (placeId && ledger.placeById.get(placeId)?.place.name) || 'sans lieu';

  const notes: Record<RoomTransferKind, string> = {
    room_payment: `Une seule saisie, deux écritures : dépense « rémunération » de ${money(value)} pour ${name(from)}, revenu de ${money(value)} pour ${name(to)}.`,
    room_repayment: `${name(from)} rembourse ${name(to)} : sa dette baisse de ${money(value)}. Ce n’est ni une dépense ni un revenu.`,
    room_loan: `${name(from)} prête ${money(value)} à ${name(to)} : ${name(to)} lui doit cette somme, elle apparaîtra dans les dettes.`,
  };

  const save = async () => {
    if (!from || !to || from === to || !value) return;
    setBusy(true);
    const ok = await run(
      () => app.saveMovements(roomTransfer({ kind, from, to, placeId, amount: value, note: note.trim() })),
      'Noté',
    );
    setBusy(false);
    if (ok) back();
  };

  if (ledger.rooms.length < 2) return <p className="empty">Crée une deuxième room pour y déplacer de l’argent.</p>;

  return (
    <>
      <section className="card stack-sm">
        <h2>De</h2>
        <Chips
          label="De"
          value={from}
          onChange={(v) => {
            setFrom(v);
            setPlaceId(bestPlace(v));
            if (to === v) setTo(null);
          }}
          options={rooms}
        />
        <h2>Vers</h2>
        <Chips label="Vers" value={to} onChange={setTo} options={rooms.filter((r) => r.value !== from)} />
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
      </section>
      <section className="card stack-sm">
        <h2>C’est</h2>
        <Chips label="Nature" value={kind} onChange={(v) => v && setKind(v)} options={roomKinds} />
        <h2>Lieu</h2>
        <Chips
          label="Lieu"
          value={placeId}
          onChange={setPlaceId}
          options={ledger.places.map((p) => ({ value: p.place.id, label: p.place.name }))}
          allowNone
        />
        <p className="muted small">L’argent reste sur {placeName} : seule sa room change.</p>
        <label className="field">
          <span>
            {kind === 'room_loan' ? 'Motif du prêt' : 'Note'} <small className="muted">(facultatif)</small>
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder={
              kind === 'room_loan'
                ? 'Investissement pour le projet boutique'
                : kind === 'room_repayment'
                  ? 'Premier remboursement'
                  : 'Salaire de novembre'
            }
          />
        </label>
      </section>
      {value > 0 && from && to && <p className="note-card">{notes[kind]}</p>}
      <button
        type="button"
        className="primary full big"
        onClick={save}
        disabled={busy || !from || !to || from === to || !value}
      >
        Enregistrer
      </button>
    </>
  );
}
