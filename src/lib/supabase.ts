import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Clé sous laquelle Supabase garde la session dans le navigateur (`sb-<projet>-auth-token`). */
const storageKey = supabaseUrl ? `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token` : '';

/** Client Supabase côté navigateur ; `null` si les variables d'environnement manquent. */
export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey },
      })
    : null;

/** Vrai si une session est encore enregistrée dans ce navigateur, même expirée. */
export function hasStoredSession() {
  try {
    return !!storageKey && !!window.localStorage.getItem(storageKey);
  } catch {
    return false;
  }
}
