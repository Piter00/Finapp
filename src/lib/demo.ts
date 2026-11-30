import { debtMovement } from './debts';
import { blankMovement, opening, placeTransfer, roomTransfer } from './movements';
import { uid } from './format';
import { localDay } from './schedules';
import type { BalanceCheck, Data, Debt, Entry, Floor, MovementInput, Place, Room, Schedule } from './types';

const DAY = 86_400_000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3_600_000).toISOString();

/** Sépare des mouvements à enregistrer en mouvements et écritures. */
export function splitInputs(items: MovementInput[]) {
  const movements = items.map((item) => {
    const { entries, ...movement } = item;
    void entries;
    return movement;
  });
  const entries: Entry[] = items.flatMap((item) =>
    item.entries.map((e) => ({ ...e, id: uid(), movement_id: item.id })),
  );
  return { movements, entries };
}

/**
 * Données fictives du mode démo : Perso, une agence et un floor E-commerce de deux boutiques,
 * cinq lieux, un écart sur Orange Money et quelques opérations à compléter. Rien n'est envoyé à Supabase.
 */
export function createDemoData(): Data {
  const floor: Floor = {
    id: uid(),
    name: 'E-commerce',
    color: '#C9683F',
    image_path: null,
    position: 0,
    archived_at: null,
  };
  const room = (name: string, color: string, position: number, extra: Partial<Room> = {}): Room => ({
    id: uid(),
    kind: 'activity',
    name,
    floor_id: null,
    color,
    image_path: null,
    position,
    archived_at: null,
    ...extra,
  });
  const perso = room('Perso', '#0E7C66', 0, { kind: 'personal' });
  const agence = room('Agence', '#1F4F8A', 1);
  const lino = room('Lino', '#B5502A', 2, { floor_id: floor.id });
  const kora = room('Kora', '#6B4E9B', 3, { floor_id: floor.id });

  const place = (name: string, kind: Place['kind'], color: string, position: number): Place => ({
    id: uid(),
    kind,
    name,
    color,
    image_path: null,
    position,
    archived_at: null,
  });
  const wave = place('Wave', 'mobile_money', '#1D7FC4', 0);
  const om = place('Orange Money', 'mobile_money', '#E06A1B', 1);
  const banque = place('Banque', 'bank', '#2D3A4A', 2);
  const carte = place('Carte prépayée', 'card', '#3B3F8F', 3);
  const especes = place('Espèces', 'cash', '#5C6B3A', 4);

  const checks: BalanceCheck[] = [];
  const check = (p: Place, status: BalanceCheck['status'], amount: number | null, at: string, computed?: number) => {
    checks.push({ id: uid(), place_id: p.id, status, amount, computed_amount: computed ?? null, checked_at: at });
  };

  const items: MovementInput[] = [];
  const start = ago(30);
  // Soldes de départ, il y a 30 jours.
  const starts: [Place, Room, number][] = [
    [wave, perso, 90_000],
    [wave, agence, 60_000],
    [om, perso, 52_000],
    [banque, agence, 150_000],
    [banque, kora, 30_000],
    [carte, perso, 6_000],
    [especes, perso, 20_000],
  ];
  for (const p of [wave, om, banque, carte, especes]) check(p, 'estimated', 0, start);
  for (const [p, r, amount] of starts) items.push({ ...opening({ placeId: p.id, roomId: r.id, amount, at: start }) });
  // On recale les contrôles de départ sur la somme de leurs soldes de départ.
  for (const c of checks) c.amount = starts.filter(([p]) => p.id === c.place_id).reduce((n, [, , a]) => n + a, 0);

  const op = (
    kind: 'expense' | 'income',
    p: Place | null,
    r: Room | null,
    amount: number,
    at: string,
    fields: Partial<MovementInput> = {},
  ) =>
    items.push({
      ...blankMovement(kind, { occurred_at: at, created_at: at, ...fields }),
      entries: [{ place_id: p?.id || null, room_id: r?.id || null, amount: kind === 'income' ? amount : -amount }],
    });

  op('income', banque, agence, 300_000, ago(12), { category: 'Client', note: 'Client Kouassi, logo' });
  op('income', banque, agence, 150_000, ago(0, 2), { category: 'Client', note: 'Client Diallo, site vitrine' });
  op('expense', banque, agence, 18_000, ago(6), { category: 'Transport' });
  op('expense', carte, lino, 5_000, ago(3), { category: 'Publicité', note: 'Pubs Lino' });
  op('expense', carte, lino, 5_000, ago(2), { category: 'Publicité', note: 'Pubs Lino' });
  op('income', wave, lino, 60_000, ago(5), { category: 'Vente' });
  op('income', banque, kora, 45_000, ago(4), { category: 'Vente' });
  op('expense', banque, kora, 19_000, ago(4), { category: 'Marchandises' });
  // Sorties habituelles sur Orange Money (base des suggestions de « Ranger un écart »).
  for (const d of [20, 13, 6])
    op('expense', om, perso, 1_000, ago(d), { category: 'Crédit téléphone', motive: 'besoin' });
  for (const d of [18, 11, 9, 4]) op('expense', om, perso, 1_500, ago(d), { category: 'Transport', motive: 'besoin' });
  op('expense', om, perso, 2_000, ago(8), { category: 'Repas', motive: 'plaisir' });
  op('expense', wave, perso, 3_500, ago(7), { category: 'Courses', motive: 'besoin' });
  op('expense', especes, perso, 2_500, ago(5), { category: 'Repas', motive: 'habitude' });
  // À compléter et à ranger.
  op('expense', banque, agence, 12_000, ago(1), { source: 'quick' });
  op('expense', wave, null, 7_000, ago(1, 3), { source: 'quick', category: 'Repas' });
  op('expense', especes, null, 5_000, ago(3), { source: 'quick' });
  // L'agence verse 100 000 F à Pierre, et un transfert Wave → carte avec 1 % de frais.
  items.push(
    ...roomTransfer({ kind: 'room_payment', from: agence.id, to: perso.id, placeId: banque.id, amount: 100_000 }),
  );
  const transfer = placeTransfer({
    from: wave.id,
    to: carte.id,
    roomId: perso.id,
    sent: 15_000,
    fee: 150,
    feesAnswer: 'yes',
  });
  for (const t of transfer) t.occurred_at = ago(2);
  items.push(...transfer);
  // Prêt de Kora à Lino, dans le floor.
  items.push(...roomTransfer({ kind: 'room_loan', from: kora.id, to: lino.id, placeId: banque.id, amount: 15_000 }));

  // Dettes : la moto avancée par Moussa (déjà en partie remboursée), la tante, et un client qui doit à l'agence.
  const debt = (
    direction: Debt['direction'],
    name: string,
    reason: string,
    amount: number,
    position: number,
    extra: Partial<Debt> = {},
  ): Debt => ({
    id: uid(),
    direction,
    name,
    reason,
    amount,
    amount_estimated: false,
    room_id: perso.id,
    due_date: null,
    position,
    note: '',
    settled_at: null,
    archived_at: null,
    ...extra,
  });
  const debts = [
    debt('owe', 'Moussa', 'Avance pour la moto', 200_000, 0, { due_date: localDay(new Date(Date.now() + 45 * DAY)) }),
    debt('owe', 'Tante Mariam', 'Frais d’hôpital', 60_000, 1),
    debt('owed', 'Client Bamba', 'Facture du site', 80_000, 0, { room_id: agence.id }),
  ];
  items.push(debtMovement({ debt: debts[0], amount: 50_000, placeId: wave.id, roomId: perso.id, at: ago(10) }));

  const { movements, entries } = splitInputs(items);
  // Prochaine date d'une échéance mensuelle tombant le jour `day`.
  const schedule = (
    name: string,
    direction: Schedule['direction'],
    amount: number,
    frequency: Schedule['frequency'],
    day: number,
    roomId: string,
    placeId: string,
    category: string,
  ): Schedule => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), day, 12);
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setMonth(d.getMonth() + 1);
    return {
      id: uid(),
      direction,
      name,
      amount,
      amount_estimated: false,
      category,
      room_id: roomId,
      place_id: placeId,
      frequency,
      anchor_day: day,
      next_due: localDay(d),
      ends_on: null,
      archived_at: null,
    };
  };
  const data: Data = {
    profile: { full_name: 'Awa', currency: 'XOF', onboarding_complete: true },
    floors: [floor],
    rooms: [perso, agence, lino, kora],
    places: [wave, om, banque, carte, especes],
    checks,
    feeRules: [
      {
        id: uid(),
        place_id: wave.id,
        to_place_id: carte.id,
        operation: 'send',
        mode: 'percent',
        value: 1,
        min_fee: null,
        max_fee: null,
        confirmed: true,
      },
    ],
    people: [],
    movements,
    entries,
    objectives: [
      {
        id: uid(),
        kind: 'project',
        name: 'Une moto pour les livraisons',
        room_id: null,
        place_id: null,
        target_amount: 650_000,
        target_date: localDay(new Date(Date.now() + 200 * 86_400_000)),
        position: 0,
        achieved_at: null,
        archived_at: null,
      },
      {
        id: uid(),
        kind: 'safety',
        name: 'Épargne de sécurité',
        room_id: null,
        place_id: om.id,
        target_amount: 300_000,
        target_date: null,
        position: 1,
        achieved_at: null,
        archived_at: null,
      },
    ],
    schedules: [
      schedule('Loyer', 'out', 75_000, 'monthly', 5, perso.id, wave.id, 'Logement'),
      schedule('Canal+', 'out', 10_000, 'monthly', 12, perso.id, om.id, 'Abonnements'),
      schedule('Versement de l’Agence', 'in', 100_000, 'monthly', 28, perso.id, banque.id, 'Salaire'),
      {
        ...schedule('Remboursement Moussa', 'out', 25_000, 'monthly', 15, perso.id, wave.id, 'Dettes'),
        debt_id: debts[0].id,
      },
    ],
    debts,
  };

  // Vérifications récentes : Wave vérifié hier (une entrée oubliée de 15 500 F), Banque lundi, carte ce matin.
  const balanceOf = (p: Place, at: string) =>
    entries
      .filter((e) => e.place_id === p.id)
      .filter((e) => {
        const m = movements.find((x) => x.id === e.movement_id)!;
        return new Date(m.occurred_at) > new Date(start) && new Date(m.occurred_at) <= new Date(at);
      })
      .reduce((n, e) => n + e.amount, checks.find((c) => c.place_id === p.id)!.amount || 0);
  const verify = (p: Place, at: string, delta = 0) => {
    const computed = balanceOf(p, at);
    data.checks.push({
      id: uid(),
      place_id: p.id,
      status: 'verified',
      amount: computed + delta,
      computed_amount: computed,
      checked_at: at,
    });
  };
  verify(wave, ago(1), 15_500);
  verify(banque, ago(4));
  verify(carte, ago(0, 4));
  // Orange Money : estimé, pas vérifié depuis 9 jours.
  data.checks.push({
    id: uid(),
    place_id: om.id,
    status: 'estimated',
    amount: balanceOf(om, ago(9)),
    computed_amount: null,
    checked_at: ago(9),
  });
  return data;
}
