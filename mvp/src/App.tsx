import { useEffect, useState } from 'react';
import { LESSONS } from './lessons';
import {
  FREE_GOALS,
  activeDays,
  addDays,
  dayLabel,
  dayNum,
  debtTotals,
  duesToPayThisMonth,
  goalProgress,
  inPeriod,
  kindLabel,
  longDate,
  money,
  monthEnd,
  monthKey,
  monthShort,
  monthSpending,
  monthStart,
  periodSummary,
  personDues,
  personTotals,
  placeBalance,
  placesIn,
  roomName,
  planEnd,
  shiftMonth,
  signed,
  sortedDues,
  short,
  sortedGoals,
  today,
  totalBalance,
  type Due,
  type Flow,
  type Goal,
  type UserKind,
  type Op,
  type RoomFilter,
  type State,
} from './lib';
import { Onboarding } from './Onboarding';
import {
  AddDebtSheet,
  AddDueSheet,
  AddOpSheet,
  AddPlaceSheet,
  GoalSheet,
  RoomSheet,
  TransferSheet,
  SavedSheet,
  SettleDueSheet,
  VerifySheet,
  personLine,
} from './sheets';
import { useStore, type Actions } from './store';
import { Tour } from './Tour';
import { Avatar, Bar, Chips, Icon, PageHead, ProNote, Ring } from './ui';

type Tab = 'home' | 'tx' | 'debts' | 'dues';
type Page =
  | { type: 'place'; id: string }
  | { type: 'person'; id: string }
  | { type: 'goals' }
  | { type: 'goal'; id: string }
  | { type: 'lessons' }
  | { type: 'lesson'; id: string }
  | { type: 'settings' };
type SheetState =
  | { type: 'op'; kind?: UserKind; personId?: string }
  | { type: 'debt'; dir?: 'owe' | 'owed' }
  | { type: 'transfer' }
  | { type: 'due' }
  | { type: 'settle'; due: Due }
  | { type: 'verify'; placeId: string }
  | { type: 'place' }
  | { type: 'goal'; goal?: Goal }
  | { type: 'saved'; goalId: string }
  | { type: 'room'; roomId?: string };

interface Ctx {
  s: State;
  actions: Actions;
  open: (p: Page) => void;
  sheet: (x: SheetState) => void;
  go: (t: Tab) => void;
  room: RoomFilter;
  setRoom: (r: RoomFilter) => void;
}

const greet = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir';
};

const OpRow = ({
  s,
  o,
  room = 'all',
  onDelete,
  hideDay,
}: {
  s: State;
  o: Op;
  room?: RoomFilter;
  onDelete?: () => void;
  hideDay?: boolean;
}) => {
  const move = o.kind === 'transfert';
  const v = move ? signed(o, room) : signed(o);
  const place = s.places.find((p) => p.id === o.placeId)?.name ?? 'Lieu supprimé';
  const person = o.personId ? s.people.find((p) => p.id === o.personId)?.name : undefined;
  const multi = s.rooms.length > 1;
  const title = move
    ? `${roomName(s, o.roomId)} → ${roomName(s, o.toRoomId)}`
    : o.kind === 'depense' || o.kind === 'entree'
      ? o.note || o.category || kindLabel(o.kind)
      : person
        ? `${kindLabel(o.kind)} · ${person}`
        : kindLabel(o.kind);
  const meta = [
    move
      ? o.note || 'Passage entre rooms'
      : o.kind === 'depense' || o.kind === 'entree'
        ? o.note
          ? o.category
          : undefined
        : o.note,
    place,
    multi && !move && room === 'all' ? roomName(s, o.roomId) : undefined,
    hideDay ? undefined : dayLabel(o.date),
  ]
    .filter(Boolean)
    .join(' · ');
  const neutral = move && v === 0;
  return (
    <li className="op">
      <span className={neutral ? 'op-icon move' : v < 0 ? 'op-icon out' : 'op-icon in'} aria-hidden="true">
        {neutral ? '⇄' : v < 0 ? '−' : '+'}
      </span>
      <div className="op-main">
        <span className="op-title">{title}</span>
        <span className="muted small">{meta}</span>
      </div>
      <span className={neutral ? 'op-amount muted' : v < 0 ? 'op-amount' : 'op-amount in'}>
        {neutral ? '' : v < 0 ? '− ' : '+ '}
        {money(neutral ? o.amount : Math.abs(v))}
      </span>
      {onDelete && (
        <button
          type="button"
          className="icon-btn small"
          aria-label="Supprimer cette opération"
          onClick={() => {
            if (window.confirm('Supprimer cette opération ? Les soldes seront recalculés.')) onDelete();
          }}
        >
          <Icon name="trash" size={16} />
        </button>
      )}
    </li>
  );
};

const goalLine = (s: State, g: Goal) => {
  const prog = goalProgress(s, g);
  const plan = prog ? planEnd(prog.left, g.weekly) : null;
  if (g.doneAt) return `Atteint le ${longDate(g.doneAt).replace(/^\S+ /, '')}. Bravo !`;
  if (g.type === 'clarte')
    return `Tu as noté ${activeDays(s)} jour${activeDays(s) > 1 ? 's' : ''} sur les 7 derniers. Vise chaque jour.`;
  if (prog && prog.total === 0)
    return g.type === 'dettes'
      ? 'Ajoute tes dettes dans l’onglet Prêts pour suivre ta progression.'
      : 'Fixe un montant à atteindre.';
  if (prog && prog.left <= 0) return 'Objectif atteint. Bravo !';
  if (plan) return `${money(g.weekly)} par semaine · fini vers le ${longDate(plan.date).replace(/^\S+ /, '')}`;
  return 'Fixe un montant par semaine pour avoir ton plan.';
};

const goalPct = (s: State, g: Goal) => {
  if (g.doneAt) return 100;
  if (g.type === 'clarte') return Math.round((activeDays(s) / 7) * 100);
  return goalProgress(s, g)?.pct ?? 0;
};

