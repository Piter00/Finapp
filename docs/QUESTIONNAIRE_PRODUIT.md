# FinApp — questionnaire produit à compléter avec Claude

**État :** proposition de Codex, 6 novembre 2026. Claude peut ajouter ou reformuler les questions avant que Pierre réponde. Ce document n'est pas une décision finale ni une spécification technique.

## Ce qui est déjà décidé

FinApp aide à retrouver une vision claire de ses finances même quand elles sont réparties entre plusieurs wallets, comptes, activités et projets. L'application distingue **où se trouve l'argent**, **à qui ou à quelle activité il est destiné**, **d'où il vient** et **à quoi il est réservé**. Elle accepte les informations incomplètes au départ. La vue globale commence par l'argent disponible et les échéances ; les opérations à clarifier restent visibles sans dominer l'écran. Une vue personnelle et une vue par activité permettent d'aller plus loin. La première bêta comprend un assistant fondé sur des règles, sans conversation IA libre : questions de clarification, rappels, encouragement à noter une opération et messages WhatsApp préparés, modifiables et envoyés manuellement. L'IA conversationnelle et une éventuelle offre payante sont réservées à une évolution ultérieure. La disposition exacte des écrans se décidera après usage d'un prototype.

## Questions essentielles pour définir la bêta

Répondre simplement, même par « je ne sais pas encore ». Les exemples servent à choisir une règle, pas à demander un relevé de tes finances.

1. **Premier public.** Pour les premiers tests, voulons-nous servir d'abord les personnes qui mélangent finances personnelles et activités, ou une expérience également complète pour quelqu'un qui ne gère que sa vie personnelle ?
2. **Premier bénéfice.** Après dix minutes avec FinApp, quelle phrase devrait pouvoir dire un nouveau testeur ? Par exemple : « Je sais où est mon argent », « Je sais ce que je peux dépenser », ou « Je sais ce que je dois payer bientôt ».
3. **Argent disponible.** Dans la vue globale, faut-il montrer d'abord le total de tous les wallets, le montant personnel libre après sommes réservées, ou les deux côte à côte ? Une somme dont le propriétaire est inconnu doit-elle être exclue du « disponible » jusqu'à clarification ?
4. **Comptes mélangés.** Quand une dépense personnelle est payée avec des fonds d'une activité, quelles options doivent être proposées : avance à rembourser, rémunération/prélèvement personnel, autre ? Peut-on la laisser « à clarifier » ?
5. **Activités.** Une activité doit-elle avoir ses propres revenus, dépenses, projets, dettes/créances et argent disponible dès la première bêta ? Peut-elle partager les mêmes wallets avec la vie personnelle et d'autres activités ?
6. **Dettes et créances.** Quelles informations sont indispensables à la saisie rapide : personne, montant exact ou estimé, date, remboursements partiels, preuve ou note ? Quelles échéances doivent être rappelées en priorité ?
7. **Abonnements et dépenses prévues.** Souhaites-tu une simple liste d'échéances récurrentes, ou aussi une prévision du solde du wallet qui servira au paiement ? Que fait-on quand le wallet prévu n'est pas connu ?
8. **Objectifs et projets.** Veux-tu distinguer un objectif personnel (par exemple rembourser ses dettes ou épargner) d'un projet d'activité (par exemple un achat pour l'agence) ? Une somme réservée à un projet doit-elle réduire l'argent affiché comme libre ?
9. **Assistant sans IA.** Quelle intervention serait immédiatement utile : demander de classer une opération, rappeler une échéance, signaler un solde non vérifié, ou proposer une saisie rapide ? À quel moment les rappels deviennent-ils trop fréquents ?
10. **WhatsApp manuel.** Quels sont les deux premiers messages à préparer : confirmation d'une créance, rappel avant échéance, confirmation d'un remboursement, autre ? Le texte doit-il rester entièrement libre avant ouverture de WhatsApp ?
11. **Saisie et confiance.** Quel est le minimum acceptable pour noter une opération en quelques secondes ? Peut-on enregistrer avec montant approximatif, activité inconnue et date à confirmer, puis compléter plus tard ?
12. **Critère d'ouverture des tests.** Qu'est-ce qui doit absolument fonctionner avec un vrai compte avant d'inviter amis et famille : inscription, données isolées, opérations, échéances, activités, assistance, suppression/export des données ?

## Pour Claude

Merci de relire ces questions à la lumière de `AGENTS.md`, `docs/CONTEXTE.md`, `docs/JOURNAL.md` et `docs/ETAT_DES_LIEUX.md` du dépôt `Piter00/Finapp`. Signale les contradictions ou règles métier manquantes, puis réduis le questionnaire si certaines questions se recoupent. Ne transforme pas les propositions en décisions sans réponse de Pierre. Après ses réponses, produire ensemble un modèle produit, un périmètre de bêta et des parcours à prototyper visuellement.
