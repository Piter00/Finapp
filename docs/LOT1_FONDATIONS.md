# Lot 1 — fondations : écrans et structure des données

**État :** proposé par Claude et **validé par Pierre le 7 novembre 2026** (« on peut avancer »), avec ses ajouts : sorties oubliées, frais demandés à chaque transfert. S'appuie sur `docs/MODELE_PRODUIT.md` (validé) et la direction visuelle A « La maison » (choisie par Pierre le 7 novembre 2026, voir `docs/design/DIRECTIONS_VISUELLES.md`).

Maquettes cliquables de tous les écrans ci-dessous : https://claude.ai/artifact/5u3m13qPYu7qi94mBSXEgX (lien privé).

Périmètre du lot 1 (rappel du modèle, §8) : parcours d'inscription réel corrigé, rooms et floors, lieux avec soldes vérifiés, opérations à compléter, transferts, saisie rapide, reprise des données V1. Les dettes (écran), échéances, objectifs et rapports viennent aux lots suivants ; la Home les montre déjà dans les maquettes pour juger l'ensemble, mais en lot 1 ces blocs restent vides ou masqués.

## 1. Écrans

Chaque écran suit la direction A : fond menthe `#F1F7F4`, cartes blanches arrondies (24 px), texte `#10302F`, vert `#0E7C66`, ambre pour ce qui est à clarifier (`#FFF1D6` / `#7A4A00`), Plus Jakarta Sans, chiffres à chasse fixe. Cibles tactiles d'au moins 44 px. Montants avec une espace insécable U+00A0 entre les milliers.

### 1.1 Premiers pas (après l'inscription)

Trois étapes, chacune passable :

1. **Où est ton argent ?** On coche ses lieux (Wave, Orange Money, Espèces, Banque, Carte, Autre).
2. **Combien sur chacun ?** Pour chaque lieu : « vu dans l'appli » (vérifié), « à peu près » (estimé) ou « je ne sais pas » (inconnu). Crée un solde de référence par lieu.
3. **Tu as une activité ?** Non / Oui avec son nom. La room Perso est créée d'office.

Remplace l'onboarding V1 (revenu mensuel, épargne déclarée). L'inscription corrige au passage `emailRedirectTo` et ajoute « mot de passe oublié ».

### 1.2 Home

De haut en bas, visible sans défiler sur un écran de 390 × 844 :

- **Libre (Perso)** et **Total de tes lieux** côte à côte, puis la fiabilité (« 80 % vérifié · Wave vérifié hier »).
- Bandeau ambre **« X F à clarifier »** avec le détail court (opérations sans room, écarts). Mène à l'écran À clarifier. Masqué s'il n'y a rien.
- **À venir** (lot 4), **objectif prioritaire et son plan** (lot 5) : masqués en lot 1.
- **Ta maison** : une tuile par room ou floor (image, nom, libre). Une tuile mène à la room ou au floor.
- Barre du bas : Home, Lieux, **+** (rond, au centre), Échéances, Apprendre. Échéances et Apprendre restent visibles mais renvoient à « bientôt » en lot 1.

### 1.3 Saisie rapide (le +)

Feuille qui monte du bas, depuis n'importe quel écran.

