# FinApp — décisions produit

Document vivant. Il consigne les réponses de Pierre au questionnaire (`docs/QUESTIONNAIRE_PRODUIT.md`) et ce qu'elles impliquent. **Décidé** = réponse explicite de Pierre. **Déduit** = conséquence proposée par Claude, à confirmer. **Ouvert** = question encore sans réponse. Première version : 6 novembre 2026.

## Principe de travail

**Décidé :** on ne se presse pas de construire. L'idée est affinée et le modèle produit relu avant la moindre ligne de code. FinApp vise à terme un **vrai et large public**, pas seulement Pierre : chaque choix doit tenir pour d'autres profils. Changer le code existant autant que nécessaire n'est pas un frein. L'ordre de construction est délégué à Claude, en tenant compte de la structure.

## Cap et promesse

- **Décidé :** le cap passe d'une app de budget à une app de clarté financière (wallets, activités, dettes, échéances, patrimoine), **et l'éducation financière reste au cœur**.
- **Décidé :** premier public = à la fois les personnes qui mélangent vie personnelle et activités, et celles qui ne gèrent que leur vie personnelle, avec la même qualité dès le départ.
- **Décidé, promesse :** après dix minutes, l'utilisateur peut dire « **Je sais où est mon argent, je connais mon objectif et j'ai un plan pour y arriver.** »
- **Décidé :** éducation sous forme de leçons courtes à suivre dans l'ordre.
- **Décidé :** **tu partout** dans l'application (remplace la règle vous/tu de `AGENTS.md`).
- **Décidé :** on garde les **motifs d'achat** (besoin, plaisir, habitude, impulsion, pression sociale, urgence) et les **budgets par catégorie**. Le motif peut être noté plus tard que la saisie, par exemple au moment de compléter une opération après un rappel.

## Argent disponible et patrimoine

- **Décidé :** en haut de la vue globale, le total de tous les wallets **et** le montant libre, côte à côte.
- **Décidé :** une somme réservée à un projet ou un objectif réduit le libre **au choix de l'utilisateur**.
- **Décidé :** une somme dont on ne sait pas encore à qui elle est (personnel ou activité) est **montrée à part**, ni dans le libre ni cachée.
- **Décidé :** la vue patrimoine montre aussi les épargnes, les objectifs, les projets et l'épargne mise de côté pour chaque projet.
- **Décidé :** Wave, Orange Money, banques et espèces sont suivis **manuellement** ; aucune connexion automatique pour la bêta.

## Activités et fonds mélangés

- **Décidé :** une dépense personnelle payée avec l'argent d'une activité peut rester « à clarifier ».
- **Décidé :** les prêts vont dans les deux sens : l'utilisateur peut aussi prêter à son activité.
- **Décidé :** un prêt entre la personne et son activité est une **vraie dette**, dans un sens ou dans l'autre (par exemple, Pierre prête à l'agence pour acheter un équipement et se fera rembourser). Elle se suit comme les autres : montant, remboursements partiels, reste à payer.
- **Déduit :** dans la vue globale et le patrimoine, une dette interne s'annule (c'est le même propriétaire des deux côtés) pour éviter tout double comptage ; dans le tableau de bord de l'activité elle apparaît comme une dette, et dans la vue personnelle comme une créance (ou l'inverse).
- **Décidé :** chaque activité a sa **vraie page**, un tableau de bord dédié avec ses propres chiffres (revenus, dépenses, argent disponible, dettes, projets). Même principe pour toutes : une agence, une boutique en ligne, etc.

- **Décidé :** l'argent d'une activité appartient à l'activité, pas automatiquement à l'utilisateur. Un salaire ou une compensation versé au perso est une dépense pour l'activité et un revenu pour le perso.
- **Décidé :** les espaces s'appellent **Room** dans l'app, l'accueil **Home** (image de la maison). À revoir si les testeurs ne comprennent pas.

## Dettes et créances

- **Décidé :** à la saisie : la personne (prénom seulement), le montant exact ou estimé, la date prévue, les remboursements partiels, une note ou une preuve, et la priorité de remboursement choisie par l'utilisateur.
- **Décidé :** chaque semaine : total restant à rembourser, progression, suggestion d'ordre de remboursement.
- **Décidé :** le numéro d'un proche n'est pas stocké ; il est choisi dans WhatsApp au moment d'envoyer.
- **Décidé :** premiers messages WhatsApp préparés : confirmation d'une créance, confirmation d'un remboursement.

## Échéances, saisie, rappels, assistant

- **Décidé :** liste des échéances à venir **plus** alerte si le wallet prévu risque de ne pas avoir assez.
- **Décidé :** saisie minimale = le montant seul. L'utilisateur complète tout de suite s'il a le temps, sinon plus tard, par exemple après un rappel.
- **Décidé :** usage principal sur **téléphone** ; l'app sera installée sur l'écran d'accueil (notifications possibles).
- **Décidé :** rappels dans l'app, par e-mail et/ou notification, **3 fois par jour** : 8 h, 13 h et 20 h par défaut, que chacun peut modifier ou couper.
- **Décidé :** l'assistant (à règles, sans IA libre) fait les cinq interventions proposées : classer une opération, rappeler une échéance, signaler un solde non vérifié depuis longtemps, proposer de noter les dépenses du jour, expliquer un chiffre du tableau de bord.

## Bêta

- **Décidé :** les premiers testeurs sont Pierre, ses amis et sa famille. Pierre utilisera ses **vraies finances**.
- **Décidé :** Pierre teste d'abord **seul** quelques semaines, puis on invite amis et famille.
- **Décidé :** franc CFA d'Afrique de l'Ouest (XOF) seulement au départ ; d'autres devises pourront s'ajouter ensuite.
- **Décidé :** avant d'inviter des proches, tout doit fonctionner : inscription et connexion, isolation des données entre utilisateurs, saisie des opérations, échéances et rappels, activités, assistant, suppression ou export de ses données.
- **Décidé :** prototype en mode démo d'abord ou construction directe sur la vraie base : les deux conviennent à Pierre.
- **Préférence de Pierre** pour les premières fonctions : plusieurs wallets avec soldes à vérifier, activités séparées, dettes et créances.

## Questions ouvertes

Aucune pour l'instant. Prochaine étape : le modèle produit détaillé (`docs/MODELE_PRODUIT.md`), à relire avec Pierre.
