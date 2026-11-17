'use client';

import { useState } from 'react';
import { Archive, ArrowLeftRight, Pencil, Plus } from 'lucide-react';
import { VERIFY_AFTER_DAYS } from '@/lib/constants';
import { daysSince, money, relativeDay, shortMoney } from '@/lib/format';
import type { Ledger, PlaceState } from '@/lib/treasury';
import { Avatar } from '../ui';
import type { ViewProps } from './types';

/** État d'un lieu en une ligne, et s'il faut le vérifier. */
export function placeStatus(p: PlaceState) {
  const c = p.lastCheck;
  if (!c || c.status === 'unknown')
    return { text: 'Solde inconnu · vérifie-le quand tu peux', tone: 'amber', due: true };
  const days = daysSince(c.checked_at);
  if (c.status === 'verified' && days < VERIFY_AFTER_DAYS)
    return { text: `Vérifié ${relativeDay(c.checked_at)}`, tone: 'green', due: false };
  const what = c.status === 'verified' ? 'Vérifié' : 'Estimé';
  if (days >= VERIFY_AFTER_DAYS)
    return { text: `${what} · pas vérifié depuis ${days} jours`, tone: 'amber', due: true };
  return { text: `${what} ${relativeDay(c.checked_at)}`, tone: 'muted', due: false };
}

/** Solde affiché d'un lieu : « ~ » si estimé, « ? » si inconnu. */
export const placeBalance = (p: PlaceState) =>
  p.balance === null ? '?' : `${p.lastCheck?.status === 'estimated' ? '~' : ''}${shortMoney(p.balance)}`;

/** Barre de répartition d'un lieu entre ses rooms, avec la part à clarifier. */
export function ShareBar({ ledger, p }: { ledger: Ledger; p: PlaceState }) {
  const parts = [...p.shares.entries()]
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({
      id,
      v,
      name: ledger.roomById.get(id)?.name || 'Room',
      color: ledger.roomById.get(id)?.color || '#7B8C88',
    }));
  const unassigned = p.balance === null ? 0 : p.balance - [...p.shares.values()].reduce((n, v) => n + v, 0);
  if (unassigned > 0) parts.push({ id: 'clarify', v: unassigned, name: 'À clarifier', color: '#F2B544' });
  if (parts.length < 2 && unassigned <= 0) return null;
  return (
    <>
      <div className="share-bar" aria-hidden="true">
        {parts.map((s) => (
          <i key={s.id} style={{ flex: s.v, background: s.color }} />
        ))}
      </div>
      <ul className="legend">
        {parts.map((s) => (
          <li key={s.id} className={s.id === 'clarify' ? 'amber' : ''}>
            <i style={{ background: s.color }} />
            {s.name} {shortMoney(s.v)}
          </li>
        ))}
        {unassigned < 0 && <li className="amber">Écart {money(unassigned)} à clarifier</li>}
      </ul>
    </>
  );
}

/** Lieux : total, chaque lieu avec son solde, son état et sa répartition entre rooms. */
export function Places({ app, ledger, go }: ViewProps) {
  const due = ledger.places.filter((p) => placeStatus(p).due).length;
  const [showArchived, setShowArchived] = useState(false);
  return (
    <div className="stack">
      <header className="home-header">
        <div>
          <span className="muted small">Où est ton argent</span>
          <h1>Lieux</h1>
        </div>
        <button type="button" className="pill-btn" onClick={() => go({ name: 'newPlace' })}>
          <Plus size={16} strokeWidth={2.6} aria-hidden="true" /> Ajouter
        </button>
      </header>

      <section className="card stack-xs">
        <span className="label">Total de tes lieux</span>
        <strong className="figure xl">{money(ledger.total)}</strong>
        <span className="muted small">
          {ledger.reliability}&nbsp;% vérifié cette semaine
          {due > 0 && ` · ${due} lieu${due > 1 ? 'x' : ''} à vérifier`}
        </span>
      </section>

      {ledger.places.map((p) => {
        const status = placeStatus(p);
        return (
          <section key={p.place.id} className="card stack-sm">
            <div className="row">
              <Avatar name={p.place.name} color={p.place.color} src={app.imageSrc(p.place.image_path)} />
              <div className="grow">
                <strong>{p.place.name}</strong>
                <span className={`status ${status.tone}`}>{status.text}</span>
              </div>
              <strong className="figure md">{placeBalance(p)}</strong>
              <button
                type="button"
                className="icon-btn plain"
                aria-label={`Modifier ${p.place.name}`}
                onClick={() => go({ name: 'newPlace', editId: p.place.id })}
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            </div>
            <ShareBar ledger={ledger} p={p} />
            <div className="two">
              <button
                type="button"
                className={status.due ? 'primary small' : 'outline small'}
                onClick={() => go({ name: 'verify', placeId: p.place.id })}
              >
                Vérifier mon solde
              </button>
              <button
                type="button"
                className="outline small"
                onClick={() => go({ name: 'transfer', mode: 'places', from: p.place.id })}
              >
                Transférer
              </button>
            </div>
          </section>
        );
      })}

      {ledger.places.length === 0 && (
        <p className="empty">Aucun lieu pour l’instant. Ajoute ton Wave, ton OM, tes espèces…</p>
      )}

      {ledger.places.length > 1 && (
        <button type="button" className="outline full" onClick={() => go({ name: 'transfer', mode: 'places' })}>
          <ArrowLeftRight size={18} aria-hidden="true" /> Transférer entre deux lieux
        </button>
      )}

      {ledger.archivedPlaces.length > 0 && (
        <section className="stack-sm">
          <button
            type="button"
            className="ghost full"
            onClick={() => setShowArchived(!showArchived)}
            aria-expanded={showArchived}
          >
            <Archive size={16} aria-hidden="true" /> Lieux archivés ({ledger.archivedPlaces.length})
          </button>
          {showArchived &&
            ledger.archivedPlaces.map((p) => (
              <button
                type="button"
                key={p.place.id}
                className="card row archived-place"
                onClick={() => go({ name: 'newPlace', editId: p.place.id })}
              >
                <Avatar name={p.place.name} color={p.place.color} src={app.imageSrc(p.place.image_path)} size={36} />
                <span className="grow">
                  <strong>{p.place.name}</strong>
                  <span className="status muted">Archivé · touche pour le réactiver ou le supprimer</span>
                </span>
              </button>
            ))}
        </section>
      )}
    </div>
  );
}
