'use client';

import { AlertCircle, CheckCircle2, ChevronRight, HandCoins, Plus } from 'lucide-react';
import { debtTotals } from '@/lib/debts';
import { greeting, money, relativeDay, tint } from '@/lib/format';
import { activeObjectives, activeSchedules, daysUntil, dueLabel } from '@/lib/schedules';
import { objectivePlan, type ObjectivePlan } from '@/lib/objectives';
import { floorNet, loanMovements, openRoomLoans, roomPosition } from '@/lib/roomLoans';
import { floorSummary, recentMovements } from '@/lib/treasury';
import type { Objective } from '@/lib/types';
import { DebtProgress } from './Debts';
import { MovementList } from './MovementList';
import { LoanLine } from './RoomLoans';
import { objectiveDetails } from './Objectives';
import { Avatar } from '../ui';
import type { ViewProps } from './types';

/** Phrase du plan d'un objectif, avec ce que l'app sait déjà (montant, date, room liée). */
function planText(o: Objective, p: ObjectivePlan) {
  const month = o.target_date
    ? new Date(o.target_date + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : null;
  if (p.remaining === 0) return 'Montant atteint. Bravo !';
  const left = o.kind === 'debts' ? 'À rembourser :' : 'Reste';
  if (p.remaining && p.perMonth && month)
    return `${left} ${money(p.remaining)}. Avec ${money(p.perMonth)} par mois, c’est bon pour ${month}.`;
  if (p.remaining) return `${left} ${money(p.remaining)}. Fixe une date pour avoir ton effort par mois.`;
  if (month) return `Objectif pour ${month}. Ajoute un montant pour suivre ton avancée.`;
  return objectiveDetails(o) || 'Touche pour préciser le montant et la date.';
}

/** Home : libre perso, total des lieux, fiabilité, à clarifier, à venir, objectif et la maison. */
export function Home({ app, data, ledger, go }: ViewProps) {
  const perso = ledger.personal ? roomPosition(ledger, ledger.personal.id) : null;
  const free = perso?.net || 0;
  const loans = openRoomLoans(ledger);
  const lastLoans = loanMovements(ledger).slice(0, 5);
  const recent = recentMovements(ledger, null, 5);
  const roomName = (id: string) => ledger.roomById.get(id)?.name || '?';
  const loose = ledger.toSort.filter((i) => i.type === 'movement').length;
  const gaps = ledger.toSort.filter((i) => i.type === 'gap').map((i) => (i.type === 'gap' ? i.place.place.name : ''));
  const details = [
    loose ? `${loose} opération${loose > 1 ? 's' : ''} sans room` : '',
    gaps.length ? `écart sur ${gaps.join(', ')}` : '',
    ledger.toComplete.length ? `${ledger.toComplete.length} à compléter` : '',
  ].filter(Boolean);
  const floors = data.floors.filter((f) => !f.archived_at).sort((a, b) => a.position - b.position);
  const loneRooms = ledger.rooms.filter((r) => !r.floor_id || !floors.some((f) => f.id === r.floor_id));
  const unknown = ledger.places.filter((p) => p.balance === null).length;
  const objectives = activeObjectives(data.objectives);
  const main = objectives[0];
  const debts = debtTotals(data, 'owe');
  const owed = debtTotals(data, 'owed');
  // L'objectif « Sortir de mes dettes » suit le reste réel des dettes notées.
  const debtGoal = main?.kind === 'debts' && debts.total > 0;
  const soon = activeSchedules(data.schedules).filter((s) => daysUntil(s.next_due) <= 7);
  const plan = main
    ? debtGoal
      ? objectivePlan(main, ledger, new Date(), { done: debts.paid, total: debts.total })
      : objectivePlan(main, ledger)
    : null;
  const others =
    objectives.length > 1 ? ` +${objectives.length - 1} autre${objectives.length > 2 ? 's' : ''} objectif.` : '';
  const planSentence = main && plan ? planText(main, plan) + others : '';

  return (
    <div className="stack">
      <header className="home-header">
        <div>
          <span className="muted small">
            {greeting()} {data.profile.full_name}
            {app.demo && ' · démo'}
          </span>
          <h1>Home</h1>
        </div>
        <button
          type="button"
          className="icon-btn initial"
          aria-label="Mon profil"
          onClick={() => go({ name: 'profile' })}
        >
          {app.imageSrc(data.profile.avatar_path || null) ? (
            <Avatar
              name={data.profile.full_name || 'F'}
              color="#0E7C66"
              src={app.imageSrc(data.profile.avatar_path || null)}
              size={44}
              round
            />
          ) : (
            (data.profile.full_name || 'F').slice(0, 1).toUpperCase()
          )}
        </button>
      </header>

      <section className="card stack-sm">
        <div className="split">
          <div>
            <span className="label">{perso?.owesTotal ? 'Perso, prêts déduits' : 'Libre (Perso)'}</span>
            <strong className={free < 0 ? 'figure xl neg' : 'figure xl green'}>{money(free)}</strong>
            {perso && perso.owesTotal > 0 && (
              <small className="muted">
                {money(perso.free)} disponible · doit{' '}
                {perso.owes.map((l) => `${money(l.amount)} à ${roomName(l.room)}`).join(', ')}
              </small>
            )}
            {perso && perso.owedTotal > 0 && <small className="muted">On lui doit {money(perso.owedTotal)}</small>}
          </div>
          <div className="split-right">
            <span className="label">Total de tes lieux</span>
            <strong className="figure lg">{money(ledger.total)}</strong>
          </div>
        </div>
        {ledger.places.length > 0 && (
          <p className="reliability">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {ledger.reliability}&nbsp;% vérifié
              {ledger.lastVerified &&
                ` · ${ledger.lastVerified.place.name} vérifié ${relativeDay(ledger.lastVerified.at)}`}
              {unknown > 0 && ` · ${unknown} lieu${unknown > 1 ? 'x' : ''} au solde inconnu`}
            </span>
          </p>
        )}
        {details.length > 0 && (
          <button type="button" className="clarify-banner" onClick={() => go({ name: 'clarify' })}>
            <span className="banner-icon">
              <AlertCircle size={16} aria-hidden="true" />
            </span>
            <span className="grow">
              <strong>{ledger.clarifyTotal ? `${money(ledger.clarifyTotal)} à clarifier` : 'À compléter'}</strong>
              <small>{details.join(' · ')}</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </section>

      {soon.length > 0 && (
        <section className="card stack-sm">
          <div className="row">
            <h2 className="grow">À venir</h2>
            <button type="button" className="link" onClick={() => go({ name: 'soon' })}>
              Tout voir
            </button>
          </div>
          {soon.slice(0, 3).map((s) => {
            const day = new Date(s.next_due + 'T12:00');
            const late = daysUntil(s.next_due) < 0;
            const place = s.place_id ? ledger.placeById.get(s.place_id)?.place.name : null;
            return (
              <button type="button" key={s.id} className="due-row" onClick={() => go({ name: 'soon' })}>
                <span className={late ? 'date-pill late' : 'date-pill'}>
                  <b>{day.getDate()}</b>
                  <small>{day.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').toUpperCase()}</small>
                </span>
                <span className="grow">
                  <strong>{s.name}</strong>
                  <small className={late ? 'late' : 'muted'}>
                    {dueLabel(s.next_due)}
                    {place && ` · ${place}`}
                    {s.direction === 'in' && ' · à recevoir'}
                  </small>
                </span>
                <b className={s.direction === 'in' ? 'figure green' : 'figure'}>
                  {s.direction === 'in' ? '+' : ''}
                  {s.amount_estimated ? '~' : ''}
                  {money(s.amount)}
                </b>
              </button>
            );
          })}
          {soon.length > 3 && (
            <small className="muted">
              et {soon.length - 3} autre{soon.length > 4 ? 's' : ''} cette semaine
            </small>
          )}
        </section>
      )}

      {main ? (
        <button type="button" className="goal-card" onClick={() => go({ name: debtGoal ? 'debts' : 'objectives' })}>
          <span className="row">
            <span className="grow">Objectif prioritaire</span>
            {plan?.progress != null && <span>{plan.progress}&nbsp;%</span>}
          </span>
          <strong>{main.name}</strong>
          {plan?.progress != null && (
            <span className="goal-bar" aria-hidden="true">
              <i style={{ width: `${plan.progress}%` }} />
            </span>
          )}
          <small>{planSentence}</small>
        </button>
      ) : (
        <section className="card stack-sm">
          <h2>Quel est ton objectif ?</h2>
          <p className="muted">Sortir de tes dettes, épargner pour une voiture… Choisis ce qui compte pour toi.</p>
          <button type="button" className="primary" onClick={() => go({ name: 'objective' })}>
            Choisir mon objectif
          </button>
        </section>
      )}

      <section className="card stack-sm debts-card">
        <div className="row">
          <span className="banner-icon green">
            <HandCoins size={18} aria-hidden="true" />
          </span>
          <h2 className="grow">Dettes et créances</h2>
        </div>
        {debts.total + owed.total > 0 ? (
          <div className="two">
            <button type="button" className="debt-half" onClick={() => go({ name: 'debts', direction: 'owe' })}>
              <span className="label">Je dois</span>
              <strong className="figure md">{money(debts.left)}</strong>
              {debts.total > 0 && <DebtProgress paid={debts.paid} total={debts.total} />}
            </button>
            <button type="button" className="debt-half" onClick={() => go({ name: 'debts', direction: 'owed' })}>
              <span className="label">On me doit</span>
              <strong className="figure md green">{money(owed.left)}</strong>
              {owed.total > 0 && <DebtProgress paid={owed.paid} total={owed.total} />}
            </button>
          </div>
        ) : (
          <button type="button" className="ghost-row" onClick={() => go({ name: 'debts' })}>
            <span className="grow muted">
              Tu dois de l’argent, ou quelqu’un t’en doit ? Note-le ici, ou directement avec le +.
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </section>

      <section className="stack-sm">
        <div className="house-title">
          <svg width="22" height="18" viewBox="0 0 44 26" fill="none" aria-hidden="true">
            <path d="M2 14 22 2l20 12M7 11v13h30V11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <h2 className="grow">Ta maison</h2>
          <span className="muted small">
            {ledger.rooms.length} room{ledger.rooms.length > 1 ? 's' : ''}
            {floors.length ? ` · ${floors.length} floor${floors.length > 1 ? 's' : ''}` : ''}
          </span>
          <button
            type="button"
            className="icon-btn small soft"
            aria-label="Nouvelle room"
            onClick={() => go({ name: 'newRoom' })}
          >
            <Plus size={18} />
          </button>
        </div>
        <div className="tiles">
          {loneRooms.map((r) => (
            <button type="button" key={r.id} className="tile" onClick={() => go({ name: 'room', id: r.id })}>
              <span className="tile-top" style={{ background: tint(r.color) }}>
                <Avatar
                  name={r.name}
                  color={r.color}
                  src={app.imageSrc(r.image_path)}
                  size={30}
                  round={r.kind === 'personal'}
                />
              </span>
              <span className="tile-body">
                <strong>{r.name}</strong>
                <span className={roomPosition(ledger, r.id).net < 0 ? 'neg' : ''}>
                  {money(roomPosition(ledger, r.id).net)}
                </span>
              </span>
            </button>
          ))}
          {floors.map((f) => {
            const s = floorSummary(ledger, f.id);
            const net = floorNet(ledger, new Set(s.rooms.map((r) => r.id)), s.free);
            return (
              <button type="button" key={f.id} className="tile" onClick={() => go({ name: 'floor', id: f.id })}>
                <span className="tile-top stack-bars" style={{ background: tint(f.color) }}>
                  {app.imageSrc(f.image_path) ? (
                    <Avatar name={f.name} color={f.color} src={app.imageSrc(f.image_path)} size={30} />
                  ) : (
                    [22, 30, 16].map((h, i) => (
                      <i key={i} style={{ height: h, background: f.color, opacity: 1 - i * 0.22 }} />
                    ))
                  )}
                </span>
                <span className="tile-body">
                  <strong>{f.name}</strong>
                  <span className={net < 0 ? 'neg' : ''}>{money(net)}</span>
                  <span>
                    Floor · {s.rooms.length} room{s.rooms.length > 1 ? 's' : ''}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="stack-sm">
        <div className="section-head">
          <h2>Dernières opérations</h2>
          <button type="button" className="link" onClick={() => go({ name: 'operations' })}>
            Tout voir
          </button>
        </div>
        <MovementList ledger={ledger} movements={recent} roomId={null} onOpen={(id) => go({ name: 'complete', id })} />
        {recent.length > 0 && (
          <button type="button" className="ghost small" onClick={() => go({ name: 'operations' })}>
            Voir toutes les opérations
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </section>

      {lastLoans.length > 0 && (
        <section className="stack-sm">
          <div className="section-head">
            <h2>Prêts entre rooms</h2>
            <button type="button" className="link" onClick={() => go({ name: 'roomLoans' })}>
              Tout voir
            </button>
          </div>
          <div className="card stack-sm">
            {loans.slice(0, 5).map((l) => (
              <LoanLine key={`${l.borrower}-${l.lender}`} ledger={ledger} loan={l} go={go} />
            ))}
            {loans.length === 0 && <p className="muted small">Tout est remboursé entre tes rooms.</p>}
          </div>
          <span className="label">Derniers prêts et remboursements</span>
          <MovementList
            ledger={ledger}
            movements={lastLoans}
            roomId={null}
            onOpen={(id) => go({ name: 'complete', id })}
          />
        </section>
      )}

      {ledger.places.length === 0 && (
        <section className="card stack-sm">
          <h2>Ajoute ton premier lieu</h2>
          <p className="muted">Wave, Orange Money, espèces… Dis-nous où est ton argent pour voir ton total.</p>
          <button type="button" className="primary" onClick={() => go({ name: 'newPlace' })}>
            Ajouter un lieu
          </button>
        </section>
      )}
    </div>
  );
}
