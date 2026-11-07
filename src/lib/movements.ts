/**
 * Construction des mouvements et de leurs écritures (docs/LOT1_FONDATIONS.md, §2.1).
 * Chaque fonction renvoie la liste à envoyer à `save_movements` ; rien n'est écrit ici.
 */
import { FEES_CATEGORY } from './constants';
import { uid } from './format';
import type { Movement, MovementInput, MovementKind } from './types';

/** Mouvement vierge, à compléter avec les champs voulus. */
export const blankMovement = (kind: MovementKind, fields: Partial<Movement> = {}): Movement => ({
  id: uid(),
  kind,
  occurred_at: new Date().toISOString(),
  category: null,
  motive: null,
  person_id: null,
  note: '',
  source: 'form',
  clarify_answer: null,
  unidentified: false,
  amount_estimated: false,
  fees_answer: null,
  for_room_id: null,
  group_id: null,
  created_at: new Date().toISOString(),
  ...fields,
});

export type FundingAnswer = 'loan' | 'payment' | 'later';

export type OperationDraft = {
  /** Mouvement de base (identifiant, date, catégorie, motif…). Son genre est `expense` ou `income`. */
  base: Movement;
  amount: number;
  placeId: string | null;
  roomId: string | null;
  /** « Avec l'argent de » : room dont l'argent part (dépense seulement). */
  fundingRoomId: string | null;
  answer: FundingAnswer | null;
};

/**
 * Une sortie ou une entrée. Si la room et « l'argent de » diffèrent (dépense), la réponse décide :
 * prêt (la room qui paie prête à l'autre), rémunération (dépense pour l'une, revenu pour l'autre)
 * ou plus tard (l'argent sort de la room qui paie, l'opération reste à compléter).
 */
export function operation(draft: OperationDraft): MovementInput[] {
  const { base, amount, placeId, roomId } = draft;
  const sign = base.kind === 'income' ? 1 : -1;
  const funding = base.kind === 'expense' ? draft.fundingRoomId || roomId : roomId;
  const plain = { ...base, for_room_id: null, clarify_answer: null };

  if (!roomId || !funding || funding === roomId)
    return [{ ...plain, entries: [{ place_id: placeId, room_id: roomId, amount: sign * amount }] }];

  if (!draft.answer || draft.answer === 'later')
    return [
      {
        ...plain,
        for_room_id: roomId,
        clarify_answer: 'later',
        entries: [{ place_id: placeId, room_id: funding, amount: -amount }],
      },
    ];

  const group = base.group_id || uid();
  const link = blankMovement(draft.answer === 'loan' ? 'room_loan' : 'room_payment', {
    occurred_at: base.occurred_at,
    note: base.note,
    source: base.source,
    group_id: group,
  });
  return [
    {
      ...link,
      entries: [
        { place_id: placeId, room_id: funding, amount: -amount },
        { place_id: placeId, room_id: roomId, amount },
      ],
    },
    { ...plain, group_id: group, entries: [{ place_id: placeId, room_id: roomId, amount: -amount }] },
  ];
}

/** Transfert entre deux lieux, avec ses frais en sortie séparée (catégorie « Frais »). */
export function placeTransfer(p: {
  from: string;
  to: string;
  roomId: string | null;
  sent: number;
  fee: number;
  feesAnswer: 'yes' | 'no' | 'unknown';
  note?: string;
}): MovementInput[] {
  const group = uid();
  const transfer = blankMovement('place_transfer', { fees_answer: p.feesAnswer, group_id: group, note: p.note || '' });
  const items: MovementInput[] = [
    {
      ...transfer,
      entries: [
        { place_id: p.from, room_id: p.roomId, amount: -p.sent },
        { place_id: p.to, room_id: p.roomId, amount: p.sent },
      ],
    },
  ];
  if (p.fee > 0)
    items.push({
      ...blankMovement('expense', { category: FEES_CATEGORY, group_id: group, occurred_at: transfer.occurred_at }),
      entries: [{ place_id: p.from, room_id: p.roomId, amount: -p.fee }],
    });
  return items;
}

export type RoomTransferKind = 'room_payment' | 'room_repayment' | 'room_loan';

/** Argent qui change de room : rémunération, remboursement ou prêt. Le lieu peut rester le même. */
export function roomTransfer(p: {
  kind: RoomTransferKind;
  from: string;
  to: string;
  placeId: string | null;
  amount: number;
  note?: string;
}): MovementInput[] {
  return [
    {
      ...blankMovement(p.kind, { note: p.note || '' }),
      entries: [
        { place_id: p.placeId, room_id: p.from, amount: -p.amount },
        { place_id: p.placeId, room_id: p.to, amount: p.amount },
      ],
    },
  ];
}

/** Solde de départ d'un lieu, attribué à une room et daté juste avant le contrôle qui le fixe. */
export function opening(p: { placeId: string; roomId: string; amount: number; at: string; note?: string }) {
  return {
    ...blankMovement('opening', {
      occurred_at: new Date(new Date(p.at).getTime() - 1000).toISOString(),
      source: 'setup',
      note: p.note || 'Solde de départ',
    }),
    entries: [{ place_id: p.placeId, room_id: p.roomId, amount: p.amount }],
  } satisfies MovementInput;
}

/** Date juste avant un contrôle : une opération rangée ainsi change la part des rooms, pas le solde vérifié. */
export const justBefore = (checkedAt: string) => new Date(new Date(checkedAt).getTime() - 1000).toISOString();
