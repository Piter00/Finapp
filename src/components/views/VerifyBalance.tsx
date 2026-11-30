'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { money } from '@/lib/format';
import { restartFrom } from '@/lib/gap';
import { richestRoom } from '@/lib/treasury';
import { Avatar, Keypad, ScreenHeader } from '../ui';
import type { ViewProps } from './types';

/** Vérifier un solde : ce que montre l'appli du lieu, et l'écart calculé en direct. */
export function VerifyBalance({ app, ledger, back, replace, run, placeId }: ViewProps & { placeId: string }) {
  const state = ledger.placeById.get(placeId);
  const [amount, setAmount] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!state) return <p className="empty">Ce lieu n’existe plus.</p>;
  const { place } = state;
  const expected = state.balance;
  const value = Number(amount) || 0;
  const diff = expected === null ? null : value - expected;

  const confirm = async () => {
    setBusy(true);
    let id: string | null = null;
    const ok = await run(async () => {
      ({ id } = await app.insertRow('balance_checks', {
        place_id: place.id,
        status: 'verified',
        amount: value,
        computed_amount: expected,
        checked_at: new Date().toISOString(),
      }));
    });
    setBusy(false);
    if (ok) setDone(id);
  };

  /** « Je repars de ce solde » : l'écart est rangé d'un coup en « Remise à niveau ». */
  const restart = async () => {
    const roomId = richestRoom(ledger, place.id);
    if (!roomId) return;
    setBusy(true);
    const ok = await run(() => app.saveMovements([restartFrom(state, roomId)]), `${place.name} est à jour`);
    setBusy(false);
    if (ok) back();
  };

  if (done) {
    const gap = state.gap;
    const quick = gap !== 0 && !state.firstKnown;
    return (
      <div className="stack">
        <ScreenHeader title={`${place.name} vérifié`} onBack={back} />
        <div className="saved card">
          <span className="big-icon">
            <Check size={34} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <h2>Solde de référence : {money(value)}</h2>
          <p className="muted">
            {gap === 0
              ? 'Aucun écart : tes opérations sont à jour.'
              : state.firstKnown
                ? `C’est ta première vérification de ${place.name}. Dis à quelle room appartiennent ces ${money(gap)}.`
                : `Il y a un écart de ${money(Math.abs(gap))}. Tu peux repartir de ce solde sans rien justifier, ou chercher d’où il vient.`}
          </p>
          {quick && (
            <>
              <button type="button" className="primary full" onClick={restart} disabled={busy}>
                Je repars de ce solde
              </button>
              <small className="muted">
                Une ligne « Remise à niveau » de {money(Math.abs(gap))} est notée. Elle ne compte ni comme une dépense
                ni comme une entrée du mois.
              </small>
            </>
          )}
          {gap !== 0 && (
            <button
              type="button"
              className={quick ? 'outline full' : 'primary full'}
              onClick={() => replace({ name: 'gap', placeId: place.id })}
            >
              {state.firstKnown ? 'Ranger ce solde' : 'Chercher d’où vient l’écart'}
            </button>
          )}
          <button type="button" className={gap !== 0 ? 'ghost full' : 'primary full'} onClick={back}>
            {gap !== 0 ? 'Plus tard' : 'Terminé'}
          </button>
          {gap !== 0 && (
            <button type="button" className="ghost full" onClick={() => replace({ name: 'fixCheck', checkId: done })}>
              J’ai mal tapé le solde
            </button>
          )}
        </div>
      </div>
    );
  }

  let title = 'Tape le solde affiché.';
  let text = '';
  let tone = 'amber-card';
  if (diff === null) {
    title = 'Première vérification';
    text = `On ne connaissait pas encore ce solde. Il deviendra ta référence pour ${place.name}.`;
    tone = 'soft-card';
  } else if (!amount) {
    text = `D’après tes opérations, on attend ${money(expected!)}.`;
    tone = 'soft-card';
  } else if (diff === 0) {
    title = 'Pile juste.';
    text = 'Tes opérations sont à jour.';
    tone = 'green-card';
  } else if (diff < 0) {
    title = `Il manque ${money(-diff)}.`;
    text = 'Peut-être une dépense pas notée. L’écart ira dans « à clarifier », rien n’est caché.';
  } else {
    title = `Il y a ${money(diff)} de plus.`;
    text = 'Peut-être une entrée pas notée. L’écart ira dans « à clarifier ».';
  }

  return (
    <div className="stack">
      <ScreenHeader title={`Vérifier ${place.name}`} onBack={back} />
      <div className="row">
        <Avatar name={place.name} color={place.color} src={app.imageSrc(place.image_path)} />
        <strong className="grow">Que montre ton appli {place.name} ?</strong>
      </div>
      <div className="amount-display">
        <strong>{money(value)}</strong>
        {expected !== null && <span>D’après tes opérations, on attendait {money(expected)}</span>}
      </div>
      <div className={`card ${tone} stack-xs`} aria-live="polite">
        <strong>{title}</strong>
        {text && <span>{text}</span>}
      </div>
      <Keypad value={amount} onChange={setAmount} />
      <button type="button" className="primary full big" onClick={confirm} disabled={busy || amount === ''}>
        C’est bien mon solde
      </button>
    </div>
  );
}
