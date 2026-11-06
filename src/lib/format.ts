/** Date du jour au format AAAA-MM-JJ, dans le fuseau local. */
export const today = () => new Date().toLocaleDateString('en-CA');

/** Premier jour du mois en cours, au format AAAA-MM-01. */
export const currentMonth = () => today().slice(0, 7) + '-01';

const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Montant complet, ex. « 450 000 F CFA ». */
export const money = (n: number) => integer.format(Math.round(n)) + ' F CFA';

/** Montant sans devise, ex. « 450 000 ». */
export const shortMoney = (n: number) => integer.format(Math.round(n));

export const uid = () => crypto.randomUUID();

export const fmtDate = (s: string) =>
  new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** Pourcentage arrondi ; 0 si le total est nul. */
export const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);
