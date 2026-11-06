'use client';

import { useState } from 'react';
import { LogOut, ShieldCheck, Wallet } from 'lucide-react';
import type { FormValues, Profile as ProfileData } from '@/lib/types';

type Props = {
  profile: ProfileData;
  demo: boolean;
  email?: string;
  onSave: (values: FormValues) => Promise<void>;
  onSignout: () => void;
};

export function Profile({ profile, demo, email, onSave, onSignout }: Props) {
  const [form, setForm] = useState<FormValues>({});
  const [busy, setBusy] = useState(false);
  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave(form);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="profile-layout">
      <div className="card profile-card">
        <div className="profile-avatar">{profile.full_name.slice(0, 1).toUpperCase()}</div>
        <h2>{profile.full_name}</h2>
        <p>{demo ? 'Compte de démonstration' : email}</p>
        <div className="profile-line">
          <Wallet size={17} /> Devise <strong>Franc CFA (XOF)</strong>
        </div>
        <div className="profile-line">
          <ShieldCheck size={17} /> Données <strong>{demo ? 'Ce navigateur' : 'Espace privé'}</strong>
        </div>
        <button className="outline full" onClick={onSignout}>
          <LogOut size={16} /> {demo ? 'Quitter la démo' : 'Se déconnecter'}
        </button>
      </div>
      <div className="card profile-settings">
        <h2>Vos repères financiers</h2>
        <p className="muted">Mettez à jour les chiffres utilisés pour personnaliser votre espace.</p>
        <form className="stack" onSubmit={submit}>
          <label>
            Prénom
            <input value={form.name ?? profile.full_name} onChange={(e) => update('name', e.target.value)} required />
          </label>
          <label>
            Revenu mensuel estimé (F CFA)
            <input
              type="number"
              min="0"
              value={form.income ?? profile.monthly_income}
              onChange={(e) => update('income', e.target.value)}
            />
          </label>
          <label>
            Épargne déclarée (F CFA)
            <input
              type="number"
              min="0"
              value={form.savings ?? profile.initial_savings}
              onChange={(e) => update('savings', e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Enregistrer
          </button>
        </form>
      </div>
    </div>
  );
}
