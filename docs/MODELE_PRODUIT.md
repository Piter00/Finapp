# FinApp — modèle produit (brouillon à relire)

**État :** première proposition de Claude, 6 novembre 2026, construite à partir de `docs/DECISIONS_PRODUIT.md` et `docs/IDEATION_PARTAGEE.md`. Rien n'est construit tant que Pierre n'a pas relu et validé ce document. Les points marqués **À valider** sont des propositions ; les **Questions** attendent une réponse.

## 1. Promesse et principes

> « Je sais où est mon argent, je connais mon objectif et j'ai un plan pour y arriver. »

Principes qui guident chaque écran :

1. **Commencer sans tout savoir.** Aucun historique n'est exigé. Un solde peut être inconnu, une opération incomplète.
2. **Montrer l'incertitude, ne jamais la cacher.** Chaque chiffre dit s'il est vérifié, estimé ou incomplet.
3. **Ne jamais supposer.** L'app pose la question plutôt que de classer ou créer une dette à la place de l'utilisateur.
4. **Noter vite, compléter plus tard.** Le montant suffit pour enregistrer ; le reste se complète tout de suite ou après un rappel.
5. **Sans jugement, en tutoyant.** On explique, on encourage, on ne culpabilise pas.
6. **Pour tous les profils.** Une personne sans activité ne voit aucune complexité inutile ; une personne avec plusieurs activités a un tableau de bord par activité.

## 2. Les notions

### Espaces

Un **espace** regroupe l'argent d'une même vie économique. Chaque utilisateur a un espace **Personnel**, et peut créer autant d'espaces **Activité** qu'il veut (agence, boutique en ligne…). Chaque espace a son tableau de bord.

**Nom affiché (décidé par Pierre) : Room.** L'app est la maison (**Home**, l'accueil), et chaque room est une pièce. **Les rooms et leurs noms sont créés par l'utilisateur** (par exemple « Business 1 », « Business Habit ») ; aucune room d'activité n'est imposée. Une room personnelle est créée d'office à l'inscription, renommable _(validé par Pierre)_. Les mots restent en anglais simple ; on les changera si les testeurs ne les comprennent pas. Dans ce document, « espace » et « room » désignent la même chose.

**Regroupement de rooms (suggestion de Pierre, proposition à valider).** Des rooms de même nature peuvent être rangées dans un **groupe** (par exemple « E-commerce » avec Boutique 1 à Boutique 20). Le groupe a sa propre vue : chiffres clés cumulés (entrées, sorties, résultat, argent disponible, dettes) et une carte par room avec ses chiffres clés ; un clic ouvre le tableau de bord détaillé de la room. Chaque boutique reste une room à part entière (ses propres chiffres, budgets, projets) : on garde le détail et on gagne la vue d'ensemble. Les prêts entre rooms d'un même groupe s'annulent dans la vue du groupe. Une room peut aussi rester seule, hors groupe. Nom du groupe dans l'image de la maison : **à choisir** (par exemple « Floor », un étage de la maison).

**Image.** Chaque room, groupe et lieu peut recevoir une photo, un logo ou, à défaut, une icône et une couleur choisies dans l'app. _(Suggestion de Pierre, retenue.)_ Les logos de marques (Wave, Orange Money…) ne sont pas fournis par l'app ; l'utilisateur peut importer sa propre image.

### Lieux d'argent

Un **lieu** est l'endroit physique où se trouve l'argent : wallet (Wave, Orange Money…), banque, espèces, coffre, carte. Un lieu peut contenir l'argent de plusieurs espaces à la fois (le Wave de Pierre contient du personnel et de l'agence).

Chaque lieu a un **solde de référence** avec son état :

- **vérifié** le [date] : l'utilisateur a regardé son appli Wave ou compté ses espèces ;
- **estimé** : un ordre de grandeur ;
- **inconnu** : on ne sait pas encore.

Le solde affiché = dernier solde de référence + opérations enregistrées depuis. Vérifier un solde est une action rapide (« Mon Wave affiche 245 000 F »). L'écart avec le calcul est montré et peut devenir une opération « à clarifier ».

### Opérations

Une opération a un **montant** (seul champ obligatoire) et peut ensuite recevoir : type, lieu, espace, catégorie, motif d'achat, date (par défaut : maintenant), personne, note. Tant qu'un champ utile manque, elle est marquée **à compléter**.

