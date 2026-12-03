import { useState } from 'react';
import {
  FREE_ROOMS,
  KINDS,
  PERSO,
  PLACE_COLORS,
  ROOM_COLORS,
  catsFor,
  defaultRoom,
  roomName,
  isOut,
  money,
  short,
  needsPerson,
  parseAmount,
  personTotals,
  placeBalance,
  today,
  type Due,
  type Goal,
  type UserKind,
  type RoomFilter,
  type State,
} from './lib';
import type { Actions } from './store';
import { AmountDisplay, AmountInput, Chips, Field, Keypad, ProNote, Sheet } from './ui';

type Done = (msg: string) => void;

const PersonPicker = ({
  s,
  value,
  onChange,
  newName,
  onNewName,
}: {
  s: State;
  value: string;
  onChange: (id: string) => void;
  newName: string;
  onNewName: (v: string) => void;
}) => (
  <Field label="Avec qui ?">
    {s.people.length > 0 && (
      <Chips
        label="Personne"
        value={value}
        onChange={(v) => {
          onChange(v);
          onNewName('');
        }}
        options={[...s.people.map((p) => ({ id: p.id, label: p.name })), { id: 'new', label: '+ Nouvelle personne' }]}
      />
    )}
    {(value === 'new' || s.people.length === 0) && (
      <input
        className="input"
        value={newName}
        onChange={(e) => onNewName(e.target.value)}
        placeholder="Prénom ou surnom"
        aria-label="Prénom de la nouvelle personne"
      />
    )}
  </Field>
);

/** Choix de la room (seulement quand il y en a plusieurs). */
const RoomPicker = ({
  s,
  value,
  onChange,
  label = 'Pour quelle room ?',
}: {
  s: State;
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) =>
  s.rooms.length > 1 ? (
    <Field label={label}>
      <Chips
        scroll
        label="Room"
        value={value}
        onChange={onChange}
        options={s.rooms.map((r) => ({ id: r.id, label: r.name }))}
      />
    </Field>
  ) : null;

/** Catégories en pastilles, avec « + Nouvelle » pour créer la sienne. */
const CategoryPicker = ({
  s,
  actions,
  kind,
  value,
  onChange,
}: {
  s: State;
  actions: Actions;
  kind: 'depense' | 'entree';
  value: string;
  onChange: (v: string) => void;
}) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const add = () => {
    const n = name.trim().replace(/^./, (c) => c.toUpperCase());
    if (!n) return;
    actions.addCategory(kind, n);
    onChange(n);
    setName('');
    setAdding(false);
  };
  return (
    <Field label="Catégorie">
      <Chips
        label="Catégorie"
        value={value}
        onChange={(v) => (v === '__new' ? setAdding(true) : onChange(v))}
        options={[...catsFor(s, kind).map((c) => ({ id: c, label: c })), { id: '__new', label: '+ Nouvelle' }]}
      />
      {adding && (
        <div className="row gap inline-add">
          <input
            className="input"
            autoFocus
            aria-label="Nom de la nouvelle catégorie"
            placeholder={kind === 'depense' ? 'Ex. Coiffure, Tontine' : 'Ex. Commissions'}
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button type="button" className="btn btn-sm" disabled={!name.trim()} onClick={add}>
            Ajouter
          </button>
        </div>
      )}
    </Field>
  );
};

/** Date limite facultative pour rendre / recevoir l'argent d'une dette. */
const DebtDueField = ({ owe, value, onChange }: { owe: boolean; value: string; onChange: (v: string) => void }) => (
  <Field
    label={owe ? 'À rendre avant le (facultatif)' : 'On doit me rendre avant le (facultatif)'}
    hint="La date apparaîtra dans tes échéances pour ne pas l'oublier."
  >
    <input
      className="input"
      type="date"
      aria-label={owe ? 'À rendre avant le' : 'On doit me rendre avant le'}
      min={today()}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </Field>
);