/** Sélecteur de room : « Tout », chaque room, et « + Room ». */
const RoomSwitch = ({ s, room, setRoom, sheet }: Pick<Ctx, 's' | 'room' | 'setRoom' | 'sheet'>) => (
  <div className="room-switch" data-tour="rooms" role="group" aria-label="Rooms">
    {s.rooms.length > 1 && (
      <button
        type="button"
        className={room === 'all' ? 'chip on' : 'chip'}
        aria-pressed={room === 'all'}
        onClick={() => setRoom('all')}
      >
        Tout
      </button>
    )}
    {s.rooms.map((r) => (
      <button
        type="button"
        key={r.id}
        className={room === r.id || (s.rooms.length === 1 && room === 'all') ? 'chip on' : 'chip'}
        aria-pressed={room === r.id}
        onClick={() => setRoom(r.id)}
      >
        <span className="room-dot" style={{ background: r.color }} />
        {r.name}
      </button>
    ))}
    <button type="button" className="chip chip-add" onClick={() => sheet({ type: 'room' })}>
      + Room
    </button>
  </div>
);

const Home = ({ s, open, sheet, go, room, setRoom }: Ctx) => {
  const total = totalBalance(s, room);
  const toPay = duesToPayThisMonth(s);
  const spend = monthSpending(s, monthKey(today()), room);
  const debts = debtTotals(s);
  const next = sortedDues(s)[0];
  const goal = sortedGoals(s)[0];
  const lessonToRead = LESSONS.find((l) => !s.lessonsRead.includes(l.id));
  const places = placesIn(s, room);
  const roomName = room === 'all' ? null : s.rooms.find((r) => r.id === room)?.name;
  const recent = inPeriod(s, '0000-01-01', '9999-12-31', room).slice(0, 5);
  const showDues = room === 'all' || s.rooms.length === 1;
  return (
    <>
      <header className="top">
        <button type="button" className="me" aria-label="Mon profil" onClick={() => open({ type: 'settings' })}>
          <Avatar name={s.name} photo={s.photo} />
          <span>
            <span className="sub">{longDate(today())}</span>
            <span className="h1">
              {greet()} {s.name}
            </span>
          </span>
        </button>
        <button type="button" className="icon-btn" aria-label="Réglages" onClick={() => open({ type: 'settings' })}>
          <Icon name="settings" size={20} />
        </button>
      </header>

      <RoomSwitch s={s} room={room} setRoom={setRoom} sheet={sheet} />

      <section className="hero" data-tour="hero">
        <span className="hero-label">{roomName ? `Argent de la room ${roomName}` : 'Mon argent, tous lieux'}</span>
        <span className="hero-amount">
          {short(total)} <span>F</span>
        </span>
        {showDues && toPay > 0 && (
          <span className="hero-pill">
            Après tes échéances du mois : <b>{money(total - toPay)}</b>
          </span>
        )}
      </section>

      <section className="card" data-tour="places">
        <div className="row between">
          <h2 className="card-title">Où est mon argent</h2>
          <span className="row gap-sm">
            {s.rooms.length > 1 && (
              <button type="button" className="link-btn" onClick={() => sheet({ type: 'transfer' })}>
                ⇄ Entre rooms
              </button>
            )}
            <button type="button" className="link-btn" onClick={() => sheet({ type: 'place' })}>
              + Lieu
            </button>
          </span>
        </div>
        {places.length === 0 && (
          <p className="muted small">
            Rien encore dans cette room. Note une entrée avec le + en choisissant cette room, ou passe-lui de l'argent
            avec « Entre rooms ».
          </p>
        )}
        <ul className="list">
          {places.map((p) => (
            <li key={p.id}>
              <button type="button" className="place-row" onClick={() => open({ type: 'place', id: p.id })}>
                <span className="dot" style={{ ['--c' as string]: p.color }}>
                  {p.name.charAt(0)}
                </span>
                <span className="place-main">
                  <span className="strong">{p.name}</span>
                  {room !== 'all' && s.rooms.length > 1 ? (
                    <span className="muted small">Sur {money(placeBalance(s, p.id))} dans ce lieu</span>
                  ) : (
                    <span className={p.checkedAt ? 'small ok-ink' : 'small warn-ink'}>
                      {p.checkedAt ? `Vérifié ${dayLabel(p.checkedAt)}` : 'Estimé · à vérifier'}
                    </span>
                  )}
                </span>
                <span className="strong">{money(placeBalance(s, p.id, room))}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid2">
        <button type="button" className="card card-btn mini" onClick={() => go('tx')}>
          <span className="muted small">Dépensé ce mois</span>
          <span className="mid">{money(spend.total)}</span>
          <span className="stack" aria-hidden="true">
            {spend.cats.slice(0, 4).map((c, i) => (
              <i key={c.name} className={`s${i}`} style={{ flex: c.amount }} />
            ))}
            {spend.total === 0 && <i className="s4" style={{ flex: 1 }} />}
          </span>
          <span className="muted small">
            {spend.cats[0] ? `Surtout ${spend.cats[0].name.toLowerCase()}` : 'Rien de noté encore'}
          </span>
        </button>
        <button type="button" className="card card-btn mini" onClick={() => go('dues')}>
          <span className="muted small">Prochaine échéance</span>
          {next ? (
            <>
              <span className="mid ellipsis">{next.label}</span>
              <span className="due">
                <span className="due-day">{dayNum(next.date)}</span>
                <span>
                  {dayLabel(next.date)}
                  <br />
                  <b className={next.direction === 'payer' ? '' : 'ok-ink'}>
                    {next.direction === 'payer' ? '' : '+'}
                    {money(next.amount)}
                  </b>
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="mid">Aucune</span>
              <span className="muted small">Loyer, factures, dettes à rendre…</span>
            </>
          )}
        </button>
      </div>

      <button type="button" className="goal-card card-btn" onClick={() => open({ type: 'goals' })}>
        {goal ? (
          <>
            <Ring pct={goalPct(s, goal)} />
            <span className="place-main">
              <span className="strong">{goal.label}</span>
              <span className="small soft">{goalLine(s, goal)}</span>
              {s.goals.length > 1 && (
                <span className="small soft">
                  + {s.goals.length - 1} autre{s.goals.length > 2 ? 's' : ''} objectif{s.goals.length > 2 ? 's' : ''}
                </span>
              )}
            </span>
          </>
        ) : (
          <span className="place-main">
            <span className="strong">Choisis un objectif</span>
            <span className="small soft">Sortir de tes dettes, mettre de côté pour un projet…</span>
          </span>
        )}
        <Icon name="chevron" size={18} />
      </button>

      <section className="card" data-tour="recent">
        <div className="row between">
          <h2 className="card-title">Dernières transactions</h2>
          <button type="button" className="link-btn" onClick={() => go('tx')}>
            Tout voir
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="muted small">Rien de noté pour l'instant. Touche le + en bas pour commencer.</p>
        ) : (
          <ul className="list">
            {recent.map((o) => (
              <OpRow key={o.id} s={s} o={o} room={room} />
            ))}
          </ul>
        )}
      </section>

      <button type="button" className="card card-btn" onClick={() => go('debts')}>
        <span className="card-title">Prêts : mes dettes et créances</span>
        <div className="grid2">
          <div className="tile tile-amber">
            <span className="small">Je dois</span>
            <span className="big">{money(debts.owe)}</span>
          </div>
          <div className="tile tile-green">
            <span className="small">On me doit</span>
            <span className="big">{money(debts.owed)}</span>
          </div>
        </div>
      </button>

      {lessonToRead && (
        <button
          type="button"
          className="card card-amber card-btn"
          onClick={() => open({ type: 'lesson', id: lessonToRead.id })}
        >
          <span className="eyebrow">À lire · {lessonToRead.minutes} min</span>
          <span className="card-title">{lessonToRead.title}</span>
        </button>
      )}
    </>
  );
};

type Period = 'month' | 'last' | 'week' | 'custom';

const Transactions = ({ s, actions, room, setRoom, sheet }: Ctx) => {
  const [flow, setFlow] = useState<Flow>('all');
  const [period, setPeriod] = useState<Period>('month');
  const t = today();
  const [from, setFrom] = useState(monthStart(t));
  const [to, setTo] = useState(t);
  const range: [string, string] =
    period === 'month'
      ? [monthStart(t), t]
      : period === 'last'
        ? [`${shiftMonth(monthKey(t), -1)}-01`, monthEnd(`${shiftMonth(monthKey(t), -1)}-01`)]
        : period === 'week'
          ? [addDays(t, -6), t]
          : from <= to
            ? [from, to]
            : [to, from];
  const all = inPeriod(s, range[0], range[1], room);
  const out = periodSummary(all, 'depense');
  const inc = periodSummary(all, 'entree');
  const list = flow === 'all' ? all : all.filter((o) => o.kind === flow);
  const focus = flow === 'entree' ? inc : out;
  const days: { day: string; ops: Op[] }[] = [];
  list.forEach((o) => {
    const last = days[days.length - 1];
    if (last && last.day === o.date) last.ops.push(o);
    else days.push({ day: o.date, ops: [o] });
  });
  const dayTitle = (iso: string) => {
    const l = dayLabel(iso);
    const full = longDate(iso);
    return /^\d/.test(l) ? full : `${l.charAt(0).toUpperCase()}${l.slice(1)} · ${full.replace(/^\S+ /, '')}`;
  };
  return (
    <>
      <header className="top">
        <div>
          <p className="sub">Tout ce que tu as noté</p>
          <h1>Transactions</h1>
        </div>
      </header>
      {s.rooms.length > 1 && <RoomSwitch s={s} room={room} setRoom={setRoom} sheet={sheet} />}
      <div className="segmented" role="group" aria-label="Type">
        {(
          [
            ['all', 'Tout'],
            ['depense', 'Dépenses'],
            ['entree', 'Entrées'],
          ] as const
        ).map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={flow === id ? 'on' : ''}
            aria-pressed={flow === id}
            onClick={() => setFlow(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <Chips
        label="Période"
        value={period}
        onChange={setPeriod}
        options={[
          { id: 'month', label: 'Ce mois' },
          { id: 'last', label: 'Mois dernier' },
          { id: 'week', label: '7 derniers jours' },
          { id: 'custom', label: 'Choisir les dates' },
        ]}
      />
      {period === 'custom' && (
        <div className="row gap">
          <label className="field">
            <span className="field-label">Du</span>
            <input className="input" type="date" value={from} max={t} onChange={(e) => setFrom(e.target.value || t)} />
          </label>
          <label className="field">
            <span className="field-label">Au</span>
            <input className="input" type="date" value={to} max={t} onChange={(e) => setTo(e.target.value || t)} />
          </label>
        </div>
      )}
      <section className="card">
        <div className="grid3">
          <div>
            <span className="muted small">Entrées</span>
            <p className="mid ok-ink">{money(inc.total)}</p>
          </div>
          <div>
            <span className="muted small">Dépenses</span>
            <p className="mid">{money(out.total)}</p>
          </div>
          <div>
            <span className="muted small">Reste</span>
            <p className={inc.total - out.total < 0 ? 'mid warn-ink' : 'mid'}>{money(inc.total - out.total)}</p>
          </div>
        </div>
        {flow !== 'all' && focus.cats.length > 0 && (
          <div className="cats">
            {focus.cats.map((c) => {
              const pct = focus.total ? Math.round((c.amount / focus.total) * 100) : 0;
              return (
                <div className="cat" key={c.name}>
                  <div className="row between small">
                    <span className="strong">{c.name}</span>
                    <span>
                      <b>{money(c.amount)}</b> <span className="muted">· {pct} %</span>
                    </span>
                  </div>
                  <Bar pct={pct} tone={flow === 'entree' ? 'green' : 'blue'} />
                </div>
              );
            })}
          </div>
        )}
        {flow === 'all' && out.cats[0] && out.total > 0 && (
          <p className="muted small">
            Tes dépenses vont surtout dans <b>{out.cats[0].name.toLowerCase()}</b> (
            {Math.round((out.cats[0].amount / out.total) * 100)} %). Touche « Dépenses » pour le détail.
          </p>
        )}
      </section>
      {days.length === 0 ? (
        <p className="muted small center">Rien sur cette période.</p>
      ) : (
        days.map((d) => (
          <section className="card" key={d.day}>
            <h2 className="day-title">{dayTitle(d.day)}</h2>
            <ul className="list">
              {d.ops.map((o) => (
                <OpRow key={o.id} s={s} o={o} room={room} hideDay onDelete={() => actions.deleteOp(o.id)} />
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
};

const Debts = ({ s, open, sheet }: Ctx) => {
  const [view, setView] = useState<'owe' | 'owed'>('owe');
  const t = debtTotals(s);
  const people = s.people.map((p) => ({ p, t: personTotals(s, p.id), due: personDues(s, p.id)[0] }));
  const owe = people.filter((x) => x.t.owe > 0).sort((a, b) => a.t.owe - b.t.owe);
  const owed = people.filter((x) => x.t.owed > 0).sort((a, b) => b.t.owed - a.t.owed);
  const dueText = (d?: Due) =>
    d ? `${d.date < today() ? 'en retard depuis le' : 'avant le'} ${longDate(d.date).replace(/^\S+ /, '')}` : '';
  return (
    <>
      <header className="top">
        <div>
          <p className="sub">Sans jugement, juste pour y voir clair</p>
          <h1>Prêts</h1>
        </div>
      </header>
      <div className="segmented two" role="group" aria-label="Dettes ou créances">
        <button
          type="button"
          className={view === 'owe' ? 'on' : ''}
          aria-pressed={view === 'owe'}
          onClick={() => setView('owe')}
        >
          Dettes
        </button>
        <button
          type="button"
          className={view === 'owed' ? 'on' : ''}
          aria-pressed={view === 'owed'}
          onClick={() => setView('owed')}
        >
          Créances
        </button>
      </div>
      <div className="grid2">
        <button
          type="button"
          className={view === 'owe' ? 'tile tile-amber tile-on' : 'tile tile-amber'}
          onClick={() => setView('owe')}
        >
          <span className="small">Je dois</span>
          <span className="big">{money(t.owe)}</span>
        </button>
        <button
          type="button"
          className={view === 'owed' ? 'tile tile-green tile-on' : 'tile tile-green'}
          onClick={() => setView('owed')}
        >
          <span className="small">On me doit</span>
          <span className="big">{money(t.owed)}</span>
        </button>
      </div>
      {view === 'owe' ? (
        <>
          <div className="row gap">
            <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'debt', dir: 'owe' })}>
              + Une dette d'avant
            </button>
            <button
              type="button"
              className="btn btn-ghost grow"
              onClick={() => sheet({ type: 'op', kind: 'rembourse' })}
            >
              Je rembourse
            </button>
          </div>
          <section className="card">
            <h2 className="card-title">Mes dettes</h2>
            {owe.length === 0 && (
              <p className="muted small">
                Aucune dette. Si tu en as, ajoute-la : c'est le premier pas pour t'en libérer.
              </p>
            )}
            {owe.length > 1 && (
              <p className="muted small">Classées de la plus petite à la plus grande : commence par la première.</p>
            )}
            <ul className="list">
              {owe.map(({ p, t: pt, due }) => {
                const pct = pt.borrowedEver ? Math.round((pt.repaid / pt.borrowedEver) * 100) : 0;
                const d = due?.direction === 'payer' ? due : undefined;
                return (
                  <li key={p.id}>
                    <button type="button" className="debt-row" onClick={() => open({ type: 'person', id: p.id })}>
                      <div className="row between">
                        <span className="strong">{p.name}</span>
                        <span className="strong">{money(pt.owe)}</span>
                      </div>
                      <Bar pct={pct} tone="amber" />
                      <span className={d && d.date < today() ? 'small warn-ink' : 'muted small'}>
                        {[`${pct} % remboursé`, dueText(d), p.note].filter(Boolean).join(' · ')}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      ) : (
        <>
          <div className="row gap">
            <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'debt', dir: 'owed' })}>
              + Une créance d'avant
            </button>
            <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'op', kind: 'recoit' })}>
              On me rembourse
            </button>
          </div>
          <section className="card">
            <h2 className="card-title">Mes créances</h2>
            {owed.length === 0 && <p className="muted small">Personne ne te doit d'argent pour l'instant.</p>}
            <ul className="list">
              {owed.map(({ p, t: pt, due }) => {
                const d = due?.direction === 'recevoir' ? due : undefined;
                return (
                  <li key={p.id}>
                    <button type="button" className="place-row" onClick={() => open({ type: 'person', id: p.id })}>
                      <span className="place-main">
                        <span className="strong">{p.name}</span>
                        <span className={d && d.date < today() ? 'small warn-ink' : 'muted small'}>
                          {[p.note, dueText(d)].filter(Boolean).join(' · ') || 'Pas de date prévue'}
                        </span>
                      </span>
                      <span className="strong">{money(pt.owed)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="muted small">
              Ce qu'on te doit n'est pas compté dans ton argent tant que tu ne l'as pas reçu.
            </p>
          </section>
        </>
      )}
    </>
  );
};

const Dues = ({ s, sheet, actions }: Ctx) => {
  const list = sortedDues(s);
  const now = today();
  return (
    <>
      <header className="top">
        <div>
          <p className="sub">Les dates à ne pas rater</p>
          <h1>Mes échéances</h1>
        </div>
      </header>
      <button type="button" className="btn btn-ghost" onClick={() => sheet({ type: 'due' })}>
        + Ajouter une échéance
      </button>
      {list.length === 0 && (
        <p className="muted small center">
          Loyer, électricité, tontine, scolarité, une dette à rendre… Ajoute-les ici.
        </p>
      )}
      {list.map((d) => {
        const late = d.date < now;
        const person = d.personId ? s.people.find((p) => p.id === d.personId)?.name : undefined;
        return (
          <div className="card row-card" key={d.id}>
            <span className={late ? 'date-box late' : 'date-box'}>
              <span className="small">{monthShort(d.date)}</span>
              <span className="big">{dayNum(d.date)}</span>
            </span>
            <span className="place-main">
              <span className="strong">{d.label}</span>
              <span className={d.direction === 'payer' ? 'small warn-ink' : 'small ok-ink'}>
                {d.direction === 'payer' ? 'À payer' : 'À recevoir'} · {money(d.amount)}
              </span>
              <span className="muted small">
                {late ? 'En retard' : dayLabel(d.date)}
                {d.monthly ? ' · chaque mois' : ''}
                {person ? ` · dette avec ${person}` : ''}
              </span>
            </span>
            <div className="col">
              <button
                type="button"
                className={d.direction === 'payer' ? 'btn btn-sm' : 'btn btn-sm btn-soft'}
                onClick={() => sheet({ type: 'settle', due: d })}
              >
                {d.direction === 'payer' ? "C'est payé" : "C'est reçu"}
              </button>
              <button
                type="button"
                className="link-btn small"
                onClick={() => {
                  if (window.confirm(`Supprimer l'échéance « ${d.label} » ?`)) actions.deleteDue(d.id);
                }}
              >
                Supprimer
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
};

const PlacePage = ({ s, id, actions, sheet, back }: Ctx & { id: string; back: () => void }) => {
  const p = s.places.find((x) => x.id === id);
  if (!p) return null;
  const ops = s.ops
    .filter((o) => o.placeId === id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  return (
    <>
      <PageHead title={p.name} onBack={back} sub={p.checkedAt ? `Vérifié ${dayLabel(p.checkedAt)}` : 'Solde estimé'} />
      <section className="card">
        <span className="muted small">Solde d'après FinApp</span>
        <span className="hero-amount ink">{money(placeBalance(s, id))}</span>
        <button type="button" className="btn" onClick={() => sheet({ type: 'verify', placeId: id })}>
          Vérifier le solde
        </button>
        <span className="muted small">Regarde ton appli ou compte tes espèces, et indique le vrai montant.</span>
      </section>
      {s.rooms.length > 1 && (
        <section className="card">
          <h2 className="card-title">À qui est cet argent</h2>
          <ul className="list">
            {s.rooms.map((r) => (
              <li className="op" key={r.id}>
                <span className="room-dot lg" style={{ background: r.color }} />
                <div className="op-main">
                  <span className="op-title">{r.name}</span>
                </div>
                <span className="op-amount">{money(placeBalance(s, id, r.id))}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="link-btn left" onClick={() => sheet({ type: 'transfer' })}>
            ⇄ Passer de l'argent d'une room à l'autre
          </button>
        </section>
      )}
      <section className="card">
        <h2 className="card-title">Historique</h2>
        {ops.length === 0 ? (
          <p className="muted small">Aucune opération pour l'instant. Solde de départ : {money(p.start)}.</p>
        ) : (
          <ul className="list">
            {ops.map((o) => (
              <OpRow key={o.id} s={s} o={o} onDelete={() => actions.deleteOp(o.id)} />
            ))}
          </ul>
        )}
      </section>
      <div className="row gap">
        <button
          type="button"
          className="btn btn-ghost grow"
          onClick={() => {
            const name = window.prompt('Nouveau nom du lieu', p.name);
            if (name && name.trim()) actions.renamePlace(id, name.trim());
          }}
        >
          Renommer
        </button>
        <button
          type="button"
          className="btn btn-danger grow"
          onClick={() => {
            if (window.confirm(`Supprimer ${p.name} et toutes ses opérations ?`)) {
              actions.deletePlace(id);
              back();
            }
          }}
        >
          Supprimer
        </button>
      </div>
    </>
  );
};

const PersonPage = ({ s, id, actions, sheet, back }: Ctx & { id: string; back: () => void }) => {
  const p = s.people.find((x) => x.id === id);
  if (!p) return null;
  const t = personTotals(s, id);
  const ops = s.ops.filter((o) => o.personId === id);
  const dues = personDues(s, id);
  return (
    <>
      <PageHead title={p.name} onBack={back} sub={personLine(s, id)} />
      <div className="grid2">
        <div className="tile tile-amber">
          <span className="small">Je lui dois</span>
          <span className="big">{money(Math.max(0, t.owe))}</span>
        </div>
        <div className="tile tile-green">
          <span className="small">Me doit</span>
          <span className="big">{money(Math.max(0, t.owed))}</span>
        </div>
      </div>
      {dues.length > 0 && (
        <section className="card">
          <h2 className="card-title">Dates prévues</h2>
          <ul className="list">
            {dues.map((d) => (
              <li className="op" key={d.id}>
                <span className={d.date < today() ? 'date-box sm late' : 'date-box sm'}>
                  <span className="small">{monthShort(d.date)}</span>
                  <span className="strong">{dayNum(d.date)}</span>
                </span>
                <div className="op-main">
                  <span className="op-title">{d.label}</span>
                  <span className="muted small">{d.date < today() ? 'En retard' : dayLabel(d.date)}</span>
                </div>
                <span className="op-amount">{money(d.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="row gap wrap">
        {t.owe > 0 && (
          <button
            type="button"
            className="btn grow"
            onClick={() => sheet({ type: 'op', kind: 'rembourse', personId: id })}
          >
            Je rembourse
          </button>
        )}
        {t.owed > 0 && (
          <button
            type="button"
            className="btn grow"
            onClick={() => sheet({ type: 'op', kind: 'recoit', personId: id })}
          >
            On me rembourse
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost grow"
          onClick={() => sheet({ type: 'op', kind: 'emprunte', personId: id })}
        >
          J'emprunte
        </button>
        <button
          type="button"
          className="btn btn-ghost grow"
          onClick={() => sheet({ type: 'op', kind: 'prete', personId: id })}
        >
          Je prête
        </button>
      </div>
      <section className="card">
        <h2 className="card-title">Historique</h2>
        <ul className="list">
          {p.startOwe > 0 && (
            <li className="op">
              <div className="op-main">
                <span className="op-title">Dette de départ</span>
                <span className="muted small">{p.note || 'Avant FinApp'}</span>
              </div>
              <span className="op-amount">{money(p.startOwe)}</span>
            </li>
          )}
          {p.startOwed > 0 && (
            <li className="op">
              <div className="op-main">
                <span className="op-title">Me devait au départ</span>
                <span className="muted small">{p.note || 'Avant FinApp'}</span>
              </div>
              <span className="op-amount in">{money(p.startOwed)}</span>
            </li>
          )}
          {ops.map((o) => (
            <OpRow key={o.id} s={s} o={o} onDelete={() => actions.deleteOp(o.id)} />
          ))}
        </ul>
      </section>
      <button
        type="button"
        className="link-btn danger"
        onClick={() => {
          if (window.confirm(`Retirer ${p.name} de ta liste ? Ses opérations restent dans tes lieux.`)) {
            actions.deletePerson(id);
            back();
          }
        }}
      >
        Retirer {p.name}
      </button>
    </>
  );
};

const GoalsPage = ({ s, sheet, open, back }: Ctx & { back: () => void }) => {
  const goals = sortedGoals(s);
  const active = s.goals.filter((g) => !g.doneAt).length;
  const atLimit = active >= FREE_GOALS;
  return (
    <>
      <PageHead title="Mes objectifs" onBack={back} sub={`${active} en cours sur ${FREE_GOALS} possibles`} />
      {goals.length === 0 && (
        <p className="muted small center">Un objectif, un plan chaque semaine, et FinApp te dit quand tu auras fini.</p>
      )}
      {goals.map((g, i) => (
        <button
          type="button"
          key={g.id}
          className={i === 0 && !g.doneAt ? 'goal-card card-btn' : 'card card-btn row-card'}
          onClick={() => open({ type: 'goal', id: g.id })}
        >
          <Ring pct={goalPct(s, g)} />
          <span className="place-main">
            {i === 0 && !g.doneAt && <span className="eyebrow light">Prioritaire</span>}
            <span className="strong">{g.label}</span>
            <span className={i === 0 && !g.doneAt ? 'small soft' : 'muted small'}>{goalLine(s, g)}</span>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      ))}
      {atLimit ? (
        <ProNote>
          Tu as {FREE_GOALS} objectifs en cours, le maximum de la version gratuite. Objectifs illimités avec FinApp Pro,
          bientôt disponible.
        </ProNote>
      ) : (
        <button type="button" className="btn" onClick={() => sheet({ type: 'goal' })}>
          + Ajouter un objectif
        </button>
      )}
      <button type="button" className="card card-amber card-btn" onClick={() => open({ type: 'lessons' })}>
        <span className="eyebrow">Apprendre</span>
        <span className="card-title">
          {s.lessonsRead.length} leçon{s.lessonsRead.length > 1 ? 's' : ''} lue{s.lessonsRead.length > 1 ? 's' : ''} sur{' '}
          {LESSONS.length}
        </span>
      </button>
    </>
  );
};

const GoalPage = ({ s, id, sheet, actions, back }: Ctx & { id: string; back: () => void }) => {
  const g = s.goals.find((x) => x.id === id);
  if (!g) return null;
  const prog = goalProgress(s, g);
  const plan = prog ? planEnd(prog.left, g.weekly) : null;
  const first = sortedGoals(s)[0]?.id === id;
  const debts = s.people
    .map((p) => ({ p, owe: personTotals(s, p.id).owe }))
    .filter((x) => x.owe > 0)
    .sort((a, b) => a.owe - b.owe);
  return (
    <>
      <PageHead title={g.label} onBack={back} sub={first && !g.doneAt ? 'Objectif prioritaire' : 'Objectif'} />
      <section className="goal-card big">
        <Ring pct={goalPct(s, g)} size={84} />
        <span className="place-main">
          {prog ? (
            <>
              <span className="strong">
                {money(prog.done)} {g.type === 'dettes' ? 'remboursés' : 'mis de côté'}
              </span>
              <span className="small soft">sur {money(prog.total)}</span>
            </>
          ) : (
            <span className="small soft">{goalLine(s, g)}</span>
          )}
        </span>
      </section>
      {g.type !== 'clarte' && !g.doneAt && (
        <section className="card">
          <h2 className="card-title">Mon plan</h2>
          {g.weekly ? (
            <ol className="steps">
              <li>
                Je mets <b>{money(g.weekly)}</b> {g.type === 'dettes' ? 'sur mes dettes' : 'de côté'} chaque semaine.
              </li>
              {g.type === 'dettes' && debts[0] && (
                <li>
                  Je rembourse d'abord <b>{debts[0].p.name}</b> ({money(debts[0].owe)}), la plus petite
                  {debts[1] ? `, puis ${debts[1].p.name}` : ''}.
                </li>
              )}
              {plan ? (
                <li>
                  À ce rythme, c'est fini dans{' '}
                  <b>
                    {plan.weeks} semaine{plan.weeks > 1 ? 's' : ''}
                  </b>
                  , vers le {longDate(plan.date).replace(/^\S+ /, '')}.
                </li>
              ) : (
                prog && prog.left <= 0 && prog.total > 0 && <li>Objectif atteint. Bravo !</li>
              )}
            </ol>
          ) : (
            <p className="muted small">
              Indique combien tu peux y mettre par semaine, et FinApp te dira quand tu auras fini.
            </p>
          )}
          {g.type === 'epargne' && (
            <button type="button" className="btn" onClick={() => sheet({ type: 'saved', goalId: g.id })}>
              J'ai mis de côté
            </button>
          )}
          {g.type === 'dettes' && prog && prog.total === 0 && (
            <p className="muted small">Ajoute tes dettes dans l'onglet Prêts pour voir ta progression.</p>
          )}
        </section>
      )}
      <div className="row gap wrap">
        <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'goal', goal: g })}>
          Modifier
        </button>
        {!first && !g.doneAt && (
          <button type="button" className="btn btn-ghost grow" onClick={() => actions.prioritizeGoal(g.id)}>
            Rendre prioritaire
          </button>
        )}
      </div>
      <button
        type="button"
        className={g.doneAt ? 'btn btn-ghost' : 'btn btn-soft'}
        onClick={() => actions.setGoalDone(g.id, !g.doneAt)}
      >
        {g.doneAt ? 'Le remettre en cours' : "Je l'ai atteint"}
      </button>
      <button
        type="button"
        className="link-btn danger"
        onClick={() => {
          if (window.confirm(`Supprimer l'objectif « ${g.label} » ?`)) {
            actions.deleteGoal(g.id);
            back();
          }
        }}
      >
        Supprimer cet objectif
      </button>
    </>
  );
};

const LessonsPage = ({ s, open, back }: Ctx & { back: () => void }) => (
  <>
    <PageHead title="Apprendre" onBack={back} sub="Des leçons de 2 à 3 minutes" />
    {LESSONS.map((l, i) => (
      <button
        type="button"
        key={l.id}
        className="card card-btn row-card"
        onClick={() => open({ type: 'lesson', id: l.id })}
      >
        <span className={s.lessonsRead.includes(l.id) ? 'num done' : 'num'}>
          {s.lessonsRead.includes(l.id) ? <Icon name="check" size={16} /> : i + 1}
        </span>
        <span className="place-main">
          <span className="strong">{l.title}</span>
          <span className="muted small">{l.minutes} min</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    ))}
  </>
);

const LessonPage = ({ s, id, actions, back }: Ctx & { id: string; back: () => void }) => {
  const l = LESSONS.find((x) => x.id === id);
  if (!l) return null;
  const read = s.lessonsRead.includes(id);
  return (
    <>
      <PageHead title={l.title} onBack={back} sub={`Leçon · ${l.minutes} min`} />
      <article className="card lesson">
        {l.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </article>
      <button
        type="button"
        className="btn"
        onClick={() => {
          actions.markLesson(id);
          back();
        }}
      >
        {read ? 'Retour' : "J'ai compris"}
      </button>
    </>
  );
};

/** Réduit la photo (carré 192 px, JPEG) pour qu'elle reste légère dans le téléphone. */
const shrinkPhoto = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 192;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });

const SettingsPage = ({ s, actions, sheet, back }: Ctx & { back: () => void }) => {
  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finapp-sauvegarde-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const importData = (file: File) => {
    file
      .text()
      .then((t) => {
        const data = JSON.parse(t) as State;
        if (data?.v !== 1 || !Array.isArray(data.places)) throw new Error('format');
        if (window.confirm('Remplacer toutes tes données actuelles par cette sauvegarde ?')) actions.replace(data);
      })
      .catch(() => window.alert("Ce fichier n'est pas une sauvegarde FinApp."));
  };
  const custom = [
    ...s.customCats.depense.map((c) => ({ kind: 'depense' as const, c })),
    ...s.customCats.entree.map((c) => ({ kind: 'entree' as const, c })),
  ];
  return (
    <>
      <PageHead title="Réglages" onBack={back} />
      <section className="card profile">
        <Avatar name={s.name} photo={s.photo} size={76} />
        <div className="place-main">
          <label className="field">
            <span className="field-label">Ton prénom</span>
            <input
              className="input"
              aria-label="Ton prénom"
              value={s.name}
              onChange={(e) => actions.setName(e.target.value)}
            />
          </label>
          <div className="row gap">
            <label className="link-btn file-btn">
              <Icon name="camera" size={16} /> {s.photo ? 'Changer la photo' : 'Ajouter une photo'}
              <input
                type="file"
                accept="image/*"
                aria-label="Photo de profil"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    shrinkPhoto(f)
                      .then(actions.setPhoto)
                      .catch(() => window.alert("Cette image n'a pas pu être ouverte."));
                  e.target.value = '';
                }}
              />
            </label>
            {s.photo && (
              <button type="button" className="link-btn danger" onClick={() => actions.setPhoto(undefined)}>
                Retirer
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="card">
        <div className="row between">
          <h2 className="card-title">Mes rooms</h2>
          <button type="button" className="link-btn" onClick={() => sheet({ type: 'room' })}>
            + Room
          </button>
        </div>
        <p className="muted small">
          Sépare l'argent d'une activité (boutique, commerce…) de ton argent perso, même s'il est dans le même Wave.
          Gratuit : {s.rooms[0]?.name} + 1 room.
        </p>
        <ul className="list">
          {s.rooms.map((r) => (
            <li key={r.id}>
              <button type="button" className="place-row" onClick={() => sheet({ type: 'room', roomId: r.id })}>
                <span className="dot" style={{ ['--c' as string]: r.color }}>
                  {r.name.charAt(0)}
                </span>
                <span className="place-main">
                  <span className="strong">{r.name}</span>
                  <span className="muted small">{money(totalBalance(s, r.id))}</span>
                </span>
                <Icon name="edit" size={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {custom.length > 0 && (
        <section className="card">
          <h2 className="card-title">Mes catégories</h2>
          <div className="chips">
            {custom.map(({ kind, c }) => (
              <button
                type="button"
                key={kind + c}
                className="chip"
                aria-label={`Retirer la catégorie ${c}`}
                onClick={() => {
                  if (window.confirm(`Retirer « ${c} » de la liste ? Les opérations déjà notées la gardent.`))
                    actions.removeCategory(kind, c);
                }}
              >
                {c} <span className="muted">×</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          actions.restartTour();
          back();
        }}
      >
        Revoir la visite guidée
      </button>
      <section className="card">
        <h2 className="card-title">Tes données</h2>
        <p className="muted small">
          Tout reste sur ce téléphone, dans ce navigateur. Si tu effaces les données du navigateur ou changes de
          téléphone, tout est perdu : fais une sauvegarde de temps en temps.
        </p>
        <button type="button" className="btn btn-ghost" onClick={exportData}>
          Télécharger une sauvegarde
        </button>
        <label className="btn btn-ghost file-btn">
          Restaurer une sauvegarde
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])}
          />
        </label>
      </section>
      <section className="card">
        <h2 className="card-title">Installer l'app</h2>
        <p className="muted small">
          Sur iPhone : dans Safari, touche Partager puis « Sur l'écran d'accueil ». Sur Android : dans Chrome, menu ⋮
          puis « Ajouter à l'écran d'accueil ». Garde ensuite toujours la même icône pour retrouver tes données.
        </p>
      </section>
      <section className="card">
        <h2 className="card-title">Ton avis compte</h2>
        <p className="muted small">
          Ceci est une version de test. Dis à Pierre ce qui t'a plu, ce qui t'a bloqué et ce qui manque. Chaque remarque
          aide.
        </p>
      </section>
      <button
        type="button"
        className="link-btn danger"
        onClick={() => {
          if (window.confirm('Tout effacer et recommencer à zéro ? Cette action ne peut pas être annulée.'))
            actions.reset();
        }}
      >
        Tout effacer et recommencer
      </button>
      <p className="muted small center">FinApp · version de test (MVP)</p>
    </>
  );
};

export const App = () => {
  const { s, actions } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Page[]>([]);
  const [sheetState, setSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState('');
  const [room, setRoom] = useState<RoomFilter>('all');

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, stack.length]);

  // Si la room choisie a été supprimée, on revient sur « Tout ».
  const roomOk = room === 'all' || s.rooms.some((r) => r.id === room) ? room : 'all';

  if (!s.onboarded) return <Onboarding actions={actions} />;

  const ctx: Ctx = {
    s,
    actions,
    open: (p) => setStack((st) => [...st, p]),
    sheet: (x) => {
      setToast('');
      setSheet(x);
    },
    go: (t) => {
      setStack([]);
      setTab(t);
    },
    room: roomOk,
    setRoom,
  };
  const back = () => setStack((st) => st.slice(0, -1));
  const close = () => setSheet(null);
  const done = (msg: string) => {
    setSheet(null);
    setToast(msg);
  };
  const page = stack[stack.length - 1];

  let content;
  if (page?.type === 'place') content = <PlacePage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'person') content = <PersonPage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'goals') content = <GoalsPage {...ctx} back={back} />;
  else if (page?.type === 'goal') content = <GoalPage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'lessons') content = <LessonsPage {...ctx} back={back} />;
  else if (page?.type === 'lesson') content = <LessonPage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'settings') content = <SettingsPage {...ctx} back={back} />;
  else if (tab === 'tx') content = <Transactions {...ctx} />;
  else if (tab === 'debts') content = <Debts {...ctx} />;
  else if (tab === 'dues') content = <Dues {...ctx} />;
  else content = <Home {...ctx} />;

  const navBtn = (t: Tab, label: string, icon: 'home' | 'list' | 'swap' | 'calendar') => (
    <button
      type="button"
      className={tab === t && !page ? 'nav-btn on' : 'nav-btn'}
      aria-current={tab === t && !page ? 'page' : undefined}
      data-tour={`nav-${t}`}
      onClick={() => ctx.go(t)}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );

  const showTour = !s.tourDone && !sheetState && !page && tab === 'home';

  return (
    <div className="app">
      <div className="aurora" aria-hidden="true" />
      <main className="content">{content}</main>

      <nav className="nav" aria-label="Navigation">
        {navBtn('home', 'Accueil', 'home')}
        {navBtn('tx', 'Transactions', 'list')}
        <div className="nav-plus-wrap">
          <button
            type="button"
            className="nav-plus"
            aria-label="Noter une opération"
            data-tour="plus"
            onClick={() => ctx.sheet({ type: 'op' })}
          >
            <Icon name="plus" size={28} />
          </button>
        </div>
        {navBtn('debts', 'Prêts', 'swap')}
        {navBtn('dues', 'Échéances', 'calendar')}
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {showTour && <Tour name={s.name} onDone={actions.finishTour} />}

      {sheetState?.type === 'op' && (
        <AddOpSheet
          s={s}
          actions={actions}
          initialKind={sheetState.kind}
          initialPerson={sheetState.personId}
          room={roomOk}
          onClose={close}
          onDone={done}
        />
      )}
      {sheetState?.type === 'debt' && (
        <AddDebtSheet s={s} actions={actions} initialDir={sheetState.dir} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'transfer' && (
        <TransferSheet s={s} actions={actions} room={roomOk} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'due' && <AddDueSheet s={s} actions={actions} onClose={close} onDone={done} />}
      {sheetState?.type === 'settle' && (
        <SettleDueSheet s={s} due={sheetState.due} actions={actions} room={roomOk} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'verify' && (
        <VerifySheet s={s} placeId={sheetState.placeId} actions={actions} room={roomOk} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'place' && (
        <AddPlaceSheet s={s} actions={actions} room={roomOk} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'goal' && (
        <GoalSheet
          goal={sheetState.goal}
          actions={actions}
          onClose={close}
          onDone={(msg, id) => {
            done(msg);
            if (!sheetState.goal) setStack((st) => [...st, { type: 'goal', id }]);
          }}
        />
      )}
      {sheetState?.type === 'saved' && (
        <SavedSheet goalId={sheetState.goalId} actions={actions} onClose={close} onDone={done} />
      )}
      {sheetState?.type === 'room' && (
        <RoomSheet
          s={s}
          actions={actions}
          roomId={sheetState.roomId}
          onClose={close}
          onDone={(msg, id) => {
            done(msg);
            if (id && !sheetState.roomId) setRoom(id);
          }}
        />
      )}
    </div>
  );
};
