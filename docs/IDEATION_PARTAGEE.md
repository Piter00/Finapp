# FinApp — synthèse de l'idéation avec Pierre

Date : 6 novembre 2026. Destinataires : Pierre, Claude et Codex. À lire avec `AGENTS.md`, `docs/CONTEXTE.md`, `docs/ETAT_DES_LIEUX.md` et `docs/QUESTIONNAIRE_PRODUIT.md`.

Ce document rapporte le **sens du produit et les échanges**, pas une spécification déjà validée. Les passages « Décidé » correspondent aux choix explicitement acceptés par Pierre ; les « Pistes » restent à éprouver avec lui et avec des utilisateurs. Le périmètre initial V1 décrit dans les autres documents demeure l'état du code actuel, pas la limite de l'ambition produit.

## 1. Le problème vécu par Pierre

Pierre est entrepreneur et mène plusieurs activités, dont une agence. Il reçoit plusieurs revenus par activité, des entrées ponctuelles, et paie des dépenses personnelles ou liées au travail. Il utilise plusieurs comptes bancaires et wallets comme Wave et Orange Money, des espèces/coffres et parfois des cartes physiques ou virtuelles pour les activités en ligne. L'argent est réparti, mais les soldes ne sont pas toujours connus ou notés. Un même wallet peut servir à la fois à la vie personnelle et à une activité.

Il a également des dettes envers des proches, sans pression particulière, et des créances. Pour ses dettes, ses trois difficultés se cumulent : se souvenir de toutes, connaître le solde à rembourser et choisir un ordre de remboursement. Sortir de ses dettes est **son objectif personnel prioritaire**. D'autres personnes auront d'autres priorités. Les abonnements et autres charges récurrentes peuvent arriver par surprise et provoquer des frais de rejet. Les projets de l'agence et les dépenses à venir restent parfois à l'état d'intention faute de planification.

Pierre ne peut pas décrire un « mois type » fiable : c'est précisément le problème que FinApp doit résoudre. L'application ne doit donc pas exiger un historique complet ou des soldes exacts pour commencer. Elle doit aider à reconstituer progressivement une situation fiable et montrer l'incertitude quand une donnée manque.

## 2. L'ambition générale

**Décidé :** FinApp doit être conçue pour plusieurs profils, pas seulement pour Pierre. Un questionnaire de départ aide à identifier la situation et les priorités de chacun, sans imposer une catégorie rigide. Une personne gérant seulement sa vie personnelle doit pouvoir utiliser l'app ; une personne avec plusieurs activités doit pouvoir les créer librement et obtenir une vue dédiée à chacune. La structure doit rester simple à utiliser même si le modèle financier sous-jacent est plus riche.

Question centrale du produit : **où est mon argent, quelle part puis-je réellement utiliser, quelles obligations arrivent et vers quels projets est-ce que j'avance ?** Les décisions d'interface seront mieux prises devant un prototype utilisable qu'au moyen d'une description abstraite. Pierre souhaite donc participer fortement aux essais visuels et pratiques.

## 3. Modèle conceptuel discuté

Une somme peut avoir plusieurs dimensions indépendantes :

1. **Lieu** : wallet, banque, espèces, coffre, carte ou autre compte suivi manuellement.
2. **Contexte/bénéficiaire économique** : personnel, agence ou autre activité. Ne pas déduire ce contexte du lieu où est l'argent.
3. **Origine** : activité, revenu personnel, entrée ponctuelle, remboursement, transfert, etc.
4. **Destination ou engagement** : libre, réservé à un projet, charge à venir, dette, somme à clarifier.

Exemple discuté : 100 000 F reçus sur le Wave personnel de Pierre pour une prestation de l'agence sont physiquement sur Wave, mais ne deviennent pas automatiquement 100 000 F de budget personnel. Si 20 000 F sont prélevés pour un usage personnel, il faut les qualifier : avance à régulariser, rémunération/prélèvement, ou autre traitement confirmé par Pierre. Les 80 000 F restants gardent leur contexte d'activité. Un déplacement de Wave vers une banque est un **transfert**, pas un nouveau revenu ni une dépense.

**Nuance essentielle :** dépenser depuis un wallet personnel n'est pas en soi une avance. Si l'argent utilisé était déjà la part personnelle, il s'agit d'une dépense personnelle ordinaire. Si la somme appartenait au contexte d'une activité, une avance ou une autre écriture interne peut être nécessaire. L'application doit poser la question plutôt qu'inférer une dette. Les termes juridiques et comptables exacts restent à préciser ; ne pas confondre contexte de suivi et propriété légale.

**Piste :** permettre une opération « à clarifier » ou une affectation partielle, sans bloquer la saisie rapide. Les totaux doivent distinguer confirmé, estimé et inconnu. Une créance non encaissée ne doit pas être affichée comme liquidité disponible. Les dettes et charges futures doivent être visibles séparément des soldes actuels.

## 4. Vues et parcours souhaités

**Décidé :** la vue globale doit commencer par **l'argent disponible** et les **échéances** ; les **opérations à clarifier** sont utiles mais peuvent être moins centrales. Pierre veut ensuite pouvoir approfondir sa vie personnelle et chacune de ses activités. Il ne demande pas de figer maintenant la disposition, les cartes ou la navigation exacte.

**Pistes à prototyper :**

