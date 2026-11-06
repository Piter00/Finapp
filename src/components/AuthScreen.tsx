'use client';

import { useState } from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import type { AuthMode } from '@/hooks/useFinApp';
import { Brand } from './ui';

type Props = {
  onAuthenticate: (mode: AuthMode, email: string, password: string, fullName: string) => Promise<void>;
  onStartDemo: () => void;
};

export function AuthScreen({ onAuthenticate, onStartDemo }: Props) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const signin = mode === 'signin';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAuthenticate(mode, email, password, fullName);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="auth-art">
        <Brand large />
        <div className="auth-copy">
          <span className="eyebrow light">VOTRE ARGENT, VOTRE RYTHME</span>
          <h1>
            De meilleures habitudes.
            <br />
            Un avenir plus serein.
          </h1>
          <p>Gérez, comprenez, apprenez et avancez. Un espace simple pour reprendre la main sur votre argent.</p>
          <div className="auth-pill">✦ Une vie financière plus libre</div>
        </div>
        <div className="hills">
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-box">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="eyebrow">BIENVENUE SUR FINAPP</span>
          <h2>{signin ? 'Ravi de vous revoir' : 'Commençons ensemble'}</h2>
          <p className="muted">
            {signin
              ? 'Connectez-vous pour retrouver votre espace financier.'
              : 'Créez votre espace personnel en quelques instants.'}
          </p>
          <form onSubmit={submit} className="stack">
            {!signin && (
              <label>
                Votre prénom
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Votre prénom"
                />
              </label>
            )}
            <label>
              Adresse e-mail
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
              />
            </label>
            <label>
              Mot de passe
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
              />
            </label>
            <button className="primary full" disabled={busy}>
              {busy ? 'Un instant…' : signin ? 'Se connecter' : 'Créer mon compte'} <ArrowUpRight size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {signin ? 'Vous débutez ?' : 'Déjà un compte ?'}{' '}
            <button onClick={() => setMode(signin ? 'signup' : 'signin')}>
              {signin ? 'Créer un compte' : 'Se connecter'}
            </button>
          </div>
          <div className="divider">ou</div>
          <button className="outline full" onClick={onStartDemo}>
            Explorer la démo <ChevronRight size={16} />
          </button>
          <p className="fine">La démo est locale à ce navigateur. Aucun compte requis.</p>
        </div>
      </div>
    </>
  );
}
