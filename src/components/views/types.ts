import type { FinAppState } from '@/hooks/useFinApp';
import type { Ledger } from '@/lib/treasury';
import type { Data } from '@/lib/types';

/** Écrans de l'application (un fichier par écran dans ce dossier). */
export type Screen =
  | { name: 'home' }
  | { name: 'places' }
  | { name: 'clarify' }
  | { name: 'room'; id: string }
  | { name: 'floor'; id: string }
  | { name: 'complete'; id: string }
  | { name: 'transfer'; mode: 'places' | 'rooms'; from?: string; roomId?: string }
  | { name: 'verify'; placeId: string }
  | { name: 'gap'; placeId: string }
  | { name: 'newRoom'; floorId?: string; editId?: string }
  | { name: 'newPlace'; editId?: string }
  | { name: 'learn' }
  | { name: 'soon'; roomId?: string }
  | { name: 'profile' }
  | { name: 'objectives' }
  | { name: 'objective'; editId?: string }
  | { name: 'schedule'; editId?: string; roomId?: string }
  | { name: 'debts'; direction?: 'owe' | 'owed' }
  | { name: 'debt'; editId?: string; direction?: 'owe' | 'owed' };

/** Écrans principaux, avec la barre du bas. */
export const tabScreens: Screen['name'][] = [
  'home',
  'places',
  'soon',
  'learn',
  'room',
  'floor',
  'clarify',
  'profile',
  'objectives',
  'debts',
];

export type ViewProps = {
  app: FinAppState;
  data: Data;
  ledger: Ledger;
  /** Ouvre un écran par-dessus le courant. */
  go: (screen: Screen) => void;
  /** Revient à l'écran précédent. */
  back: () => void;
  /** Remplace l'écran courant. */
  replace: (screen: Screen) => void;
  /** Ouvre la saisie rapide, éventuellement depuis une room. */
  openQuick: (roomId?: string) => void;
  /** Exécute une écriture ; affiche l'erreur en toast et renvoie faux si elle échoue. */
  run: (action: () => Promise<unknown>, success?: string) => Promise<boolean>;
};
