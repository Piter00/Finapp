import type { Account, Data, Transaction } from './types';
import { expenseCategories } from './constants';
import { currentMonth, money, percent } from './format';

const signed = (t: Transaction) => (t.kind === 'income' ? 1 : -1) * Number(t.amount);
const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((n, item) => n + value(item), 0);

/** Solde d'un compte : solde initial + revenus − dépenses saisis sur ce compte. */
export const accountBalance = (data: Data, account: Account) =>
  Number(account.opening_balance) +
  sum(
    data.transactions.filter((t) => t.account_id === account.id),
    signed,
  );

/** Total des contributions versées à un objectif. */
export const goalContributions = (data: Data, goalId: string) =>
  sum(
    data.contributions.filter((c) => c.goal_id === goalId),
    (c) => Number(c.amount),
  );

const DONUT_COLORS = ['#2780e9', '#1bb58b', '#ffc453', '#8a66b5', '#f2715c', '#8fa4b7'];

export type CategoryTotal = { category: string; total: number };

/** Tracés SVG (viewBox 500×175) de l'évolution du solde, une étape par transaction. */
function balanceChart(data: Data) {
  const tx = [...data.transactions].sort((a, b) => a.occurred_on.localeCompare(b.occurred_on));
  let running = sum(data.accounts, (a) => Number(a.opening_balance));
  const values = [running, ...tx.map((t) => (running += signed(t)))];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(1, hi - lo);
  const points = values.map(
    (v, i) => `${values.length === 1 ? 0 : (i * 500) / (values.length - 1)},${150 - ((v - lo) / span) * 115}`,
  );
  return { line: 'M' + points.join(' L'), area: 'M' + points.join(' L') + ' L500,175 L0,175Z' };
}

function donutGradient(categoryTotals: CategoryTotal[], expense: number) {
  if (!expense) return '#e9f3f4';
  let start = 0;
  const parts = categoryTotals.map((item, i) => {
    const end = start + (item.total / expense) * 100;
    const segment = `${DONUT_COLORS[i % DONUT_COLORS.length]} ${start}% ${end}%`;
    start = end;
    return segment;
  });
  return `conic-gradient(${parts.join(',')})`;
}

/** Tous les chiffres dérivés affichés dans l'application pour le mois en cours. */
export function summarize(data: Data) {
  const month = currentMonth();
  const nowMonth = month.slice(0, 7);
  const monthly = data.transactions.filter((t) => t.occurred_on.slice(0, 7) === nowMonth);
  const monthlyExpenses = monthly.filter((t) => t.kind === 'expense');
  const income = sum(
    monthly.filter((t) => t.kind === 'income'),
    (t) => Number(t.amount),
  );
  const expense = sum(monthlyExpenses, (t) => Number(t.amount));
  const balance = sum(data.accounts, (a) => accountBalance(data, a));

  const categoryTotals: CategoryTotal[] = expenseCategories
    .map((category) => ({
      category,
      total: sum(
        monthlyExpenses.filter((t) => t.category === category),
        (t) => Number(t.amount),
      ),
    }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);
  const spentIn = (category: string) => categoryTotals.find((x) => x.category === category)?.total || 0;

  const monthBudgets = data.budgets.filter((b) => b.month === month);
  const budgetTotal = sum(monthBudgets, (b) => Number(b.amount));
  // Seules les dépenses des catégories dotées d'un budget comptent.
  const budgetSpent = sum(monthBudgets, (b) => spentIn(b.category));

  const impulse = sum(
    monthlyExpenses.filter((t) => t.behavior === 'impulsion'),
    (t) => Number(t.amount),
  );
  const maxCategory = categoryTotals[0];
  const insights = [
    budgetTotal
      ? `Tu as utilisé ${percent(budgetSpent, budgetTotal)} % de tes budgets mensuels.`
      : 'Crée un budget pour suivre tes dépenses chaque mois.',
    maxCategory
      ? `${maxCategory.category} représente ${percent(maxCategory.total, expense)} % de tes dépenses ce mois-ci.`
      : 'Ajoute une dépense pour découvrir tes catégories principales.',
    impulse
      ? `${money(impulse)} de dépenses ont été associées à une impulsion ce mois-ci.`
      : 'Indique parfois le motif de tes dépenses pour mieux comprendre tes habitudes.',
  ];

  return {
    income,
    expense,
    balance,
    categoryTotals,
    spentIn,
    monthBudgets,
    budgetTotal,
    budgetSpent,
    insights,
    chart: balanceChart(data),
    donutGradient: donutGradient(categoryTotals, expense),
  };
}

export type Summary = ReturnType<typeof summarize>;
