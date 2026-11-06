export type View = 'dashboard' | 'accounts' | 'transactions' | 'budgets' | 'goals' | 'learn' | 'profile';
export type ModalKind = 'transaction' | 'account' | 'budget' | 'goal' | 'contribution';
export type TransactionKind = 'income' | 'expense';

export type Profile = {
  user_id?: string;
  full_name: string;
  currency: string;
  monthly_income: number;
  initial_savings: number;
  onboarding_complete: boolean;
};
export type Account = { id: string; user_id?: string; name: string; kind: string; opening_balance: number };
export type Transaction = {
  id: string;
  user_id?: string;
  account_id: string;
  kind: TransactionKind;
  amount: number;
  category: string;
  description: string;
  behavior: string | null;
  occurred_on: string;
};
export type Budget = { id: string; user_id?: string; category: string; month: string; amount: number };
export type Goal = { id: string; user_id?: string; name: string; target_amount: number; target_date: string | null };
export type Contribution = { id: string; user_id?: string; goal_id: string; amount: number; contributed_on: string };

export type Data = {
  profile: Profile;
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  contributions: Contribution[];
};

/** Tables Supabase, dans l'ordre utilisé pour le chargement. */
export const TABLES = ['profiles', 'accounts', 'transactions', 'budgets', 'goals', 'goal_contributions'] as const;
export type Table = (typeof TABLES)[number];

/** Valeurs d'un formulaire de saisie (les champs restent des chaînes jusqu'à l'enregistrement). */
export type FormValues = Record<string, string>;