- Type : Sortie (par défaut), Entrée, Transfert. « Transfert » ouvre l'écran 1.7.
- Clavier numérique, bouton « 000 ».
- Dernier lieu et dernière room proposés (modifiables d'un toucher). Ouverte depuis une room, la room est déjà choisie.
- **Enregistrer** suffit avec le montant seul. Écran de confirmation : « Noté », ce qui manque, « Compléter » ou « Noter une autre ».

### 1.4 Compléter une opération

Lieu, room, « avec l'argent de » (par défaut : la même room), catégorie, motif d'achat (facultatif), personne (facultatif), note, date. Le badge passe de « À compléter » à « Complète ».

Si la room et « l'argent de » diffèrent, l'app demande : **prêt** (crée une dette interne), **rémunération** (dépense pour l'une, revenu pour l'autre) ou **plus tard** (reste à clarifier). Une règle mémorisée pourra éviter de reposer la question (modèle, §9) : prévue mais pas indispensable au lot 1.

### 1.5 À clarifier

Total en tête, puis deux listes :

- **À ranger dans une room** : écarts de solde et opérations sans room. Boutons des rooms, d'un toucher ; « Annuler » juste après.
- **À compléter** : opérations qui ont une room mais à qui il manque un champ utile (lieu, catégorie) ou une réponse (prêt, rémunération).

### 1.6 Room et floor

- **Room** : bandeau à sa couleur, libre de la room, répartition par lieu, fiabilité ; entrées et sorties du mois ; « Fin de mois » (prévu face à réel, lot 4, masqué en lot 1) ; dettes internes (lot 3) ; budgets ; dernières opérations avec le badge « à compléter ».
- **Floor** : libre, entrées, sorties et résultat cumulés ; une tuile par room ; les prêts entre rooms du floor s'annulent dans cette vue.
- **Nouvelle room** : nom, image (photo ou logo importés, sinon couleur et monogramme), floor facultatif. Aperçu de la tuile en direct.

### 1.7 Transfert et versement

Deux onglets :

- **Entre mes lieux** : de, vers, montant, room dont l'argent bouge (par défaut : celle qui a le plus d'argent sur le lieu de départ). Aperçu des soldes après. Le total ne change pas, sauf les frais.
- **Frais, jamais oubliés** (demande de Pierre) :
  - **À chaque transfert, la question est posée** (choix de Pierre) : « Il y a eu des frais ? » Oui, Non, Je ne sais pas. Si oui, l'utilisateur indique un **pourcentage** (0,5 %, 1 %, 2 %…) ou un **montant fixe**, et l'app calcule les frais (1 % de 50 000 F = 500 F). Les frais deviennent une sortie de la même room, catégorie « Frais ».
  - Case « **Retenir pour mes prochains transferts** » (de ce lieu vers ce lieu) : la réponse devient la **règle de frais** du trajet, proposée d'office la fois suivante et toujours modifiable. Pas de tarifs imposés par l'app : ils changent, et c'est l'utilisateur qui les connaît.
  - Saisie au choix du **montant envoyé** ou du **total débité** (celui du SMS) : l'app sépare l'envoi et les frais.
  - « Je ne sais pas » : rien n'est inventé ; si le solde du lieu montre ensuite un écart, l'écran « Ranger un écart » propose ces frais.
  - Si un lieu montre souvent un petit écart après des transferts, l'assistant propose de créer la règle.
  - La même question vaut pour un retrait ou un envoi noté depuis la saisie rapide.
