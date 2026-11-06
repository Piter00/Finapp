import type { Data } from './types';
import { currentMonth, today, uid } from './format';

/** Données fictives du mode démo, datées dans le mois en cours. */
export function createDemoData(): Data {
  const m = today().slice(0, 7);
  const d = (day: number) => `${m}-${String(day).padStart(2, '0')}`;
  const main = 'demo-main';
  const savings = 'demo-savings';
  const month = currentMonth();
  return {
    profile: {
      full_name: 'Alex',
      currency: 'XOF',
      monthly_income: 450000,
      initial_savings: 680000,
      onboarding_complete: true,
    },
    accounts: [
      { id: main, name: 'Compte principal', kind: 'checking', opening_balance: 210000 },
      { id: savings, name: 'Épargne', kind: 'savings', opening_balance: 680000 },
    ],
    transactions: [
      {
        id: uid(),
        account_id: main,
        kind: 'income',
        amount: 450000,
        category: 'Salaire',
        description: 'Salaire du mois',
        behavior: null,
        occurred_on: d(2),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 135000,
        category: 'Logement',
        description: 'Loyer',
        behavior: 'besoin',
        occurred_on: d(3),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 48000,
        category: 'Alimentation',
        description: 'Courses de la semaine',
        behavior: 'besoin',
        occurred_on: d(7),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 18000,
        category: 'Transport',
        description: 'Déplacements',
        behavior: 'habitude',
        occurred_on: d(10),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 15000,
        category: 'Loisirs',
        description: 'Sortie entre amis',
        behavior: 'plaisir',
        occurred_on: d(13),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 12000,
        category: 'Shopping',
        description: 'Achat spontané',
        behavior: 'impulsion',
        occurred_on: d(15),
      },
      {
        id: uid(),
        account_id: main,
        kind: 'expense',
        amount: 22000,
        category: 'Factures',
        description: 'Internet et électricité',
        behavior: 'besoin',
        occurred_on: d(17),
      },
    ],
    budgets: [
      { id: uid(), category: 'Logement', month, amount: 150000 },
      { id: uid(), category: 'Alimentation', month, amount: 90000 },
      { id: uid(), category: 'Transport', month, amount: 40000 },
      { id: uid(), category: 'Loisirs', month, amount: 35000 },
      { id: uid(), category: 'Shopping', month, amount: 25000 },
    ],
    goals: [
      { id: 'g1', name: 'Fonds d’urgence', target_amount: 1000000, target_date: null },
      { id: 'g2', name: 'Vacances', target_amount: 500000, target_date: null },
      { id: 'g3', name: 'Nouvel ordinateur', target_amount: 700000, target_date: null },
    ],
    contributions: [
      { id: uid(), goal_id: 'g1', amount: 340000, contributed_on: d(5) },
      { id: uid(), goal_id: 'g2', amount: 120000, contributed_on: d(8) },
      { id: uid(), goal_id: 'g3', amount: 95000, contributed_on: d(14) },
    ],
  };
}
