import { useEffect, useState } from 'react';
import { LESSONS } from './lessons';
import {
  activeDays,
  dayLabel,
  dayNum,
  debtTotals,
  duesToPayThisMonth,
  goalProgress,
  kindLabel,
  longDate,
  money,
  monthKey,
  monthLabel,
  monthShort,
  monthSpending,
  personTotals,
  placeBalance,
  planEnd,
  shiftMonth,
  signed,
  sortedDues,
  today,
  totalBalance,
  type Due,
  type Kind,
  type Op,
  type State,
} from './lib';
import { Onboarding } from './Onboarding';
import {
  AddDebtSheet,
  AddDueSheet,
  AddOpSheet,
  AddPlaceSheet,
  GoalSheet,
  SavedSheet,
  SettleDueSheet,
  VerifySheet,
  personLine,
} from './sheets';
import { useStore, type Actions } from './store';
import { Bar, Icon, PageHead } from './ui';

type Tab = 'home' | 'spend' | 'debts' | 'dues';
type Page =
  | { type: 'place'; id: string }
  | { type: 'person'; id: string }
  | { type: 'goal' }
  | { type: 'lessons' }
  | { type: 'lesson'; id: string }
  | { type: 'settings' };
type SheetState =
  | { type: 'op'; kind?: Exclude<Kind, 'ajustement'>; personId?: string }
  | { type: 'debt' }
  | { type: 'due' }
  | { type: 'settle'; due: Due }
  | { type: 'verify'; placeId: string }
  | { type: 'place' }
  | { type: 'goal' }
  | { type: 'saved' };

interface Ctx {
  s: State;
  actions: Actions;
  open: (p: Page) => void;
  sheet: (x: SheetState) => void;
  go: (t: Tab) => void;
}

const greet = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir';
};

