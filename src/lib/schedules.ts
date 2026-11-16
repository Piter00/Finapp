import type { Frequency, Objective, ObjectiveKind, Schedule } from './types';

/** Libellés des fréquences d'échéance. */
export const frequencyLabels: Record<Frequency, string> = {
  once: 'Une fois',
  daily: 'Chaque jour',
  weekly: 'Chaque semaine',
  monthly: 'Chaque mois',
  yearly: 'Chaque année',
};

/** Date du jour au format AAAA-MM-JJ, à l'heure locale. */
export const localDay = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

const parse = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

/** Dernier jour d'un mois (mois de 0 à 11). */
const lastDay = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/**
 * Date suivante d'une échéance récurrente. Pour les mois et les années, on garde le jour de
 * référence (un 31 tombe le 30 ou le 28 quand le mois est plus court, puis revient au 31).
 */
export function nextOccurrence(day: string, frequency: Frequency, anchorDay?: number | null): string | null {
  const d = parse(day);
  if (frequency === 'once') return null;
  if (frequency === 'daily') d.setDate(d.getDate() + 1);
  else if (frequency === 'weekly') d.setDate(d.getDate() + 7);
  else {
    const months = frequency === 'monthly' ? 1 : 12;
    const anchor = anchorDay || d.getDate();
    const target = new Date(d.getFullYear(), d.getMonth() + months, 1, 12);
    target.setDate(Math.min(anchor, lastDay(target.getFullYear(), target.getMonth())));
    return localDay(target);
  }
  return localDay(d);
}

/** Nombre de jours entre aujourd'hui et une date (négatif si elle est passée). */
export const daysUntil = (day: string, now = new Date()) =>
  Math.round((parse(day).getTime() - parse(localDay(now)).getTime()) / 86_400_000);

/** « Aujourd'hui », « Demain », « Dans 5 jours », « En retard de 2 jours »… */
export function dueLabel(day: string, now = new Date()) {
  const n = daysUntil(day, now);
  if (n === 0) return 'Aujourd’hui';
  if (n === 1) return 'Demain';
  if (n < 0) return `En retard de ${-n} jour${n < -1 ? 's' : ''}`;
  if (n < 7) return `Dans ${n} jours`;
  return parse(day).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Échéances actives, de la plus proche à la plus lointaine. */
export const activeSchedules = (schedules: Schedule[]) =>
  schedules.filter((s) => !s.archived_at).sort((a, b) => a.next_due.localeCompare(b.next_due));

/** Total des sorties (négatif) et entrées (positif) prévues d'ici une date, récurrences comprises. */
export function plannedUntil(schedules: Schedule[], until: string) {
  let out = 0;
  let inn = 0;
  for (const s of activeSchedules(schedules)) {
    let day: string | null = s.next_due;
    for (let i = 0; day && day <= until && (!s.ends_on || day <= s.ends_on) && i < 400; i++) {
      if (s.direction === 'out') out += s.amount;
      else inn += s.amount;
      day = nextOccurrence(day, s.frequency, s.anchor_day);
    }
  }
  return { out, in: inn };
}

/** Choix proposés pour un objectif, avec un nom par défaut et un exemple. */
export const objectiveKinds: { kind: ObjectiveKind; label: string; name: string; hint: string }[] = [
  { kind: 'debts', label: 'Sortir de mes dettes', name: 'Sortir de mes dettes', hint: 'Rembourser ce que je dois' },
  { kind: 'project', label: 'Épargner pour un projet', name: '', hint: 'Une voiture, une maison, un mariage…' },
  { kind: 'safety', label: 'Me faire une épargne de sécurité', name: 'Épargne de sécurité', hint: 'Pour les imprévus' },
  { kind: 'business', label: 'Développer mon activité', name: 'Développer mon activité', hint: 'Investir, agrandir' },
  { kind: 'clarity', label: 'Y voir clair dans mon argent', name: 'Y voir clair', hint: 'Savoir où passe mon argent' },
  { kind: 'other', label: 'Autre chose', name: '', hint: 'Tu lui donnes un nom' },
];

/** Objectifs en cours, par ordre de priorité (le premier est l'objectif principal). */
export const activeObjectives = (objectives: Objective[]) =>
  objectives.filter((o) => !o.archived_at && !o.achieved_at).sort((a, b) => a.position - b.position);
