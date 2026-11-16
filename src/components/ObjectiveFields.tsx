'use client';

import { objectiveKinds } from '@/lib/schedules';
import type { ObjectiveKind } from '@/lib/types';
import { AmountInput } from './ui';

export type ObjectiveDraft = { kind: ObjectiveKind | null; name: string; amount: string; date: string };

export const emptyObjective: ObjectiveDraft = { kind: null, name: '', amount: '', date: '' };

/** Nom par défaut d'un type d'objectif (vide quand l'utilisateur doit le nommer). */
export const defaultName = (kind: ObjectiveKind) => objectiveKinds.find((k) => k.kind === kind)?.name || '';

/** Choix du type d'objectif, puis nom, montant visé et date (facultatifs). */
export function ObjectiveFields({
  draft,
  onChange,
}: {
  draft: ObjectiveDraft;
  onChange: (draft: ObjectiveDraft) => void;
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
            key={k.kind}
            type="button"
            className={draft.kind === k.kind ? 'option on' : 'option'}
            aria-pressed={draft.kind === k.kind}
            onClick={() => {
              // Le nom suit le type tant que l'utilisateur ne l'a pas personnalisé.
              const untouched = !draft.name || objectiveKinds.some((o) => o.name === draft.name);
              set({ kind: k.kind, name: untouched ? k.name : draft.name });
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
            label={draft.kind === 'debts' ? 'Total de tes dettes (facultatif)' : 'Montant visé (facultatif)'}
            value={draft.amount}
            onChange={(amount) => set({ amount })}
          />
          <label className="field">
            <span>Pour quand ? (facultatif)</span>
            <input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
        </>
      )}
    </div>
  );
}