const OpRow = ({ s, o, onDelete }: { s: State; o: Op; onDelete?: () => void }) => {
  const v = signed(o);
  const place = s.places.find((p) => p.id === o.placeId)?.name ?? 'Lieu supprimé';
  const person = o.personId ? s.people.find((p) => p.id === o.personId)?.name : undefined;
  const title =
    o.kind === 'depense' || o.kind === 'entree'
      ? o.note || o.category || kindLabel(o.kind)
      : person
        ? `${kindLabel(o.kind)} · ${person}`
        : kindLabel(o.kind);
  const meta = [o.kind === 'depense' || o.kind === 'entree' ? o.category : o.note, place, dayLabel(o.date)]
    .filter(Boolean)
    .join(' · ');
  return (
    <li className="op">
      <div className="op-main">
        <span className="op-title">{title}</span>
        <span className="muted small">{meta}</span>
      </div>
      <span className={v < 0 ? 'op-amount' : 'op-amount in'}>
        {v < 0 ? '− ' : '+ '}
        {money(Math.abs(v))}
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

const GoalCard = ({ s, onOpen }: { s: State; onOpen: () => void }) => {
  const g = s.goal;
  const prog = goalProgress(s);
  if (!g) {
    return (
      <button type="button" className="card card-btn" onClick={onOpen}>
        <span className="card-title">Choisis un objectif</span>
        <span className="muted small">Sortir de tes dettes, mettre de côté pour un projet…</span>
      </button>
    );
  }
  const plan = prog ? planEnd(prog.left, g.weekly) : null;
  return (
    <button type="button" className="card card-dark card-btn" onClick={onOpen}>
      <div className="row between">
        <span className="card-title">{g.label}</span>
        {prog && <span className="strong">{prog.pct} %</span>}
      </div>
      {prog && <Bar pct={prog.pct} tone="light" />}
      <span className="small soft">
        {g.type === 'clarte'
          ? `Tu as noté ${activeDays(s)} jour${activeDays(s) > 1 ? 's' : ''} sur les 7 derniers. Vise chaque jour.`
          : prog && prog.total === 0
            ? g.type === 'dettes'
              ? 'Ajoute tes dettes dans l’onglet Dettes pour suivre ta progression.'
              : 'Fixe un montant à atteindre.'
            : plan
              ? `Ton plan : ${money(g.weekly)} par semaine. Fini vers le ${longDate(plan.date).replace(/^\S+ /, '')}.`
              : prog && prog.left <= 0
                ? 'Objectif atteint. Bravo !'
                : 'Fixe un montant par semaine pour avoir ton plan.'}
      </span>
    </button>
  );
};

const Home = ({ s, open, sheet, go }: Ctx) => {
  const total = totalBalance(s);
  const toPay = duesToPayThisMonth(s);
  const spend = monthSpending(s, monthKey(today()));
  const debts = debtTotals(s);
  const next = sortedDues(s)[0];
  const lessonToRead = LESSONS.find((l) => !s.lessonsRead.includes(l.id));
  return (
    <>
      <header className="top">
        <div>
          <p className="muted small">{longDate(today())}</p>
          <h1>
            {greet()} {s.name}
          </h1>
        </div>
        <button type="button" className="icon-btn" aria-label="Réglages" onClick={() => open({ type: 'settings' })}>
          <Icon name="settings" size={20} />
        </button>
      </header>

      <section className="card card-green">
        <span className="small soft">Mon argent, tous lieux confondus</span>
        <span className="hero">{money(total)}</span>
        {toPay > 0 && (
          <span className="pill-soft">
            Après tes échéances à payer ce mois-ci : <b>{money(total - toPay)}</b>
          </span>
        )}
      </section>

      <section className="card">
        <div className="row between">
          <h2 className="card-title">Où est mon argent</h2>
          <button type="button" className="link-btn" onClick={() => sheet({ type: 'place' })}>
            + Lieu
          </button>
        </div>
        <ul className="list">
          {s.places.map((p) => (
            <li key={p.id}>
              <button type="button" className="place-row" onClick={() => open({ type: 'place', id: p.id })}>
                <span className="dot" style={{ background: p.color }}>
                  {p.name.charAt(0)}
                </span>
                <span className="place-main">
                  <span className="strong">{p.name}</span>
                  <span className={p.checkedAt ? 'small ok-ink' : 'small warn-ink'}>
                    {p.checkedAt ? `Vérifié ${dayLabel(p.checkedAt)}` : 'Estimé, à vérifier'}
                  </span>
                </span>
                <span className="strong">{money(placeBalance(s, p.id))}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" className="card card-btn" onClick={() => go('spend')}>
        <span className="muted small">Où part mon argent ce mois-ci</span>
        <span className="big">{money(spend.total)} dépensés</span>
        <span className="muted small">
          {spend.cats.length
            ? `Surtout : ${spend.cats
                .slice(0, 2)
                .map((c) => c.name.toLowerCase())
                .join(', ')}`
            : 'Rien de noté pour l’instant. Touche le + pour commencer.'}
        </span>
      </button>

      <button type="button" className="card card-btn" onClick={() => go('debts')}>
        <span className="card-title">Qui me doit, à qui je dois</span>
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

      <button type="button" className="card card-btn row-card" onClick={() => go('dues')}>
        {next ? (
          <>
            <span className="date-box">
              <span className="small muted">{monthShort(next.date)}</span>
              <span className="big">{dayNum(next.date)}</span>
            </span>
            <span className="place-main">
              <span className="muted small">Prochaine échéance · {dayLabel(next.date)}</span>
              <span className="strong">{next.label}</span>
            </span>
            <span className={next.direction === 'payer' ? 'strong' : 'strong ok-ink'}>
              {next.direction === 'payer' ? '' : '+'}
              {money(next.amount)}
            </span>
          </>
        ) : (
          <span className="place-main">
            <span className="strong">Aucune échéance</span>
            <span className="muted small">Ajoute ton loyer, tes factures, ce qu'on doit te rendre…</span>
          </span>
        )}
      </button>

      <GoalCard s={s} onOpen={() => open({ type: 'goal' })} />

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

const Spend = ({ s, actions }: Ctx) => {
  const [month, setMonth] = useState(monthKey(today()));
  const sp = monthSpending(s, month);
  const ops = s.ops
    .filter((o) => monthKey(o.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const isCurrent = month === monthKey(today());
  return (
    <>
      <header className="top">
        <div>
          <p className="muted small">Ce que tu as noté</p>
          <h1>Où part mon argent</h1>
        </div>
      </header>
      <div className="month-nav">
        <button
          type="button"
          className="icon-btn"
          aria-label="Mois précédent"
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <Icon name="back" size={18} />
        </button>
        <span className="strong">{monthLabel(month)}</span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Mois suivant"
          disabled={isCurrent}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <section className="card">
        <div className="grid2">
          <div>
            <span className="muted small">Dépensé</span>
            <p className="big">{money(sp.total)}</p>
          </div>
          <div>
            <span className="muted small">Entré</span>
            <p className="big ok-ink">{money(sp.income)}</p>
          </div>
        </div>
        {sp.cats.length === 0 && <p className="muted small">Aucune dépense notée ce mois-ci.</p>}
        {sp.cats.map((c) => {
          const pct = sp.total ? Math.round((c.amount / sp.total) * 100) : 0;
          return (
            <div className="cat" key={c.name}>
              <div className="row between small">
                <span className="strong">{c.name}</span>
                <span>
                  <b>{money(c.amount)}</b> <span className="muted">· {pct} %</span>
                </span>
              </div>
              <Bar pct={pct} />
            </div>
          );
        })}
      </section>
      {sp.cats[0] && sp.total > 0 && (
        <p className="note">
          <b>À retenir :</b> {sp.cats[0].name.toLowerCase()} représente{' '}
          {Math.round((sp.cats[0].amount / sp.total) * 100)} % de tes dépenses. Regarde aussi les petites dépenses qui
          reviennent souvent : ce sont elles qu'on oublie.
        </p>
      )}
      <section className="card">
        <h2 className="card-title">Opérations</h2>
        {ops.length === 0 ? (
          <p className="muted small">Rien ce mois-ci.</p>
        ) : (
          <ul className="list">
            {ops.map((o) => (
              <OpRow key={o.id} s={s} o={o} onDelete={() => actions.deleteOp(o.id)} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

const Debts = ({ s, open, sheet }: Ctx) => {
  const t = debtTotals(s);
  const people = s.people.map((p) => ({ p, t: personTotals(s, p.id) }));
  const owe = people.filter((x) => x.t.owe > 0).sort((a, b) => a.t.owe - b.t.owe);
  const owed = people.filter((x) => x.t.owed > 0).sort((a, b) => b.t.owed - a.t.owed);
  return (
    <>
      <header className="top">
        <div>
          <p className="muted small">Sans jugement, juste pour y voir clair</p>
          <h1>Qui me doit, à qui je dois</h1>
        </div>
      </header>
      <div className="row gap">
        <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'debt' })}>
          + Une dette d'avant
        </button>
        <button type="button" className="btn btn-ghost grow" onClick={() => sheet({ type: 'op', kind: 'rembourse' })}>
          Je rembourse
        </button>
      </div>
      <section className="card">
        <div className="row between">
          <h2 className="card-title">Je dois</h2>
          <span className="big warn-ink">{money(t.owe)}</span>
        </div>
        {owe.length === 0 && (
          <p className="muted small">Aucune dette. Si tu en as, ajoute-la : c'est le premier pas pour t'en libérer.</p>
        )}
        {owe.length > 1 && (
          <p className="muted small">Classées de la plus petite à la plus grande : commence par la première.</p>
        )}
        <ul className="list">
          {owe.map(({ p, t: pt }) => {
            const pct = pt.borrowedEver ? Math.round((pt.repaid / pt.borrowedEver) * 100) : 0;
            return (
              <li key={p.id}>
                <button type="button" className="debt-row" onClick={() => open({ type: 'person', id: p.id })}>
                  <div className="row between">
                    <span className="strong">{p.name}</span>
                    <span className="strong">{money(pt.owe)}</span>
                  </div>
                  <Bar pct={pct} tone="amber" />
                  <span className="muted small">
                    {pct} % remboursé{p.note ? ` · ${p.note}` : ''}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="card">
        <div className="row between">
          <h2 className="card-title">On me doit</h2>
          <span className="big ok-ink">{money(t.owed)}</span>
        </div>
        {owed.length === 0 && <p className="muted small">Personne ne te doit d'argent pour l'instant.</p>}
        <ul className="list">
          {owed.map(({ p, t: pt }) => (
            <li key={p.id}>
              <button type="button" className="place-row" onClick={() => open({ type: 'person', id: p.id })}>
                <span className="place-main">
                  <span className="strong">{p.name}</span>
                  {p.note && <span className="muted small">{p.note}</span>}
                </span>
                <span className="strong">{money(pt.owed)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted small">Ce qu'on te doit n'est pas compté dans ton argent tant que tu ne l'as pas reçu.</p>
      </section>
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
          <p className="muted small">Les dates à ne pas rater</p>
          <h1>Mes échéances</h1>
        </div>
      </header>
      <button type="button" className="btn btn-ghost" onClick={() => sheet({ type: 'due' })}>
        + Ajouter une échéance
      </button>
      {list.length === 0 && (
        <p className="muted small center">
          Loyer, électricité, tontine, scolarité, un remboursement attendu… Ajoute-les ici.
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
                {person ? ` · ${person}` : ''}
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
        <span className="hero dark">{money(placeBalance(s, id))}</span>
        <button type="button" className="btn" onClick={() => sheet({ type: 'verify', placeId: id })}>
          Vérifier le solde
        </button>
        <span className="muted small">Regarde ton appli ou compte tes espèces, et indique le vrai montant.</span>
      </section>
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

const GoalPage = ({ s, sheet, open, back }: Ctx & { back: () => void }) => {
  const g = s.goal;
  const prog = goalProgress(s);
  const plan = g && prog ? planEnd(prog.left, g.weekly) : null;
  const debts = s.people
    .map((p) => ({ p, owe: personTotals(s, p.id).owe }))
    .filter((x) => x.owe > 0)
    .sort((a, b) => a.owe - b.owe);
  return (
    <>
      <PageHead title="Mon objectif" onBack={back} />
      {!g ? (
        <button type="button" className="btn" onClick={() => sheet({ type: 'goal' })}>
          Choisir un objectif
        </button>
      ) : (
        <>
          <section className="card card-dark">
            <span className="card-title">{g.label}</span>
            {prog ? (
              <>
                <div className="row between small soft">
                  <span>
                    {money(prog.done)} {g.type === 'dettes' ? 'remboursés' : 'mis de côté'}
                  </span>
                  <span>sur {money(prog.total)}</span>
                </div>
                <Bar pct={prog.pct} tone="light" />
                <span className="hero">{prog.pct} %</span>
              </>
            ) : (
              <span className="small soft">
                Tu as noté quelque chose {activeDays(s)} jour{activeDays(s) > 1 ? 's' : ''} sur les 7 derniers.
                L'objectif : tous les jours.
              </span>
            )}
          </section>
          {g.type !== 'clarte' && (
            <section className="card">
              <h2 className="card-title">Mon plan</h2>
              {g.weekly ? (
                <ol className="steps">
                  <li>
                    Je mets <b>{money(g.weekly)}</b> {g.type === 'dettes' ? 'sur mes dettes' : 'de côté'} chaque
                    semaine.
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
                <button type="button" className="btn" onClick={() => sheet({ type: 'saved' })}>
                  J'ai mis de côté
                </button>
              )}
              {g.type === 'dettes' && prog && prog.total === 0 && (
                <p className="muted small">Ajoute tes dettes dans l'onglet Dettes pour voir ta progression.</p>
              )}
            </section>
          )}
          <button type="button" className="btn btn-ghost" onClick={() => sheet({ type: 'goal' })}>
            Changer mon objectif
          </button>
        </>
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

const SettingsPage = ({ s, actions, back }: Ctx & { back: () => void }) => {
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
  return (
    <>
      <PageHead title="Réglages" onBack={back} />
      <section className="card">
        <label className="field">
          <span className="field-label">Ton prénom</span>
          <input
            className="input"
            aria-label="Ton prénom"
            value={s.name}
            onChange={(e) => actions.setName(e.target.value)}
          />
        </label>
      </section>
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

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, stack.length]);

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
  };
  const back = () => setStack((st) => st.slice(0, -1));
  const done = (msg: string) => {
    setSheet(null);
    setToast(msg);
  };
  const page = stack[stack.length - 1];

  let content;
  if (page?.type === 'place') content = <PlacePage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'person') content = <PersonPage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'goal') content = <GoalPage {...ctx} back={back} />;
  else if (page?.type === 'lessons') content = <LessonsPage {...ctx} back={back} />;
  else if (page?.type === 'lesson') content = <LessonPage {...ctx} id={page.id} back={back} />;
  else if (page?.type === 'settings') content = <SettingsPage {...ctx} back={back} />;
  else if (tab === 'spend') content = <Spend {...ctx} />;
  else if (tab === 'debts') content = <Debts {...ctx} />;
  else if (tab === 'dues') content = <Dues {...ctx} />;
  else content = <Home {...ctx} />;

  const navBtn = (t: Tab, label: string, icon: 'home' | 'chart' | 'swap' | 'calendar') => (
    <button
      type="button"
      className={tab === t && !page ? 'nav-btn on' : 'nav-btn'}
      aria-current={tab === t && !page ? 'page' : undefined}
      onClick={() => ctx.go(t)}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="app">
      <main className="content">{content}</main>

      <nav className="nav" aria-label="Navigation">
        {navBtn('home', 'Accueil', 'home')}
        {navBtn('spend', 'Dépenses', 'chart')}
        <div className="nav-plus-wrap">
          <button
            type="button"
            className="nav-plus"
            aria-label="Noter une opération"
            onClick={() => ctx.sheet({ type: 'op' })}
          >
            <Icon name="plus" size={28} />
          </button>
        </div>
        {navBtn('debts', 'Dettes', 'swap')}
        {navBtn('dues', 'Échéances', 'calendar')}
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {sheetState?.type === 'op' && (
        <AddOpSheet
          s={s}
          actions={actions}
          initialKind={sheetState.kind}
          initialPerson={sheetState.personId}
          onClose={() => setSheet(null)}
          onDone={done}
        />
      )}
      {sheetState?.type === 'debt' && (
        <AddDebtSheet s={s} actions={actions} onClose={() => setSheet(null)} onDone={done} />
      )}
      {sheetState?.type === 'due' && (
        <AddDueSheet s={s} actions={actions} onClose={() => setSheet(null)} onDone={done} />
      )}
      {sheetState?.type === 'settle' && (
        <SettleDueSheet s={s} due={sheetState.due} actions={actions} onClose={() => setSheet(null)} onDone={done} />
      )}
      {sheetState?.type === 'verify' && (
        <VerifySheet
          s={s}
          placeId={sheetState.placeId}
          actions={actions}
          onClose={() => setSheet(null)}
          onDone={done}
        />
      )}
      {sheetState?.type === 'place' && <AddPlaceSheet actions={actions} onClose={() => setSheet(null)} onDone={done} />}
      {sheetState?.type === 'goal' && (
        <GoalSheet goal={s.goal} actions={actions} onClose={() => setSheet(null)} onDone={done} />
      )}
      {sheetState?.type === 'saved' && <SavedSheet actions={actions} onClose={() => setSheet(null)} onDone={done} />}
    </div>
  );
};
