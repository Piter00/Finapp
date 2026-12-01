import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  emptyState,
  load,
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
      finishOnboarding: (name: string, places: Omit<Place, 'id'>[], goal: Goal | null) =>
        set((p) => ({
          ...p,
          name,
          onboarded: true,
          places: places.map((x) => ({ ...x, id: uid() })),
          goal,
        })),
      setName: (name: string) => set((p) => ({ ...p, name })),
      addOp: (op: NewOp) => set((p) => ({ ...p, ops: [{ ...op, id: uid(), createdAt: Date.now() }, ...p.ops] })),
      deleteOp: (id: string) => set((p) => ({ ...p, ops: p.ops.filter((o) => o.id !== id) })),
      addPlace: (place: Omit<Place, 'id'>) => set((p) => ({ ...p, places: [...p.places, { ...place, id: uid() }] })),
      renamePlace: (id: string, name: string) =>
        set((p) => ({ ...p, places: p.places.map((x) => (x.id === id ? { ...x, name } : x)) })),
      deletePlace: (id: string) =>
        set((p) => ({ ...p, places: p.places.filter((x) => x.id !== id), ops: p.ops.filter((o) => o.placeId !== id) })),
      /** Le vrai solde lu dans l'appli ou compté : l'écart devient une « remise à niveau ». */
      verifyPlace: (id: string, actual: number) =>
        set((p) => {
          const diff = actual - placeBalance(p, id);
          const ops = diff
            ? [
                {
                  id: uid(),
                  kind: 'ajustement' as const,
                  amount: diff,
                  placeId: id,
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
      settleDue: (id: string, placeId: string, amount: number) =>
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
      setGoal: (goal: Goal | null) => set((p) => ({ ...p, goal })),
      addSaved: (amount: number) =>
        set((p) =>
          p.goal ? { ...p, goal: { ...p.goal, saved: [...p.goal.saved, { id: uid(), amount, date: today() }] } } : p,
        ),
      markLesson: (id: string) =>
        set((p) => (p.lessonsRead.includes(id) ? p : { ...p, lessonsRead: [...p.lessonsRead, id] })),
      replace: (next: State) => set(() => next),
      reset: () => set(() => emptyState()),
    }),
    [set],
  );

  return { s, actions };
};

export type Actions = ReturnType<typeof useStore>['actions'];
