import { debtTotals } from './debts';
import { inCurrentMonth, money } from './format';
import { roomMonth, type Ledger } from './treasury';
import type { Data, Objective } from './types';

/** Comment un objectif mesure son avancement. */
export type ObjectiveMode =
  /** « Sortir de mes dettes » : remboursé sur le total des dettes notées. */
  | 'debts'
  /** Épargne (projet, sécurité, autre) : solde du lieu ou libre de la room suivie. */
  | 'saving'
  /** « Développer mon activité » : résultat du mois de la room de l'activité. */
  | 'business'
  /** « Y voir clair » : score de clarté. */
  | 'clarity'
  /** Rien à mesurer : pas de lieu ni de room choisis. */
  | 'none';

export type ObjectivePlan = {
  mode: ObjectiveMode;
  /** Déjà réuni (ou remboursé, ou résultat du mois), quand on sait le mesurer. */
  saved: number | null;
  /** Avancement de 0 à 100, quand on sait le mesurer. */
  progress: number | null;
  /** Ce qu'il reste à réunir (ou à rembourser), si un montant est fixé et mesuré. */
  remaining: number | null;
  /** Mois restants jusqu'à la date visée (au moins 1), si une date est fixée. */
  months: number | null;
  /** Effort mensuel pour tenir la date, arrondi aux 500 F supérieurs. */
  perMonth: number | null;
  /** Nom du lieu ou de la room suivis. */
  source: string | null;
  /** Pour « Y voir clair » : ce qui fait baisser le score, en une phrase. */
  hint: string | null;
};

/** Types d'objectif qui se mesurent par l'argent mis de côté. */
export const savingKinds: Objective['kind'][] = ['project', 'safety', 'other'];

const monthsUntil = (date: string | null, now: Date) => {
  if (!date) return null;
  const end = new Date(date + 'T12:00');
  return Math.max(1, (end.getFullYear() - now.getFullYear()) * 12 + end.getMonth() - now.getMonth());
};

const pct = (done: number, total: number) => Math.max(0, Math.min(100, Math.round((done / total) * 100)));

/**
 * Score de clarté de 0 à 100 : moyenne de trois parts. Soldes vérifiés récemment (la fiabilité de la Home),
 * rien à clarifier ni à compléter, et des opérations notées au moins un jour sur deux depuis le début du mois.
 */
export function clarityScore(ledger: Ledger, now = new Date()) {
  const verified = ledger.reliability;
  const pending = ledger.toSort.length + ledger.toComplete.length;
  const sorted = Math.max(0, 100 - pending * 20);
  const days = new Set<string>();
  for (const m of ledger.data.movements) {
    if (m.source === 'gap' || m.source === 'setup' || m.kind === 'opening') continue;
    if (inCurrentMonth(m.occurred_at, now)) days.add(new Date(m.occurred_at).toDateString());
  }
  const expected = Math.max(1, Math.ceil(now.getDate() / 2));
  const noted = pct(days.size, expected);
  const score = Math.round((verified + sorted + noted) / 3);
  const weakest = Math.min(verified, sorted, noted);
  const hint =
    score >= 100
      ? 'Tout est clair. Bravo !'
      : weakest === sorted
        ? `Encore ${pending} opération${pending > 1 ? 's' : ''} à ranger`
        : weakest === verified
          ? 'Vérifie le solde de tes lieux'
          : 'Note tes dépenses au moins un jour sur deux';
  return { score, hint };
}

/**
 * Plan d'un objectif à partir de ce que l'app connaît déjà. Chaque type a sa mesure (voir `ObjectiveMode`) ;
 * sans lieu ni room choisis, un objectif d'épargne n'affiche pas de pourcentage, seulement le montant et la date.
 */
export function objectivePlan(o: Objective, ledger: Ledger, data: Data, now = new Date()): ObjectivePlan {
  const months = monthsUntil(o.target_date, now);
  const base: ObjectivePlan = {
    mode: 'none',
    saved: null,
    progress: null,
    remaining: null,
    months,
    perMonth: null,
    source: null,
    hint: null,
  };

  if (o.kind === 'clarity') {
    const { score, hint } = clarityScore(ledger, now);
    return { ...base, mode: 'clarity', progress: score, hint };
  }

  if (o.kind === 'business') {
    const room = o.room_id ? ledger.roomById.get(o.room_id) : undefined;
    if (!room) return base;
    const month = roomMonth(ledger, room.id, now);
    const result = month.income - month.expense;
    return {
      ...base,
      mode: 'business',
      saved: result,
      progress: o.target_amount ? pct(result, o.target_amount) : null,
      remaining: o.target_amount ? Math.max(0, o.target_amount - result) : null,
      source: room.name,
    };
  }

  let saved: number | null = null;
  let target = o.target_amount;
  let mode: ObjectiveMode = 'none';
  let source: string | null = null;
  if (o.kind === 'debts') {
    const debts = debtTotals(data, 'owe');
    if (debts.total > 0) {
      mode = 'debts';
      saved = debts.paid;
      target = debts.total;
    }
  } else if (o.place_id && ledger.placeById.has(o.place_id)) {
    const place = ledger.placeById.get(o.place_id)!;
    mode = 'saving';
    saved = Math.max(0, place.balance || 0);
    source = place.place.name;
  } else if (o.room_id && ledger.roomById.has(o.room_id)) {
    mode = 'saving';
    saved = Math.max(0, ledger.roomFree.get(o.room_id) || 0);
    source = ledger.roomById.get(o.room_id)!.name;
  }
  const remaining = target && saved !== null ? Math.max(0, target - saved) : null;
  const progress = target && saved !== null ? pct(saved, target) : null;
  // Sans mesure, l'effort par mois se calcule sur tout le montant visé.
  const toGather = remaining ?? (mode === 'none' ? target : null);
  const perMonth = toGather && months ? Math.ceil(toGather / months / 500) * 500 : null;
  return { ...base, mode, saved, progress, remaining, perMonth, source };
}

/** Phrase courte qui résume où en est un objectif (carte de la Home, liste des objectifs). */
export function planSentence(o: Objective, p: ObjectivePlan): string {
  const month = o.target_date
    ? new Date(o.target_date + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : null;
  const pace = p.perMonth && month ? ` Avec ${money(p.perMonth)} par mois, c’est bon pour ${month}.` : '';
  if (p.mode === 'clarity') return `Clarté : ${p.progress} %. ${p.hint}.`;
  if (o.kind === 'business') {
    if (p.mode !== 'business') return 'Choisis la room de ton activité pour suivre son résultat du mois.';
    const result = `Ce mois, ${p.source} : résultat ${(p.saved || 0) > 0 ? '+' : ''}${money(p.saved || 0)}`;
    return o.target_amount
      ? `${result} sur ${money(o.target_amount)} visés.`
      : `${result}. Fixe un montant visé pour suivre ta progression.`;
  }
  if (p.remaining === 0) return 'Montant atteint. Bravo !';
  if (p.mode === 'debts') return `À rembourser : ${money(p.remaining || 0)}.${pace}`;
  if (p.mode === 'saving')
    return p.remaining !== null
      ? `${money(p.saved || 0)} sur ${p.source}. Reste ${money(p.remaining)}.${pace}`
      : `${money(p.saved || 0)} sur ${p.source}. Ajoute un montant visé pour suivre ton avancée.`;
  if (o.target_amount)
    return `Objectif : ${money(o.target_amount)}.${pace} Dis où tu ranges cet argent pour voir ta progression.`;
  if (month) return `Objectif pour ${month}. Ajoute un montant pour suivre ton avancée.`;
  return 'Touche pour préciser le montant et la date.';
}
