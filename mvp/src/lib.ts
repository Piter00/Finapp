/**
 * FinApp MVP : modèle de données et calculs.
 * Toutes les données restent dans le navigateur (localStorage), rien n'est envoyé à un serveur.
 */

export type Kind =
  | 'depense'
  | 'entree'
  | 'rembourse'
  | 'prete'
  | 'emprunte'
  | 'recoit'
  | 'ajustement'
  /** Argent qui passe d'une room à une autre, dans le même lieu (le solde du lieu ne bouge pas). */
  | 'transfert';

export interface Room {
  id: string;
  name: string;
  color: string;
}

export interface Place {
  id: string;
  name: string;
  color: string;
  /**
   * Room à laquelle appartient le solde de départ. Le lieu lui-même est partagé :
   * chaque opération dit à quelle room appartient l'argent.
   */
  startRoom: string;
  /** Solde au moment où la personne a ajouté le lieu. */
  start: number;
  /** Date de la dernière vérification (AAAA-MM-JJ), ou null si le solde est estimé. */
  checkedAt: string | null;
}

export interface Op {
  id: string;
  kind: Kind;
  /** Toujours positif, sauf pour « ajustement » (signé). */
  amount: number;
  placeId: string;
  /** Room de l'opération (pour un transfert : la room d'où part l'argent). */
  roomId: string;
  /** Transfert seulement : la room qui reçoit l'argent. */
  toRoomId?: string;
  category?: string;
  personId?: string;
  note?: string;
  date: string;
  createdAt: number;
}

export interface Person {
  id: string;
  name: string;
  /** Ce que je lui devais déjà en commençant. */
  startOwe: number;
  /** Ce qu'il ou elle me devait déjà en commençant. */
  startOwed: number;
  note?: string;
}

export interface Due {
  id: string;
  label: string;
  amount: number;
  date: string;
  direction: 'payer' | 'recevoir';
  monthly: boolean;
  personId?: string;
  category?: string;
}

export interface Goal {
  id: string;
  type: 'dettes' | 'epargne' | 'clarte';
  label: string;
  target: number;
  weekly: number;
  saved: { id: string; amount: number; date: string }[];
  /** Date à laquelle la personne a dit « Je l'ai atteint ». */
  doneAt?: string;
}

export interface State {
  v: 1;
  name: string;
  onboarded: boolean;
  places: Place[];
  ops: Op[];
  people: Person[];
  dues: Due[];
  goals: Goal[];
  rooms: Room[];
  /** Catégories ajoutées par la personne. */
  customCats: { depense: string[]; entree: string[] };
  /** Photo de profil (petite image JPEG en data URL). */
  photo?: string;
  /** Visite guidée déjà vue. */
  tourDone: boolean;
  lessonsRead: string[];
}

export const PERSO = 'perso';
/** Limites de la version gratuite (la version Pro lèvera ces limites). */
export const FREE_GOALS = 3;
/** Perso + 1 room en gratuit (décision de Pierre, 3 décembre 2026). */
export const FREE_ROOMS = 2;

export const KEY = 'finapp-mvp-v1';

export const emptyState = (): State => ({
  v: 1,
  name: '',
  onboarded: false,
  places: [],
  ops: [],
  people: [],
  dues: [],
  goals: [],
  rooms: [{ id: PERSO, name: 'Perso', color: '#2563EB' }],
  customCats: { depense: [], entree: [] },
  tourDone: false,
  lessonsRead: [],
});

/** Met à niveau les données enregistrées par une version précédente. */
export const migrate = (raw: Partial<State> & { goal?: Omit<Goal, 'id'> | null }): State => {
  const base = emptyState();
  const { goal, ...rest } = raw;
  const s: State = { ...base, ...rest, customCats: { ...base.customCats, ...(raw.customCats ?? {}) } };
  if (!raw.goals) s.goals = goal ? [{ ...goal, id: uid() }] : [];
  if (!raw.rooms?.length) s.rooms = base.rooms;
  const roomIds = new Set(s.rooms.map((r) => r.id));
  const first = s.rooms[0].id;
  const ok = (id?: string) => (id && roomIds.has(id) ? id : first);
  // Version du 3 décembre : le lieu appartenait à une room (roomId). On garde cette room pour son solde
  // de départ et pour ses opérations déjà notées.
  type OldPlace = Place & { roomId?: string };
  const places = (s.places ?? []) as OldPlace[];
  const placeRoom = new Map(places.map((p) => [p.id, ok(p.startRoom ?? p.roomId)]));
  s.places = places.map(({ roomId: _old, ...p }) => ({ ...p, startRoom: placeRoom.get(p.id) ?? first }));
  s.ops = (s.ops ?? []).map((o) => ({
    ...o,
    roomId: o.roomId && roomIds.has(o.roomId) ? o.roomId : (placeRoom.get(o.placeId) ?? first),
    toRoomId: o.kind === 'transfert' ? ok(o.toRoomId) : undefined,
  }));
  return s;
};

