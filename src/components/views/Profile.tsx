'use client';

import { useState } from 'react';
import { LogOut, RotateCcw } from 'lucide-react';
import { Avatar, ImagePicker, ScreenHeader } from '../ui';
import type { ViewProps } from './types';

/** Profil : photo, prénom, e-mail, sortie de la démo ou déconnexion. */
export function Profile({ app, data, back, run }: ViewProps) {
  const [name, setName] = useState(data.profile.full_name);
  const [busy, setBusy] = useState(false);
  const avatar = data.profile.avatar_path || null;

  const pickPhoto = async (f: File) => {
    setBusy(true);
    await run(async () => app.saveProfile({ avatar_path: await app.uploadImage(f) }), 'Photo enregistrée');
    setBusy(false);
  };
  const clearPhoto = async () => {
    setBusy(true);
    await run(() => app.saveProfile({ avatar_path: null }), 'Photo retirée');
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await run(() => app.saveProfile({ full_name: name.trim() }), 'Prénom enregistré');
    setBusy(false);
  };

  return (
    <div className="stack">
      <ScreenHeader title="Mon profil" onBack={back} />
      <section className="card row">
        <Avatar name={data.profile.full_name || 'F'} color="#0E7C66" src={app.imageSrc(avatar)} size={64} round />
        <div className="stack-xs grow">
          <strong>Photo de profil</strong>
          <ImagePicker
            hasImage={!!avatar}
            busy={busy}
            onPick={pickPhoto}
            onClear={clearPhoto}
            label="Choisir une photo"
          />
        </div>
      </section>
      <form className="card stack-sm" onSubmit={submit}>
        <label className="field">
          <span>Ton prénom</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name" />
        </label>
        <button type="submit" className="primary" disabled={busy || name.trim() === data.profile.full_name}>
          Enregistrer
        </button>
      </form>
      <section className="card stack-sm">
        <span className="label">{app.demo ? 'Mode démo' : 'Compte'}</span>
        <p>
          {app.demo
            ? 'Tes essais restent dans ce navigateur. Rien n’est envoyé.'
            : `Connecté avec ${app.user?.email || 'ton e-mail'}. Tes données sont protégées : toi seul y as accès.`}
        </p>
        {app.demo && (
          <button
            type="button"
            className="outline"
            onClick={() => confirm('Remettre la démo à zéro ?') && app.resetDemo()}
          >
            <RotateCcw size={16} aria-hidden="true" /> Remettre la démo à zéro
          </button>
        )}
        <button type="button" className="ghost danger" onClick={app.signout}>
          <LogOut size={16} aria-hidden="true" /> {app.demo ? 'Quitter la démo' : 'Me déconnecter'}
        </button>
      </section>
    </div>
  );
}
