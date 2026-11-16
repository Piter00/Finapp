'use client';

import { AlertCircle, CalendarDays, CheckCircle2, ChevronRight, HandCoins, Plus, Target } from 'lucide-react';
import { debtTotals } from '@/lib/debts';
import { greeting, money, percent, relativeDay, tint } from '@/lib/format';
import { activeObjectives, activeSchedules, daysUntil, dueLabel } from '@/lib/schedules';
import { floorSummary } from '@/lib/treasury';
import { DebtProgress } from './Debts';
import { objectiveDetails } from './Objectives';
import { Avatar } from '../ui';
import type { ViewProps } from './types';

/** Home : libre perso, total des lieux, fiabilité, à clarifier et la maison (rooms et floors). */
export function Home({ app, data, ledger, go }: ViewProps) {
  const free = ledger.personal ? ledger.roomFree.get(ledger.personal.id) || 0 : 0;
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
  // L'objectif « Sortir de mes dettes » suit le reste réel des dettes notées.
  const debtGoal = main?.kind === 'debts' && debts.total > 0;
  const soon = activeSchedules(data.schedules).filter((s) => daysUntil(s.next_due) <= 7);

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
        <button className="icon-btn initial" aria-label="Mon profil" onClick={() => go({ name: 'profile' })}>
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
            <span className="label">Libre (Perso)</span>
            <strong className={free < 0 ? 'figure xl neg' : 'figure xl green'}>{money(free)}</strong>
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
          <button className="clarify-banner" onClick={() => go({ name: 'clarify' })}>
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

      {debtGoal ? (
        <button className="card objective-card" onClick={() => go({ name: 'debts' })}>
          <span className="banner-icon green">
            <Target size={18} aria-hidden="true" />
          </span>
          <span className="grow">
            <span className="label">Ton objectif principal</span>
            <strong>{main.name}</strong>
            <small className="muted">
              Reste {money(debts.left)} · {percent(debts.paid, debts.total)} % remboursé
            </small>
            <DebtProgress paid={debts.paid} total={debts.total} />
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ) : main ? (
        <button className="card objective-card" onClick={() => go({ name: 'objectives' })}>
          <span className="banner-icon green">
            <Target size={18} aria-hidden="true" />
          </span>
          <span className="grow">
            <span className="label">Ton objectif principal</span>
            <strong>{main.name}</strong>
            <small className="muted">
              {objectiveDetails(main)}
              {objectives.length > 1 && ` · +${objectives.length - 1} autre${objectives.length > 2 ? 's' : ''}`}
            </small>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ) : (
        <section className="card stack-sm">
          <h2>Quel est ton objectif ?</h2>
          <p className="muted">Sortir de tes dettes, épargner pour une voiture… Choisis ce qui compte pour toi.</p>
          <button className="primary" onClick={() => go({ name: 'objective' })}>
            Choisir mon objectif
          </button>
        </section>
      )}

      {!debtGoal && debts.left > 0 && (
        <button className="card objective-card" onClick={() => go({ name: 'debts' })}>
          <span className="banner-icon">
            <HandCoins size={18} aria-hidden="true" />
          </span>
          <span className="grow">
            <span className="label">Tes dettes</span>
            <strong>Reste {money(debts.left)}</strong>
            <DebtProgress paid={debts.paid} total={debts.total} />
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}

      {soon.length > 0 && (
        <button className="card objective-card" onClick={() => go({ name: 'soon' })}>
          <span className="banner-icon">
            <CalendarDays size={18} aria-hidden="true" />
          </span>
          <span className="grow">
            <span className="label">À venir cette semaine</span>
            {soon.slice(0, 3).map((s) => (
              <small key={s.id} className="due-line">
                <b>{s.name}</b> · {dueLabel(s.next_due)} · {s.direction === 'out' ? '−' : '+'}
                {money(s.amount)}
              </small>
            ))}
            {soon.length > 3 && <small className="muted">et {soon.length - 3} autre(s)</small>}
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}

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
        </div>
        <div className="tiles">
          {loneRooms.map((r) => (
            <button key={r.id} className="tile" onClick={() => go({ name: 'room', id: r.id })}>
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
                <span>{money(ledger.roomFree.get(r.id) || 0)}</span>
              </span>
            </button>
          ))}
          {floors.map((f) => {
            const s = floorSummary(ledger, f.id);
            return (
              <button key={f.id} className="tile" onClick={() => go({ name: 'floor', id: f.id })}>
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
                  <span>
                    Floor · {s.rooms.length} room{s.rooms.length > 1 ? 's' : ''}
                  </span>
                </span>
              </button>
            );
          })}
          <button className="tile add" onClick={() => go({ name: 'newRoom' })}>
            <Plus size={22} aria-hidden="true" />
            <span>Nouvelle room</span>
          </button>
        </div>
      </section>

      {ledger.places.length === 0 && (
        <section className="card stack-sm">
          <h2>Ajoute ton premier lieu</h2>
          <p className="muted">Wave, Orange Money, espèces… Dis-nous où est ton argent pour voir ton total.</p>
          <button className="primary" onClick={() => go({ name: 'newPlace' })}>
            Ajouter un lieu
          </button>
        </section>
      )}
    </div>
  );
}
