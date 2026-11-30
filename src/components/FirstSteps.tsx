'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import type { FinAppState } from '@/hooks/useFinApp';
import { placePresets } from '@/lib/constants';
import { frenchError } from '@/lib/errors';
import { opening } from '@/lib/movements';
import type { CheckStatus, Data, MovementInput, Objective, Place, Room } from '@/lib/types';
import { ObjectiveFields, emptyObjective, type ObjectiveDraft } from './ObjectiveFields';
import { objectiveFields } from './views/ObjectiveEdit';
import { AmountInput, Avatar, Brand, Segmented } from './ui';

type Pick = { on: boolean; status: CheckStatus; amount: string; name: string };

const statusOptions: { value: CheckStatus; label: string }[] = [
  { value: 'verified', label: 'Vu dans l’appli' },
  { value: 'estimated', label: 'À peu près' },
  { value: 'unknown', label: 'Je ne sais pas' },
];

/** Premiers pas après l'inscription : objectif, lieux, soldes de départ, activité. Chaque étape est passable. */
export function FirstSteps({ app, data }: { app: FinAppState; data: Data }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(data.profile.full_name);
  const [picks, setPicks] = useState<Record<string, Pick>>(() =>
    Object.fromEntries(
      placePresets.map((p) => [
        p.name,
        { on: false, status: 'estimated', amount: '', name: p.name === 'Autre' ? '' : p.name },
      ]),
    ),
  );
  const [activity, setActivity] = useState<'no' | 'yes'>('no');
  const [activityName, setActivityName] = useState('');
  const [objective, setObjective] = useState<ObjectiveDraft>(emptyObjective);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const STEPS = 4;

  const chosen = placePresets.filter((p) => picks[p.name].on);
  const update = (key: string, patch: Partial<Pick>) => setPicks((s) => ({ ...s, [key]: { ...s[key], ...patch } }));

  const finish = async () => {
    setBusy(true);
    setError('');
    try {
      const now = new Date().toISOString();
      const perso =
        data.rooms.find((r) => r.kind === 'personal') ||
        (await app.insertRow<Omit<Room, 'id'>>('rooms', {
          kind: 'personal',
          name: 'Perso',
          floor_id: null,
          color: '#0E7C66',
          image_path: null,
          position: 0,
          archived_at: null,
        }));
      let activityRoom: string | null = null;
      if (activity === 'yes' && activityName.trim())
        ({ id: activityRoom } = await app.insertRow<Omit<Room, 'id'>>('rooms', {
          kind: 'activity',
          name: activityName.trim().slice(0, 60),
          floor_id: null,
          color: '#1F4F8A',
          image_path: null,
          position: 1,
          archived_at: null,
        }));
      const openings: MovementInput[] = [];
      for (const [i, preset] of chosen.entries()) {
        const pick = picks[preset.name];
        const place = await app.insertRow<Omit<Place, 'id'>>('places', {
          kind: preset.kind,
          name: (pick.name.trim() || preset.name).slice(0, 60),
          color: preset.color,
          image_path: null,
          position: data.places.length + i,
          archived_at: null,
        });
        const amount = pick.status === 'unknown' ? null : Number(pick.amount) || 0;
        await app.insertRow('balance_checks', {
          place_id: place.id,
          status: pick.status,
          amount,
          computed_amount: null,
          checked_at: now,
        });
        if (amount) openings.push(opening({ placeId: place.id, roomId: perso.id, amount, at: now }));
      }
      if (openings.length) await app.saveMovements(openings);
      if (objective.kind && !data.objectives.some((o) => !o.archived_at))
        await app.insertRow<Omit<Objective, 'id'>>('objectives', {
          ...objectiveFields(objective),
          // « Développer mon activité » suit la room de l'activité créée juste avant.
          room_id: objective.kind === 'business' ? activityRoom : null,
          position: 0,
          achieved_at: null,
          archived_at: null,
        });
      await app.saveProfile({ full_name: name.trim(), onboarding_complete: true });
      app.flash('Ta maison est prête.');
    } catch (err) {
      setError(frenchError(err));
      setBusy(false);
    }
  };

  return (
    <div className="first-steps">
      <div className="steps-top">
        <Brand />
        <div className="dots" aria-label={`Étape ${step} sur ${STEPS}`}>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={n === step ? 'dot current' : n < step ? 'dot done' : 'dot'} />
          ))}
        </div>
      </div>
      <span className="eyebrow">
        Étape {step} sur {STEPS}
      </span>

      {step === 1 && (
        <>
          <h1>Quel est ton objectif ?</h1>
          <p className="muted">
            Ce qui compte le plus pour toi en ce moment. Tu pourras en ajouter d’autres et les classer plus tard.
          </p>
          <ObjectiveFields draft={objective} onChange={setObjective} />
        </>
      )}

      {step === 2 && (
        <>
          <h1>Où est ton argent aujourd’hui ?</h1>
          <p className="muted">Choisis tes lieux. Tu pourras en ajouter d’autres plus tard.</p>
          {!data.profile.full_name && (
            <label className="field">
              <span>Ton prénom</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
            </label>
          )}
          <div className="place-grid">
            {placePresets.map((p) => {
              const on = picks[p.name].on;
              return (
                <button
                  type="button"
                  key={p.name}
                  className={on ? 'place-pick on' : 'place-pick'}
                  aria-pressed={on}
                  onClick={() => update(p.name, { on: !on })}
                >
                  <Avatar name={p.name === 'Autre' ? '+' : p.name} color={p.color} size={40} />
                  <span>{p.name}</span>
                  {on && <Check size={18} className="tick" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          {picks.Autre.on && (
            <label className="field">
              <span>Nom de l’autre lieu</span>
              <input
                value={picks.Autre.name}
                onChange={(e) => update('Autre', { name: e.target.value })}
                placeholder="Tontine, Moov Money…"
              />
            </label>
          )}
        </>
      )}

      {step === 3 && (
        <>
          <h1>Combien sur chacun ?</h1>
          <p className="muted">
            Pas besoin d’être exact. « Je ne sais pas » est une bonne réponse : on vérifiera ensemble.
          </p>
          {!chosen.length && (
            <p className="empty">Tu n’as choisi aucun lieu. Tu pourras en ajouter depuis l’écran Lieux.</p>
          )}
          {chosen.map((p) => {
            const pick = picks[p.name];
            return (
              <div key={p.name} className="card stack-sm">
                <div className="row">
                  <Avatar name={pick.name || p.name} color={p.color} size={36} />
                  <strong className="grow">{pick.name || p.name}</strong>
                </div>
                <Segmented
                  label={`Solde de ${pick.name || p.name}`}
                  options={statusOptions}
                  value={pick.status}
                  onChange={(status) => update(p.name, { status })}
                />
                {pick.status !== 'unknown' && (
                  <AmountInput
                    label={pick.status === 'verified' ? 'Solde affiché' : 'Environ'}
                    value={pick.amount}
                    onChange={(amount) => update(p.name, { amount })}
                  />
                )}
              </div>
            );
          })}
        </>
      )}

      {step === 4 && (
        <>
          <h1>Tu as une activité à côté ?</h1>
          <p className="muted">
            Une boutique, une agence, un petit commerce… Elle aura sa propre room, avec ses chiffres à elle.
          </p>
          <div className="stack-sm">
            {(
              [
                ['no', 'Non, juste moi', 'Tu pourras en créer une plus tard.'],
                ['yes', 'Oui, une activité', 'Tu lui donnes un nom maintenant, le reste plus tard.'],
              ] as const
            ).map(([value, label, sub]) => (
              <button
                type="button"
                key={value}
                className={activity === value ? 'option on' : 'option'}
                aria-pressed={activity === value}
                onClick={() => setActivity(value)}
              >
                <strong>{label}</strong>
                <span>{sub}</span>
              </button>
            ))}
          </div>
          {activity === 'yes' && (
            <label className="field">
              <span>Nom de l’activité</span>
              <input
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                placeholder="Agence, Boutique…"
              />
            </label>
          )}
          <div className="note-card">
            Ta room <strong>Perso</strong> est déjà prête. Tes soldes de départ y sont rangés : tu pourras les déplacer
            vers une autre room.
          </div>
        </>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="steps-actions">
        {step < STEPS ? (
          <button type="button" className="primary full" onClick={() => setStep(step + 1)}>
            {step === 1 && !objective.kind ? 'Je choisirai plus tard' : 'Continuer'}
          </button>
        ) : (
          <button type="button" className="primary full" onClick={finish} disabled={busy}>
            {busy ? 'On prépare ta maison…' : 'Entrer dans ma maison'}
          </button>
        )}
        {step > 1 && (
          <button type="button" className="ghost full" onClick={() => setStep(step - 1)} disabled={busy}>
            Retour
          </button>
        )}
      </div>
    </div>
  );
}