Chaque opération complète a **un lieu et une room** (une entrée comme une sortie). Pour aller vite, l'app propose d'office le dernier lieu et la dernière room utilisés ; si l'utilisateur n'a pas le temps, l'opération reste « à compléter » et un rappel l'y ramène.

Types :

- **Entrée** et **sortie** : l'argent arrive ou part.
- **Transfert entre lieux** : de Wave vers la banque. Ni revenu ni dépense.
- **Versement entre espaces** : l'activité verse un salaire ou une compensation à la personne. C'est **une dépense pour l'activité et un revenu pour le personnel** _(décidé par Pierre)_. Une seule saisie (« L'agence me verse… ») crée les deux écritures liées, pour ne pas noter deux fois.

**Principe de propriété (décidé par Pierre) :** l'argent d'une activité appartient à l'activité, pas automatiquement à l'utilisateur. Seul ce qui est versé au personnel (salaire, compensation) ou remboursé lui revient. Le « libre » personnel ne compte donc jamais l'argent des activités, même s'il est sur le même wallet.

Si une dépense d'un espace est payée avec l'argent d'un autre (dépense personnelle payée avec l'argent de l'agence), l'app demande : « C'est un prêt de l'agence, une rémunération, ou tu préfères voir plus tard ? ». Sans réponse, l'opération reste « à clarifier ».

Les **motifs d'achat** (besoin, plaisir, habitude, impulsion, pression sociale, urgence) se notent à la saisie ou plus tard, lors de la complétion.

### Personnes

Prénom seulement (et un surnom pour distinguer deux homonymes). Aucun numéro stocké.

### Dettes et créances

Une **dette** (je dois) ou une **créance** (on me doit), envers une personne **ou entre deux de mes espaces** (dette interne). Champs : personne ou espace, montant exact ou estimé, objet, date prévue, priorité choisie, note ou preuve. Les remboursements partiels sont des opérations liées ; le reste à payer se calcule.

Une créance n'est jamais comptée comme argent disponible avant d'être encaissée.

### Échéances

Ce qui doit arriver à une date : abonnement, facture, remboursement de dette, créance attendue, dépense prévue. Ponctuelle ou récurrente (chaque mois, chaque semaine…), avec un lieu de paiement prévu si connu.

### Objectifs, projets et réserves

Un **objectif** (rembourser mes dettes, épargner 500 000 F) ou un **projet** (acheter un ordinateur pour l'agence) appartient à un espace. On peut y **réserver** de l'argent, dans un lieu donné. Pour chaque réserve, l'utilisateur choisit si elle réduit son argent libre (par défaut : oui). Un objectif est marqué **prioritaire**.

### Budgets et prévisionnel du mois

Montant mensuel par catégorie, **dans chaque espace** (personnel et chaque activité), choisi par l'utilisateur. Chaque espace devient ainsi un petit espace de gestion financière complet. _(Décidé par Pierre.)_

**Entrées et dépenses fixes (demande de Pierre).** Dans chaque room, l'utilisateur déclare ses **entrées fixes** du mois (salaire, loyer perçu, versement de l'agence…) et ses **dépenses fixes** (loyer, abonnements, électricité, remboursements prévus…), avec un jour du mois et un lieu si connus. Ce sont des échéances récurrentes : elles se rappellent et se confirment d'un geste comme les autres.

Avec les budgets, elles donnent le **prévisionnel du mois** de chaque room :

- ce que je devrais recevoir (entrées fixes) ;
- ce que je dois payer (dépenses fixes) ;
- ce que je prévois de dépenser (budgets variables : courses, transport…) ;
- donc **ce que je devrais avoir en fin de mois**, comparé à ce que j'ai vraiment, au fil des jours (« prévu » face à « réel »).

### Leçons

Parcours de leçons courtes à suivre dans l'ordre, avec progression enregistrée. Exemples en francs CFA. **Premier module (décidé par Pierre) : les notions de l'app et des astuces** (rooms, lieux, libre, à clarifier, dettes internes, prévisionnel…), pour que chacun comprenne l'outil et le voie comme un allié de tous les jours. Les leçons de finance générale suivent.

## 3. Les calculs

Pour un espace et un lieu, la **part de l'espace** = somme de ses opérations dans ce lieu. La **part non attribuée** d'un lieu = solde du lieu − parts de tous les espaces. C'est l'argent « dont on ne sait pas encore à qui il est », montré à part.

