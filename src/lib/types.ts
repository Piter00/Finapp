/** Types des données du lot 1 (voir supabase/migrations/20261107200000_lot1_fondations.sql). */

export type Profile = {
  user_id?: string;
  full_name: string;
  currency: string;
  onboarding_complete: boolean;
  /** Photo de profil (chemin dans le bucket privé, ou URL data en démo). */
  avatar_path?: string | null;
};

export type Floor = {
  id: string;
  name: string;
  color: string;
  image_path: string | null;
  position: number;
  archived_at: string | null;
};

export type RoomKind = 'personal' | 'activity';
export type Room = {
  id: string;
  kind: RoomKind;
  name: string;
  floor_id: string | null;
  color: string;
  image_path: string | null;
  position: number;
  archived_at: string | null;
};

export type PlaceKind = 'mobile_money' | 'bank' | 'cash' | 'card' | 'safe' | 'other';
export type Place = {
  id: string;
  kind: PlaceKind;
  name: string;
  color: string;
  image_path: string | null;
  position: number;
  archived_at: string | null;
};

export type CheckStatus = 'verified' | 'estimated' | 'unknown';
export type BalanceCheck = {
  id: string;
  place_id: string;
  status: CheckStatus;
  amount: number | null;
  computed_amount: number | null;
  checked_at: string;
};

export type FeeMode = 'percent' | 'fixed' | 'brackets';
export type FeeRule = {
  id: string;
  place_id: string;
  to_place_id: string | null;
  operation: 'send' | 'withdraw' | 'pay';
  mode: FeeMode;
  value: number;
  min_fee: number | null;
  max_fee: number | null;
  confirmed: boolean;
};

export type Person = { id: string; first_name: string; nickname: string | null };

export type MovementKind =
  | 'expense'
  | 'income'
  | 'place_transfer'
  | 'room_payment'
  | 'room_loan'
  | 'room_repayment'
  | 'opening'
  | 'debt';

export type Movement = {
  id: string;
  kind: MovementKind;
  occurred_at: string;
  category: string | null;
  motive: string | null;
  person_id: string | null;
  note: string;
  source: 'quick' | 'form' | 'gap' | 'setup' | 'v1_import';
  clarify_answer: 'later' | null;
  unidentified: boolean;
  amount_estimated: boolean;
  fees_answer: 'yes' | 'no' | 'unknown' | null;
  for_room_id: string | null;
  group_id: string | null;
  /** Dette ou créance concernée (mouvements de genre `debt`). */
  debt_id?: string | null;
  created_at?: string;
};

export type Entry = {
  id: string;
  movement_id: string;
  place_id: string | null;
  room_id: string | null;
  amount: number;
};

export type ObjectiveKind = 'debts' | 'project' | 'safety' | 'business' | 'clarity' | 'other';
/** Objectif : plusieurs à la fois, ordonnés par priorité (position 0 = objectif principal). */
export type Objective = {
  id: string;
  kind: ObjectiveKind;
  name: string;
  /** Room suivie : room d'épargne dédiée, ou room de l'activité pour « Développer mon activité ». */
  room_id: string | null;
  /** Lieu suivi (compte épargne, tontine…) : la progression suit son solde. */
  place_id?: string | null;
  target_amount: number | null;
  target_date: string | null;
  position: number;
  achieved_at: string | null;
  archived_at: string | null;
};

export type Frequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';
/** Échéance : abonnement, facture, entrée attendue… ponctuelle ou récurrente. */
export type Schedule = {
  id: string;
  direction: 'out' | 'in';
  name: string;
  amount: number;
  amount_estimated: boolean;
  category: string | null;
  room_id: string | null;
  place_id: string | null;
  frequency: Frequency;
  /** Jour de référence de la récurrence mensuelle ou annuelle (1 à 31). */
  anchor_day: number | null;
  /** Prochaine date, au format AAAA-MM-JJ. */
  next_due: string;
  ends_on: string | null;
  /** Dette remboursée par cette échéance : la payer réduit le reste de la dette. */
  debt_id?: string | null;
  archived_at: string | null;
};

/** Dette (je dois) ou créance (on me doit). Le reste est calculé à partir des mouvements liés. */
export type Debt = {
  id: string;
  direction: 'owe' | 'owed';
  name: string;
  reason: string;
  amount: number;
  amount_estimated: boolean;
  room_id: string | null;
  due_date: string | null;
  position: number;
  note: string;
  settled_at: string | null;
  archived_at: string | null;
  created_at?: string;
};

export type Data = {
  profile: Profile;
  floors: Floor[];
  rooms: Room[];
  places: Place[];
  checks: BalanceCheck[];
  feeRules: FeeRule[];
  people: Person[];
  movements: Movement[];
  entries: Entry[];
  objectives: Objective[];
  schedules: Schedule[];
  debts: Debt[];
};

/** Une écriture à enregistrer (sans identifiant ni mouvement : ils sont ajoutés à l'enregistrement). */
export type EntryInput = { place_id: string | null; room_id: string | null; amount: number };
/** Un mouvement et ses écritures, tel qu'envoyé à la fonction `save_movements`. */
export type MovementInput = Movement & { entries: EntryInput[] };

/** Tables simples (hors mouvements et écritures, qui passent par `save_movements`). */
export type SimpleTable =
  | 'floors'
  | 'rooms'
  | 'places'
  | 'balance_checks'
  | 'place_fee_rules'
  | 'people'
  | 'objectives'
  | 'schedules'
  | 'debts';

/** Clé de `Data` correspondant à une table simple. */
export const dataKey = {
  floors: 'floors',
  rooms: 'rooms',
  places: 'places',
  balance_checks: 'checks',
  place_fee_rules: 'feeRules',
  people: 'people',
  objectives: 'objectives',
  schedules: 'schedules',
  debts: 'debts',
} as const satisfies Record<SimpleTable, keyof Data>;
