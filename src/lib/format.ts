/** Date du jour au format AAAA-MM-JJ, dans le fuseau local. */
export const today = () => new Date().toLocaleDateString('en-CA');

/** Espace insécable classique (U+00A0), bien couverte par les polices web, au contraire de U+202F. */
export const NBSP = ' ';

/** « 450 000 » : milliers séparés par une espace insécable, sans décimales. */
export const shortMoney = (n: number) => {
  const v = Math.round(Math.abs(n));
  const s = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return n < 0 && v !== 0 ? `−${s}` : s;
};

/** Montant complet, ex. « 450 000 F » (signe moins typographique si négatif). */
export const money = (n: number) => `${shortMoney(n)}${NBSP}F`;

/** Montant signé, ex. « +150 000 » ou « −12 000 ». */
export const signedMoney = (n: number) => (n > 0 ? `+${shortMoney(n)}` : shortMoney(n));

export const uid = () => crypto.randomUUID();

/** Pourcentage arrondi ; 0 si le total est nul. */
export const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** « aujourd'hui », « hier », « lundi », « 29 oct. » selon l'ancienneté. */
export const relativeDay = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(d)) / DAY);
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days < 7) return d.toLocaleDateString('fr-FR', { weekday: 'long' });
  return shortDate(iso);
};

/** « 29 oct. » */
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** « 13 h 20 » */
export const hour = (iso: string) => {
  const d = new Date(iso);
  return `${d.getHours()}${NBSP}h${NBSP}${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Nombre de jours entiers écoulés depuis une date. */
export const daysSince = (iso: string, now = new Date()) => Math.floor((now.getTime() - new Date(iso).getTime()) / DAY);

/** Mois courant en toutes lettres, ex. « novembre ». */
export const monthName = (d = new Date()) => d.toLocaleDateString('fr-FR', { month: 'long' });

/** Vrai si la date tombe dans le mois en cours. */
export const inCurrentMonth = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

/** Initiales pour un monogramme : « Boutique Ama » → « BA », « Wave » → « WA ». */
export const monogram = (name: string, max = 2) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, max).toUpperCase();
  return words
    .slice(0, max)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
};

/** Bonjour ou bonsoir selon l'heure. */
export const greeting = (d = new Date()) => (d.getHours() >= 18 || d.getHours() < 4 ? 'Bonsoir' : 'Bonjour');

/** Teinte claire d'une couleur (mélange avec du blanc), pour le haut des tuiles et les fonds doux. */
export const tint = (hex: string, amount = 0.78) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
};
