'use client';

import { useState } from 'react';
import { Archive, PencilLine, Trash2 } from 'lucide-react';
import { palette, placeKindLabels } from '@/lib/constants';
import { startOf } from '@/lib/corrections';
import { money } from '@/lib/format';
import { opening } from '@/lib/movements';
import type { CheckStatus, Place, PlaceKind } from '@/lib/types';
import { AmountInput, Avatar, Chips, ImagePicker, ScreenHeader, Segmented } from '../ui';
import type { ViewProps } from './types';

const kindColors: Record<PlaceKind, string> = {
  mobile_money: '#1D7FC4',
  bank: '#2D3A4A',
  cash: '#5C6B3A',
  card: '#3B3F8F',
  safe: '#6B4E9B',
  other: '#7B8C88',
};

/**
 * Ajouter un lieu (nom, type, logo ou couleur, solde de départ) ou le modifier.
 * En modification : archiver un lieu qui n'existe plus (compte fermé, carte expirée) ou le
 * supprimer complètement avec ses opérations.
 */
export function NewPlace({ app, data, ledger, go, back, run, editId }: ViewProps & { editId?: string }) {
  const editing = editId ? ledger.placeById.get(editId) : undefined;
  const [name, setName] = useState(editing?.place.name || '');
  const [kind, setKind] = useState<PlaceKind>(editing?.place.kind || 'mobile_money');
  const [color, setColor] = useState(editing?.place.color || kindColors.mobile_money);
  const [image, setImage] = useState<string | null>(editing?.place.image_path || null);
  const [status, setStatus] = useState<CheckStatus>('estimated');
  const [amount, setAmount] = useState('');
  const [roomId, setRoomId] = useState<string | null>(ledger.personal?.id || null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const pickImage = async (f: File) => {
    setBusy(true);
    await run(async () => setImage(await app.uploadImage(f)));
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const fields = { kind, name: name.trim().slice(0, 60), color, image_path: image };
    const ok = editing
      ? await run(() => app.updateRow('places', editing.place.id, fields), 'Lieu modifié')
      : await run(async () => {
          const now = new Date().toISOString();
          const place = await app.insertRow<Omit<Place, 'id'>>('places', {
            ...fields,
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
          if (value && roomId)
            await app.saveMovements([opening({ placeId: place.id, roomId, amount: value, at: now })]);
        }, 'Lieu ajouté');
    setBusy(false);
    if (ok) back();
  };

  const archived = !!editing?.place.archived_at;
  const balance = editing?.balance ?? null;
  const start = editing ? startOf(ledger, editing.place.id) : null;
  const operations = editing
    ? new Set(data.entries.filter((e) => e.place_id === editing.place.id).map((e) => e.movement_id)).size
    : 0;

  const archive = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(
      () => app.updateRow('places', editing.place.id, { archived_at: archived ? null : new Date().toISOString() }),
      archived ? 'Lieu réactivé' : 'Lieu archivé. Son historique est gardé.',
    );
    setBusy(false);
    if (ok) back();
  };

  const remove = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(() => app.deletePlace(editing.place.id), 'Lieu supprimé');
    setBusy(false);
    if (ok) back();
  };

  return (
    <div className="stack">
      <form className="stack" onSubmit={submit}>
        <ScreenHeader title={editing ? 'Modifier le lieu' : 'Nouveau lieu'} onBack={back} />
        <div className="row">
          <Avatar name={name || '?'} color={color} src={app.imageSrc(image)} size={48} />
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
          <span>Logo</span>
          <ImagePicker
            hasImage={!!image}
            busy={busy}
            onPick={pickImage}
            onClear={() => setImage(null)}
            label="Importer un logo"
          />
          <small className="muted">
            Le logo de ton opérateur ou de ta banque, pour le reconnaître d’un coup d’œil. Sans logo : couleur et
            initiales.
          </small>
        </div>
        <div className="field">
          <span>Type</span>
          <Chips
            label="Type de lieu"
            value={kind}
            onChange={(k) => {
              if (!k) return;
              setKind(k);
              if (!editing) setColor(kindColors[k]);
            }}
            options={(Object.keys(placeKindLabels) as PlaceKind[]).map((k) => ({
              value: k,
              label: placeKindLabels[k],
            }))}
          />
        </div>
        <div className="field">
          <span>Couleur</span>
          <div className="swatches" role="group" aria-label="Couleur">
            {[...new Set([color, kindColors[kind], ...palette.map((p) => p.hex)])].map((hex) => (
              <button
                type="button"
                key={hex}
                aria-label={`Couleur ${hex}`}
                aria-pressed={color === hex}
                className={color === hex ? 'swatch on' : 'swatch'}
                style={{ background: hex }}
                onClick={() => setColor(hex)}
              />
            ))}
          </div>
        </div>
        {!editing && (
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
        )}
        <button type="submit" className="primary full big" disabled={busy || !name.trim()}>
          {editing ? 'Enregistrer' : 'Ajouter le lieu'}
        </button>
      </form>

      {editing && !archived && start !== null && (
        <section className="card stack-sm">
          <h2>Solde de départ</h2>
          <p className="muted small">
            Tu as noté {money(start)} au départ. Un montant mal tapé se corrige ici, sans dépense ni entrée.
          </p>
          <button type="button" className="outline" onClick={() => go({ name: 'fixStart', placeId: editing.place.id })}>
            <PencilLine size={16} aria-hidden="true" /> Corriger le solde de départ
          </button>
        </section>
      )}

      {editing && (
        <section className="card stack-sm">
          <h2>{archived ? 'Lieu archivé' : 'Ce lieu n’existe plus ?'}</h2>
          {archived ? (
            <p className="muted small">
              Il n’apparaît plus dans tes lieux ni dans ton total. Ses opérations passées restent dans ton historique.
            </p>
          ) : (
            <p className="muted small">
              Compte fermé, carte expirée… Archive-le : il disparaît de tes lieux, mais ses opérations passées restent
              justes.
            </p>
          )}
          {!archived && !!balance && (
            <div className="note-card">
              Il reste <strong>{money(balance)}</strong> dessus d’après FinApp. Transfère-le vers un autre lieu, ou
              vérifie le solde s’il est déjà à 0, avant d’archiver.
              <div className="two" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="outline small"
                  onClick={() => go({ name: 'transfer', mode: 'places', from: editing.place.id })}
                >
                  Transférer
                </button>
                <button
                  type="button"
                  className="outline small"
                  onClick={() => go({ name: 'verify', placeId: editing.place.id })}
                >
                  Vérifier le solde
                </button>
              </div>
            </div>
          )}
          <button type="button" className="outline" onClick={archive} disabled={busy || (!archived && !!balance)}>
            <Archive size={16} aria-hidden="true" /> {archived ? 'Réactiver ce lieu' : 'Archiver ce lieu'}
          </button>

          {!confirmDelete ? (
            <button type="button" className="ghost danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> Supprimer complètement
            </button>
          ) : (
            <div className="note-card danger-card stack-sm" role="alert">
              <strong>Supprimer {editing.place.name} pour de bon ?</strong>
              <span>
                {operations
                  ? `Ses ${operations} opération${operations > 1 ? 's' : ''} seront effacée${operations > 1 ? 's' : ''} aussi, y compris les transferts avec tes autres lieux : les soldes de tes rooms et de ces lieux peuvent changer. C’est définitif.`
                  : 'Aucune opération n’y est liée. C’est définitif.'}
              </span>
              <div className="two">
                <button type="button" className="outline small" onClick={() => setConfirmDelete(false)}>
                  Annuler
                </button>
                <button type="button" className="primary small danger-btn" onClick={remove} disabled={busy}>
                  Supprimer
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
