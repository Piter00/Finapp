import { ArrowDownRight, ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import { fmtDate, money } from '@/lib/format';
import { Empty } from '../ui';
import { newTransaction, type ViewProps } from './types';

export function Transactions({ data, openEntry, onRemove }: ViewProps) {
  const sorted = data.transactions.slice().sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
  const accountName = (id: string) => data.accounts.find((a) => a.id === id)?.name || 'Compte';
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Vos mouvements</h2>
          <p>Chaque mouvement raconte une partie de votre histoire.</p>
        </div>
        <div className="button-row">
          <button className="outline" onClick={() => openEntry('transaction', newTransaction(data, 'income'))}>
            <ArrowUpRight size={17} /> Revenu
          </button>
          <button className="primary" onClick={() => openEntry('transaction', newTransaction(data, 'expense'))}>
            <Plus size={17} /> Dépense
          </button>
        </div>
      </div>
      <div className="card list-card">
        {sorted.length ? (
          sorted.map((t) => (
            <div className="transaction-row" key={t.id}>
              <div className={`tx-icon ${t.kind}`}>
                {t.kind === 'income' ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
              </div>
              <div className="tx-name">
                <strong>{t.description || t.category}</strong>
                <span>
                  {t.category} · {accountName(t.account_id)} {t.behavior ? `· ${t.behavior}` : ''}
                </span>
              </div>
              <span className="tx-date">{fmtDate(t.occurred_on)}</span>
              <strong className={`tx-amount ${t.kind}`}>
                {t.kind === 'income' ? '+' : '−'} {money(Number(t.amount))}
              </strong>
              <button className="row-delete" title="Supprimer" onClick={() => onRemove('transactions', t.id)}>
                <Trash2 size={16} />
              </button>
            </div>
          ))
        ) : (
          <Empty
            text="Aucun mouvement pour le moment."
            action="Ajouter une transaction"
            onClick={() => openEntry('transaction', newTransaction(data, 'expense'))}
          />
        )}
      </div>
    </>
  );
}