- Vue globale : argent par lieu, part libre ou réservée, échéances proches, éléments incertains, sans double comptage entre contextes et comptes.
- Vue personnelle : entrées, sorties, dettes, créances, abonnements, projets et objectif prioritaire.
- Vue d'activité : revenus, dépenses, engagements, argent disponible, projets propres à l'activité, même si ses fonds passent par un wallet partagé.
- Vue patrimoine : distinguer liquidités, autres actifs éventuels, créances et dettes. Le mot « patrimoine » est une idée à tester, pas une section imposée.
- Onboarding progressif : demander la situation et l'objectif prioritaire, permettre des wallets à solde inconnu ou à vérifier, ne pas réclamer toute l'histoire financière d'un coup.

## 5. Dettes, créances, objectifs et échéances

Pour les dettes : conserver le créancier, l'objet, le montant exact ou estimé, l'échéance si connue, les remboursements partiels et le reste à payer. Aider à voir les trois problèmes de Pierre — inventaire, solde, ordre de remboursement — tout en laissant l'utilisateur choisir ses priorités. Une dette envers un proche peut être importante sans intérêts ni pression immédiate. Ne pas appliquer un classement universel par urgence ou coût.

Pour les créances : garder la personne, le montant, la raison, la date de remboursement prévue si elle existe, les remboursements partiels et une trace des échanges. Une créance ne réduit pas la dette de l'utilisateur avant encaissement effectif.

Pour les abonnements et dépenses prévues : montrer les dates à venir, le compte/wallet de paiement s'il est connu, et aider à éviter les surprises. Une prévision de solde et le risque de fonds insuffisants sont des pistes à étudier. Les projets et objectifs peuvent être personnels ou liés à une activité ; l'objectif « rembourser toutes mes dettes » est prioritaire pour Pierre, mais chaque utilisateur pourra choisir le sien et le changer au fil du temps.

## 6. Assistant de première bêta

**Décidé :** pas d'agent IA payant avec discussion libre dans la première bêta. FinApp peut cependant proposer un assistant fondé sur des règles et les données enregistrées. Il peut :

- demander à qui/à quelle activité rattacher une opération et si elle crée une avance ;
- signaler une opération, un montant ou un solde à clarifier ;
- rappeler les échéances d'abonnement, dette, créance ou dépense prévue ;
- encourager avec tact à noter une transaction, sans prétendre détecter des mouvements bancaires non connectés ;
- expliquer les chiffres du tableau de bord et proposer de courtes questions éducatives ;
- offrir des messages WhatsApp préremplis, modifiables avant ouverture de WhatsApp, pour confirmer une créance, rappeler une échéance ou confirmer un remboursement. L'utilisateur choisit et envoie lui-même le message.

**Piste d'accueil acceptée par Pierre :** un groupe discret « À clarifier / À venir / À noter » sur le tableau de bord plutôt qu'un chat vide. Les suggestions doivent indiquer leur raison et permettre de traiter, reporter ou ignorer. Le rythme exact des rappels reste à choisir. Aucune modification financière ne doit être effectuée sur une supposition de l'assistant.

La conversation IA libre est une évolution possible pour l'application officielle, avec coût, confidentialité, limites d'usage et éventuelle offre payante à définir ultérieurement. Les abonnements personnels de Pierre à ChatGPT/Claude ne donnent pas automatiquement un accès API à FinApp. Un service tiers gratuit pourrait être essayé sur données fictives, mais ne doit pas recevoir de données financières réelles sans examen explicite de ses conditions et de la confidentialité.

## 7. Périmètre de test et séquence

**Décidé :** les premiers testeurs seront Pierre, des amis proches et sa famille. Il préfère voir et utiliser l'app pour juger l'agencement. Le projet doit donc aboutir rapidement à un prototype tangible, puis être corrigé à partir des essais.

Séquence proposée, encore à valider :

1. Claude et Codex harmonisent ce document et le questionnaire produit avec Pierre. Réduire les questions aux arbitrages qui changent réellement le modèle ou le périmètre de la bêta.
2. Définir la règle de calcul de l'argent disponible, les fonds mélangés, les transferts, les avances, les dettes/créances et les données inconnues avant de construire les nouveaux écrans.
3. Prototyper les parcours majeurs et laisser Pierre les manipuler ; décider des détails visuels à partir de l'usage.
4. Tester le parcours existant avec un vrai compte et corriger les blocages déjà connus (voir `docs/ETAT_DES_LIEUX.md`). Vérifier les liens d'authentification, l'écriture Supabase, l'isolation des utilisateurs et la version effectivement déployée.
5. Ouvrir la bêta à quelques proches, recueillir leurs observations, ajuster.

## 8. Ce qui n'est pas décidé

- Le public exact de lancement, la formulation finale de la promesse et la profondeur des fonctions entrepreneuriales dès la première bêta.
- Le calcul précis de « disponible » quand une somme est réservée, inconnue, liée à une activité ou à une créance.
- Les statuts exacts des fonds mélangés et les conséquences comptables/juridiques d'une avance entre personnel et activité.
- L'ordre de remboursement proposé, les règles d'alerte et la fréquence des rappels.
- La structure définitive du dashboard, les noms des sections et les micro-interactions.
- Les modèles de messages WhatsApp à lancer en premier et leur formulation.
- Le fournisseur et le modèle économique d'une future IA conversationnelle.

Merci à Claude de relever les contradictions ou hypothèses non fondées, puis de proposer avec Codex un questionnaire resserré et un plan de bêta. Ne pas transformer les pistes ci-dessus en exigences validées sans confirmation de Pierre.