- **Entre mes rooms** : de, vers, montant, nature (rémunération, remboursement, prêt), lieu (l'argent peut rester au même endroit). Une seule saisie crée les écritures liées.

### 1.8 Lieux et vérification

- **Lieux** : total, puis chaque lieu avec son solde, son état (vérifié le…, estimé, inconnu), et la répartition entre rooms en barre (avec la part « à clarifier »). Un lieu non vérifié depuis 7 jours affiche « Vérifier mon solde ». Lien « Transférer entre deux lieux ».
- **Vérifier un solde** : « Que montre ton appli ? », clavier, et l'écart calculé en direct (« Il manque 3 500 F, peut-être une dépense pas notée »). Valider crée un nouveau solde de référence ; l'écart apparaît dans À clarifier, et « Ranger l'écart maintenant » ouvre l'écran 1.9.

### 1.9 Ranger un écart (sorties ou entrées oubliées)

Cas fréquent soulevé par Pierre : le solde de l'appli (Orange Money par exemple) ne correspond pas à l'app, et on ne se souvient plus de toutes les sorties. Depuis « Vérifier un solde » ou « À clarifier » :

1. **Se souvenir.** L'écran rappelle la période (« du 29 oct. à aujourd'hui ») et propose, d'un toucher, les sorties habituelles de ce lieu (catégories et montants les plus fréquents sur les 60 derniers jours : crédit téléphone, taxi, repas…), ainsi que les **frais** si des retraits ou transferts ont été notés sans frais sur ce lieu. Chaque suggestion cochée devient une vraie opération. Si on se souvient d'une sortie **qui n'est pas dans la liste**, « J'ai retrouvé autre chose » permet de la noter (libellé, montant, estimé si on n'est pas sûr). Le reste à retrouver se met à jour en direct. Rien n'oblige à tout retrouver : le reste suit l'étape 3.
2. **Regarder la source.** Rappel d'ouvrir l'historique de l'appli du lieu (Wave, Orange Money…), la source la plus sûre.
3. **Ranger le reste.** Ce qui n'est pas retrouvé devient une **dépense non identifiée** (ou une **entrée non identifiée** si l'écart est positif), dans la room choisie (Perso par défaut). Le libre redevient juste, sans inventer de catégorie. On peut aussi laisser l'écart à clarifier.
4. **Apprendre sans jugement.** Les rapports et analyses (lot 7) montrent le total non identifié et le total des frais du mois, par lieu, avec leur évolution, chacun accompagné d'un conseil concret (« Tu as payé 4 200 F de frais OM ce mois-ci : regrouper tes retraits en économiserait une partie », « Vérifie ton OM chaque dimanche »). S'il augmente, l'assistant propose une astuce courte (vérifier ce lieu chaque semaine, utiliser le rappel de 20 h) et une leçon. Un lieu qui a souvent des écarts reçoit un rappel de vérification plus fréquent (lot 4).

## 2. Structure des données

Nouvelle migration (nouveau fichier dans `supabase/migrations/`, sans toucher à la V1). Toutes les tables ont `user_id`, la RLS `auth.uid() = user_id` et les clés étrangères composites `(id, user_id)` comme en V1.

**Montants en `bigint` (francs CFA entiers)** au lieu de `numeric(14,2)` : pas de décimales en XOF, calculs exacts, comparaisons simples.

### 2.1 Tables

| Table             | Rôle                                                         | Colonnes principales                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `floors`          | Groupe de rooms                                              | `name`, `color`, `image_path`, `position`, `archived_at`                                                                                                                                                                                                                                                                                |
| `rooms`           | Room perso ou activité                                       | `kind` (`personal`, `activity`), `name`, `floor_id` (facultatif), `color`, `image_path`, `position`, `archived_at`. Une seule room `personal` par utilisateur (index unique partiel).                                                                                                                                                   |
| `places`          | Lieu d'argent                                                | `kind` (`mobile_money`, `bank`, `cash`, `card`, `safe`, `other`), `name`, `color`, `image_path`, `position`, `archived_at`                                                                                                                                                                                                              |
| `balance_checks`  | Soldes de référence, historique complet                      | `place_id`, `status` (`verified`, `estimated`, `unknown`), `amount` (nul si inconnu), `checked_at`, `computed_amount` (ce que l'app attendait, pour l'historique des écarts)                                                                                                                                                            |
| `place_fee_rules` | Règle de frais retenue                                       | `place_id`, `to_place_id` (facultatif : un trajet précis, par exemple Wave → carte), `operation` (`send`, `withdraw`, `pay`), `mode` (`percent`, `fixed`, `brackets`), `value`, `brackets` (jsonb : tranches min, max, frais), `min_fee`, `max_fee`, `confirmed` (faux tant que l'utilisateur n'a pas vérifié la proposition)           |
| `people`          | Personnes, prénom seulement                                  | `first_name`, `nickname`                                                                                                                                                                                                                                                                                                                |
| `movements`       | Ce que l'utilisateur a noté (une ligne par saisie)           | `kind` (`expense`, `income`, `place_transfer`, `room_payment`, `room_loan`, `room_repayment`), `occurred_at`, `category`, `motive` (les six motifs), `person_id`, `note`, `source` (`quick`, `form`, `v1_import`), `clarify_answer` (`later` ou nul), `unidentified` (vrai pour une dépense ou entrée non identifiée, issue d'un écart) |
| `entries`         | Écritures : l'argent qui bouge, lieu par lieu, room par room | `movement_id`, `place_id` (facultatif), `room_id` (facultatif), `amount` (signé, jamais nul)                                                                                                                                                                                                                                            |

