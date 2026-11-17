/**
 * Prêts entre rooms : ce que chaque room doit aux autres, et ce qu'on lui doit.
 * Une room qui a emprunté affiche un solde net (son libre moins ce qu'elle doit), pour voir clairement
 * ce qui reste à rembourser. La room qui a prêté garde son libre (l'argent vraiment disponible) et voit
 * à part ce qu'on lui doit (décision de Pierre, 17 novembre 2026).
 */
import { roomDebts } from './debts';
import type { Ledger } from './treasury';
import type { Movement } from './types';

export type RoomLoan = { borrower: string; lender: string; amount: number };

export type RoomPosition = {
  /** Somme des écritures de la room : l'argent qu'elle a sur ses lieux. */
  free: number;
  /** Ce qu'elle doit, par room prêteuse. */
  owes: { room: string; amount: number }[];
  /** Ce qu'on lui doit, par room emprunteuse. */
  owed: { room: string; amount: number }[];
  owesTotal: number;
  owedTotal: number;
  /** Chiffre affiché : libre moins ce qu'elle doit. */
  net: number;
};

const cache = new WeakMap<Ledger, RoomLoan[]>();

/** Prêts en cours entre rooms (prêts moins remboursements, par paire), du plus gros au plus petit. */
export function openRoomLoans(ledger: Ledger): RoomLoan[] {
  let loans = cache.get(ledger);
  if (!loans) {
    const active = new Set(ledger.rooms.map((r) => r.id));
    loans = roomDebts(ledger.data).filter((l) => active.has(l.borrower) && active.has(l.lender));
    cache.set(ledger, loans);
  }
  return loans;
}

export function roomPosition(ledger: Ledger, roomId: string): RoomPosition {
  const loans = openRoomLoans(ledger);
  const free = ledger.roomFree.get(roomId) || 0;
  const owes = loans.filter((l) => l.borrower === roomId).map((l) => ({ room: l.lender, amount: l.amount }));
  const owed = loans.filter((l) => l.lender === roomId).map((l) => ({ room: l.borrower, amount: l.amount }));
  const owesTotal = owes.reduce((n, l) => n + l.amount, 0);
  const owedTotal = owed.reduce((n, l) => n + l.amount, 0);
  return { free, owes, owed, owesTotal, owedTotal, net: free - owesTotal };
}

/**
 * Chiffre net d'un floor : son libre moins ce que ses rooms doivent à des rooms hors du floor.
 * Les prêts entre rooms du même floor s'annulent : c'est le même argent.
 */
export function floorNet(ledger: Ledger, roomIds: Set<string>, free: number) {
  const outside = openRoomLoans(ledger)
    .filter((l) => roomIds.has(l.borrower) && !roomIds.has(l.lender))
    .reduce((n, l) => n + l.amount, 0);
  return free - outside;
}

/** Prêts et remboursements entre rooms, du plus récent au plus ancien. */
export function loanMovements(ledger: Ledger): Movement[] {
  return ledger.data.movements
    .filter((m) => m.kind === 'room_loan' || m.kind === 'room_repayment')
    .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
}
