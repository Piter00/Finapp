/**
 * Calculs du lot 1 (docs/LOT1_FONDATIONS.md, §2.2), à partir des mouvements et des écritures.
 *
 * - Solde d'un lieu = dernier contrôle connu + écritures du lieu datées après ce contrôle.
 * - Part d'une room dans un lieu = somme de toutes ses écritures sur ce lieu.
 * - Écart d'un lieu = solde − somme de toutes les écritures du lieu (ce que le contrôle a révélé).
 * - Part à clarifier d'un lieu = solde − parts des rooms = écart + écritures sans room.
 * - Libre d'une room = somme de toutes ses écritures.
 */
import { FEES_CATEGORY, VERIFY_AFTER_DAYS } from './constants';
import { daysSince, inCurrentMonth } from './format';
import type { BalanceCheck, Data, Entry, FeeRule, Movement, Place, Room } from './types';

const sum = (values: number[]) => values.reduce((n, v) => n + v, 0);
const time = (iso: string) => new Date(iso).getTime();

export type PlaceState = {
  place: Place;
  /** Solde calculé ; nul si aucun solde connu. */
  balance: number | null;
  /** Dernier contrôle (quel que soit son état). */
  lastCheck: BalanceCheck | null;
  /** Dernier contrôle vérifié ou estimé, base du solde. */
  knownCheck: BalanceCheck | null;
  /** Écart révélé par le dernier contrôle connu, pas encore rangé. */
  gap: number;
  /** Écritures du lieu sans room. */
  noRoom: number;
  /** Part de chaque room. */
  shares: Map<string, number>;
  /** Vérifié il y a moins de 7 jours. */
  fresh: boolean;
  /** Le dernier contrôle connu est le premier : son écart est un solde de départ. */
  firstKnown: boolean;
  /**
   * Première vérification après un ou plusieurs soldes « à peu près » : l'écart corrige surtout l'estimation
   * de départ, ce n'est ni une entrée ni une dépense du mois.
   */
  afterEstimate: boolean;
};

export type Ledger = {
  data: Data;
  movement: Map<string, Movement>;
  entriesOf: Map<string, Entry[]>;
  /** Lieux en service (hors archivés). */
  places: PlaceState[];
  /** Lieux archivés : hors listes et hors total, gardés pour l'historique. */
  archivedPlaces: PlaceState[];
  /** Tous les lieux, archivés compris. */
  placeById: Map<string, PlaceState>;
  rooms: Room[];
  roomById: Map<string, Room>;
  personal: Room | null;
  /** Libre de chaque room. */
  roomFree: Map<string, number>;
  /** Total des lieux au solde connu. */
  total: number;
  /** Part du total reposant sur un contrôle vérifié récent (0 à 100). */
  reliability: number;
  lastVerified: { place: Place; at: string } | null;
  toSort: SortItem[];
  toComplete: Movement[];
  /** Total à clarifier (valeurs absolues des écarts et des opérations sans room). */
  clarifyTotal: number;
};

export type SortItem =
  | { type: 'gap'; place: PlaceState; amount: number }
  | { type: 'movement'; movement: Movement; amount: number; placeId: string | null };

