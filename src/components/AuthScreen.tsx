'use client';

import { useState } from 'react';
import { ChevronRight, MailCheck } from 'lucide-react';
import type { FinAppState } from '@/hooks/useFinApp';
import { frenchError } from '@/lib/errors';
import { storageWorks } from '@/lib/storage';
import { Brand } from './ui';

type Mode = 'signin' | 'signup' | 'forgot';

/** Connexion, inscription, mot de passe oublié et accès à la démo. */
export function AuthScreen({ app }: { app: FinAppState }) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<'' | 'signup' | 'reset'>('');
  // Lu une fois au montage (le localStorage n'existe pas côté serveur).
  const [canRemember] = useState(() => typeof window === 'undefined' || storageWorks());

  const switchTo = (m: Mode) => {
    setMode(m);
    setError('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'forgot') {
        await app.sendReset(email);
        setSent('reset');
      } else {
        const result = await app.authenticate(mode, email, password, fullName.trim());
        if (result === 'check-email') setSent('signup');
        else if (result) setError(result);
      }
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div className="auth-card">
        <Brand />
        <span className="big-icon">
          <MailCheck size={34} aria-hidden="true" />
        </span>
        <h1>Regarde tes e-mails</h1>
        <p className="muted">
          {sent === 'signup'
            ? `On a envoyé un lien à ${email}. Ouvre-le sur ce téléphone pour activer ton compte : tu arriveras directement dans FinApp.`
            : `Si un compte existe pour ${email}, tu vas recevoir un lien pour choisir un nouveau mot de passe.`}
        </p>
        <p className="fine">Rien reçu après quelques minutes ? Regarde dans les indésirables.</p>
        <button
          type="button"
          className="outline full"
          onClick={() => {
            setSent('');
            switchTo('signin');
          }}
        >
          Retour à la connexion
        </button>
      </div>
    );

  const titles: Record<Mode, [string, string]> = {
    signin: ['Content de te revoir', 'Connecte-toi pour retrouver ta maison.'],
    signup: ['Bienvenue', 'Crée ton espace en une minute. Tes chiffres restent à toi.'],
    forgot: ['Mot de passe oublié', 'Indique ton e-mail : on t’envoie un lien pour en choisir un nouveau.'],
  };

  return (
    <div className="auth-card">
      <Brand />
      <p className="promise">Je sais où est mon argent, je connais mon objectif et j’ai un plan pour y arriver.</p>
      <h1>{titles[mode][0]}</h1>
      <p className="muted">{titles[mode][1]}</p>
      {!canRemember && (
        <p className="form-error">
          Ton navigateur bloque l’enregistrement des données (navigation privée ou cookies bloqués) : tu seras
          déconnecté à chaque actualisation. Ouvre FinApp dans un onglet normal pour rester connecté.
        </p>
      )}
      <form onSubmit={submit} className="stack">
        {mode === 'signup' && (
          <label className="field">
            <span>Ton prénom</span>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="given-name" />
          </label>
        )}
        <label className="field">
          <span>E-mail</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="toi@exemple.com"
          />
        </label>
        {mode !== 'forgot' && (
          <label className="field">
            <span>Mot de passe</span>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder="8 caractères au moins"
            />
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary full" disabled={busy}>
          {busy
            ? 'Un instant…'
            : mode === 'signin'
              ? 'Me connecter'
              : mode === 'signup'
                ? 'Créer mon compte'
                : 'Recevoir le lien'}
        </button>
      </form>
      <div className="auth-links">
        {mode === 'signin' && (
          <>
            <button type="button" className="link" onClick={() => switchTo('forgot')}>
              Mot de passe oublié ?
            </button>
            <span>
              Pas encore de compte ?{' '}
              <button type="button" className="link" onClick={() => switchTo('signup')}>
                Créer un compte
              </button>
            </span>
          </>
        )}
        {mode !== 'signin' && (
          <button type="button" className="link" onClick={() => switchTo('signin')}>
            J’ai déjà un compte
          </button>
        )}
      </div>
      <div className="divider">ou</div>
      <button type="button" className="outline full" onClick={app.startDemo}>
        Explorer la démo <ChevronRight size={16} aria-hidden="true" />
      </button>
      <p className="fine">La démo reste dans ce navigateur. Aucun compte requis.</p>
    </div>
  );
}

/** Choix d'un nouveau mot de passe, après le lien « mot de passe oublié ». */
export function NewPassword({ onSubmit, onDone }: { onSubmit: (p: string) => Promise<void>; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(password);
      onDone();
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-card">
      <Brand />
      <h1>Nouveau mot de passe</h1>
      <p className="muted">Choisis-en un que tu n’utilises pas ailleurs.</p>
      <form onSubmit={submit} className="stack">
        <label className="field">
          <span>Nouveau mot de passe</span>
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary full" disabled={busy}>
          {busy ? 'Un instant…' : 'Enregistrer'}
        </button>
      </form>
    </div>
  );
}
