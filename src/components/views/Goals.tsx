import { ArrowUpRight, Plus, Target, Trash2 } from 'lucide-react';
import { goalContributions } from '@/lib/finance';
import { fmtDate, money } from '@/lib/format';
import { Empty, Progress } from '../ui';
import type { ViewProps } from './types';

export function Goals({ data, openEntry, onRemove }: ViewProps) {
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Construisez la suite</h2>
          <p>Chaque contribution vous rapproche d’un projet qui compte.</p>
        </div>
        <button className="primary" onClick={() => openEntry('goal')}>
          <Plus size={17} /> Nouvel objectif
        </button>
      </div>
      <div className="goals-grid">
        {data.goals.map((g) => {
          const amount = goalContributions(data, g.id);
          const target = Number(g.target_amount);
          const p = Math.min(100, Math.round((amount / target) * 100));
          return (
            <div className="card goal-card" key={g.id}>
              <div className="goal-card-top">
                <span className="goal-icon">
                  <Target size={22} />
                </span>
                <button className="row-delete" title="Supprimer" onClick={() => onRemove('goals', g.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
              <h3>{g.name}</h3>
              <p>{g.target_date ? `Cible : ${fmtDate(g.target_date)}` : 'Avancez à votre rythme'}</p>
              <strong>
                {money(amount)} <small>/ {money(target)}</small>
              </strong>
              <Progress value={amount} max={target} />
              <div className="goal-footer">
                <span>{p} % atteint</span>
                <button className="text-link" onClick={() => openEntry('contribution', {}, g.id)}>
                  Contribuer <ArrowUpRight size={15} />
                </button>
              </div>
            </div>
          );
        })}
        {!data.goals.length && (
          <div className="card">
            <Empty
              text="Un projet devient concret avec un premier objectif."
              action="Créer un objectif"
              onClick={() => openEntry('goal')}
            />
          </div>
        )}
      </div>
    </>
  );
}