/** Construit toutes les vues calculées à partir des données. */
export function buildLedger(data: Data, now = new Date()): Ledger {
  const movement = new Map(data.movements.map((m) => [m.id, m]));
  const entriesOf = new Map<string, Entry[]>();
  for (const e of data.entries) {
    if (!movement.has(e.movement_id)) continue;
    const list = entriesOf.get(e.movement_id);
    if (list) list.push(e);
    else entriesOf.set(e.movement_id, [e]);
  }
  const entries = data.entries.filter((e) => movement.has(e.movement_id));
  const at = (e: Entry) => time(movement.get(e.movement_id)!.occurred_at);

  const rooms = data.rooms
    .filter((r) => !r.archived_at)
    .sort((a, b) => (a.kind === b.kind ? a.position - b.position : a.kind === 'personal' ? -1 : 1));
  const roomById = new Map(data.rooms.map((r) => [r.id, r]));
  const personal = rooms.find((r) => r.kind === 'personal') || null;

  const roomFree = new Map<string, number>();
  for (const e of entries) if (e.room_id) roomFree.set(e.room_id, (roomFree.get(e.room_id) || 0) + e.amount);

  const checksByPlace = new Map<string, BalanceCheck[]>();
  for (const c of [...data.checks].sort((a, b) => time(a.checked_at) - time(b.checked_at))) {
    const list = checksByPlace.get(c.place_id);
    if (list) list.push(c);
    else checksByPlace.set(c.place_id, [c]);
  }

  // Les lieux archivés gardent leur état (pour l'historique) mais sortent des listes et du total.
  const allPlaces: PlaceState[] = [...data.places]
    .sort((a, b) => a.position - b.position)
    .map((place) => {
      const checks = checksByPlace.get(place.id) || [];
      const lastCheck = checks.at(-1) || null;
      const known = checks.filter((c) => c.status !== 'unknown');
      const knownCheck = known.at(-1) || null;
      const mine = entries.filter((e) => e.place_id === place.id);
      const shares = new Map<string, number>();
      let noRoom = 0;
      for (const e of mine) {
        if (e.room_id) shares.set(e.room_id, (shares.get(e.room_id) || 0) + e.amount);
        else noRoom += e.amount;
      }
      const firstKnown =
        known.length === 1 && !data.movements.some((m) => m.kind === 'opening' && touches(entriesOf, m, place.id));
      let balance: number | null = null;
      let gap = 0;
      if (knownCheck) {
        const after = time(knownCheck.checked_at);
        balance = (knownCheck.amount || 0) + sum(mine.filter((e) => at(e) > after).map((e) => e.amount));
        gap = balance - sum(mine.map((e) => e.amount));
      }
      return {
        place,
        balance,
        lastCheck,
        knownCheck,
        gap,
        noRoom,
        shares,
        fresh:
          !!lastCheck && lastCheck.status === 'verified' && daysSince(lastCheck.checked_at, now) < VERIFY_AFTER_DAYS,
        firstKnown,
        afterEstimate:
          !firstKnown &&
          knownCheck?.status === 'verified' &&
          known.length > 1 &&
          known.slice(0, -1).every((c) => c.status === 'estimated'),
      };
    });
  const places = allPlaces.filter((p) => !p.place.archived_at);
  const archivedPlaces = allPlaces.filter((p) => p.place.archived_at);
  const placeById = new Map(allPlaces.map((p) => [p.place.id, p]));

  const total = sum(places.map((p) => p.balance || 0));
  const positive = places.filter((p) => (p.balance || 0) > 0);
  const reliability = Math.min(
    100,
    Math.round(
      (sum(positive.filter((p) => p.fresh).map((p) => p.balance!)) /
        Math.max(1, sum(positive.map((p) => p.balance!)))) *
        100,
    ),
  );
  const verified = places
    .filter((p) => p.lastCheck?.status === 'verified')
    .sort((a, b) => time(b.lastCheck!.checked_at) - time(a.lastCheck!.checked_at))[0];

  const sorted = [...data.movements].sort((a, b) => time(b.occurred_at) - time(a.occurred_at));
  const toSort: SortItem[] = [
    ...places.filter((p) => p.gap !== 0).map((p) => ({ type: 'gap' as const, place: p, amount: p.gap })),
    ...sorted
      .filter((m) => (entriesOf.get(m.id) || []).some((e) => !e.room_id))
      .map((m) => {
        const loose = (entriesOf.get(m.id) || []).filter((e) => !e.room_id);
        return {
          type: 'movement' as const,
          movement: m,
          amount: sum(loose.map((e) => e.amount)),
          placeId: loose[0]?.place_id || null,
        };
      }),
  ];
  const toComplete = sorted.filter(
    (m) => isIncomplete(m, entriesOf.get(m.id) || []) && (entriesOf.get(m.id) || []).every((e) => e.room_id),
  );

  return {
    data,
    movement,
    entriesOf,
    places,
    archivedPlaces,
    placeById,
    rooms,
    roomById,
    personal,
    roomFree,
    total,
    reliability,
    lastVerified: verified ? { place: verified.place, at: verified.lastCheck!.checked_at } : null,
    toSort,
    toComplete,
    clarifyTotal: sum(toSort.map((i) => Math.abs(i.amount))),
  };
}