export const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const s = JSON.parse(raw) as State;
    return s && s.v === 1 ? migrate(s) : emptyState();
  } catch {
    return emptyState();
  }
};

export const save = (s: State) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* stockage plein ou bloqué : on continue en mémoire */
  }
};

/* ---------- Format ---------- */

const NBSP = ' ';

export const short = (n: number) => {
  const v = Math.round(Math.abs(n));
  const s = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return n < 0 && v !== 0 ? `−${s}` : s;
};

export const money = (n: number) => `${short(n)}${NBSP}F`;

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

export const today = () => new Date().toLocaleDateString('en-CA');

export const parseAmount = (s: string) => {
  const n = parseInt(s.replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};

export const typedAmount = (s: string) => {
  const n = parseAmount(s);
  return n ? short(n) : '';
};

const toDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const dayLabel = (iso: string) => {
  const d = toDate(iso);
  const now = toDate(today());
  const days = Math.round((now.getTime() - d.getTime()) / 86_400_000);
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days === -1) return 'demain';
  if (days > 1 && days < 7) return d.toLocaleDateString('fr-FR', { weekday: 'long' });
  if (days < -1 && days > -7) return `dans ${-days} jours`;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

export const longDate = (iso: string) =>
  toDate(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export const dayNum = (iso: string) => toDate(iso).getDate();
export const monthShort = (iso: string) => toDate(iso).toLocaleDateString('fr-FR', { month: 'short' });
export const monthKey = (iso: string) => iso.slice(0, 7);
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const shiftMonth = (key: string, delta: number) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Même jour le mois suivant (le 31 devient le dernier jour du mois). */
export const nextMonthDate = (iso: string) => {
  const d = toDate(iso);
  const target = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return target.toLocaleDateString('en-CA');
};

export const addDays = (iso: string, days: number) => {
  const d = toDate(iso);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
};

/* ---------- Sens des opérations ---------- */

/** Ce que la personne peut noter avec le + (sans les remises à niveau ni les transferts). */
export type UserKind = Exclude<Kind, 'ajustement' | 'transfert'>;

export const KINDS: { id: UserKind; label: string; out: boolean; help: string }[] = [
  { id: 'depense', label: 'Une dépense', out: true, help: 'Tu as payé quelque chose.' },
  { id: 'entree', label: 'Une entrée', out: false, help: "De l'argent est arrivé : salaire, vente, cadeau…" },
  { id: 'rembourse', label: 'Je rembourse', out: true, help: "Tu rembourses quelqu'un à qui tu devais de l'argent." },
  { id: 'prete', label: 'Je prête', out: true, help: "Tu prêtes de l'argent : on te devra cette somme." },
  { id: 'emprunte', label: "J'emprunte", out: false, help: "On te prête de l'argent : tu devras le rendre." },
  { id: 'recoit', label: 'On me rembourse', out: false, help: "Quelqu'un te rend l'argent que tu lui avais prêté." },
];

export const kindLabel = (k: Kind) =>
  k === 'ajustement'
    ? 'Remise à niveau'
    : k === 'transfert'
      ? 'Passage entre rooms'
      : (KINDS.find((x) => x.id === k)?.label ?? k);

export const isOut = (k: Kind) => k === 'depense' || k === 'rembourse' || k === 'prete';
export const needsPerson = (k: Kind) => k === 'rembourse' || k === 'prete' || k === 'emprunte' || k === 'recoit';

/** Effet de l'opération sur le solde, vu depuis une room (ou « Tout »). */
export const signed = (o: Op, room: RoomFilter = 'all') => {
  if (o.kind === 'transfert') {
    if (room === 'all') return 0;
    return o.toRoomId === room ? o.amount : o.roomId === room ? -o.amount : 0;
  }
  if (room !== 'all' && o.roomId !== room) return 0;
  return o.kind === 'ajustement' ? o.amount : isOut(o.kind) ? -o.amount : o.amount;
};

export const EXPENSE_CATS = [
  'Nourriture',
  'Transport',
  'Logement',
  'Factures',
  'Famille',
  'Data et crédit',
  'Santé',
  'Sorties',
  'Habits',
  'Éducation',
  'Autre',
];
export const INCOME_CATS = ['Salaire', 'Activité', 'Vente', 'Cadeau', 'Autre'];

export const PLACE_PRESETS = [
  { name: 'Wave', color: '#1C9BEF' },
  { name: 'Orange Money', color: '#F07D00' },
  { name: 'MTN MoMo', color: '#D4A100' },
  { name: 'Moov Money', color: '#1F5FAD' },
  { name: 'Banque', color: '#3D4F8C' },
  { name: 'Espèces', color: '#0E7C66' },
];
export const PLACE_COLORS = ['#10B981', '#1C9BEF', '#F07D00', '#2563EB', '#9B4DCA', '#E11D48', '#0F766E'];
export const ROOM_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#9B4DCA', '#E11D48', '#0EA5E9'];

export const catsFor = (s: State, kind: 'depense' | 'entree') => {
  const base = kind === 'depense' ? EXPENSE_CATS : INCOME_CATS;
  const extra = s.customCats[kind].filter((c) => !base.includes(c));
  // « Autre » reste toujours en dernier.
  return [...base.filter((c) => c !== 'Autre'), ...extra, 'Autre'];
};

/* ---------- Rooms ---------- */

export type RoomFilter = string | 'all';

/** Room proposée d'office : celle affichée, sinon la dernière utilisée, sinon Perso. */
export const defaultRoom = (s: State, room: RoomFilter) => {
  if (room !== 'all' && s.rooms.some((r) => r.id === room)) return room;
  const last = s.ops.find((o) => o.kind !== 'transfert' && s.rooms.some((r) => r.id === o.roomId));
  return last?.roomId ?? s.rooms[0].id;
};

export const roomName = (s: State, id?: string) => s.rooms.find((r) => r.id === id)?.name ?? '';

export const opsIn = (s: State, room: RoomFilter) =>
  room === 'all' ? s.ops : s.ops.filter((o) => o.roomId === room || o.toRoomId === room);

/** Lieux où la room a de l'argent ou a déjà noté quelque chose. Pour « Tout » : tous les lieux. */
export const placesIn = (s: State, room: RoomFilter) => {
  if (room === 'all') return s.places;
  const used = new Set(opsIn(s, room).map((o) => o.placeId));
  return s.places.filter((p) => p.startRoom === room || used.has(p.id) || placeBalance(s, p.id, room) !== 0);
};

/* ---------- Calculs ---------- */

/** Solde d'un lieu : en entier (« Tout ») ou seulement la part d'une room. */
export const placeBalance = (s: State, placeId: string, room: RoomFilter = 'all') => {
  const p = s.places.find((x) => x.id === placeId);
  if (!p) return 0;
  const start = room === 'all' || room === p.startRoom ? p.start : 0;
  return s.ops.filter((o) => o.placeId === placeId).reduce((a, o) => a + signed(o, room), start);
};

export const totalBalance = (s: State, room: RoomFilter = 'all') =>
  s.places.reduce((a, p) => a + placeBalance(s, p.id, room), 0);

export const personTotals = (s: State, personId: string) => {
  const p = s.people.find((x) => x.id === personId);
  const ops = s.ops.filter((o) => o.personId === personId);
  const sum = (k: Kind) => ops.filter((o) => o.kind === k).reduce((a, o) => a + o.amount, 0);
  const owe = (p?.startOwe ?? 0) + sum('emprunte') - sum('rembourse');
  const owed = (p?.startOwed ?? 0) + sum('prete') - sum('recoit');
  return { owe, owed, borrowedEver: (p?.startOwe ?? 0) + sum('emprunte'), repaid: sum('rembourse') };
};

export const debtTotals = (s: State) =>
  s.people.reduce(
    (a, p) => {
      const t = personTotals(s, p.id);
      return {
        owe: a.owe + Math.max(0, t.owe),
        owed: a.owed + Math.max(0, t.owed),
        ever: a.ever + t.borrowedEver,
        repaid: a.repaid + t.repaid,
      };
    },
    { owe: 0, owed: 0, ever: 0, repaid: 0 },
  );

export const monthSpending = (s: State, key: string, room: RoomFilter = 'all') => {
  const all = opsIn(s, room);
  const ops = all.filter((o) => o.kind === 'depense' && monthKey(o.date) === key);
  const byCat: Record<string, number> = {};
  ops.forEach((o) => {
    const c = o.category || 'Autre';
    byCat[c] = (byCat[c] || 0) + o.amount;
  });
  const cats = Object.entries(byCat)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
  const total = ops.reduce((a, o) => a + o.amount, 0);
  const income = all.filter((o) => o.kind === 'entree' && monthKey(o.date) === key).reduce((a, o) => a + o.amount, 0);
  return { total, cats, income };
};

/* ---------- Transactions sur une période ---------- */

export type Flow = 'all' | 'depense' | 'entree';

export const inPeriod = (s: State, from: string, to: string, room: RoomFilter = 'all') =>
  opsIn(s, room)
    .filter((o) => o.date >= from && o.date <= to)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

export const periodSummary = (ops: Op[], flow: Exclude<Flow, 'all'>) => {
  const list = ops.filter((o) => o.kind === flow);
  const byCat: Record<string, number> = {};
  list.forEach((o) => {
    const c = o.category || 'Autre';
    byCat[c] = (byCat[c] || 0) + o.amount;
  });
  const total = list.reduce((a, o) => a + o.amount, 0);
  const cats = Object.entries(byCat)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
  return { total, cats };
};

export const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
export const monthEnd = (iso: string) => {
  const [y, m] = iso.split('-').map(Number);
  return new Date(y, m, 0).toLocaleDateString('en-CA');
};

export const sortedDues = (s: State) => [...s.dues].sort((a, b) => a.date.localeCompare(b.date));

/** Ce qu'il faut encore payer d'ici la fin du mois en cours (échéances en retard comprises). */
export const duesToPayThisMonth = (s: State) => {
  const end = monthKey(today());
  return s.dues.filter((d) => d.direction === 'payer' && monthKey(d.date) <= end).reduce((a, d) => a + d.amount, 0);
};

export const goalProgress = (s: State, g: Goal | undefined) => {
  if (!g) return null;
  if (g.type === 'dettes') {
    const t = debtTotals(s);
    const done = t.repaid;
    const total = t.ever;
    const left = t.owe;
    return { done, total, left, pct: total ? Math.min(100, Math.round((done / total) * 100)) : 0 };
  }
  if (g.type === 'epargne') {
    const done = g.saved.reduce((a, x) => a + x.amount, 0);
    const total = g.target;
    const left = Math.max(0, total - done);
    return { done, total, left, pct: total ? Math.min(100, Math.round((done / total) * 100)) : 0 };
  }
  return null;
};

/** Objectifs en cours d'abord (dans l'ordre choisi), puis ceux atteints. */
export const sortedGoals = (s: State) => [...s.goals.filter((g) => !g.doneAt), ...s.goals.filter((g) => g.doneAt)];

/** Échéances liées à une personne (dette à rendre ou argent à recevoir). */
export const personDues = (s: State, personId: string) => sortedDues(s).filter((d) => d.personId === personId);

/** Date de fin estimée si l'on met `weekly` de côté chaque semaine. */
export const planEnd = (left: number, weekly: number) => {
  if (!weekly || left <= 0) return null;
  const weeks = Math.ceil(left / weekly);
  return { weeks, date: addDays(today(), weeks * 7) };
};

/** Nombre de jours différents où quelque chose a été noté sur les 7 derniers jours. */
export const activeDays = (s: State) => {
  const since = addDays(today(), -6);
  return new Set(s.ops.filter((o) => o.date >= since).map((o) => o.date)).size;
};
