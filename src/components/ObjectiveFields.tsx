'use client';

import { savingKinds } from '@/lib/objectives';
import { objectiveKinds } from '@/lib/schedules';
import type { Ledger } from '@/lib/treasury';
import type { ObjectiveKind } from '@/lib/types';
import { AmountInput, Chips } from './ui';

/** `link` : ce que l'objectif suit, `place:<id>` (un lieu) ou `room:<id>` (une room), vide sinon. */
export type ObjectiveDraft = { kind: ObjectiveKind | null; name: string; amount: string; date: string; link: string };

export const emptyObjective: ObjectiveDraft = { kind: null, name: '', amount: '', date: '', link: '' };

/** Lieu et room suivis par l'objectif, à partir du choix du formulaire. */
export const linkFields = (draft: ObjectiveDraft) => {
  const [type, id] = draft.link.split(':');
  const keep = draft.kind && (savingKinds.includes(draft.kind) || (draft.kind === 'business' && type === 'room'));
  return {
    place_id: keep && type === 'place' ? id : null,
    room_id: keep && type === 'room' ? id : null,
  };
};

/** Nom par défaut d'un type d'objectif (vide quand l'utilisateur doit le nommer). */
export const defaultName = (kind: ObjectiveKind) => objectiveKinds.find((k) => k.kind === kind)?.name || '';

/** Choix du type d'objectif, puis nom, montant visé et date (facultatifs). */
export function ObjectiveFields({
  draft,
  onChange,
  ledger,
}: {
  draft: ObjectiveDraft;
  onChange: (draft: ObjectiveDraft) => void;
  /** Absent aux premiers pas : les lieux et les rooms n'existent pas encore. */
  ledger?: Ledger;
}) {
  const set = (patch: Partial<ObjectiveDraft>) => onChange({ ...draft, ...patch });
  const namePlaceholder =
    draft.kind === 'project'
      ? 'Une voiture, ma maison, mon mariage…'
      : draft.kind === 'debts'
        ? 'Sortir de mes dettes'
        : '';
  return (
    <div className="stack-sm">
      <div className="stack-sm" role="group" aria-label="Type d’objectif">
        {objectiveKinds.map((k) => (
          <button
            type="button"
            key={k.kind}
            className={draft.kind === k.kind ? 'option on' : 'option'}
            aria-pressed={draft.kind === k.kind}
            onClick={() => {
              // Le nom suit le type tant que l'utilisateur ne l'a pas personnalisé.
              const untouched = !draft.name || objectiveKinds.some((o) => o.name === draft.name);
              set({ kind: k.kind, name: untouched ? k.name : draft.name, link: '' });
            }}
          >
            <strong>{k.label}</strong>
            <span>{k.hint}</span>
          </button>
        ))}
      </div>
      {draft.kind && (
        <>
          <label className="field">
            <span>{draft.kind === 'project' ? 'Ton projet' : 'Nom de l’objectif'}</span>
            <input
              value={draft.name}
              maxLength={80}
              onChange={(e) => set({ name: e.target.value })}
              placeholder={namePlaceholder}
            />
          </label>
          <AmountInput
            label={
              draft.kind === 'debts'
                ? 'Total de tes dettes (facultatif)'
                : draft.kind === 'business'
                  ? 'Résultat visé chaque mois (facultatif)'
                  : 'Montant visé (facultatif)'
            }
            value={draft.amount}
            onChange={(amount) => set({ amount })}
          />
          <label className="field">
            <span>Pour quand ? (facultatif)</span>
            <input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
          {savingKinds.includes(draft.kind) && (
            <div className="field">
              <span>Où tu ranges l’argent de cet objectif ? (facultatif)</span>
              {ledger && ledger.places.length + ledger.rooms.length > 1 ? (
                <>
                  <Chips
                    label="Lieu ou room suivis"
                    value={draft.link || 'none'}
                    onChange={(v) => set({ link: !v || v === 'none' ? '' : v })}
                    options={[
                      ...ledger.places.map((p) => ({ value: `place:${p.place.id}`, label: p.place.name })),
                      ...ledger.rooms
                        .filter((r) => r.kind !== 'personal')
                        .map((r) => ({ value: `room:${r.id}`, label: `Room ${r.name}` })),
                      { value: 'none', label: 'Pas encore' },
                    ]}
                  />
                  <small className="muted">
                    Un compte épargne, une tontine, un coffre… Ta progression suivra son solde. Sans choix, tu vois
                    seulement le montant et l’effort par mois.
                  </small>
                </>
              ) : (
                <small className="muted">
                  Tu pourras le choisir dans « Mes objectifs » : ta progression suivra son solde.
                </small>
              )}
            </div>
          )}
          {draft.kind === 'business' && (
            <div className="field">
              <span>Quelle activité ?</span>
              {ledger && ledger.rooms.some((r) => r.kind === 'activity') ? (
                <>
                  <Chips
                    label="Room de l’activité"
                    value={draft.link || null}
                    onChange={(v) => set({ link: v || '' })}
                    options={ledger.rooms
                      .filter((r) => r.kind === 'activity')
                      .map((r) => ({ value: `room:${r.id}`, label: r.name }))}
                  />
                  <small className="muted">On suit son résultat du mois : ses entrées moins ses sorties.</small>
                </>
              ) : (
                <small className="muted">
                  {ledger
                    ? 'Crée d’abord la room de ton activité : on suivra son résultat du mois.'
                    : 'On suivra le résultat du mois de ton activité (entrées moins sorties).'}
                </small>
              )}
            </div>
          )}
          {draft.kind === 'clarity' && (
            <small className="muted">
              Ton score de clarté monte quand tes soldes sont vérifiés, que rien n’attend d’être rangé et que tu notes
              tes dépenses au moins un jour sur deux.
            </small>
          )}
        </>
      )}
    </div>
  );
}