const touches = (entriesOf: Map<string, Entry[]>, m: Movement, placeId: string) =>
  (entriesOf.get(m.id) || []).some((e) => e.place_id === placeId);

/** Montant d'un mouvement tel que l'utilisateur l'a saisi (positif). */
export function movementAmount(m: Movement, entries: Entry[]) {
  if (m.kind === 'expense' || m.kind === 'income' || m.kind === 'opening' || m.kind === 'debt')
    return Math.abs(sum(entries.map((e) => e.amount)));
  return sum(entries.filter((e) => e.amount > 0).map((e) => e.amount));
}

/** Ce qui manque à une opération pour être complète ; tableau vide si elle l'est. */
export function missingFields(m: Movement, entries: Pick<Entry, 'place_id' | 'room_id'>[]): string[] {
  const missing: string[] = [];
  if (entries.some((e) => !e.place_id)) missing.push('lieu');
  if (entries.some((e) => !e.room_id)) missing.push('room');
  if (m.kind === 'expense' && !m.unidentified && !m.category) missing.push('catégorie');
  if (m.clarify_answer === 'later') missing.push('réponse');
  return missing;
}

export const isIncomplete = (m: Movement, entries: Entry[]) =>
  (m.kind === 'expense' || m.kind === 'income') && missingFields(m, entries).length > 0;

export type RoomMonth = {
  income: number;
  expense: number;
  /** Écarts rangés en entrée ou dépense non identifiée, comptés à part (ce ne sont pas des flux connus). */
  unidentifiedIn: number;
  unidentifiedOut: number;
};

/**
 * Entrées et sorties du mois d'une room : revenus, dépenses et rémunérations, hors transferts et prêts.
 * Les montants non identifiés (reste d'un écart) sont comptés à part.
 */
export function roomMonth(ledger: Ledger, roomId: string, now = new Date()): RoomMonth {
  const month = { income: 0, expense: 0, unidentifiedIn: 0, unidentifiedOut: 0 };
  for (const m of ledger.data.movements) {
    if (!inCurrentMonth(m.occurred_at, now)) continue;
    if (m.kind !== 'expense' && m.kind !== 'income' && m.kind !== 'room_payment') continue;
    for (const e of ledger.entriesOf.get(m.id) || []) {
      if (e.room_id !== roomId) continue;
      if (m.unidentified) {
        if (e.amount > 0) month.unidentifiedIn += e.amount;
        else month.unidentifiedOut -= e.amount;
      } else if (e.amount > 0) month.income += e.amount;
      else month.expense -= e.amount;
    }
  }
  return month;
}

/** Dernières opérations touchant une room (ou toutes si `roomId` est nul). */
export function recentMovements(ledger: Ledger, roomId: string | null, limit = 8) {
  return [...ledger.data.movements]
    .filter((m) => m.kind !== 'opening')
    .filter((m) => !roomId || (ledger.entriesOf.get(m.id) || []).some((e) => e.room_id === roomId))
    .sort((a, b) => time(b.occurred_at) - time(a.occurred_at))
    .slice(0, limit);
}

