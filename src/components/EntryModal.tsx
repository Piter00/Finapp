'use client';

import { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { Account, FormValues, ModalKind } from '@/lib/types';
import { behaviors, expenseCategories, incomeCategories } from '@/lib/constants';
import { today } from '@/lib/format';

const titles: Record<ModalKind, string> = {
  transaction: 'Ajouter un mouvement',
  account: 'Nouveau compte',
  budget: 'Budget mensuel',
  goal: 'Nouvel objectif',
  contribution: 'Contribuer à un objectif',
};

type Props = {
  kind: ModalKind;
  initial: FormValues;
  accounts: Account[];
  onSubmit: (values: FormValues) => Promise<void>;
  onClose: () => void;
};

/** Formulaire de saisie (mouvement, compte, budget, objectif ou contribution). */
export function EntryModal({ kind, initial, accounts, onSubmit, onClose }: Props) {
  const [form, setForm] = useState<FormValues>(initial);
  const [busy, setBusy] = useState(false);
  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const txKind = form.kind || 'expense';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit(form);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="eyebrow">FINAPP</span>
            <h2>{titles[kind]}</h2>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form className="stack" onSubmit={submit}>
          {kind === 'transaction' && (
            <>
              <label>
                Type
                <select
                  value={txKind}
                  onChange={(e) => {
                    update('kind', e.target.value);
                    update('category', e.target.value === 'income' ? 'Salaire' : 'Alimentation');
                  }}
                >
                  <option value="expense">Dépense</option>
                  <option value="income">Revenu</option>
                </select>
              </label>
              <label>
                Compte
                <select value={form.account_id || ''} required onChange={(e) => update('account_id', e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Catégorie
                <select
                  value={form.category || (txKind === 'expense' ? 'Alimentation' : 'Salaire')}
                  onChange={(e) => update('category', e.target.value)}
                >
                  {(txKind === 'expense' ? expenseCategories : incomeCategories).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Description
                <input
                  value={form.description || ''}
                  onChange={(e) => update('description', e.target.value)}
                  placeholder="Ex. courses de la semaine"
                />
              </label>
              {txKind === 'expense' && (
                <label>
                  Pourquoi cette dépense ? <span className="optional">facultatif</span>
                  <select value={form.behavior || ''} onChange={(e) => update('behavior', e.target.value)}>
                    <option value="">Je préfère ne pas préciser</option>
                    {behaviors.map((b) => (
                      <option key={b} value={b}>
                        {b[0].toUpperCase() + b.slice(1)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
          {kind === 'account' && (
            <>
              <label>
                Nom du compte
                <input
                  required
                  maxLength={80}
                  value={form.name || ''}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="Ex. Mon compte courant"
                />
              </label>
              <label>
                Type
                <select value={form.kind || 'cash'} onChange={(e) => update('kind', e.target.value)}>
                  <option value="checking">Compte courant</option>
                  <option value="savings">Épargne</option>
                  <option value="cash">Espèces</option>
                </select>
              </label>
              <label>
                Solde initial (F CFA)
                <input
                  type="number"
                  value={form.balance || ''}
                  onChange={(e) => update('balance', e.target.value)}
                  placeholder="0"
                />
              </label>
            </>
          )}
          {kind === 'budget' && (
            <label>
              Catégorie
              <select
                required
                value={form.category || 'Alimentation'}
                onChange={(e) => update('category', e.target.value)}
              >
                {expenseCategories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {kind === 'goal' && (
            <label>
              Nom de l’objectif
              <input
                required
                maxLength={100}
                value={form.name || ''}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Ex. Fonds d’urgence"
              />
            </label>
          )}
          {kind !== 'account' && (
            <label>
              Montant (F CFA)
              <input
                required
                type="number"
                min="1"
                step="1"
                value={form.amount || ''}
                onChange={(e) => update('amount', e.target.value)}
                placeholder="Ex. 25 000"
              />
            </label>
          )}
          {(kind === 'transaction' || kind === 'goal' || kind === 'contribution') && (
            <label>
              {kind === 'goal' ? 'Date cible (facultatif)' : 'Date'}
              <input
                type="date"
                value={form.date || (kind === 'goal' ? '' : today())}
                onChange={(e) => update('date', e.target.value)}
              />
            </label>
          )}
          <button disabled={busy} className="primary full">
            {busy ? 'Enregistrement…' : 'Enregistrer'} <ArrowUpRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