Un mouvement a une ou plusieurs écritures :

| Saisie                                                          | Écritures                                                                                     |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Sortie de 5 000 F, Wave, Perso                                  | Wave, Perso, −5 000                                                                           |
| Saisie rapide, montant seul                                     | (sans lieu), (sans room), −5 000                                                              |
| Transfert Wave → Carte, 50 000 F, Perso                         | Wave, Perso, −50 000 ; Carte, Perso, +50 000                                                  |
| L'agence me verse 100 000 F sur la banque                       | Banque, Agence, −100 000 ; Banque, Perso, +100 000 (mouvement `room_payment`)                 |
| Dépense perso payée avec l'argent de l'agence, réponse « prêt » | Wave, Agence, −8 000 ; Wave, Perso, +8 000 (`room_loan`) puis Wave, Perso, −8 000 (`expense`) |

### 2.2 Calculs (vues SQL avec `security_invoker`)

- **Solde d'un lieu** = montant du dernier `balance_check` + somme des écritures du lieu dont le mouvement a lieu **après** ce contrôle. Inconnu si le dernier contrôle est `unknown` et qu'aucun solde connu ne le précède.
- **Part d'une room dans un lieu** = somme de toutes ses écritures sur ce lieu.
- **Part à clarifier d'un lieu** = solde du lieu − somme des parts des rooms. Elle contient à la fois les écarts de vérification et les écritures sans room. Un écart n'a donc besoin d'aucune écriture : il apparaît tout seul. Le ranger (suggestions retrouvées, puis reste en « non identifié ») crée des mouvements datés juste avant le contrôle, qui changent la part de la room sans changer le solde vérifié.
- **Libre d'une room** = somme de toutes ses écritures (en lot 5, moins les réserves qui réduisent le libre). Une écriture sans lieu compte dans le libre de sa room et reste « à compléter ».
- **À compléter** : mouvement dont une écriture n'a pas de lieu, ou dépense sans catégorie, ou réponse `later`.
- **Fiabilité** = part du total des lieux qui repose sur un contrôle `verified` de moins de 7 jours.
- **Floor** = somme des rooms du floor ; les mouvements `room_loan` et `room_repayment` entre deux rooms du même floor s'annulent.

Une opération notée en retard (datée avant le dernier contrôle) ne change pas le solde vérifié, mais réduit la part à clarifier : c'est le comportement attendu.

### 2.3 Images

Bucket Supabase Storage privé `images`, chemin `<user_id>/<uuid>.webp`, politiques RLS sur le premier dossier. L'image est redimensionnée et compressée dans le navigateur avant l'envoi (moins de 100 Ko). Sans image : couleur et monogramme.

### 2.4 Reprise des données V1

Dans la même migration, pour chaque utilisateur :

1. Créer la room Perso (nom : prénom du profil, sinon « Perso »).
2. Chaque compte devient un lieu (`checking` → `bank`, `savings` → `bank`, `cash` → `cash`), avec un solde de référence `estimated` égal au solde d'ouverture, daté de la création du compte.
3. Chaque transaction devient un mouvement `income` ou `expense` (catégorie, motif, description en note, `source = 'v1_import'`) et une écriture sur le lieu et la room Perso. Montants arrondis à l'entier.
4. Budgets et objectifs restent dans leurs tables ; ils recevront un `room_id` (Perso) au lot où on les reprend.

Les tables V1 sont gardées en lecture seule jusqu'à ce que Pierre ait vérifié ses chiffres, puis supprimées dans une migration ultérieure.

