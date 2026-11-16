import type { PlaceKind } from './types';

export const expenseCategories = [
  'Repas',
  'Courses',
  'Transport',
  'Logement',
  'Factures',
  'Abonnements',
  'Crédit téléphone',
  'Santé',
  'Famille',
  'Loisirs',
  'Shopping',
  'Publicité',
  'Marchandises',
  'Frais',
  'Autres',
];
export const incomeCategories = ['Salaire', 'Vente', 'Client', 'Freelance', 'Aide familiale', 'Autres'];

/** Catégorie donnée aux frais de transfert. */
export const FEES_CATEGORY = 'Frais';

/** Motifs d'achat (doivent correspondre à la contrainte SQL). */
export const motives = ['besoin', 'plaisir', 'habitude', 'impulsion', 'pression sociale', 'urgence'];

export const placeKindLabels: Record<PlaceKind, string> = {
  mobile_money: 'Mobile Money',
  bank: 'Banque',
  cash: 'Espèces',
  card: 'Carte',
  safe: 'Coffre ou tirelire',
  other: 'Autre',
};

/** Lieux proposés aux premiers pas. */
export const placePresets: { name: string; kind: PlaceKind; color: string }[] = [
  { name: 'Wave', kind: 'mobile_money', color: '#1D7FC4' },
  { name: 'Orange Money', kind: 'mobile_money', color: '#E06A1B' },
  { name: 'Espèces', kind: 'cash', color: '#5C6B3A' },
  { name: 'Banque', kind: 'bank', color: '#2D3A4A' },
  { name: 'Carte', kind: 'card', color: '#3B3F8F' },
  { name: 'Autre', kind: 'other', color: '#7B8C88' },
];

/** Couleurs proposées pour une room, un floor ou un lieu (texte blanc lisible sur chacune). */
export const palette: { hex: string; label: string }[] = [
  { hex: '#0E7C66', label: 'Vert' },
  { hex: '#1F4F8A', label: 'Bleu' },
  { hex: '#C9683F', label: 'Terre' },
  { hex: '#6B4E9B', label: 'Violet' },
  { hex: '#B23A5B', label: 'Framboise' },
  { hex: '#5C6B3A', label: 'Olive' },
  { hex: '#2D3A4A', label: 'Ardoise' },
];

/** Un lieu non vérifié depuis ce nombre de jours propose « Vérifier mon solde ». */
export const VERIFY_AFTER_DAYS = 7;

export const DEMO_STORAGE_KEY = 'finapp-demo-v2';