export const AddOpSheet = ({
  s,
  actions,
  initialKind = 'depense',
  initialPerson = '',
  room,
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  initialKind?: UserKind;
  initialPerson?: string;
  room: RoomFilter;
  onClose: () => void;
  onDone: Done;
}) => {
  const [roomId, setRoomId] = useState(() => defaultRoom(s, room));
  const lastPlace = s.ops.find((o) => s.places.some((p) => p.id === o.placeId))?.placeId ?? s.places[0]?.id ?? '';
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<UserKind>(initialKind);
  const [category, setCategory] = useState('');
  const [placeId, setPlaceId] = useState(lastPlace);
  const [personId, setPersonId] = useState(initialPerson);
  const [newName, setNewName] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [more, setMore] = useState(false);

  const n = parseAmount(amount);
  const withPerson = needsPerson(kind);
  const personOk = !withPerson || (personId && personId !== 'new') || newName.trim();
  const ok = n > 0 && placeId && personOk;
  const catKind = kind === 'depense' || kind === 'entree' ? kind : null;
  const help = KINDS.find((k) => k.id === kind)?.help;
  const newDebt = kind === 'emprunte' || kind === 'prete';
  const multiRoom = s.rooms.length > 1;

  const submit = () => {
    if (!ok) return;
    let pid: string | undefined;
    let personName = '';
    if (withPerson) {
      if (newName.trim() && (personId === 'new' || !personId || s.people.length === 0)) {
        personName = newName.trim();
        pid = actions.addPerson({ name: personName, startOwe: 0, startOwed: 0 });
      } else {
        pid = personId;
        personName = s.people.find((p) => p.id === personId)?.name ?? '';
      }
    }
    actions.addOp({
      kind,
      amount: n,
      placeId,
      roomId,
      category: catKind ? category || 'Autre' : undefined,
      personId: pid,
      note: note.trim() || undefined,
      date,
    });
    if (newDebt && dueDate && pid) {
      actions.addDue({
        direction: kind === 'emprunte' ? 'payer' : 'recevoir',
        label: kind === 'emprunte' ? `Rendre à ${personName}` : `${personName} me rend`,
        amount: n,
        date: dueDate,
        monthly: false,
        personId: pid,
      });
    }
    const place = s.places.find((p) => p.id === placeId)?.name ?? '';
    onDone(`C'est noté : ${money(n)}, ${place}${multiRoom ? ` · ${roomName(s, roomId)}` : ''}.`);
  };

  return (
    <Sheet
      title="Noter une opération"
      onClose={onClose}
      footer={
        <>
          <Keypad value={amount} onChange={setAmount} />
          <button type="button" className="btn btn-cta" disabled={!ok} onClick={submit}>
            Enregistrer
          </button>
        </>
      }
    >
      <AmountDisplay label="Montant" value={amount} />
      <Field label="C'est…">
        <Chips
          scroll
          label="Type d'opération"
          value={kind}
          onChange={setKind}
          options={KINDS.map((k) => ({ id: k.id, label: k.label }))}
        />
        {help && <span className="field-hint">{help}</span>}
      </Field>
      {catKind && <CategoryPicker s={s} actions={actions} kind={catKind} value={category} onChange={setCategory} />}
      {withPerson && (
        <PersonPicker s={s} value={personId} onChange={setPersonId} newName={newName} onNewName={setNewName} />
      )}
      {newDebt && <DebtDueField owe={kind === 'emprunte'} value={dueDate} onChange={setDueDate} />}
      <Field label={isOut(kind) ? "D'où part l'argent ?" : 'Où arrive l’argent ?'}>
        <Chips
          scroll
          label="Lieu"
          value={placeId}
          onChange={setPlaceId}
          options={s.places.map((p) => ({ id: p.id, label: p.name }))}
        />
      </Field>
      <RoomPicker s={s} value={roomId} onChange={setRoomId} />
      {more ? (
        <div className="row gap">
          <Field label="Date">
            <input
              className="input"
              aria-label="Date"
              type="date"
              value={date}
              max={today()}
              onChange={(e) => setDate(e.target.value || today())}
            />
          </Field>
          <Field label="Note">
            <input
              className="input"
              aria-label="Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. marché"
            />
          </Field>
        </div>
      ) : (
        <button type="button" className="link-btn left" onClick={() => setMore(true)}>
          + Date ou note (c'est aujourd'hui par défaut)
        </button>
      )}
    </Sheet>
  );
};

