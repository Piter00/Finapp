'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  canDeleteCheck,
  changeCheck,
  changeStart,
  deleteCheck,
  placeOpenings,
  previewCorrection,
  startOf,
  tiedToCheck,
  type Correction,
} from '@/lib/corrections';
import { money, shortDate } from '@/lib/format';
import type { PlaceState } from '@/lib/treasury';
import { AmountInput, ScreenHeader } from '../ui';
import { movementTitle } from './MovementList';
import type { ViewProps } from './types';

/** Ce que la correction change sur le lieu, en une phrase. */
function effect(before: PlaceState, after: PlaceState | null) {
  if (!after) return '';
  const parts: string[] = [];
  if (after.balance !== before.balance && after.balance !== null)
    parts.push(`Ton solde ${before.place.name} passe à ${money(after.balance)}.`);
  if (after.gap !== before.gap)
    parts.push(after.gap === 0 ? 'L’écart disparaît.' : `Il reste un écart de ${money(Math.abs(after.gap))} à ranger.`);
  return parts.join(' ') || 'Rien ne change.';
}

/**
 * Corriger le solde de départ d'un lieu (noté 10 000 au lieu de 5 000) : ce n'est ni une dépense ni une
 * entrée, le solde de départ change et l'écart se recalcule.
 */
export function FixStart({ app, data, ledger, back, run, placeId }: ViewProps & { placeId: string }) {
  const state = ledger.placeById.get(placeId);
  const start = startOf(ledger, placeId);
  // Proposé : le solde de départ qui annule l'écart actuel.
  const zeroGap =
    start !== null && state ? previewCorrection(data, changeStart(ledger, placeId, start + state.gap), placeId) : null;
  const suggested = start !== null && state && zeroGap?.gap === 0 ? start + state.gap : start;
  const [amount, setAmount] = useState(suggested !== null && suggested >= 0 ? String(suggested) : '');
  const [busy, setBusy] = useState(false);

  if (!state) return <p className="empty">Ce lieu n’existe plus.</p>;
  const { place } = state;
  if (start === null)
    return (
      <div className="stack">
        <ScreenHeader title="Solde de départ" subtitle={place.name} onBack={back} />
        <p className="empty">
          {place.name} n’a pas de solde de départ noté. Vérifie son solde : la première vérification le fixe.
        </p>
      </div>
    );

  const first = placeOpenings(ledger, placeId)[0].m;
  const roomId = ledger.entriesOf.get(first.id)?.[0]?.room_id;
  const roomName = (roomId && ledger.roomById.get(roomId)?.name) || 'sans room';
  const value = Number(amount) || 0;
  const correction = changeStart(ledger, placeId, value);
  const after = previewCorrection(data, correction, placeId);

  const save = async () => {
    setBusy(true);
    const ok = await run(() => app.applyCorrection(correction), 'Solde de départ corrigé');
    setBusy(false);
    if (ok) back();
  };

  return (
    <div className="stack">
      <ScreenHeader title="Corriger le solde de départ" subtitle={place.name} onBack={back} />
      <section className="card soft-card stack-xs">
        <strong>
          Tu avais noté {money(start)} au départ, le {shortDate(first.occurred_at)}
        </strong>
        <span>
          Si c’était un autre montant, corrige-le ici : ce n’est ni une dépense ni une entrée, tes chiffres du mois ne
          bougent pas.
        </span>
      </section>
      <section className="card stack-sm">
        <AmountInput label="Le vrai solde de départ" value={amount} onChange={setAmount} />
        <p className="muted small">La correction va dans la part de {roomName}.</p>
      </section>
      {amount !== '' && value !== start && (
        <div className="card green-card stack-xs" aria-live="polite">
          <span>{effect(state, after)}</span>
        </div>
      )}
      <button
        type="button"
        className="primary full big"
        onClick={save}
        disabled={busy || amount === '' || value === start}
      >
        {busy ? 'Un instant…' : 'Corriger le solde de départ'}
      </button>
    </div>
  );
}

/**
 * Corriger un contrôle (le solde tapé dans « Vérifier un solde ») : changer le montant ou le supprimer.
 * L'écart qu'il avait créé se recalcule ; ce qui avait été rangé pour cet écart est retiré.
 */
export function FixCheck({ app, data, ledger, back, run, checkId }: ViewProps & { checkId: string }) {
  const check = data.checks.find((c) => c.id === checkId);
  const [amount, setAmount] = useState(
    check?.amount !== null && check?.amount !== undefined ? String(check.amount) : '',
  );
  const [busy, setBusy] = useState(false);
  const state = check ? ledger.placeById.get(check.place_id) : null;
  if (!check || !state) return <p className="empty">Ce contrôle n’existe plus.</p>;
  const { place } = state;
  const value = Number(amount) || 0;
  const correction = changeCheck(ledger, check, value);
  const after = previewCorrection(data, correction, place.id);
  const { openings, sorted } = tiedToCheck(ledger, check);
  const removable = canDeleteCheck(ledger, check);

  const apply = async (c: Correction, message: string) => {
    setBusy(true);
    const ok = await run(() => app.applyCorrection(c), message);
    setBusy(false);
    if (ok) back();
  };
  const remove = () => {
    if (!confirm('Supprimer ce contrôle ? Le solde se recalcule à partir du contrôle précédent.')) return;
    apply(deleteCheck(ledger, check), 'Contrôle supprimé');
  };

  return (
    <div className="stack">
      <ScreenHeader
        title="Corriger ce contrôle"
        subtitle={`${place.name} · ${shortDate(check.checked_at)}`}
        onBack={back}
      />
      <section className="card soft-card stack-xs">
        <strong>Tu as noté {money(check.amount || 0)}</strong>
        <span>
          Si ton appli {place.name} affichait un autre montant ce jour-là, corrige-le : l’écart se recalcule tout seul.
        </span>
      </section>
      <section className="card stack-sm">
        <AmountInput label="Le solde qui était affiché" value={amount} onChange={setAmount} />
        {openings.length > 0 && <p className="muted small">Le solde de départ rangé à ce moment suit la correction.</p>}
        {!openings.length && sorted.length > 0 && value !== check.amount && (
          <div className="stack-xs">
            <p className="muted small">Ce que tu avais rangé pour cet écart sera retiré :</p>
            <ul className="plain small">
              {sorted.map((m) => (
                <li key={m.id}>{movementTitle(ledger, m)}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
      {amount !== '' && value !== check.amount && (
        <div className="card green-card stack-xs" aria-live="polite">
          <span>{effect(state, after)}</span>
        </div>
      )}
      <button
        type="button"
        className="primary full big"
        onClick={() => apply(correction, 'Contrôle corrigé')}
        disabled={busy || amount === '' || value === check.amount}
      >
        {busy ? 'Un instant…' : 'Corriger ce contrôle'}
      </button>
      {removable && (
        <button type="button" className="ghost full danger" onClick={remove} disabled={busy}>
          <Trash2 size={16} aria-hidden="true" /> Supprimer ce contrôle
        </button>
      )}
    </div>
  );
}
