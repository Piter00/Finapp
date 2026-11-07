# FinApp — questionnaire produit à compléter avec Claude

**État :** proposition de Codex du 6 novembre 2026, relue et resserrée par Claude le même jour. Ce document n'est pas une décision finale ni une spécification technique. Les réponses de Pierre serviront à écrire le modèle produit et le périmètre de la bêta.

## Ce qui est déjà décidé

FinApp aide à retrouver une vision claire de ses finances même quand elles sont réparties entre plusieurs wallets, comptes, activités et projets. L'application distingue **où se trouve l'argent**, **à qui ou à quelle activité il est destiné**, **d'où il vient** et **à quoi il est réservé**. Elle accepte les informations incomplètes au départ. La vue globale commence par l'argent disponible et les échéances ; les opérations à clarifier restent visibles sans dominer l'écran. Une vue personnelle et une vue par activité permettent d'aller plus loin. La première bêta comprend un assistant fondé sur des règles, sans conversation IA libre : questions de clarification, rappels, encouragement à noter une opération et messages WhatsApp préparés, modifiables et envoyés manuellement. L'IA conversationnelle et une éventuelle offre payante sont réservées à une évolution ultérieure. La disposition exacte des écrans se décidera après usage d'un prototype. Les premiers testeurs sont Pierre, des amis proches et sa famille.

## Points relevés par Claude

Ces points viennent de la comparaison entre `docs/IDEATION_PARTAGEE.md`, `docs/CONTEXTE.md`, `docs/ETAT_DES_LIEUX.md` et le code actuel. Ils expliquent pourquoi certaines questions ci-dessous ont été ajoutées.

1. **Changement de cap à assumer.** La V1 et `CONTEXTE.md` décrivent une app de budget et d'éducation (budgets par catégorie, leçons, motifs d'achat). L'idéation décrit surtout une app de clarté de trésorerie (wallets, activités, dettes, échéances). Les motifs d'achat, les leçons et les budgets n'y apparaissent presque plus. Il faut dire ce qu'ils deviennent dans la bêta (question 2).
2. **« Mobile Money hors périmètre »** ne contredit pas les wallets Wave ou Orange Money, à condition de préciser : pas de connexion automatique, mais suivi manuel des wallets autorisé. `CONTEXTE.md` devra le dire clairement.
3. **Le code actuel ne porte pas le nouveau modèle.** Aujourd'hui, une opération a un compte et une catégorie, rien d'autre. Il n'existe ni contexte (personnel ou activité), ni transfert entre comptes, ni dette ou créance, ni échéance récurrente, ni statut « confirmé / estimé / inconnu ». Un compte exige un solde de départ chiffré. Chaque élément retenu pour la bêta demande une migration Supabase et des écrans : le choix du périmètre pèse lourd sur le délai.
4. **Règle actuelle en conflit avec « réservé ».** Aujourd'hui, une contribution à un objectif ne débite aucun compte et l'épargne est déjà comptée deux fois dans la démo. Si une somme réservée doit réduire le « libre », il faut une règle claire de ce qui est réservé, et où (question 4).
5. **Ordre des étapes.** L'ancien plan testait d'abord le parcours réel, l'idéation propose de prototyper d'abord. Les deux se concilient : un prototype en **mode démo** (données fictives, sans toucher à Supabase) permet à Pierre de manipuler les nouveaux écrans vite, pendant qu'on corrige en parallèle les blocages du parcours réel. À confirmer (question 11).
6. **Rappels sans notifications.** FinApp est un site web. Sans installation sur l'écran d'accueil ni envoi d'e-mails, un rappel ne s'affiche que quand l'utilisateur ouvre l'app. Il faut choisir le canal des rappels de la bêta (question 9).
7. **Données de tiers.** Les dettes, créances et messages WhatsApp impliquent de stocker le nom, et peut-être le numéro, de proches qui n'ont rien accepté. Les testeurs sont aussi des proches qui verront peut-être des données réelles de Pierre. À cadrer simplement (question 10).
8. **Usage principal.** La saisie « en quelques secondes » suggère un usage surtout sur téléphone, alors que la maquette est pensée pour ordinateur. La maquette ne montre pas non plus les nouvelles notions (activités, dettes, à clarifier). Elle sert de référence visuelle, plus de référence fonctionnelle.
9. **Tu ou vous** n'est toujours pas tranché (`AGENTS.md`).