export const AddDebtSheet = ({
  s,
  actions,
  initialDir = 'owe',
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  initialDir?: 'owe' | 'owed';
  onClose: () => void;
  onDone: Done;
}) => {
  const [dir, setDir] = useState<'owe' | 'owed'>(initialDir);
  const [personId, setPersonId] = useState('');
  const [newName, setNewName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');
  const n = parseAmount(amount);
  const ok = n > 0 && ((personId && personId !== 'new') || newName.trim());

  const submit = () => {
    if (!ok) return;
    const existing = personId && personId !== 'new' ? s.people.find((p) => p.id === personId) : undefined;
    let pid: string;
    if (existing) {
      pid = existing.id;
      actions.updatePerson(
        existing.id,
        dir === 'owe' ? { startOwe: existing.startOwe + n } : { startOwed: existing.startOwed + n },
      );
    } else {
      pid = actions.addPerson({
        name: newName.trim(),
        startOwe: dir === 'owe' ? n : 0,
        startOwed: dir === 'owed' ? n : 0,
        note: note.trim() || undefined,
      });
    }
    if (dueDate) {
      const who = existing?.name ?? newName.trim();
      actions.addDue({
        direction: dir === 'owe' ? 'payer' : 'recevoir',
        label: dir === 'owe' ? `Rendre à ${who}` : `${who} me rend`,
        amount: n,
        date: dueDate,
        monthly: false,
        personId: pid,
      });
    }
    onDone(dir === 'owe' ? `Dette ajoutée : ${money(n)}.` : `Créance ajoutée : ${money(n)}.`);
  };

  return (
    <Sheet title={dir === 'owe' ? 'Une dette qui existe déjà' : 'Une créance qui existe déjà'} onClose={onClose}>
      <p className="muted small">
        Pour une dette ou un prêt d'avant FinApp. Aucun argent ne bouge. Pour un nouveau prêt, utilise plutôt le + et «
        J'emprunte » ou « Je prête ».
      </p>
      <Chips
        label="Sens"
        value={dir}
        onChange={setDir}
        options={[
          { id: 'owe', label: 'Je dois (dette)' },
          { id: 'owed', label: 'On me doit (créance)' },
        ]}
      />
      <PersonPicker s={s} value={personId} onChange={setPersonId} newName={newName} onNewName={setNewName} />
      <Field label="Combien reste-t-il ?">
        <AmountInput label="Montant restant" value={amount} onChange={setAmount} />
      </Field>
      <Field label="Pour quoi ? (facultatif)">
        <input
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-label="Pour quoi"
          placeholder="Ex. avance sur loyer"
        />
      </Field>
      <DebtDueField owe={dir === 'owe'} value={dueDate} onChange={setDueDate} />
      <button type="button" className="btn" disabled={!ok} onClick={submit}>
        Ajouter
      </button>
    </Sheet>
  );
};

export const AddDueSheet = ({
  s,
  actions,
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  onClose: () => void;
  onDone: Done;
}) => {
  const [direction, setDirection] = useState<Due['direction']>('payer');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [monthly, setMonthly] = useState(true);
  const [personId, setPersonId] = useState('');
  const [category, setCategory] = useState('');
  const n = parseAmount(amount);
  const ok = n > 0 && label.trim() && date;

  return (
    <Sheet title="Nouvelle échéance" onClose={onClose}>
      <Chips
        label="Sens"
        value={direction}
        onChange={setDirection}
        options={[
          { id: 'payer', label: 'À payer' },
          { id: 'recevoir', label: 'À recevoir' },
        ]}
      />
      <Field label="Quoi ?">
        <input
          className="input"
          aria-label="Quoi"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={direction === 'payer' ? 'Ex. Loyer, électricité, tontine' : 'Ex. Salaire, Moussa me rembourse'}
        />
      </Field>
      <div className="row gap">
        <Field label="Montant">
          <AmountInput label="Montant" value={amount} onChange={setAmount} />
        </Field>
        <Field label="Date">
          <input
            className="input"
            aria-label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
      <Chips
        label="Répétition"
        value={monthly ? 'm' : 'o'}
        onChange={(v) => setMonthly(v === 'm')}
        options={[
          { id: 'm', label: 'Chaque mois' },
          { id: 'o', label: 'Une seule fois' },
        ]}
      />
      {s.people.length > 0 && (
        <Field
          label="Lié à une dette ? (facultatif)"
          hint={
            direction === 'payer'
              ? 'Le paiement fera baisser ce que tu dois à cette personne.'
              : 'La somme reçue fera baisser ce que cette personne te doit.'
          }
        >
          <Chips
            label="Personne"
            value={personId}
            onChange={(v) => setPersonId(v === personId ? '' : v)}
            options={s.people.map((p) => ({ id: p.id, label: p.name }))}
          />
        </Field>
      )}
      {!personId && direction === 'payer' && (
        <Field label="Catégorie">
          <Chips
            label="Catégorie"
            value={category}
            onChange={setCategory}
            options={catsFor(s, 'depense').map((c) => ({ id: c, label: c }))}
          />
        </Field>
      )}
      <button
        type="button"
        className="btn"
        disabled={!ok}
        onClick={() => {
          actions.addDue({
            direction,
            label: label.trim(),
            amount: n,
            date,
            monthly,
            personId: personId || undefined,
            category: personId ? undefined : direction === 'payer' ? category || 'Factures' : 'Autre',
          });
          onDone('Échéance ajoutée. Elle apparaîtra sur ton accueil.');
        }}
      >
        Ajouter
      </button>
    </Sheet>
  );
};

export const SettleDueSheet = ({
  s,
  due,
  actions,
  onClose,
  onDone,
  room,
}: {
  s: State;
  due: Due;
  actions: Actions;
  onClose: () => void;
  onDone: Done;
  room: RoomFilter;
}) => {
  const [placeId, setPlaceId] = useState(s.places[0]?.id ?? '');
  const [roomId, setRoomId] = useState(() => defaultRoom(s, room));
  const [amount, setAmount] = useState(short(due.amount));
  const n = parseAmount(amount);
  const pay = due.direction === 'payer';
  return (
    <Sheet title={pay ? "C'est payé" : "C'est reçu"} onClose={onClose}>
      <p className="lead">{due.label}</p>
      <Field label="Montant">
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
      </Field>
      <Field label={pay ? 'Payé avec' : 'Reçu sur'}>
        <Chips
          label="Lieu"
          value={placeId}
          onChange={setPlaceId}
          options={s.places.map((p) => ({ id: p.id, label: p.name }))}
        />
      </Field>
      <RoomPicker s={s} value={roomId} onChange={setRoomId} />
      {due.monthly && <p className="muted small">L'échéance passe au mois prochain.</p>}
      <button
        type="button"
        className="btn"
        disabled={!n || !placeId}
        onClick={() => {
          actions.settleDue(due.id, placeId, n, roomId);
          onDone(pay ? `${due.label} : payé.` : `${due.label} : reçu.`);
        }}
      >
        Confirmer
      </button>
    </Sheet>
  );
};

export const VerifySheet = ({
  s,
  placeId,
  actions,
  onClose,
  onDone,
  room,
}: {
  s: State;
  placeId: string;
  actions: Actions;
  onClose: () => void;
  onDone: Done;
  room: RoomFilter;
}) => {
  const [roomId, setRoomId] = useState(() => defaultRoom(s, room));
  const place = s.places.find((p) => p.id === placeId);
  const [amount, setAmount] = useState('');
  const n = parseAmount(amount);
  const calc = placeBalance(s, placeId);
  const diff = amount ? n - calc : 0;
  if (!place) return null;
  return (
    <Sheet title={`Vérifier ${place.name}`} onClose={onClose}>
      <p className="muted small">
        Ouvre ton appli {place.name} ou compte tes espèces, puis tape le solde exact. FinApp calcule {money(calc)}.
      </p>
      <AmountInput big autoFocus label="Solde réel" value={amount} onChange={setAmount} />
      {amount !== '' && (
        <p className={diff === 0 ? 'note ok' : 'note warn'}>
          {diff === 0
            ? 'Parfait, tout correspond.'
            : diff < 0
              ? `Il manque ${money(-diff)} : sûrement une dépense oubliée. Ce n'est pas grave, FinApp remet ton solde à niveau.`
              : `Il y a ${money(diff)} de plus que prévu : sûrement une entrée oubliée. FinApp remet ton solde à niveau.`}
        </p>
      )}
      {amount !== '' && diff !== 0 && (
        <RoomPicker s={s} value={roomId} onChange={setRoomId} label="L'écart concerne quelle room ?" />
      )}
      <button
        type="button"
        className="btn"
        disabled={amount === ''}
        onClick={() => {
          actions.verifyPlace(placeId, n, roomId);
          onDone(`${place.name} vérifié : ${money(n)}.`);
        }}
      >
        Valider ce solde
      </button>
    </Sheet>
  );
};

export const AddPlaceSheet = ({
  s,
  actions,
  room,
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  room?: string;
  onClose: () => void;
  onDone: Done;
}) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [color, setColor] = useState(PLACE_COLORS[0]);
  const [roomId, setRoomId] = useState(() => defaultRoom(s, room ?? 'all'));
  return (
    <Sheet title="Nouveau lieu" onClose={onClose}>
      <Field label="Nom">
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Nom du lieu"
          placeholder="Ex. MTN MoMo, Coffre, Tontine"
        />
      </Field>
      <Field label="Combien il y a dedans aujourd'hui ?">
        <AmountInput label="Solde" value={amount} onChange={setAmount} />
      </Field>
      {s.rooms.length > 1 && (
        <Field
          label="Cet argent appartient à quelle room ?"
          hint="Le lieu reste partagé : chaque opération dira ensuite à quelle room elle appartient."
        >
          <Chips
            label="Room"
            value={roomId}
            onChange={setRoomId}
            options={s.rooms.map((r) => ({ id: r.id, label: r.name }))}
          />
        </Field>
      )}
      <div className="swatches" role="group" aria-label="Couleur">
        {PLACE_COLORS.map((c) => (
          <button
            type="button"
            key={c}
            className={c === color ? 'swatch on' : 'swatch'}
            style={{ background: c }}
            aria-label={`Couleur ${c}`}
            aria-pressed={c === color}
            onClick={() => setColor(c)}
          />
        ))}
      </div>
      <button
        type="button"
        className="btn"
        disabled={!name.trim()}
        onClick={() => {
          actions.addPlace({
            name: name.trim(),
            color,
            startRoom: roomId,
            start: parseAmount(amount),
            checkedAt: today(),
          });
          onDone(`${name.trim()} ajouté.`);
        }}
      >
        Ajouter
      </button>
    </Sheet>
  );
};

export const GoalSheet = ({
  goal,
  actions,
  onClose,
  onDone,
}: {
  goal?: Goal;
  actions: Actions;
  onClose: () => void;
  onDone: (msg: string, goalId: string) => void;
}) => {
  const [type, setType] = useState<Goal['type']>(goal?.type ?? 'epargne');
  const [label, setLabel] = useState(goal?.type === 'epargne' ? goal.label : '');
  const [target, setTarget] = useState(goal?.target ? short(goal.target) : '');
  const [weekly, setWeekly] = useState(goal?.weekly ? short(goal.weekly) : '');
  const ok = type !== 'epargne' || (parseAmount(target) > 0 && label.trim());
  return (
    <Sheet title={goal ? "Modifier l'objectif" : 'Nouvel objectif'} onClose={onClose}>
      <Chips
        label="Objectif"
        value={type}
        onChange={setType}
        options={[
          { id: 'epargne', label: 'Mettre de côté pour un projet' },
          { id: 'dettes', label: 'Sortir de mes dettes' },
          { id: 'clarte', label: 'Y voir clair' },
        ]}
      />
      {type === 'epargne' && (
        <>
          <Field label="Pour quoi ?">
            <input
              className="input"
              aria-label="Pour quoi"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex. Une moto, fonds pour les coups durs"
            />
          </Field>
          <Field label="Combien en tout ?">
            <AmountInput label="Montant à atteindre" value={target} onChange={setTarget} />
          </Field>
        </>
      )}
      {type !== 'clarte' && (
        <Field label="Combien par semaine ?" hint="FinApp calcule quand tu auras fini.">
          <AmountInput label="Montant par semaine" value={weekly} onChange={setWeekly} />
        </Field>
      )}
      {type === 'clarte' && (
        <p className="muted small">
          Le but : noter quelque chose chaque jour pendant une semaine. FinApp compte tes jours.
        </p>
      )}
      <button
        type="button"
        className="btn"
        disabled={!ok}
        onClick={() => {
          const id = actions.saveGoal({
            id: goal?.id,
            type,
            label: type === 'dettes' ? 'Sortir de mes dettes' : type === 'epargne' ? label.trim() : 'Y voir clair',
            target: type === 'epargne' ? parseAmount(target) : 0,
            weekly: type === 'clarte' ? 0 : parseAmount(weekly),
            saved: goal?.type === type ? goal.saved : [],
            doneAt: goal?.doneAt,
          });
          onDone(goal ? 'Objectif modifié.' : 'Objectif ajouté.', id);
        }}
      >
        Enregistrer
      </button>
    </Sheet>
  );
};

export const SavedSheet = ({
  goalId,
  actions,
  onClose,
  onDone,
}: {
  goalId: string;
  actions: Actions;
  onClose: () => void;
  onDone: Done;
}) => {
  const [amount, setAmount] = useState('');
  const n = parseAmount(amount);
  return (
    <Sheet title="J'ai mis de côté" onClose={onClose}>
      <p className="muted small">
        L'argent reste dans ton lieu (par exemple ton compte épargne). FinApp compte juste ta progression.
      </p>
      <AmountInput big autoFocus label="Montant mis de côté" value={amount} onChange={setAmount} />
      <button
        type="button"
        className="btn"
        disabled={!n}
        onClick={() => {
          actions.addSaved(goalId, n);
          onDone(`Bravo : ${money(n)} de plus pour ton objectif.`);
        }}
      >
        Enregistrer
      </button>
    </Sheet>
  );
};

export const RoomSheet = ({
  s,
  actions,
  roomId,
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  roomId?: string;
  onClose: () => void;
  onDone: (msg: string, roomId?: string) => void;
}) => {
  const room = s.rooms.find((r) => r.id === roomId);
  const first = s.rooms[0];
  const [name, setName] = useState(room?.name ?? '');
  const [shares, setShares] = useState<Record<string, string>>({});
  const atLimit = !room && s.rooms.length >= FREE_ROOMS;
  if (atLimit) {
    return (
      <Sheet title="Nouvelle room" onClose={onClose}>
        <p className="lead">
          La version gratuite compte {first.name} et {FREE_ROOMS - 1} room en plus. Tu l'as déjà.
        </p>
        <ProNote>Plus de rooms et une vue d'ensemble par groupe avec FinApp Pro, bientôt disponible.</ProNote>
        <button type="button" className="btn" onClick={onClose}>
          Compris
        </button>
      </Sheet>
    );
  }
  const tooMuch = s.places.some((p) => parseAmount(shares[p.id] ?? '') > Math.max(0, placeBalance(s, p.id, first.id)));
  return (
    <Sheet title={room ? `Room ${room.name}` : 'Nouvelle room'} onClose={onClose}>
      <p className="muted small">
        Une room sépare l'argent d'une activité de ton argent perso : ta boutique, ton commerce, ton taxi… Tes lieux
        restent les mêmes : ton Wave peut contenir à la fois de l'argent perso et de l'argent de la boutique.
      </p>
      <Field label="Nom">
        <input
          className="input"
          aria-label="Nom de la room"
          value={name}
          maxLength={20}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Boutique, Business, Taxi"
        />
      </Field>
      {!room && s.places.length > 0 && (
        <Field
          label={`Combien de chaque lieu appartient déjà à ${name.trim() || 'cette room'} ?`}
          hint={`Laisse vide si rien. Cet argent passe de ${first.name} à la nouvelle room ; le solde de tes lieux ne change pas.`}
        >
          <div className="share-list">
            {s.places.map((p) => (
              <div className="row between" key={p.id}>
                <span className="place-name">
                  <span className="dot sm" style={{ ['--c' as string]: p.color }}>
                    {p.name.charAt(0)}
                  </span>
                  <span>
                    {p.name}
                    <span className="muted small block">
                      {first.name} : {money(placeBalance(s, p.id, first.id))}
                    </span>
                  </span>
                </span>
                <AmountInput
                  label={`Part de ${p.name}`}
                  value={shares[p.id] ?? ''}
                  onChange={(v) => setShares((x) => ({ ...x, [p.id]: v }))}
                />
              </div>
            ))}
          </div>
          {tooMuch && <span className="field-hint warn-ink">C'est plus que ce que {first.name} a dans ce lieu.</span>}
        </Field>
      )}
      <button
        type="button"
        className="btn"
        disabled={!name.trim() || tooMuch}
        onClick={() => {
          if (room) {
            actions.renameRoom(room.id, name.trim());
            onDone('Room renommée.', room.id);
          } else {
            const id = actions.addRoom({ name: name.trim(), color: ROOM_COLORS[s.rooms.length % ROOM_COLORS.length] });
            s.places.forEach((p) => {
              const n = parseAmount(shares[p.id] ?? '');
              if (n > 0) actions.transfer(p.id, first.id, id, n, `Départ de ${name.trim()}`);
            });
            onDone(`Room ${name.trim()} créée.`, id);
          }
        }}
      >
        {room ? 'Enregistrer' : 'Créer la room'}
      </button>
      {room && room.id !== PERSO && first.id !== room.id && (
        <button
          type="button"
          className="link-btn danger"
          onClick={() => {
            if (
              window.confirm(
                `Supprimer la room ${room.name} ? Son argent et ses opérations reviennent à ${first.name}.`,
              )
            ) {
              actions.deleteRoom(room.id);
              onDone('Room supprimée.');
            }
          }}
        >
          Supprimer cette room
        </button>
      )}
    </Sheet>
  );
};

/** Passer de l'argent d'une room à une autre (ex. la boutique te verse ton salaire). */
export const TransferSheet = ({
  s,
  actions,
  room,
  onClose,
  onDone,
}: {
  s: State;
  actions: Actions;
  room: RoomFilter;
  onClose: () => void;
  onDone: Done;
}) => {
  const start = defaultRoom(s, room);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(s.rooms.find((r) => r.id !== start)?.id ?? '');
  const [placeId, setPlaceId] = useState(s.places[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const n = parseAmount(amount);
  const available = placeId && from ? placeBalance(s, placeId, from) : 0;
  const ok = n > 0 && placeId && from && to && from !== to;
  return (
    <Sheet title="Passer de l'argent d'une room à l'autre" onClose={onClose}>
      <p className="muted small">
        L'argent ne quitte pas le lieu : il change seulement de room. Par exemple, la boutique te verse ton salaire.
      </p>
      <Field label="De">
        <Chips
          label="Room de départ"
          value={from}
          onChange={setFrom}
          options={s.rooms.map((r) => ({ id: r.id, label: r.name }))}
        />
      </Field>
      <Field label="Vers">
        <Chips
          label="Room d'arrivée"
          value={to}
          onChange={setTo}
          options={s.rooms.filter((r) => r.id !== from).map((r) => ({ id: r.id, label: r.name }))}
        />
      </Field>
      <Field label="Dans quel lieu ?" hint={placeId ? `${roomName(s, from)} y a ${money(available)}.` : undefined}>
        <Chips
          scroll
          label="Lieu"
          value={placeId}
          onChange={setPlaceId}
          options={s.places.map((p) => ({ id: p.id, label: p.name }))}
        />
      </Field>
      <Field label="Combien ?">
        <AmountInput label="Montant" value={amount} onChange={setAmount} />
      </Field>
      <Field label="Pour quoi ? (facultatif)">
        <input
          className="input"
          aria-label="Pour quoi"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex. mon salaire de décembre"
        />
      </Field>
      <button
        type="button"
        className="btn"
        disabled={!ok}
        onClick={() => {
          actions.transfer(placeId, from, to, n, note.trim() || undefined);
          onDone(`${money(n)} passés de ${roomName(s, from)} à ${roomName(s, to)}.`);
        }}
      >
        Valider
      </button>
    </Sheet>
  );
};

/** Petit résumé « ce que je dois / ce qu'on me doit » d'une personne. */
export const personLine = (s: State, personId: string) => {
  const t = personTotals(s, personId);
  if (t.owe > 0 && t.owed > 0) return `Je dois ${money(t.owe)} · on me doit ${money(t.owed)}`;
  if (t.owe > 0) return `Je dois ${money(t.owe)}`;
  if (t.owed > 0) return `Me doit ${money(t.owed)}`;
  return 'Rien en cours';
};