/** Effet d'un mouvement sur une room (somme de ses écritures), ou sur l'ensemble si `roomId` est nul. */
export function movementEffect(ledger: Ledger, m: Movement, roomId: string | null) {
  const entries = ledger.entriesOf.get(m.id) || [];
  if (roomId) return sum(entries.filter((e) => e.room_id === roomId).map((e) => e.amount));
  if (m.kind === 'expense' || m.kind === 'income' || m.kind === 'debt') return sum(entries.map((e) => e.amount));
  return 0;
}

export type FloorSummary = { free: number; income: number; expense: number; rooms: Room[] };

/**
 * Chiffres d'un floor : somme de ses rooms. Les prêts et remboursements entre deux rooms du même floor
 * s'annulent d'eux-mêmes (une écriture positive et une négative), et les rémunérations internes sont
 * retirées des entrées et sorties.
 */
export function floorSummary(ledger: Ledger, floorId: string, now = new Date()): FloorSummary {
  const rooms = ledger.rooms.filter((r) => r.floor_id === floorId);
  const ids = new Set(rooms.map((r) => r.id));
  let income = 0;
  let expense = 0;
  for (const m of ledger.data.movements) {
    if (!inCurrentMonth(m.occurred_at, now)) continue;
    if (m.kind !== 'expense' && m.kind !== 'income' && m.kind !== 'room_payment') continue;
    const entries = ledger.entriesOf.get(m.id) || [];
    if (m.kind === 'room_payment' && entries.every((e) => e.room_id && ids.has(e.room_id))) continue;
    if (m.unidentified) continue;
    for (const e of entries) {
      if (!e.room_id || !ids.has(e.room_id)) continue;
      if (e.amount > 0) income += e.amount;
      else expense -= e.amount;
    }
  }
  return { free: sum(rooms.map((r) => ledger.roomFree.get(r.id) || 0)), income, expense, rooms };
}

/** Room proposée par défaut pour déplacer de l'argent d'un lieu : celle qui y a le plus. */
export function richestRoom(ledger: Ledger, placeId: string | null): string | null {
  const state = placeId ? ledger.placeById.get(placeId) : null;
  if (!state || !state.shares.size) return ledger.personal?.id || null;
  return [...state.shares.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** Dernier lieu et dernière room utilisés, pour la saisie rapide. */
export function lastUsed(ledger: Ledger) {
  const recent = [...ledger.data.movements]
    .filter((m) => m.kind === 'expense' || m.kind === 'income')
    .sort((a, b) => time(b.created_at || b.occurred_at) - time(a.created_at || a.occurred_at));
  let placeId: string | null = null;
  let roomId: string | null = null;
  for (const m of recent) {
    for (const e of ledger.entriesOf.get(m.id) || []) {
      placeId ||= e.place_id && ledger.placeById.has(e.place_id) ? e.place_id : null;
      roomId ||= e.room_id && ledger.rooms.some((r) => r.id === e.room_id) ? e.room_id : null;
    }
    if (placeId && roomId) break;
  }
  return {
    placeId: placeId || ledger.places[0]?.place.id || null,
    roomId: roomId || ledger.personal?.id || null,
  };
}

// ---------------------------------------------------------------------------
// Frais
// ---------------------------------------------------------------------------

/** Frais d'un montant selon un pourcentage ou un montant fixe, arrondis au franc. */
export const feeFor = (amount: number, mode: 'percent' | 'fixed', value: number) =>
  mode === 'percent' ? Math.round((amount * value) / 100) : Math.round(value);

/** Sépare un total débité (celui du SMS) en montant envoyé et frais. */
export function splitDebited(total: number, mode: 'percent' | 'fixed', value: number) {
  const sent = mode === 'percent' ? Math.round(total / (1 + value / 100)) : Math.max(0, total - Math.round(value));
  return { sent, fee: total - sent };
}

/** Règle de frais retenue pour un trajet (lieu → lieu), sinon pour le lieu de départ. */
export function feeRuleFor(rules: FeeRule[], from: string | null, to: string | null) {
  if (!from) return null;
  return (
    rules.find((r) => r.place_id === from && r.to_place_id === to && r.operation === 'send') ||
    rules.find((r) => r.place_id === from && r.to_place_id === null && r.operation === 'send') ||
    null
  );
}

// ---------------------------------------------------------------------------
// Ranger un écart : suggestions
// ---------------------------------------------------------------------------

export type GapSuggestion = {
  id: string;
  label: string;
  sub: string;
  amount: number;
  category: string;
  /** Room où cette sortie est habituellement rangée. */
  roomId: string | null;
};

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)];
};

