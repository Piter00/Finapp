'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { authErrorFromUrl, forgetLocalSession, hasStoredSession, supabase } from '@/lib/supabase';
import { clearAuthErrorFromUrl } from '@/lib/authStorage';
import { readStorage, removeStorage, writeStorage } from '@/lib/storage';
import { DEMO_STORAGE_KEY } from '@/lib/constants';
import type { Correction } from '@/lib/corrections';
import { createDemoData, splitInputs } from '@/lib/demo';
import { frenchError } from '@/lib/errors';
import { uid } from '@/lib/format';
import { blobToDataUrl, shrinkImage } from '@/lib/images';
import { dataKey, type Data, type MovementInput, type Profile, type SimpleTable } from '@/lib/types';

export type AuthMode = 'signin' | 'signup';

const PAGE = 1000;

/** Lit toutes les lignes d'une table, par pages de 1 000 (limite de Supabase). */
async function fetchAll(table: string, userId: string) {
  const client = supabase!;
  // `profiles` (table V1) n'a pas de colonne `id` : sa clé est `user_id`.
  const key = table === 'profiles' ? 'user_id' : 'id';
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order(key)
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Applique des mouvements enregistrés (et des suppressions) aux données en mémoire. */
function applyMovements(data: Data, items: MovementInput[], remove: string[]): Data {
  const replaced = new Set([...remove, ...items.map((i) => i.id)]);
  const { movements, entries } = splitInputs(items);
  return {
    ...data,
    movements: [...data.movements.filter((m) => !replaced.has(m.id)), ...movements],
    entries: [...data.entries.filter((e) => !replaced.has(e.movement_id)), ...entries],
  };
}

/** URL affichable d'une image : URL data (démo) ou URL signée du bucket privé. */
const isInline = (path: string) => path.startsWith('data:');

/**
 * État global de FinApp : session Supabase, données de l'utilisateur ou du mode démo, et écritures.
 * Chaque écriture est d'abord enregistrée (sauf en démo), puis appliquée aux données en mémoire,
 * sans tout recharger. En mode démo, tout reste dans le localStorage du navigateur.
 */
export function useFinApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [offline, setOffline] = useState(false);
  const loadedFor = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = useCallback((message: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(''), 4500);
  }, []);

  const signImages = useCallback(async (paths: string[]) => {
    const remote = [...new Set(paths.filter((p) => p && !isInline(p)))];
    if (!supabase || !remote.length) return;
    const { data: signed } = await supabase.storage.from('images').createSignedUrls(remote, 60 * 60 * 12);
    const urls: Record<string, string> = {};
    for (const s of signed || []) if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
    setImageUrls((current) => ({ ...current, ...urls }));
  }, []);

  const load = useCallback(
    async (u: User) => {
      if (!supabase) return;
      setLoadError('');
      try {
        const [
          profiles,
          floors,
          rooms,
          places,
          checks,
          feeRules,
          people,
          movements,
          entries,
          objectives,
          schedules,
          debts,
        ] = await Promise.all(
          [
            'profiles',
            'floors',
            'rooms',
            'places',
            'balance_checks',
            'place_fee_rules',
            'people',
            'movements',
            'entries',
            'objectives',
            'schedules',
            'debts',
          ].map((t) => fetchAll(t, u.id)),
        );
        const p = profiles[0] as Profile | undefined;
        const next = {
          profile: {
            full_name: p?.full_name || u.user_metadata?.full_name || '',
            currency: 'XOF',
            onboarding_complete: !!p?.onboarding_complete,
            avatar_path: p?.avatar_path || null,
          },
          floors,
          rooms,
          places,
          checks,
          feeRules,
          people,
          movements,
          entries,
          objectives,
          schedules,
          debts,
        } as unknown as Data;
        setData(next);
        void signImages([
          ...[...next.rooms, ...next.floors, ...next.places].map((x) => x.image_path || ''),
          next.profile.avatar_path || '',
        ]);
      } catch (e) {
        setLoadError(frenchError(e));
      }
    },
    [signImages],
  );

  useEffect(() => {
    const saved = readStorage(DEMO_STORAGE_KEY);
    if (saved) {
      try {
        // Le localStorage n'existe qu'après l'hydratation : on restaure la démo au montage.
        // Une démo enregistrée avant les objectifs, échéances et dettes n'a pas ces listes.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData({ objectives: [], schedules: [], debts: [], ...JSON.parse(saved) });
        setDemo(true);
      } catch {
        removeStorage(DEMO_STORAGE_KEY);
      }
    }
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    // Lien d'e-mail expiré ou déjà utilisé : on le dit, sans déconnecter.
    if (authErrorFromUrl) {
      clearAuthErrorFromUrl();
      flash('Ce lien ne marche plus. Connecte-toi ou demande un nouveau lien.');
    }
    // La session est lue dans le navigateur (événement INITIAL_SESSION), sans appel réseau
    // préalable : une connexion lente ou coupée au moment d'actualiser ne déconnecte plus.
    // Réseau coupé avec une session à renouveler : Supabase peut attendre longtemps. Passé
    // 8 secondes, on affiche « Pas de connexion » (ou l'écran de connexion s'il n'y a rien).
    let initialized = false;
    const fallback = setTimeout(() => {
      if (initialized) return;
      setOffline(hasStoredSession());
      setAuthReady(true);
    }, 8000);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      const u = session?.user || null;
      if (event === 'INITIAL_SESSION') {
        initialized = true;
        clearTimeout(fallback);
        // Pas de session utilisable, mais une session est encore enregistrée : son
        // renouvellement a échoué (réseau). On propose de réessayer au lieu de déconnecter.
        setOffline(!u && hasStoredSession());
        setAuthReady(true);
      }
      if (event === 'SIGNED_OUT') loadedFor.current = '';
      if (u) setOffline(false);
      setUser(u);
      if (u && loadedFor.current !== u.id) {
        loadedFor.current = u.id;
        // Un compte connecté ne doit jamais afficher les données de la démo.
        setDemo(false);
        setData(null);
        removeStorage(DEMO_STORAGE_KEY);
        // Hors du rappel : un appel Supabase ici bloquerait le verrou de session.
        setTimeout(() => load(u), 0);
      } else if (!u && !readStorage(DEMO_STORAGE_KEY)) setData(null);
    });
    return () => {
      clearTimeout(fallback);
      subscription.unsubscribe();
    };
  }, [load, flash]);

  useEffect(() => {
    if (demo && data) writeStorage(DEMO_STORAGE_KEY, JSON.stringify(data));
  }, [demo, data]);

  const requireUser = () => {
    if (!supabase || !user) throw Error('Connecte-toi pour enregistrer');
    return { client: supabase, user };
  };

  /** Crée, remplace ou supprime des mouvements avec leurs écritures, en une seule transaction. */
  const saveMovements = async (items: MovementInput[], remove: string[] = []) => {
    if (!demo) {
      const { client } = requireUser();
      const { error } = await client.rpc('save_movements', { p_items: items, p_delete: remove });
      if (error) throw Error(frenchError(error));
    }
    setData((current) => (current ? applyMovements(current, items, remove) : current));
  };

  /** Ajoute une ligne à une table simple (l'identifiant est créé ici). */
  const insertRow = async <T extends object>(table: SimpleTable, row: T) => {
    const record = { id: uid(), ...row };
    if (!demo) {
      const { client, user } = requireUser();
      const { error } = await client.from(table).insert({ ...record, user_id: user.id });
      if (error) throw Error(frenchError(error));
    }
    const key = dataKey[table];
    setData((current) => (current ? { ...current, [key]: [...(current[key] as unknown[]), record] } : current));
    return record as T & { id: string };
  };

  /** Modifie une ligne d'une table simple. */
  const updateRow = async (table: SimpleTable, id: string, patch: Record<string, unknown>) => {
    if (!demo) {
      const { client, user } = requireUser();
      const { error } = await client.from(table).update(patch).eq('id', id).eq('user_id', user.id);
      if (error) throw Error(frenchError(error));
    }
    const key = dataKey[table];
    setData((current) =>
      current
        ? {
            ...current,
            [key]: (current[key] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...patch } : x)),
          }
        : current,
    );
  };

  /** Supprime une ligne d'une table simple. */
  const deleteRow = async (table: SimpleTable, id: string) => {
    if (!demo) {
      const { client, user } = requireUser();
      const { error } = await client.from(table).delete().eq('id', id).eq('user_id', user.id);
      if (error) throw Error(frenchError(error));
    }
    const key = dataKey[table];
    setData((current) => {
      if (!current) return current;
      const next = { ...current, [key]: (current[key] as { id: string }[]).filter((x) => x.id !== id) };
      // Une dette supprimée laisse ses remboursements (l'argent a bien bougé) et ses échéances, sans lien.
      if (table === 'debts') {
        next.movements = current.movements.map((m) => (m.debt_id === id ? { ...m, debt_id: null } : m));
        next.schedules = current.schedules.map((s) => (s.debt_id === id ? { ...s, debt_id: null } : s));
      }
      return next;
    });
  };

  /** Applique une correction de solde mal saisi (src/lib/corrections.ts) : mouvements d'abord, puis contrôles. */
  const applyCorrection = async (c: Correction) => {
    if (c.items.length || c.remove.length) await saveMovements(c.items, c.remove);
    for (const check of c.checks) await updateRow('balance_checks', check.id, { amount: check.amount });
    if (c.deleteCheck) await deleteRow('balance_checks', c.deleteCheck);
  };

  /**
   * Supprime complètement un lieu : ses opérations (transferts compris), ses soldes de référence
   * et ses règles de frais. Pour garder l'historique, on archive le lieu à la place.
   */
  const deletePlace = async (placeId: string) => {
    if (!data) return;
    const gone = new Set(data.entries.filter((e) => e.place_id === placeId).map((e) => e.movement_id));
    if (!demo) {
      const { client } = requireUser();
      const { error } = await client.rpc('delete_place', { p_place: placeId });
      if (error) throw Error(frenchError(error));
    }
    setData((current) =>
      current
        ? {
            ...current,
            places: current.places.filter((p) => p.id !== placeId),
            checks: current.checks.filter((c) => c.place_id !== placeId),
            feeRules: current.feeRules.filter((r) => r.place_id !== placeId && r.to_place_id !== placeId),
            movements: current.movements.filter((m) => !gone.has(m.id)),
            entries: current.entries.filter((e) => !gone.has(e.movement_id)),
            schedules: current.schedules.map((s) => (s.place_id === placeId ? { ...s, place_id: null } : s)),
          }
        : current,
    );
  };

  /** Enregistre le profil (prénom, premiers pas terminés). */
  const saveProfile = async (patch: Partial<Profile>) => {
    if (!demo) {
      const { client, user } = requireUser();
      const { error } = await client
        .from('profiles')
        .upsert({ ...data?.profile, ...patch, user_id: user.id, currency: 'XOF' }, { onConflict: 'user_id' });
      if (error) throw Error(frenchError(error));
    }
    setData((current) => (current ? { ...current, profile: { ...current.profile, ...patch } } : current));
  };

  /** Réduit puis envoie une image ; renvoie le chemin à enregistrer dans `image_path`. */
  const uploadImage = async (file: File) => {
    const blob = await shrinkImage(file);
    if (demo) return blobToDataUrl(blob);
    const { client, user } = requireUser();
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${user.id}/${uid()}.${ext}`;
    const { error } = await client.storage.from('images').upload(path, blob, { contentType: blob.type });
    if (error) throw Error(frenchError(error));
    const url = URL.createObjectURL(blob);
    setImageUrls((current) => ({ ...current, [path]: url }));
    return path;
  };

  const imageSrc = (path: string | null) => (!path ? null : isInline(path) ? path : imageUrls[path] || null);

  const redirectTo = () => (typeof window === 'undefined' ? undefined : window.location.origin);

  /** Connexion ou inscription. Renvoie un message à afficher (vide si tout va bien). */
  const authenticate = async (mode: AuthMode, email: string, password: string, fullName: string) => {
    if (!supabase) return 'Connexion indisponible pour le moment.';
    const r =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName }, emailRedirectTo: redirectTo() },
          })
        : await supabase.auth.signInWithPassword({ email, password });
    if (r.error) throw Error(frenchError(r.error));
    if (mode === 'signup' && !r.data.session) return 'check-email';
    // Le chargement des données est lancé par l'événement SIGNED_IN (voir plus haut).
    return '';
  };

  /** Envoie l'e-mail « mot de passe oublié ». */
  const sendReset = async (email: string) => {
    if (!supabase) throw Error('Connexion indisponible pour le moment.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
    if (error) throw Error(frenchError(error));
  };

  /** Choisit un nouveau mot de passe après le lien reçu par e-mail. */
  const updatePassword = async (password: string) => {
    if (!supabase) throw Error('Connexion indisponible pour le moment.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw Error(frenchError(error));
    setRecovery(false);
  };

  const startDemo = () => {
    setData(createDemoData());
    setDemo(true);
    flash('Mode démo : tes essais restent dans ce navigateur.');
  };

  const resetDemo = () => setData(createDemoData());

  /** Relance le chargement des données du compte après un échec. */
  const reload = () => {
    if (user) void load(user);
  };

  /** Session enregistrée mais pas renouvelée (réseau) : on recharge la page pour retenter. */
  const retrySession = () => window.location.reload();

  const signout = async () => {
    if (demo) {
      removeStorage(DEMO_STORAGE_KEY);
      setDemo(false);
      setData(null);
    } else {
      try {
        const { error } = (await supabase?.auth.signOut()) ?? {};
        if (error) throw error;
      } catch {
        // Réseau coupé : on efface au moins la session de cet appareil (localStorage et cookies).
        forgetLocalSession();
      }
      setOffline(false);
      setUser(null);
      setData(null);
      setLoadError('');
    }
  };

  return {
    user,
    authReady,
    demo,
    data,
    notice,
    recovery,
    loadError,
    offline,
    retrySession,
    reload,
    flash,
    saveMovements,
    insertRow,
    updateRow,
    deleteRow,
    applyCorrection,
    deletePlace,
    saveProfile,
    uploadImage,
    imageSrc,
    authenticate,
    sendReset,
    updatePassword,
    startDemo,
    resetDemo,
    signout,
  };
}

export type FinAppState = ReturnType<typeof useFinApp>;
