export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  body: string[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'lieux',
    title: 'Savoir où est ton argent',
    minutes: 2,
    body: [
      "Ton argent est rangé dans des lieux : ton Wave, ton Orange Money, ta banque, tes espèces. FinApp les additionne pour te montrer, en un coup d'œil, tout ce que tu as.",
      "De temps en temps, ouvre ton appli Wave ou compte tes espèces, puis touche le lieu dans FinApp et indique le vrai solde. On appelle ça « vérifier ». Un solde vérifié, c'est un chiffre auquel tu peux te fier.",
      "Si le chiffre de FinApp et le vrai solde ne sont pas pareils, ce n'est pas grave : une petite dépense a sûrement été oubliée. FinApp remet le solde à niveau, et tu repars sur de bonnes bases.",
    ],
  },
  {
    id: 'noter',
    title: 'Noter vite, chaque jour',
    minutes: 2,
    body: [
      "La règle d'or : noter tout de suite, même sans tout remplir. Un montant suffit. Touche le +, tape la somme, choisis « C'est… », et c'est fini.",
      "Les petites dépenses (taxi, crédit, sucreries) semblent sans importance. Mises bout à bout sur un mois, elles font souvent une grosse somme. C'est elles qu'on oublie le plus.",
      "Astuce : prends l'habitude de noter le soir, avant de dormir, ce que tu as dépensé dans la journée. Deux minutes suffisent.",
    ],
  },
  {
    id: 'dettes',
    title: 'Parler de ses dettes sans honte',
    minutes: 3,
    body: [
      "Presque tout le monde doit de l'argent à quelqu'un, ou attend de l'argent de quelqu'un. Les noter, ce n'est pas se juger : c'est se libérer la tête.",
      "Quand tu empruntes, choisis « J'emprunte » : l'argent entre dans ton lieu, et FinApp retient que tu le dois. Quand tu rembourses, choisis « Je rembourse » : le reste à payer baisse tout seul.",
      "Pareil quand tu prêtes. Ce qu'on te doit n'est pas compté dans ton argent tant que tu ne l'as pas reçu. Comme ça, tu ne dépenses pas un argent que tu n'as pas encore.",
    ],
  },
  {
    id: 'boule',
    title: 'La boule de neige pour sortir de ses dettes',
    minutes: 3,
    body: [
      "Liste tes dettes de la plus petite à la plus grande. Rembourse d'abord la plus petite, en mettant le plus possible dessus, et le minimum sur les autres.",
      "Quand la plus petite est soldée, l'argent que tu mettais dessus passe sur la suivante. Comme une boule de neige qui grossit en roulant, ton remboursement grandit à chaque dette terminée.",
      "Pourquoi ça marche : chaque dette soldée est une victoire. Elle te donne l'envie de continuer. Fixe un montant par semaine dans ton objectif, et FinApp te dit quand tu en auras fini.",
    ],
  },
  {
    id: 'urgence',
    title: "L'argent de côté pour les coups durs",
    minutes: 3,
    body: [
      "Une maladie, une panne, un deuil : les imprévus arrivent toujours. Sans argent de côté, on s'endette. Avec un peu d'avance, on respire.",
      'Commence petit : un objectif de 50 000 F, puis un mois de dépenses, puis trois mois. Mets cet argent dans un lieu à part, que tu ne touches pas pour le quotidien.',
      "Mettre de côté 1 000 F par jour, c'est 30 000 F par mois. Le montant compte moins que la régularité.",
    ],
  },
];
