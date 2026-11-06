import type { View } from './types';

export const expenseCategories = [
  'Logement',
  'Alimentation',
  'Transport',
  'Factures',
  'Santé',
  'Famille',
  'Loisirs',
  'Shopping',
  'Abonnements',
  'Dettes',
  'Épargne',
  'Autres',
];
export const incomeCategories = ['Salaire', 'Freelance', 'Activité', 'Aide familiale', 'Autres'];

/** Motifs d'achat proposés pour une dépense (doivent correspondre à la contrainte SQL). */
export const behaviors = ['besoin', 'plaisir', 'habitude', 'impulsion', 'pression sociale', 'urgence'];

export const viewLabels: Record<View, string> = {
  dashboard: 'Tableau de bord',
  accounts: 'Mes comptes',
  transactions: 'Mes dépenses',
  budgets: 'Mon budget',
  goals: 'Mes objectifs',
  learn: 'Apprendre',
  profile: 'Paramètres',
};

/** Libellés courts de la barre de navigation mobile. */
export const shortViewLabels: Record<View, string> = {
  dashboard: 'Accueil',
  accounts: 'Comptes',
  transactions: 'Dépenses',
  budgets: 'Budget',
  goals: 'Objectifs',
  learn: 'Apprendre',
  profile: 'Profil',
};

export const sidebarViews: View[] = ['dashboard', 'accounts', 'transactions', 'budgets', 'goals', 'learn'];
export const bottomNavViews: View[] = ['dashboard', 'accounts', 'budgets', 'goals', 'learn', 'profile'];

export const accountKindLabels: Record<string, string> = {
  savings: 'Épargne',
  checking: 'Compte courant',
  cash: 'Espèces',
};

export const DEMO_STORAGE_KEY = 'finapp-demo-v1';