/**
 * Sorties habituelles d'un lieu (catégories les plus fréquentes sur 60 jours, avec leur montant habituel),
 * et frais des transferts notés sans connaître les frais, si une règle permet de les calculer.
 */
export function gapSuggestions(ledger: Ledger, placeId: string, now = new Date()): GapSuggestion[] {
  const since = now.getTime() - 60 * 86_400_000;
  const state = ledger.placeById.get(placeId);
  const previousCheck = ledger.data.checks
    .filter((c) => c.place_id === placeId && c.status !== 'unknown' && c.id !== state?.knownCheck?.id)
    .sort((a, b) => time(b.checked_at) - time(a.checked_at))[0];
  const periodStart = previousCheck ? time(previousCheck.checked_at) : since;

  const byCategory = new Map<string, number[]>();
  const roomsOf = new Map<string, Map<string, number>>();
  for (const m of ledger.data.movements) {
    if (m.kind !== 'expense' || !m.category || m.unidentified || m.category === FEES_CATEGORY) continue;
    if (time(m.occurred_at) < since) continue;
    const onPlace = (ledger.entriesOf.get(m.id) || []).filter((e) => e.place_id === placeId);
    if (!onPlace.length) continue;
    const list = byCategory.get(m.category) || [];
    list.push(-sum(onPlace.map((e) => e.amount)));
    byCategory.set(m.category, list);
    const counts = roomsOf.get(m.category) || new Map<string, number>();
    for (const e of onPlace) if (e.room_id) counts.set(e.room_id, (counts.get(e.room_id) || 0) + 1);
    roomsOf.set(m.category, counts);
  }
  const habits: GapSuggestion[] = [...byCategory.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 4)
    .map(([category, amounts]) => ({
      id: `cat:${category}`,
      label: category,
      sub: amounts.length > 1 ? `${amounts.length} fois en 60 jours · ton montant habituel` : 'Déjà notée ici',
      amount: median(amounts),
      category,
      roomId:
        [...(roomsOf.get(category) || new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null,
    }));

  let fees = 0;
  let count = 0;
  let feeRoom: string | null = null;
  for (const m of ledger.data.movements) {
    if (m.kind !== 'place_transfer' || m.fees_answer !== 'unknown') continue;
    if (time(m.occurred_at) < periodStart) continue;
    const entries = ledger.entriesOf.get(m.id) || [];
    const out = entries.find((e) => e.place_id === placeId && e.amount < 0);
    if (!out) continue;
    const to = entries.find((e) => e.amount > 0)?.place_id || null;
    const rule = feeRuleFor(ledger.data.feeRules, placeId, to);
    if (!rule || rule.mode === 'brackets') continue;
    fees += feeFor(-out.amount, rule.mode, Number(rule.value));
    feeRoom ||= out.room_id;
    count++;
  }
  const place = state?.place.name || 'ce lieu';
  const feeSuggestion: GapSuggestion[] = fees
    ? [
        {
          id: 'fees',
          label: `Frais ${place}`,
          sub: `Calculés sur ${count === 1 ? 'ton transfert noté' : `tes ${count} transferts notés`} sans frais`,
          amount: fees,
          category: FEES_CATEGORY,
          roomId: feeRoom,
        },
      ]
    : [];
  return [...feeSuggestion, ...habits];
}