| Chiffre                         | Calcul                                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Total de mes lieux**          | Somme des soldes de tous les lieux                                                                                   |
| **Libre** (d'un espace)         | Parts de l'espace dans tous les lieux − réserves qui réduisent le libre                                              |
| **À clarifier**                 | Parts non attribuées + opérations sans espace, affichées à part                                                      |
| **Échéances à venir**           | Échéances des 30 prochains jours                                                                                     |
| **Alerte de solde**             | Si (solde du lieu prévu − échéances déjà prévues sur ce lieu avant la date) < montant de l'échéance                  |
| **Patrimoine** (vue d'ensemble) | Lieux + créances envers des tiers − dettes envers des tiers. Les dettes internes s'annulent                          |
| **Patrimoine** (d'un espace)    | Parts de l'espace + créances − dettes, dettes internes comprises                                                     |
| **Fiabilité** d'un chiffre      | Part de ce chiffre qui repose sur des soldes vérifiés depuis moins de 7 jours ; affichée en clair (« 80 % vérifié ») |

Les dettes ne sont pas retirées du libre : elles sont affichées à côté, avec leur échéance, pour que l'utilisateur décide.

## 4. « J'ai un plan »

Pour l'objectif prioritaire, l'app montre : où j'en suis, combien il reste, et une proposition de rythme (« en mettant 40 000 F de côté par mois, tu y es en mars »).

Pour l'objectif « sortir de mes dettes » : total restant, progression de la semaine, et une **suggestion d'ordre** de remboursement. Logique par défaut _(acceptée par Pierre)_ : d'abord la priorité choisie par l'utilisateur, puis, à priorité égale, l'échéance la plus proche. L'utilisateur garde toujours la main.

## 5. Les écrans

1. **Accueil** : total et libre côte à côte, à clarifier à part, échéances proches, groupe « À clarifier / À venir / À noter », objectif prioritaire et son plan.
2. **Saisie rapide** : un bouton + toujours visible ; clavier numérique, montant, valider. Compléter ensuite si on veut.
3. **Tableau de bord Personnel** et **un tableau de bord par activité** : libre, entrées et sorties du mois, répartition par catégorie, budgets, dettes et créances, projets, échéances.
4. **Lieux** : chaque lieu, son solde, son état, la répartition entre espaces, « vérifier mon solde ».
5. **Dettes et créances** : liste, reste à payer, priorité, plan de remboursement, messages WhatsApp.
6. **Échéances** : calendrier ou liste, alertes de solde.
7. **Patrimoine** (financier seulement) : liquidités, épargnes, réserves par objectif et par projet, créances, dettes.
8. **Apprendre** : parcours de leçons.
9. **Rapports** hebdomadaire et mensuel _(demande de Pierre)_ : par room, par groupe et au global. Entrées et sorties, comparaison avec la période précédente, prévu face à réel, budgets respectés ou dépassés, répartition par catégorie et par motif d'achat, progression des dettes et de l'objectif prioritaire, résultat des projets. Le rapport hebdomadaire arrive le dimanche soir, le mensuel le 1er du mois, par notification et/ou e-mail. _(Jours à valider.)_
10. **Réglages** : profil, espaces, heures des rappels, export et suppression des données.

Usage pensé **téléphone d'abord** (installée sur l'écran d'accueil), lisible aussi sur ordinateur.

## 6. Assistant à règles et rappels

Règles de l'assistant (aucune action financière sans confirmation) :

- opération à compléter → « Il manque l'espace de ces 3 opérations » ;
- échéance dans 3 jours ou moins → rappel, avec alerte si le solde prévu ne suffit pas ;
- solde non vérifié depuis 7 jours → « Ton Wave n'a pas été vérifié depuis 9 jours » ;
- aucune opération notée aujourd'hui (rappel de 20 h) → « Tu as dépensé quelque chose aujourd'hui ? » ;
- explication à la demande d'un chiffre du tableau de bord.

Chaque suggestion dit pourquoi elle apparaît, et peut être traitée, reportée ou ignorée.

Rappels : 8 h, 13 h et 20 h par défaut, modifiables ou désactivables, par notification et/ou e-mail. Un rappel n'est envoyé que s'il y a quelque chose à dire. **À valider.**

WhatsApp : messages préremplis et modifiables (confirmation de créance, confirmation de remboursement), ouverts dans WhatsApp où l'utilisateur choisit le contact et envoie lui-même.

## 7. Données et confiance

Pierre utilisera ses vraies finances : sécurité par utilisateur (RLS) sur toutes les nouvelles tables, export complet de ses données, suppression définitive de son compte, aucune donnée envoyée à un service tiers. Les comptes et mouvements actuels de la V1 deviennent des lieux et des opérations de l'espace Personnel, sans perte.

## 8. Ordre de construction proposé

Chaque lot est testé par Pierre avant le suivant. Budgets, motifs et ton « tu » sont repris à chaque lot.

1. **Fondations** : correction du parcours d'inscription réel, espaces, lieux avec soldes vérifiés, opérations à compléter, transferts, saisie rapide, reprise des données V1.
2. **Tableaux de bord** : accueil, personnel, activité, groupes de rooms, avec total, libre et à clarifier.
3. **Dettes et créances**, y compris internes, et plan de remboursement.
4. **Échéances**, entrées et dépenses fixes, prévisionnel du mois, alertes de solde, rappels (notifications et e-mails).
5. **Objectifs, projets, réserves et patrimoine.**
6. **Assistant** et messages WhatsApp.
7. **Parcours de leçons** (d'abord les notions de l'app) et **rapports** hebdomadaire et mensuel.
8. **Export, suppression**, finitions, puis période de test seul, puis ouverture aux proches.

## 9. Cas pratique : lancement d'un produit avec pubs payées par carte

Cas de Pierre (6 novembre 2026) : il lance un produit, a payé la confection, et une carte est prélevée chaque jour pour les publicités.

- **La carte est un lieu.** Carte prépayée : son solde est l'argent rechargé ; une recharge depuis Wave est un transfert. Vraie carte de crédit : son solde est négatif, c'est une dette envers la banque ; la rembourser est un transfert depuis le compte bancaire.
- **Chaque prélèvement pub** = sortie du lieu « Carte », dans la room de l'activité, catégorie « Publicité », rattachée au **projet** « Lancement produit ».
- **Prélèvements quotidiens à montant variable** : une échéance récurrente « Pub, environ 5 000 F par jour, sur la Carte » prépare l'opération chaque jour ; l'utilisateur confirme ou corrige le montant d'un geste, ou confirme plusieurs jours d'un coup.
- **La confection** = sortie de la room de l'activité, rattachée au même projet.
- **Le projet fait son bilan** : total investi (confection + pubs), ventes rattachées, résultat. _(Proposition à valider.)_
- **Si la carte ou l'argent est personnel** alors que la dépense est pour l'activité, l'app demande : prêt de toi à l'activité (dette interne), apport, ou à clarifier.

Réponses de Pierre : carte **prépayée**, rechargée depuis Wave ; carte **personnelle** ; l'argent perso mis dans le business est un **prêt** qu'il récupère. Écritures qui en découlent (exemple chiffré) :

| Événement                         | Room perso                                   | Room business                                             | Vue globale                  |
| --------------------------------- | -------------------------------------------- | --------------------------------------------------------- | ---------------------------- |
| Recharge de 50 000 F Wave → carte | Transfert : Wave −50 000, Carte +50 000      | Rien                                                      | Total inchangé               |
| Pub de 5 000 F prélevée           | Libre −5 000, créance sur le business +5 000 | Dépense Publicité 5 000 (projet), dette envers toi +5 000 | Total −5 000 (vraie dépense) |
| Le business te rembourse 30 000 F | Libre +30 000, créance −30 000               | Dette envers toi −30 000                                  | Inchangé                     |

Pour ne pas reposer la question chaque jour, une **règle mémorisée** : « Les pubs de ce projet payées avec ma carte perso = prêt au business ». Elle s'applique d'office à l'échéance récurrente, et reste modifiable.

## 10. Questions

1. **Groupes de rooms** : la proposition (chaque boutique reste une room, rangée dans un groupe avec une vue d'ensemble) te convient-elle ? Quel nom pour un groupe : « Floor » ou autre ?
2. **Rapports** : dimanche soir pour l'hebdomadaire et le 1er du mois pour le mensuel, ça te va ?

Décidé le 6 novembre : budgets dans chaque room ; patrimoine financier seulement ; versement d'une activité = dépense de l'activité + revenu personnel ; l'argent d'une activité appartient à l'activité ; noms Room et Home ; ordre de remboursement par priorité puis échéance ; entrées et dépenses fixes avec prévisionnel du mois ; rapports hebdomadaire et mensuel ; premier module de leçons sur les notions de l'app ; images pour rooms et lieux.

Prochaine étape : relecture complète de ce document par Pierre, puis validation avant toute construction.
