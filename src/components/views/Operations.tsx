'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { money } from '@/lib/format';
import { filterOperations, operationMonths, type OperationKindFilter } from '@/lib/history';
import { Chips, ScreenHeader } from '../ui';
import { MovementList, movementTitle } from './MovementList';
import type { ViewProps } from './types';

const PAGE = 40;

const kinds: { value: OperationKindFilter; label: string }[] = [
  { value: 'expense', label: 'Sorties' },
  { value: 'income', label: 'Entrées' },
  { value: 'transfer', label: 'Transferts' },
  { value: 'loan', label: 'Entre rooms' },
  { value: 'other', label: 'Soldes et dettes' },
];

const monthLabel = (key: string) => {
  const label = new Date(`${key}-15T12:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Toutes les opérations de la maison, avec filtres et recherche. Toucher une ligne permet de la corriger. */
export function Operations({
  ledger,
  go,
  back,
  roomId: initialRoom,
  placeId: initialPlace,
}: ViewProps & { roomId?: string; placeId?: string }) {
  const [roomId, setRoomId] = useState(initialRoom || '');
  const [placeId, setPlaceId] = useState(initialPlace || '');
  const [month, setMonth] = useState('');
  const [kind, setKind] = useState<OperationKindFilter | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const list = useMemo(
    () => filterOperations(ledger, { roomId, placeId, month, kind, query }, (m) => movementTitle(ledger, m)),
    [ledger, roomId, placeId, month, kind, query],
  );
  const months = useMemo(() => operationMonths(ledger), [ledger]);
  const places = [...ledger.places, ...ledger.archivedPlaces];

  // Entrées et sorties de la sélection (hors transferts et mouvements entre rooms, qui ne changent pas le total).
  let income = 0;
  let expense = 0;
  for (const m of list) {
    if (m.kind !== 'expense' && m.kind !== 'income') continue;
    for (const e of ledger.entriesOf.get(m.id) || []) {
      if (roomId && e.room_id !== roomId) continue;
      if (placeId && e.place_id !== placeId) continue;
      if (e.amount > 0) income += e.amount;
      else expense -= e.amount;
    }
  }
  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE);
  };

  return (
    <div className="stack">
      <ScreenHeader title="Toutes les opérations" subtitle="Touche une opération pour la corriger" onBack={back} />

      <section className="card stack-sm">
        <label className="field search-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Rechercher"
            value={query}
            onChange={(e) => reset(() => setQuery(e.target.value))}
            placeholder="Note, catégorie, montant…"
          />
        </label>
        <Chips label="Type" value={kind} onChange={(v) => reset(() => setKind(v))} options={kinds} allowNone />
        <div className="two">
          <label className="field">
            <span>Room</span>
            <select value={roomId} onChange={(e) => reset(() => setRoomId(e.target.value))}>
              <option value="">Toutes</option>
              {ledger.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Lieu</span>
            <select value={placeId} onChange={(e) => reset(() => setPlaceId(e.target.value))}>
              <option value="">Tous</option>
              {places.map((p) => (
                <option key={p.place.id} value={p.place.id}>
                  {p.place.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Mois</span>
          <select value={month} onChange={(e) => reset(() => setMonth(e.target.value))}>
            <option value="">Tous les mois</option>
            {months.map((k) => (
              <option key={k} value={k}>
                {monthLabel(k)}
              </option>
            ))}
          </select>
        </label>
      </section>

      <p className="muted small">
        {list.length} opération{list.length > 1 ? 's' : ''}
        {income > 0 && ` · +${money(income)} d’entrées`}
        {expense > 0 && ` · −${money(expense)} de sorties`}
      </p>

      <MovementList
        ledger={ledger}
        movements={list.slice(0, shown)}
        roomId={roomId || null}
        onOpen={(id) => go({ name: 'complete', id })}
        empty="Aucune opération ne correspond à ces filtres."
      />
      {list.length > shown && (
        <button type="button" className="outline full" onClick={() => setShown(shown + PAGE)}>
          Voir {Math.min(PAGE, list.length - shown)} de plus
        </button>
      )}
    </div>
  );
}
