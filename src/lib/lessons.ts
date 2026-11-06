export type Lesson = { title: string; tag: string; minutes: number; emoji: string; body: string };

export const lessons: Lesson[] = [
  {
    title: 'Les bases de la finance personnelle',
    tag: 'Débutant',
    minutes: 5,
    emoji: '🌱',
    body: 'Gérer son argent commence par une image claire de ce qui entre et sort. Note tes revenus, tes dépenses fixes et tes dépenses variables. Le but n’est pas de te juger : c’est de voir où tu peux agir, un petit pas à la fois.',
  },
  {
    title: 'Comprendre son budget',
    tag: 'Budget',
    minutes: 4,
    emoji: '🧭',
    body: 'Un budget est un plan souple pour ton argent. Commence par couvrir les besoins essentiels, puis réserve une part pour tes projets et tes plaisirs. Si une catégorie déborde, ajuste le mois suivant sans culpabiliser.',
  },
  {
    title: 'Épargner efficacement',
    tag: 'Épargne',
    minutes: 6,
    emoji: '🌿',
    body: 'Une petite somme mise de côté régulièrement crée une habitude solide. Choisis un montant réaliste, même modeste, et donne un nom à ton objectif. Un fonds d’urgence aide à absorber les imprévus.',
  },
  {
    title: 'Éviter les pièges courants',
    tag: 'Habitudes',
    minutes: 5,
    emoji: '💡',
    body: 'Avant une dépense non prévue, prends une courte pause. Demande-toi si elle répond à un besoin, à un plaisir choisi ou à une impulsion. Cette question simple te redonne le choix.',
  },
];
