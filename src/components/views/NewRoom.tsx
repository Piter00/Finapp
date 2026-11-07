'use client';

import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { palette } from '@/lib/constants';
import { tint } from '@/lib/format';
import type { Floor, Room } from '@/lib/types';
import { Avatar, Chips, ScreenHeader } from '../ui';
import type { ViewProps } from './types';

/** Nouvelle room (ou modification) : nom, image ou couleur, floor facultatif, aperçu en direct. */
export function NewRoom({
  app,
  data,
  ledger,
  back,
  replace,
  run,
  floorId,
  editId,
}: ViewProps & { floorId?: string; editId?: string }) {
  const editing = editId ? ledger.roomById.get(editId) : undefined;
  const [name, setName] = useState(editing?.name || '');
  const [color, setColor] = useState(editing?.color || palette[1].hex);
  const [image, setImage] = useState<string | null>(editing?.image_path || null);
  const [floor, setFloor] = useState<string | null>(editing ? editing.floor_id || 'none' : floorId || 'none');
  const [floorName, setFloorName] = useState('');
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const floors = data.floors.filter((f) => !f.archived_at);
  const personal = editing?.kind === 'personal';

  const pickImage = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    await run(async () => setImage(await app.uploadImage(f)));
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const ok = await run(
      async () => {
        let floor_id = floor === 'none' ? null : floor;
        if (floor === 'new') {
          const created = await app.insertRow<Omit<Floor, 'id'>>('floors', {
            name: floorName.trim() || 'Nouveau floor',
            color,
            image_path: null,
            position: floors.length,
            archived_at: null,
          });
          floor_id = created.id;
        }
        const fields = {
          name: name.trim().slice(0, 60),
          color,
          image_path: image,
          floor_id: personal ? null : floor_id,
        };
        if (editing) await app.updateRow('rooms', editing.id, fields);
        else {
          const room = await app.insertRow<Omit<Room, 'id'>>('rooms', {
            ...fields,
            kind: 'activity',
            position: data.rooms.length,
            archived_at: null,
          });
          replace({ name: 'room', id: room.id });
        }
      },
      editing ? 'Room modifiée' : 'Room créée',
    );
    setBusy(false);
    if (ok && editing) back();
  };

  const floorLabel =
    floor === 'none' || personal
      ? personal
        ? 'Room perso'
        : 'Room activité'
      : floor === 'new'
        ? `Floor ${floorName || '(à nommer)'}`
        : `Floor ${floors.find((f) => f.id === floor)?.name}`;

  return (
    <form className="stack" onSubmit={submit}>
      <ScreenHeader title={editing ? 'Modifier la room' : 'Nouvelle room'} onBack={back} />
      <div className="tile preview" aria-label="Aperçu de la tuile">
        <span className="tile-top" style={{ background: tint(color) }}>
          <Avatar name={name || '?'} color={color} src={app.imageSrc(image)} size={34} />
        </span>
        <span className="tile-body">
          <strong>{name || 'Ta room'}</strong>
          <span>{floorLabel}</span>
        </span>
      </div>

      <label className="field">
        <span>Nom</span>
        <input
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Boutique Ama"
        />
      </label>

      <div className="field">
        <span>Image</span>
        <div className="row wrap">
          <button type="button" className="outline small" onClick={() => file.current?.click()} disabled={busy}>
            <ImagePlus size={18} aria-hidden="true" /> {image ? 'Changer l’image' : 'Photo ou logo'}
          </button>
          {image && (
            <button type="button" className="ghost small" onClick={() => setImage(null)}>
              <X size={16} aria-hidden="true" /> Retirer
            </button>
          )}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
        </div>
        <small className="muted">
          Réduite à moins de 100 Ko pour rester légère. Sans image : couleur et initiales.
        </small>
      </div>

      <div className="field">
        <span>Couleur</span>
        <div className="swatches" role="group" aria-label="Couleur">
          {palette.map((p) => (
            <button
              key={p.hex}
              type="button"
              aria-label={`Couleur ${p.label}`}
              aria-pressed={color === p.hex}
              className={color === p.hex ? 'swatch on' : 'swatch'}
              style={{ background: p.hex }}
              onClick={() => setColor(p.hex)}
            />
          ))}
        </div>
      </div>

      {!personal && (
        <div className="field">
          <span>
            Ranger dans un floor <small className="muted">(facultatif)</small>
          </span>
          <Chips
            label="Floor"
            value={floor}
            onChange={(v) => setFloor(v || 'none')}
            options={[
              { value: 'none', label: 'Aucun' },
              ...floors.map((f) => ({ value: f.id, label: f.name })),
              { value: 'new', label: 'Nouveau floor' },
            ]}
          />
          {floor === 'new' && (
            <input
              value={floorName}
              onChange={(e) => setFloorName(e.target.value)}
              placeholder="Nom du floor, ex. E-commerce"
            />
          )}
        </div>
      )}

      {!personal && (
        <p className="note-card">
          Une room d’activité a ses propres chiffres : son argent lui appartient. Seul ce qu’elle te verse revient dans
          ta room Perso.
        </p>
      )}
      <button className="primary full big" disabled={busy || !name.trim()}>
        {editing ? 'Enregistrer' : 'Créer la room'}
      </button>
    </form>
  );
}
