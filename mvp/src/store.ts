import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  emptyState,
  load,
  migrate,
  nextMonthDate,
  placeBalance,
  save,
  today,
  uid,
  type Due,
  type Goal,
  type Op,
  type Person,
  type Place,
  type Room,
  type State,
} from './lib';

export type NewOp = Omit<Op, 'id' | 'createdAt'>;

export const useStore = () => {
  const [s, setS] = useState<State>(() => load());

  useEffect(() => {
    save(s);
  }, [s]);

  useEffect(() => {
    // Demande au navigateur de ne pas effacer les données (surtout utile sur iPhone).
    navigator.storage?.persist?.().catch(() => undefined);
  }, []);

  const set = useCallback((fn: (prev: State) => State) => setS((prev) => fn(prev)), []);

  const actions = useMemo(
    () => ({
      finishOnboarding: (name: string, places: Omit<Place, 'id'>[], goal: Omit<Goal, 'id'> | null) =>
        set((p) => ({
          ...p,
          name,
          onboarded: true,
          places: places.map((x) => ({ ...x, id: uid() })),
          goals: goal ? [{ ...goal, id: uid() }] : [],
        })),
      setName: (name: string) => set((p) => ({ ...p, name })),
      setPhoto: (photo: string | undefined) => set((p) => ({ ...p, photo })),
      finishTour: () => set((p) => ({ ...p, tourDone: true })),
      restartTour: () => set((p) => ({ ...p, tourDone: false })),
      addCategory: (kind: 'depense' | 'entree', name: string) =>
        set((p) =>
          p.customCats[kind].includes(name)
            ? p
            : { ...p, customCats: { ...p.customCats, [kind]: [...p.customCats[kind], name] } },
        ),
      removeCategory: (kind: 'depense' | 'entree', name: string) =>
        set((p) => ({ ...p, customCats: { ...p.customCats, [kind]: p.customCats[kind].filter((c) => c !== name) } })),
      addRoom: (room: Omit<Room, 'id'>) => {
        const id = uid();
        set((p) => ({ ...p, rooms: [...p.rooms, { ...room, id }] }));
        return id;
      },
      renameRoom: (id: string, name: string) =>
        set((p) => ({ ...p, rooms: p.rooms.map((r) => (r.id === id ? { ...r, name } : r)) })),
      /** L'argent et les opérations de la room supprimée reviennent à la première room (Perso). */
      deleteRoom: (id: string) =>
        set((p) => {
          const rooms = p.rooms.filter((r) => r.id !== id);
          if (!rooms.length) return p;
          const to = rooms[0].id;
          return {
            ...p,
            rooms,
            places: p.places.map((x) => (x.startRoom === id ? { ...x, startRoom: to } : x)),
            ops: p.ops
              .map((o) => ({
                ...o,
                roomId: o.roomId === id ? to : o.roomId,
                toRoomId: o.toRoomId === id ? to : o.toRoomId,
              }))
              .filter((o) => o.kind !== 'transfert' || o.roomId !== o.toRoomId),
          };
        }),
      /** Passe de l'argent d'une room à une autre, dans un même lieu. */
      transfer: (placeId: string, from: string, to: string, amount: number, note?: string) =>
        set((p) => ({
          ...p,
          ops: [
            {
              id: uid(),
              kind: 'transfert' as const,
              amount,
              placeId,
              roomId: from,
              toRoomId: to,
              note,
              date: today(),
              createdAt: Date.now(),
            },
            ...p.ops,
          ],
        })),
      addOp: (op: NewOp) => set((p) => ({ ...p, ops: [{ ...op, id: uid(), createdAt: Date.now() }, ...p.ops] })),
      deleteOp: (id: string) => set((p) => ({ ...p, ops: p.ops.filter((o) => o.id !== id) })),
      addPlace: (place: Omit<Place, 'id'>) => set((p) => ({ ...p, places: [...p.places, { ...place, id: uid() }] })),
      renamePlace: (id: string, name: string) =>
        set((p) => ({ ...p, places: p.places.map((x) => (x.id === id ? { ...x, name } : x)) })),
      deletePlace: (id: string) =>
        set((p) => ({ ...p, places: p.places.filter((x) => x.id !== id), ops: p.ops.filter((o) => o.placeId !== id) })),
      /** Le vrai solde lu dans l'appli ou compté : l'écart devient une « remise à niveau ». */
      verifyPlace: (id: string, actual: number, roomId: string) =>
        set((p) => {
          const diff = actual - placeBalance(p, id);
          const ops = diff
            ? [
                {
                  id: uid(),
                  kind: 'ajustement' as const,
                  amount: diff,
                  placeId: id,
                  roomId,
                  date: today(),
                  createdAt: Date.now(),
                  note: 'Écart trouvé en vérifiant le solde',
                },
                ...p.ops,
              ]
            : p.ops;
          return { ...p, ops, places: p.places.map((x) => (x.id === id ? { ...x, checkedAt: today() } : x)) };
        }),
      addPerson: (person: Omit<Person, 'id'>) => {
        const id = uid();
        set((p) => ({ ...p, people: [...p.people, { ...person, id }] }));
        return id;
      },
      updatePerson: (id: string, patch: Partial<Person>) =>
        set((p) => ({ ...p, people: p.people.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      deletePerson: (id: string) =>
        set((p) => ({
          ...p,
          people: p.people.filter((x) => x.id !== id),
          ops: p.ops.map((o) => (o.personId === id ? { ...o, personId: undefined } : o)),
          dues: p.dues.map((d) => (d.personId === id ? { ...d, personId: undefined } : d)),
        })),
      addDue: (due: Omit<Due, 'id'>) => set((p) => ({ ...p, dues: [...p.dues, { ...due, id: uid() }] })),
      deleteDue: (id: string) => set((p) => ({ ...p, dues: p.dues.filter((d) => d.id !== id) })),
      /** « C'est payé » / « C'est reçu » : crée l'opération et avance ou retire l'échéance. */
      settleDue: (id: string, placeId: string, amount: number, roomId: string) =>
        set((p) => {
          const d = p.dues.find((x) => x.id === id);
          if (!d) return p;
          const kind =
            d.direction === 'payer' ? (d.personId ? 'rembourse' : 'depense') : d.personId ? 'recoit' : 'entree';
          const op: Op = {
            id: uid(),
            kind,
            amount,
            placeId,
            roomId,
            personId: d.personId,
            category: d.category,
            note: d.label,
            date: today(),
            createdAt: Date.now(),
          };
          const dues = d.monthly
            ? p.dues.map((x) => (x.id === id ? { ...x, date: nextMonthDate(x.date) } : x))
            : p.dues.filter((x) => x.id !== id);
          return { ...p, ops: [op, ...p.ops], dues };
        }),
      /** Ajoute (sans id) ou modifie (avec id) un objectif. Renvoie son id. */
      saveGoal: (goal: Omit<Goal, 'id'> & { id?: string }) => {
        const id = goal.id ?? uid();
        set((p) =>
          p.goals.some((g) => g.id === id)
            ? { ...p, goals: p.goals.map((g) => (g.id === id ? { ...g, ...goal, id } : g)) }
            : { ...p, goals: [...p.goals, { ...goal, id }] },
        );
        return id;
      },
      deleteGoal: (id: string) => set((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== id) })),
      setGoalDone: (id: string, done: boolean) =>
        set((p) => ({
          ...p,
          goals: p.goals.map((g) => (g.id === id ? { ...g, doneAt: done ? today() : undefined } : g)),
        })),
      /** Remonte un objectif en tête : il devient prioritaire. */
      prioritizeGoal: (id: string) =>
        set((p) => {
          const g = p.goals.find((x) => x.id === id);
          return g ? { ...p, goals: [g, ...p.goals.filter((x) => x.id !== id)] } : p;
        }),
      addSaved: (goalId: string, amount: number) =>
        set((p) => ({
          ...p,
          goals: p.goals.map((g) =>
            g.id === goalId ? { ...g, saved: [...g.saved, { id: uid(), amount, date: today() }] } : g,
          ),
        })),
      markLesson: (id: string) =>
        set((p) => (p.lessonsRead.includes(id) ? p : { ...p, lessonsRead: [...p.lessonsRead, id] })),
      replace: (next: State) => set(() => migrate(next)),
      reset: () => set(() => emptyState()),
    }),
    [set],
  );

  return { s, actions };
};

export type Actions = ReturnType<typeof useStore>['actions'];
