'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useFinApp } from '@/hooks/useFinApp';
import { viewLabels } from '@/lib/constants';
import { summarize } from '@/lib/finance';
import { currentMonth, today } from '@/lib/format';
import { lessons } from '@/lib/lessons';
import type { FormValues, ModalKind, View } from '@/lib/types';
import { AuthScreen } from './AuthScreen';
import { EntryModal } from './EntryModal';
import { LessonModal } from './LessonModal';
import { BottomNav, Sidebar, Topbar } from './navigation';
import { Onboarding } from './Onboarding';
import { Toast } from './ui';
import { Accounts } from './views/Accounts';
import { Budgets } from './views/Budgets';
import { Dashboard } from './views/Dashboard';
import { Goals } from './views/Goals';
import { Learn } from './views/Learn';
import { Profile } from './views/Profile';
import { Transactions } from './views/Transactions';
import { newTransaction, type OpenEntry, type ViewProps } from './views/types';

type ModalState = { kind: ModalKind; initial: FormValues; goalId: string } | null;

const subtitles: Partial<Record<View, string>> = {
  dashboard: 'De meilleures habitudes aujourd’hui, un avenir plus serein.',
  learn: 'Quelques minutes pour mieux comprendre votre argent.',
  profile: 'Votre espace, à votre façon.',
};

export default function FinApp() {
  const app = useFinApp();
  const { user, authReady, demo, data, notice, flash, save } = app;
  const [view, setView] = useState<View>('dashboard');
  const [modal, setModal] = useState<ModalState>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [lesson, setLesson] = useState<number | null>(null);
  const summary = useMemo(() => (data ? summarize(data) : null), [data]);

  const navigate = (v: View) => {
    setView(v);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openEntry: OpenEntry = (kind, initial = {}, goalId = '') => setModal({ kind, initial, goalId });

  /** Exécute une écriture et affiche le résultat (ou l'erreur) dans un toast. */
  const run = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      flash(success);
    } catch (err) {
      flash((err as Error).message);
    }
  };

  const startDemo = () => {
    app.startDemo();
    setView('dashboard');
  };
  const signout = async () => {
    await app.signout();
    setView('dashboard');
  };

  const completeOnboarding = (form: FormValues) =>
    run(async () => {
      await save(
        'profiles',
        {
          full_name: form.name || 'Mon espace',
          currency: 'XOF',
          monthly_income: Number(form.income) || 0,
          initial_savings: Number(form.savings) || 0,
          onboarding_complete: true,
        },
        'upsert',
      );
      await save('accounts', {
        name: 'Compte principal',
        kind: 'checking',
        opening_balance: Number(form.balance) || 0,
      });
    }, 'Bienvenue dans FinApp !');

  const submitEntry = (form: FormValues) =>
    run(async () => {
      if (!modal) return;
      const amount = Number(form.amount);
      switch (modal.kind) {
        case 'transaction':
          if (!form.account_id) throw Error('Choisis un compte');
          await save('transactions', {
            account_id: form.account_id,
            kind: form.kind || 'expense',
            amount,
            category: form.category || 'Autres',
            description: form.description || '',
            behavior: form.kind === 'income' ? null : form.behavior || null,
            occurred_on: form.date || today(),
          });
          break;
        case 'account':
          await save('accounts', {
            name: form.name,
            kind: form.kind || 'cash',
            opening_balance: Number(form.balance) || 0,
          });
          break;
        case 'budget':
          await save('budgets', { category: form.category, month: currentMonth(), amount }, 'upsert');
          break;
        case 'goal':
          await save('goals', { name: form.name, target_amount: amount, target_date: form.date || null });
          break;
        case 'contribution':
          await save('goal_contributions', { goal_id: modal.goalId, amount, contributed_on: form.date || today() });
          break;
      }
      setModal(null);
    }, 'Enregistré avec succès');

  if (!authReady) return <div className="loading">FinApp charge votre espace…</div>;

  if (!data || !summary)
    return (
      <div className="auth-page">
        <AuthScreen onAuthenticate={app.authenticate} onStartDemo={startDemo} />
        <Toast message={notice} />
      </div>
    );

  if (!data.profile.onboarding_complete)
    return (
      <div className="onboard">
        <Onboarding onSubmit={completeOnboarding} />
        <Toast message={notice} />
      </div>
    );

  const saveProfile = (form: FormValues) =>
    run(
      () =>
        save(
          'profiles',
          {
            full_name: form.name || data.profile.full_name,
            currency: 'XOF',
            monthly_income: Number(form.income ?? data.profile.monthly_income),
            initial_savings: Number(form.savings ?? data.profile.initial_savings),
            onboarding_complete: true,
          },
          'upsert',
        ),
      'Profil mis à jour',
    );

  const viewProps: ViewProps = { data, summary, onNavigate: navigate, openEntry, onRemove: app.remove };

  return (
    <div className="app-shell">
      <Sidebar view={view} onNavigate={navigate} open={mobileMenu} onClose={() => setMobileMenu(false)} />
      <div className="main-wrap">
        <Topbar
          demo={demo}
          initial={data.profile.full_name.slice(0, 1).toUpperCase() || 'F'}
          onOpenMenu={() => setMobileMenu(true)}
          onOpenProfile={() => navigate('profile')}
        />
        <main className="content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {view === 'dashboard' ? 'VOTRE VUE D’ENSEMBLE' : viewLabels[view].toUpperCase()}
              </span>
              <h1>{view === 'dashboard' ? `Bonjour ${data.profile.full_name || 'vous'} !` : viewLabels[view]}</h1>
              <p>{subtitles[view] ?? 'Gardez le cap, un pas à la fois.'}</p>
            </div>
            {view === 'dashboard' && (
              <button className="primary" onClick={() => openEntry('transaction', newTransaction(data, 'expense'))}>
                <Plus size={17} /> Ajouter une dépense
              </button>
            )}
          </div>
          {view === 'dashboard' && <Dashboard {...viewProps} />}
          {view === 'accounts' && <Accounts {...viewProps} />}
          {view === 'transactions' && <Transactions {...viewProps} />}
          {view === 'budgets' && <Budgets {...viewProps} />}
          {view === 'goals' && <Goals {...viewProps} />}
          {view === 'learn' && <Learn onOpenLesson={setLesson} />}
          {view === 'profile' && (
            <Profile profile={data.profile} demo={demo} email={user?.email} onSave={saveProfile} onSignout={signout} />
          )}
        </main>
      </div>
      <BottomNav view={view} onNavigate={navigate} />
      {modal && (
        <EntryModal
          kind={modal.kind}
          initial={modal.initial}
          accounts={data.accounts}
          onSubmit={submitEntry}
          onClose={() => setModal(null)}
        />
      )}
      {lesson !== null && <LessonModal lesson={lessons[lesson]} onClose={() => setLesson(null)} />}
      <Toast message={notice} />
    </div>
  );
}
