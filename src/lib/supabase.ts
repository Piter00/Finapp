import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { durableAuthStorage, readAuthErrorFromUrl, readCookieValue } from './authStorage';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Clé sous laquelle Supabase garde la session dans le navigateur (`sb-<projet>-auth-token`). */
const storageKey = supabaseUrl ? `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token` : '';

/**
 * Erreur trouvée dans l'adresse au chargement (lien d'e-mail expiré ou déjà utilisé).
 * Dans ce cas, Supabase ne doit pas lire l'adresse : il effacerait la session enregistrée
 * à chaque actualisation. Le hook retire ensuite ces paramètres de l'adresse.
 */
export const authErrorFromUrl: string | null = typeof window === 'undefined' ? null : readAuthErrorFromUrl();

/** Client Supabase côté navigateur ; `null` si les variables d'environnement manquent. */
export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: !authErrorFromUrl,
          storageKey,
          storage: typeof window === 'undefined' ? undefined : durableAuthStorage,
        },
      })
    : null;

/** Vrai si une session est encore enregistrée dans ce navigateur, même expirée. */
export function hasStoredSession() {
  if (!storageKey) return false;
  try {
    if (window.localStorage.getItem(storageKey)) return true;
  } catch {
    // On regarde les cookies.
  }
  return !!readCookieValue(storageKey);
}

/** Efface la session de cet appareil sans passer par le réseau (déconnexion hors ligne). */
export function forgetLocalSession() {
  if (!storageKey) return;
  durableAuthStorage.removeItem(storageKey);
  durableAuthStorage.removeItem(`${storageKey}-code-verifier`);
}
