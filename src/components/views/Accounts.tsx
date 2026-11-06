import { Plus, Trash2, Wallet } from 'lucide-react';
import { accountKindLabels } from '@/lib/constants';
import { accountBalance } from '@/lib/finance';
import { money } from '@/lib/format';
import { newTransaction, type ViewProps } from './types';

export function Accounts({ data, openEntry, onRemove }: ViewProps) {
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Vos comptes</h2>
          <p>Suivez vos soldes au même endroit.</p>
        </div>
        <button className="primary" onClick={() => openEntry('account')}>
          <Plus size={17} /> Ajouter un compte
        </button>
      </div>
      <div className="account-grid">
        {data.accounts.map((a) => (
          <div className="account-card" key={a.id}>
            <div className="account-mark">
              <Wallet size={22} />
            </div>
            <span>{accountKindLabels[a.kind] ?? accountKindLabels.cash}</span>
            <h3>{a.name}</h3>
            <strong>{money(accountBalance(data, a))}</strong>
            <div className="account-actions">
              <button onClick={() => openEntry('transaction', newTransaction(data, 'income', a.id))}>+ Revenu</button>
              <button onClick={() => openEntry('transaction', newTransaction(data, 'expense', a.id))}>− Dépense</button>
            </div>
            <button className="delete-btn" title="Supprimer" onClick={() => onRemove('accounts', a.id)}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
      <p className="fine">
        Le solde est calculé à partir du solde initial et des transactions. Les contributions aux objectifs sont un
        suivi de progression, sans débit automatique d’un compte.
      </p>
    </>
  );
}