## Questions pour définir la bêta

Répondre simplement, même par « je ne sais pas encore ». Les exemples servent à choisir une règle, pas à demander un relevé de tes finances. Les questions sont classées de la plus structurante à la plus fine.

1. **Premier public et premier bénéfice.** Pour les premiers tests, sert-on d'abord les personnes qui mélangent vie personnelle et activités, ou une expérience aussi complète pour quelqu'un qui ne gère que sa vie personnelle ? Après dix minutes, quelle phrase un testeur doit-il pouvoir dire : « Je sais où est mon argent », « Je sais ce que je peux dépenser », ou « Je sais ce que je dois payer bientôt » ?
2. **Ce que devient la V1.** Dans la bêta, les budgets par catégorie, les leçons et les motifs d'achat (besoin, plaisir, impulsion…) restent-ils tels quels, passent-ils au second plan, ou sont-ils mis de côté pour plus tard ? Les motifs d'achat ont-ils encore un rôle dans le nouveau modèle ?
3. **Les trois fonctions de la bêta.** Si on ne pouvait livrer que trois nouveautés dans la première bêta, lesquelles : plusieurs wallets avec soldes à vérifier, activités séparées, transferts entre wallets, dettes et créances, échéances et abonnements, assistant « À clarifier / À venir / À noter », messages WhatsApp ?
4. **Argent disponible et sommes réservées.** Dans la vue globale, montre-t-on d'abord le total de tous les wallets, le montant personnel libre après sommes réservées, ou les deux côte à côte ? Une somme réservée à un projet ou un objectif réduit-elle le « libre » ? Une somme dont le propriétaire est inconnu est-elle exclue du disponible jusqu'à clarification ?
5. **Fonds mélangés et activités.** Quand une dépense personnelle est payée avec l'argent d'une activité, quelles options proposer : avance à rembourser, rémunération ou prélèvement, autre, ou « à clarifier » ? Une activité a-t-elle dès la bêta ses propres revenus, dépenses, dettes, projets et argent disponible, ou d'abord une simple étiquette sur les opérations ?
6. **Dettes et créances.** Quelles informations sont indispensables à la saisie rapide : personne, montant exact ou estimé, date, remboursements partiels, note ? Pour ton objectif « sortir de mes dettes », que veux-tu voir chaque semaine : le total restant, la prochaine dette à rembourser, ta progression ?
7. **Échéances et abonnements.** Une simple liste des échéances à venir suffit-elle pour la bêta, ou faut-il aussi prévenir quand le wallet prévu risque de ne pas avoir assez ?
8. **Saisie rapide.** Quel est le minimum pour noter une opération en quelques secondes ? Peut-on enregistrer avec un montant approximatif, une activité inconnue et une date à confirmer, puis compléter plus tard ? Tu notes surtout depuis ton téléphone ou ton ordinateur ?
9. **Assistant et rappels.** Quelle intervention serait immédiatement utile : classer une opération, rappeler une échéance, signaler un solde non vérifié, proposer une saisie ? Les rappels peuvent-ils n'apparaître qu'à l'ouverture de l'app pour la bêta, ou faut-il un e-mail ou une notification sur le téléphone ? À partir de quand deviennent-ils trop fréquents ?
10. **WhatsApp et données des proches.** Quels sont les deux premiers messages à préparer (confirmation de créance, rappel avant échéance, confirmation de remboursement, autre) ? Est-on d'accord pour ne stocker que le prénom d'un proche, le numéro étant choisi au moment d'ouvrir WhatsApp ?
11. **Ordre de travail.** Es-tu d'accord pour manipuler d'abord un prototype en mode démo (données fictives), pendant qu'on corrige en parallèle le parcours réel, avant de construire sur Supabase ?
12. **Critère d'ouverture des tests.** Qu'est-ce qui doit absolument fonctionner avec un vrai compte avant d'inviter amis et famille : inscription, données isolées, opérations, échéances, activités, assistant, suppression ou export de ses données ? Utiliseras-tu tes vraies finances pendant la bêta ?
13. **Ton.** Tu ou vous dans toute l'application ?

## Pour la suite

Après les réponses de Pierre, Claude et Codex produisent ensemble un modèle produit (règles de calcul du disponible, statuts des sommes, transferts, avances), un périmètre de bêta et la liste des parcours à prototyper visuellement. Ne pas transformer les propositions en décisions sans réponse de Pierre.
