'use client';

import { useState } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { activeObjectives } from '@/lib/schedules';
import type { Objective } from '@/lib/types';
import { ObjectiveFields, defaultName, emptyObjective, linkFields, type ObjectiveDraft } from '../ObjectiveFields';
import { ScreenHeader } from '../ui';
import type { ViewProps } from './types';

/** Champs d'un objectif à enregistrer à partir du brouillon du formulaire. */
export const objectiveFields = (draft: ObjectiveDraft) => ({
  kind: draft.kind!,
  name: (draft.name.trim() || defaultName(draft.kind!) || 'Mon objectif').slice(0, 80),
  target_amount: Number(draft.amount) || null,
  target_date: draft.date || null,
  ...linkFields(draft),
});

/** Nouvel objectif ou modification : type, nom, montant, date ; atteint ou supprimé. */
export function ObjectiveEdit({ app, data, ledger, back, run, editId }: ViewProps & { editId?: string }) {
  const editing = editId ? data.objectives.find((o) => o.id === editId) : undefined;
  const [draft, setDraft] = useState<ObjectiveDraft>(
    editing
      ? {
          kind: editing.kind,
          name: editing.name,
          amount: editing.target_amount ? String(editing.target_amount) : '',
          date: editing.target_date || '',
          link: editing.place_id ? `place:${editing.place_id}` : editing.room_id ? `room:${editing.room_id}` : '',
        }
      : emptyObjective,
  );
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const active = activeObjectives(data.objectives);

  const save = async () => {
    if (!draft.kind) return;
    setBusy(true);
    const ok = editing
      ? await run(() => app.updateRow('objectives', editing.id, objectiveFields(draft)), 'Objectif enregistré')
      : await run(
          () =>
            app.insertRow<Omit<Objective, 'id'>>('objectives', {
              ...objectiveFields(draft),
              position: active.length ? Math.max(...active.map((o) => o.position)) + 1 : 0,
              achieved_at: null,
              archived_at: null,
            }),
          active.length ? 'Objectif ajouté' : 'C’est ton objectif principal',
        );
    setBusy(false);
    if (ok) back();
  };

  const toggleAchieved = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(
      () =>
        app.updateRow('objectives', editing.id, { achieved_at: editing.achieved_at ? null : new Date().toISOString() }),
      editing.achieved_at ? 'Objectif remis en cours' : 'Bravo, objectif atteint !',
    );
    setBusy(false);
    if (ok) back();
  };

  const remove = async () => {
    if (!editing) return;
    setBusy(true);
    const ok = await run(() => app.deleteRow('objectives', editing.id), 'Objectif supprimé');
    setBusy(false);
    if (ok) back();
  };

  return (
    <div className="stack">
      <ScreenHeader title={editing ? 'Modifier l’objectif' : 'Nouvel objectif'} onBack={back} />
      <ObjectiveFields draft={draft} onChange={setDraft} ledger={ledger} />
      <button type="button" className="primary full big" onClick={save} disabled={busy || !draft.kind}>
        {editing ? 'Enregistrer' : 'Ajouter cet objectif'}
      </button>
      {editing && (
        <section className="card stack-sm">
          <button type="button" className="outline" onClick={toggleAchieved} disabled={busy}>
            <CheckCircle2 size={16} aria-hidden="true" />{' '}
            {editing.achieved_at ? 'Remettre en cours' : 'Je l’ai atteint'}
          </button>
          {!confirmDelete ? (
            <button type="button" className="ghost danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> Supprimer cet objectif
            </button>
          ) : (
            <div className="note-card danger-card stack-sm" role="alert">
              <strong>Supprimer « {editing.name} » ?</strong>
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
