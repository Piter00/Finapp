'use client';

import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { DEMO_STORAGE_KEY } from '@/lib/constants';
import { createDemoData } from '@/lib/demo';
import { uid } from '@/lib/format';
import {
  TABLES,
  type Account,
  type Budget,
  type Contribution,
  type Data,
  type Goal,
  type Profile,
  type Table,
  type Transaction,
} from '@/lib/types';

type DataKey = Exclude<keyof Data, 'profile'>;

/** Clé de `Data` correspondant à une table Supabase. */
const keyOf = (table: Table): keyof Data =>
  table === 'goal_contributions' ? 'contributions' : table === 'profiles' ? 'profile' : table;

export type SaveOperation = 'insert' | 'upsert';
export type AuthMode = 'signin' | 'signup';

/**
 * État global de FinApp : session Supabase, données de l'utilisateur ou du mode démo,
 * et opérations d'écriture. En mode démo, tout reste dans le localStorage du navigateur.
 */
export function useFinApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [notice, setNotice] = useState('');

  const flash = useCallback((message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 4500);
  }, []);

  const load = useCallback(
    async (u: User) => {
      if (!supabase) return;
      const client = supabase;
      const result = await Promise.all(TABLES.map((t) => client.from(t).select('*').eq('user_id', u.id)));
      const bad = result.find((r) => r.error);
      if (bad?.error) {
        flash(`Chargement impossible : ${bad.error.message}`);
        return;
      }
      const [p, a, t, b, g, c] = result.map((r) => r.data || []);
      setData({
        profile: (p[0] as Profile) || {
          full_name: u.user_metadata?.full_name || '',
          currency: 'XOF',
          monthly_income: 0,
          initial_savings: 0,
          onboarding_complete: false,
        },
        accounts: a as Account[],
        transactions: t as Transaction[],
        budgets: b as Budget[],
        goals: g as Goal[],
        contributions: c as Contribution[],
      });
    },
    [flash],
  );

  useEffect(() => {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY);
    if (saved) {
      try {
        // Le localStorage n'existe qu'après l'hydratation : on restaure la démo au montage.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData(JSON.parse(saved));
        setDemo(true);
      } catch {
        localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    }
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) {
        setDemo(false);
        load(user);
      }
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      setUser(u);
      if (u) {
        setDemo(false);
        localStorage.removeItem(DEMO_STORAGE_KEY);
        setTimeout(() => load(u), 0);
      } else if (!localStorage.getItem(DEMO_STORAGE_KEY)) setData(null);
    });
    return () => subscription.unsubscribe();
  }, [load]);

  useEffect(() => {
    if (demo && data) localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  }, [demo, data]);

  /** Ajoute (ou remplace, pour `upsert`) un enregistrement puis recharge les données. Lève une erreur en cas d'échec. */
  const save = async (table: Table, record: Record<string, unknown>, operation: SaveOperation = 'insert') => {
    if (demo) {
      const key = keyOf(table);
      setData((current) => {
        if (!current) return current;
        if (key === 'profile') return { ...current, profile: { ...current.profile, ...record } as Profile };
        const arr = current[key] as unknown as Record<string, unknown>[];
        const item: Record<string, unknown> = { id: uid(), ...record };
        return {
          ...current,
          [key]:
            operation === 'upsert'
              ? [...arr.filter((x) => x.category !== item.category || x.month !== item.month), item]
              : [...arr, item],
        };
      });
      return;
    }
    if (!supabase || !user) throw Error('Connecte-toi pour enregistrer');
    const payload = { ...record, user_id: user.id };
    const q =
      operation === 'upsert'
        ? supabase
            .from(table)
            .upsert(payload, { onConflict: table === 'budgets' ? 'user_id,category,month' : 'user_id' })
        : supabase.from(table).insert(payload);
    const { error } = await q;
    if (error) throw error;
    await load(user);
  };

  /** Supprime un enregistrement après confirmation (et ses éléments liés). */
  const remove = async (table: Table, id: string) => {
    if (!confirm('Supprimer cet élément ?')) return;
    try {
      if (demo) {
        const key = keyOf(table) as DataKey;
        setData((current) => {
          if (!current) return current;
          return {
            ...current,
            [key]: (current[key] as { id: string }[]).filter((x) => x.id !== id),
            ...(table === 'goals' ? { contributions: current.contributions.filter((x) => x.goal_id !== id) } : {}),
            ...(table === 'accounts' ? { transactions: current.transactions.filter((x) => x.account_id !== id) } : {}),
          };
        });
      } else if (supabase && user) {
        const { error } = await supabase.from(table).delete().eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        await load(user);
      }
      flash('Élément supprimé');
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const authenticate = async (mode: AuthMode, email: string, password: string, fullName: string) => {
    if (!supabase) {
      flash('Connexion indisponible pour le moment');
      return;
    }
    const r =
      mode === 'signup'
        ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
        : await supabase.auth.signInWithPassword({ email, password });
    if (r.error) {
      flash(r.error.message);
      return;
    }
    if (mode === 'signup' && !r.data.session) flash('Vérifie ton e-mail pour activer ton compte.');
    else if (r.data.user) {
      setUser(r.data.user);
      setDemo(false);
      await load(r.data.user);
    }
  };

  const startDemo = () => {
    setData(createDemoData());
    setDemo(true);
    flash('Mode démo actif — tes essais restent dans ce navigateur.');
  };

  const signout = async () => {
    if (demo) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      setDemo(false);
      setData(null);
    } else {
      await supabase?.auth.signOut();
      setUser(null);
      setData(null);
    }
  };

  return { user, authReady, demo, data, notice, flash, save, remove, authenticate, startDemo, signout };
}
