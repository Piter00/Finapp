'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { FormValues } from '@/lib/types';
import { Brand } from './ui';

export function Onboarding({ onSubmit }: { onSubmit: (values: FormValues) => Promise<void> }) {
  const [form, setForm] = useState<FormValues>({});
  const [busy, setBusy] = useState(false);
  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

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
    <>
      <Brand />
      <div className="onboard-card">
        <span className="eyebrow">PREMIER PAS</span>
        <h1>Faisons connaissance</h1>
        <p className="muted">
          Quelques repères suffisent pour personnaliser votre tableau de bord. Vous pourrez les ajuster plus tard.
        </p>
        <form onSubmit={submit} className="stack">
          <label>
            Comment vous appeler ?
            <input
              required
              value={form.name || ''}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Votre prénom"
            />
          </label>
          <label>
            Revenu mensuel estimé (F CFA)
            <input
              type="number"
              min="0"
              value={form.income || ''}
              onChange={(e) => update('income', e.target.value)}
              placeholder="450 000"
            />
          </label>
          <label>
            Solde actuel de votre compte (F CFA)
            <input
              type="number"
              min="0"
              value={form.balance || ''}
              onChange={(e) => update('balance', e.target.value)}
              placeholder="125 000"
            />
          </label>
          <label>
            Épargne actuelle (F CFA)
            <input
              type="number"
              min="0"
              value={form.savings || ''}
              onChange={(e) => update('savings', e.target.value)}
              placeholder="50 000"
            />
          </label>
          <button disabled={busy} className="primary full">
            Accéder à mon espace <ArrowUpRight size={17} />
          </button>
        </form>
      </div>
    </>
  );
}
