import type { Data, FormValues, ModalKind, Table, View } from '@/lib/types';
import type { Summary } from '@/lib/finance';

export type OpenEntry = (kind: ModalKind, initial?: FormValues, goalId?: string) => void;

/** Propriétés communes aux écrans de l'application. */
export type ViewProps = {
  data: Data;
  summary: Summary;
  onNavigate: (v: View) => void;
  openEntry: OpenEntry;
  onRemove: (table: Table, id: string) => void;
};

/** Valeurs initiales du formulaire « nouvelle dépense » ou « nouveau revenu ». */
export const newTransaction = (data: Data, kind: 'income' | 'expense', accountId?: string): FormValues => ({
  kind,
  account_id: accountId ?? data.accounts[0]?.id ?? '',
  category: kind === 'income' ? 'Salaire' : 'Alimentation',
});
