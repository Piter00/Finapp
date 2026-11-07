'use client';

import { useState } from 'react';
import { palette, placeKindLabels } from '@/lib/constants';
import { opening } from '@/lib/movements';
import type { CheckStatus, Place, PlaceKind } from '@/lib/types';
import { AmountInput, Avatar, Chips, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

const kindColors: Record<PlaceKind, string> = {
  mobile_money: '#1D7FC4',
  bank: '#2D3A4A',
  cash: '#5C6B3A',
  card: '#3B3F8F',
  safe: '#6B4E9B',
  other: '#7B8C88',
};

/** Ajouter un lieu : nom, type, couleur et solde de départ (vérifié, estimé ou inconnu). */
export function NewPlace({ app, data, ledger, back, run }: ViewProps) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<PlaceKind>('mobile_money');
  const [color, setColor] = useState(kindColors.mobile_money);
  const [status, setStatus] = useState<CheckStatus>('estimated');
  const [amount, setAmount] = useState('');
  const [roomId, setRoomId] = useState<string | null>(ledger.personal?.id || null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const ok = await run(async () => {
      const now = new Date().toISOString();
      const place = await app.insertRow<Omit<Place, 'id'>>('places', {
        kind,
        name: name.trim().slice(0, 60),
        color,
        image_path: null,
        position: data.places.length,
        archived_at: null,
      });
      const value = status === 'unknown' ? null : Number(amount) || 0;
      await app.insertRow('balance_checks', {
        place_id: place.id,
        status,
        amount: value,
        computed_amount: null,
        checked_at: now,
      });
      if (value && roomId) await app.saveMovements([opening({ placeId: place.id, roomId, amount: value, at: now })]);
    }, 'Lieu ajouté');
    setBusy(false);
    if (ok) back();
  };

  return (
    <form className="stack" onSubmit={submit}>
      <ScreenHeader title="Nouveau lieu" onBack={back} />
      <div className="row">
        <Avatar name={name || '?'} color={color} size={48} />
        <label className="field grow">
          <span>Nom</span>
          <input
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Wave, Moov Money, tirelire…"
          />
        </label>
      </div>
      <div className="field">
        <span>Type</span>
        <Chips
          label="Type de lieu"
          value={kind}
          onChange={(k) => {
            if (!k) return;
            setKind(k);
            setColor(kindColors[k]);
          }}
          options={(Object.keys(placeKindLabels) as PlaceKind[]).map((k) => ({ value: k, label: placeKindLabels[k] }))}
        />
      </div>
      <div className="field">
        <span>Couleur</span>
        <div className="swatches" role="group" aria-label="Couleur">
          {[...new Set([kindColors[kind], ...palette.map((p) => p.hex)])].map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Couleur ${hex}`}
              aria-pressed={color === hex}
              className={color === hex ? 'swatch on' : 'swatch'}
              style={{ background: hex }}
              onClick={() => setColor(hex)}
            />
          ))}
        </div>
      </div>
      <section className="card stack-sm">
        <h2>Combien dessus aujourd’hui ?</h2>
        <Segmented
          label="Solde de départ"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'verified', label: 'Vu dans l’appli' },
            { value: 'estimated', label: 'À peu près' },
            { value: 'unknown', label: 'Je ne sais pas' },
          ]}
        />
        {status !== 'unknown' && (
          <>
            <AmountInput
              label={status === 'verified' ? 'Solde affiché' : 'Environ'}
              value={amount}
              onChange={setAmount}
            />
            {ledger.rooms.length > 1 && (
              <>
                <span className="label">Cet argent appartient à</span>
                <Chips
                  label="Room"
                  value={roomId}
                  onChange={setRoomId}
                  options={ledger.rooms.map((r) => ({ value: r.id, label: r.name }))}
                />
              </>
            )}
          </>
        )}
      </section>
      <button className="primary full big" disabled={busy || !name.trim()}>
        Ajouter le lieu
      </button>
    </form>
  );
}
