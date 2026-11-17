'use client';

import { ArrowDown, ArrowUp, HandCoins, Plus, Star } from 'lucide-react';
import { debtTotals } from '@/lib/debts';
import { money } from '@/lib/format';
import { activeObjectives, objectiveKinds } from '@/lib/schedules';
import type { Objective } from '@/lib/types';
import { ScreenHeader } from '../ui';
import { DebtProgress } from './Debts';
import type { ViewProps } from './types';

/** Résumé d'un objectif : montant visé et date, quand ils sont connus. */
export function objectiveDetails(o: Objective) {
  const parts = [
    o.target_amount ? money(o.target_amount) : '',
    o.target_date
      ? `d’ici ${new Date(o.target_date + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
      : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : objectiveKinds.find((k) => k.kind === o.kind)?.label || '';
}

/** Mes objectifs, par ordre de priorité : le premier est l'objectif principal. */
export function Objectives({ app, data, go, back, run }: ViewProps) {
  const list = activeObjectives(data.objectives);
  const debts = debtTotals(data, 'owe');
  const done = data.objectives.filter((o) => o.achieved_at && !o.archived_at);

  /** Échange deux objectifs voisins puis renumérote toute la liste. */
  const move = async (index: number, delta: number) => {
    const next = [...list];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    await run(
      async () => {
        for (const [i, o] of next.entries())
          if (o.position !== i) await app.updateRow('objectives', o.id, { position: i });
      },
      index + delta === 0 ? `${item.name} devient ton objectif principal` : undefined,
    );
  };

  return (
    <div className="stack">
      <ScreenHeader title="Mes objectifs" onBack={back} />
      <p className="muted">
        Range-les par priorité : le premier est ton objectif principal, celui que FinApp met en avant.
      </p>

      {list.map((o, i) => (
        <section key={o.id} className={i === 0 ? 'card row objective main' : 'card row objective'}>
          <button type="button" className="grow objective-body" onClick={() => go({ name: 'objective', editId: o.id })}>
            {i === 0 && (
              <span className="eyebrow">
                <Star size={12} aria-hidden="true" /> Objectif principal
              </span>
            )}
            <strong>{o.name}</strong>
            {o.kind === 'debts' && debts.total > 0 ? (
              <>
                <span className="muted small">
                  Reste {money(debts.left)} sur {money(debts.total)}
                </span>
                <DebtProgress paid={debts.paid} total={debts.total} />
              </>
            ) : (
              <span className="muted small">{objectiveDetails(o)}</span>
            )}
          </button>
          <div className="reorder">
            <button
              type="button"
              className="icon-btn small"
              aria-label={`Monter ${o.name}`}
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn small"
              aria-label={`Descendre ${o.name}`}
              disabled={i === list.length - 1}
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>
        </section>
      ))}

      {list.length === 0 && (
        <p className="empty">Pas encore d’objectif. Qu’est-ce qui compte pour toi en ce moment ?</p>
      )}

      {list.some((o) => o.kind === 'debts') && (
        <button type="button" className="outline full" onClick={() => go({ name: 'debts' })}>
          <HandCoins size={18} aria-hidden="true" />{' '}
          {debts.total > 0 ? 'Voir le détail de mes dettes' : 'Noter mes dettes une par une'}
        </button>
      )}

      <button type="button" className="outline full" onClick={() => go({ name: 'objective' })}>
        <Plus size={18} aria-hidden="true" /> Ajouter un objectif
      </button>

      <div className="note-card">
        Bientôt : mettre de l’argent de côté pour chaque objectif, voir ta progression et un rythme proposé (« en
        mettant 40 000 F par mois, tu y es en mars »).
      </div>

      {done.length > 0 && (
        <section className="stack-sm">
          <h2>Atteints</h2>
          {done.map((o) => (
            <button
              type="button"
              key={o.id}
              className="card row archived-place"
              onClick={() => go({ name: 'objective', editId: o.id })}
            >
              <span className="grow">
                <strong>{o.name}</strong>
                <span className="status green">Atteint</span>
              </span>
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
