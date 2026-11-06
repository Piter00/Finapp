import { Plus, Trash2 } from 'lucide-react';
import { money, percent } from '@/lib/format';
import { Empty, Progress } from '../ui';
import type { ViewProps } from './types';

export function Budgets({ summary, openEntry, onRemove }: ViewProps) {
  const { budgetTotal, budgetSpent, monthBudgets, spentIn } = summary;
  const newBudget = () => openEntry('budget', { category: 'Alimentation' });
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Budgets de {new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2>
          <p>Des repères pour choisir avec intention.</p>
        </div>
        <button className="primary" onClick={newBudget}>
          <Plus size={17} /> Définir un budget
        </button>
      </div>
      <div className="budget-summary card">
        <div
          className="budget-ring"
          style={
            { '--p': `${Math.min(100, budgetTotal ? (budgetSpent / budgetTotal) * 100 : 0)}%` } as React.CSSProperties
          }
        >
          <div>
            <strong>{money(budgetSpent)}</strong>
            <small>sur {money(budgetTotal)}</small>
          </div>
        </div>
        <div>
          <span className="eyebrow">VUE DU MOIS</span>
          <h2>{budgetTotal ? money(Math.max(0, budgetTotal - budgetSpent)) : 'Fixez votre premier budget'}</h2>
          <p>
            {budgetTotal
              ? 'Il vous reste sur vos budgets définis.'
              : 'Un budget par catégorie rend vos dépenses plus lisibles.'}
          </p>
        </div>
      </div>
      <div className="budget-list">
        {monthBudgets.map((b) => {
          const spent = spentIn(b.category);
          const amount = Number(b.amount);
          return (
            <div className="card budget-item" key={b.id}>
              <div className="budget-line">
                <strong>{b.category}</strong>
                <span>
                  {money(spent)} / {money(amount)}
                </span>
                <button className="row-delete" title="Supprimer" onClick={() => onRemove('budgets', b.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
              <Progress value={spent} max={amount} warn={spent > amount} />
              <small>
                {spent > amount ? `Dépassement de ${money(spent - amount)}` : `${percent(spent, amount)} % utilisé`}
              </small>
            </div>
          );
        })}
        {!monthBudgets.length && (
          <div className="card">
            <Empty text="Aucun budget pour ce mois." action="Créer un budget" onClick={newBudget} />
          </div>
        )}
      </div>
    </>
  );
}