## 3. Points validés par Pierre le 7 novembre 2026

1. Les écritures (`entries`) séparées des mouvements : c'est ce qui permet d'avoir plusieurs rooms sur un même Wave sans double saisie.
2. Un écart de vérification n'est pas une opération : il reste visible dans « à clarifier » jusqu'à ce que tu le ranges.
3. Montants en francs entiers (`bigint`).
4. Prêt et remboursement entre rooms enregistrés dès le lot 1, l'écran des dettes arrivant au lot 3.
5. Ce qu'on ne retrouve pas après un écart devient une dépense (ou entrée) « non identifiée », suivie dans les rapports (écran 1.9).
6. Frais demandés à chaque transfert (pourcentage ou montant), calculés par l'app et retenus pour la prochaine fois si on coche la case (écran 1.7).

## 4. Mise en œuvre (7 novembre 2026, PR #5)

Migration : `supabase/migrations/20261107200000_lot1_fondations.sql`. Code : `src/lib/treasury.ts` (calculs), `src/lib/movements.ts` (écritures), `src/components/views/` (un écran par fichier). Écarts par rapport à la proposition ci-dessus, à valider par Pierre :

1. **Solde de départ** : nouveau genre de mouvement `opening`. Sans lui, le solde de référence d'un lieu n'appartiendrait à aucune room et tout l'argent de départ serait « à clarifier ». Le solde de départ va dans Perso (premiers pas, reprise V1) ou dans la room choisie (nouveau lieu, première vérification d'un lieu au solde inconnu).
2. **Calculs dans le navigateur** (`src/lib/treasury.ts`) plutôt qu'en vues SQL : le mode démo en a besoin, et une seule implémentation évite deux calculs qui divergent. Les données sont lues par pages de 1 000 lignes. Des vues SQL pourront venir pour les rapports (lot 7).
3. **Écart d'un lieu** = solde − somme de toutes ses écritures ; part à clarifier = écart + écritures sans room. C'est équivalent au §2.2, mais reste juste quand une opération sans room est datée avant le contrôle.
4. **Colonnes ajoutées à `movements`** : `group_id` (transfert et ses frais, prêt et dépense), `for_room_id` (room bénéficiaire quand la réponse « prêt / rémunération » est en attente), `fees_answer` (oui, non, je ne sais pas), `amount_estimated` (sortie retrouvée au montant estimé).
5. **« Je verrai plus tard »** : la dépense sort de la room qui a payé (sa part du lieu reste juste) et reste « à compléter ».
6. **Enregistrement atomique** : fonction `save_movements` (droits de l'appelant, RLS appliquée) qui crée, remplace ou supprime des mouvements et leurs écritures en une transaction.
7. **Reprise V1** : la room s'appelle « Perso » (et non le prénom), comme dans les maquettes. Seuls les comptes V1 ayant fini l'onboarding (ou ayant des comptes) sont repris ; les autres passent par les premiers pas. Les tables V1 passent en lecture seule (droits d'écriture retirés), budgets et objectifs compris : ils ne s'affichent plus jusqu'au lot qui les reprend.
8. **Apprendre** montre les quatre leçons V1 (passées au tutoiement) plutôt qu'un écran « bientôt ». **Échéances** affiche « bientôt ».
9. Sur ordinateur, l'app s'affiche en colonne de téléphone centrée.

## 5. Non vérifié

Migration testée sur un PostgreSQL 16 local avec des bouchons d'`auth` et de `storage` (reprise V1 : soldes identiques à la V1, RLS entre deux utilisateurs, atomicité de `save_movements`), **pas sur Supabase** (PostgreSQL 17). Parcours testés en mode démo (Playwright, 400 px et 1 280 px), pas avec un vrai compte : inscription, e-mail de confirmation, mot de passe oublié, envoi d'images et lecture des données Supabase restent à tester. Pas testé sur un vrai Android.
