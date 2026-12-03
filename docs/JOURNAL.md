# Journal de bord

Une entrée par session de travail, **la plus récente en haut**. Format : date, assistant, ce qui a été fait, décisions, reste à faire. Voir `AGENTS.md`.

---

## 2026-12-03 (suite) — Claude (MVP : rooms à lieux partagés, onglet Prêts)

**Contexte** : retours de Pierre sur la version du matin. Les rooms ne doivent pas mélanger l'argent : un même lieu (ex. Wave) peut contenir de l'argent perso et de l'argent de la boutique, comme dans l'app complète. Gratuit : Perso + 1 room seulement. Dettes en face de Créances, comme Dépenses / Entrées.

**Fait** (PR #17, `mvp/` uniquement)

- **Lieux partagés** : chaque opération porte une room (`Op.roomId`, choisie dans la saisie, par défaut la room affichée ou la dernière utilisée) ; le solde de départ d'un lieu appartient à une room (`Place.startRoom`). Le solde d'un lieu ne change pas, chaque room voit sa part.
- **Passage entre rooms** (`kind: 'transfert'`, une opération avec `roomId` → `toRoomId`) : bouton « ⇄ Entre rooms » sur l'Accueil et sur la fiche d'un lieu. À la création d'une room, on indique la part de chaque lieu qui lui appartient déjà (passage depuis Perso).
- Fiche d'un lieu : « À qui est cet argent » (part de chaque room). Vérification d'un solde : on choisit la room de l'écart. Échéance payée : on choisit la room.
- Suppression d'une room : son argent et ses opérations reviennent à Perso.
- **Limite gratuite : Perso + 1 room** (`FREE_ROOMS = 2`, décision de Pierre) ; les testeurs qui en avaient déjà plus les gardent.
- **Onglet « Prêts »** (nom proposé par Claude, accepté par Pierre) : Dettes / Créances en onglets, avec « + Une dette d'avant » / « Je rembourse » et « + Une créance d'avant » / « On me rembourse ».
- Migration des données du matin (lieu rattaché à une room) vérifiée : totaux par room inchangés.
- Testé avec Playwright (360, 400 px, clair et sombre) : création d'une room avec 60 000 F du Wave, vente notée dans la room, passage de 10 000 F vers Perso ; Boutique 70 000 F, Perso 521 500 F, Tout 591 500 F, Wave 408 500 F. Aucune erreur console.

**Décision de méthode (Pierre)** : avant de coder, demander à Pierre s'il a fini de lister ses retours.

**Non vérifié** : vrai téléphone.

---

## 2026-12-03 — Claude (MVP : retours du premier testeur et design « Aurore »)

**Contexte** : Pierre a choisi la direction visuelle A « Aurore » parmi les trois planches proposées (verre dépoli, dégradés bleu-vert, sombre automatique). Un ami a testé le MVP et a fait des retours, que Pierre a transmis : il ne savait pas où toucher, il voulait voir l'historique, les entrées et pas seulement les dépenses, ses propres catégories, une photo de profil, plusieurs objectifs, une date pour rendre une dette, et les rooms.

**Fait** (dans la PR #17, dossier `mvp/` uniquement)

- **Design A « Aurore »** : fond aurore qui bouge doucement, cartes et boutons en verre (`backdrop-filter`), dégradé `#2563eb → #0ea5e9 → #10b981`, barre du bas flottante, **mode sombre selon le réglage du téléphone** (`prefers-color-scheme`), pavé numérique intégré dans la saisie (le clavier du téléphone ne s'ouvre plus).
- **Visite guidée** après les premiers pas (8 bulles qui éclairent le vrai bouton : total, lieux, +, Transactions, Dettes, Échéances, rooms). Elle s'affiche aussi une fois pour les testeurs déjà inscrits. « Revoir la visite guidée » dans Réglages.
- **Onglet Transactions** à la place de Dépenses : Tout / Dépenses / Entrées, période (ce mois, mois dernier, 7 jours, dates libres), total entrées / dépenses / reste, répartition par catégorie, liste jour par jour. Carte « Dernières transactions » (5) sur l'Accueil.
- **Catégories perso** : « + Nouvelle » dans la saisie ; elles restent dans la liste, et se retirent dans Réglages.
- **Photo de profil** (Réglages), réduite à 192 px en JPEG et gardée dans le téléphone ; affichée en haut de l'Accueil.
- **Objectifs multiples** : ajout, modification, suppression, « Je l'ai atteint », « Rendre prioritaire ». **3 objectifs en cours en gratuit** (constante `FREE_GOALS`), avec une mention « Pro, bientôt » à la limite.
- **Date pour une dette** : « À rendre avant le… » quand on emprunte, prête ou ajoute une dette d'avant ; crée une échéance liée à la personne, visible dans Échéances, sur la fiche de la personne et dans la liste des dettes.
- **Rooms (version légère)** : room « Perso » d'office, création d'autres rooms, chaque lieu appartient à une room, sélecteur Tout / Perso / … sur l'Accueil et dans Transactions, déplacement d'un lieu entre rooms. **Perso + 2 rooms en gratuit** (`FREE_ROOMS = 3`). Pas de Floors ni de prêts entre rooms.
- Données : migration automatique au chargement (l'ancien objectif devient le premier de la liste, les lieux passent dans Perso). Rien n'est perdu pour les testeurs.
- Testé avec Playwright à 360, 400 et 1280 px, en clair et en sombre : premiers pas, visite guidée complète, 5 opérations au pavé numérique dont une catégorie perso et un emprunt avec date, Transactions (3 filtres, dates libres), Dettes, Échéances, 3 objectifs et limite, création d'une room et d'un lieu dedans, photo de profil, rechargement. Totaux justes (571 500 F, puis 631 500 F avec la room), aucune erreur console. Ancien format de données rechargé sans erreur.

**Décisions** : mot « Entrées » en face de « Dépenses » ; limites gratuites 3 objectifs et 3 rooms (proposées par Claude, à confirmer par Pierre).

**Non vérifié** : vrai iPhone et Android (effet verre sur téléphones modestes à surveiller), adresse publique depuis un autre réseau.

**Reste à faire** : avis de Pierre sur les limites et le design en vrai ; page Pro (attend le numéro WhatsApp de Pierre) ; comptes avant de monétiser.

---

## 2026-12-01 — Claude (version MVP pour les tests entre proches)

**Contexte** : fil « Rendre FinApp rentable ». Après l'étude de monétisation (Claude Doc) et la maquette du MVP, Pierre a demandé une version MVP **indépendante de l'app actuelle**, à envoyer à des amis et à la famille pour la tester.

**Promesse retenue avec Pierre** : « Je sais où est mon argent, où il part, qui me doit et à qui je dois. J'ai un objectif et un plan pour y arriver. » Pierre tient aux échéances dans le MVP. Mis de côté : rooms d'activité, Floors, prêts entre rooms, prévisionnel, budgets.

**Fait** (PR « Version MVP de test »)

- Nouvelle app dans `mvp/` (Vite + React 19 + TypeScript), sans lien avec le code Next.js ni avec Supabase.
- **Données sur le téléphone uniquement** (`localStorage`, clé `finapp-mvp-v1`) : aucun compte, aucun serveur, aucune migration. Sauvegarde et restauration en fichier JSON dans Réglages. Choix fait pour pouvoir lancer le test tout de suite sans toucher à la prod.
- Écrans : premiers pas (prénom, lieux et soldes vérifiés ou estimés, objectif), Accueil (argent total, après les échéances du mois, lieux, dépenses du mois, dettes, prochaine échéance, objectif, leçon à lire), saisie rapide (montant, « C'est… » en 6 choix, catégorie, personne, lieu, date, note), Dépenses par mois et par catégorie, Dettes (je dois / on me doit, dettes d'avant FinApp, classées de la plus petite à la plus grande), Échéances (à payer / à recevoir, chaque mois ou une fois, liées à une dette, « C'est payé » crée l'opération), Objectif (sortir de mes dettes, mettre de côté, y voir clair, avec plan par semaine et date de fin), 5 leçons, vérification d'un solde avec remise à niveau.
- Racine du dépôt : `mvp/` exclu de `tsconfig.json` et d'ESLint pour que `pnpm check` et `pnpm build` de l'app principale restent inchangés.
- Mise en ligne : projet Vercel séparé `finapp-mvp` (équipe ascendia-hub), déployé depuis la branche de la PR, adresse publique https://finapp-test.vercel.app. Protection Vercel limitée aux aperçus pour que la production soit ouverte aux testeurs.
- Testé avec Playwright à 400 px et 1280 px : premiers pas, deux dettes d'avant, 5 opérations, une échéance, vérification d'un solde, rechargement de la page (données conservées), aucune erreur console. Soldes recalculés justes.

**Non vérifié** : vrai iPhone et Android, ajout à l'écran d'accueil, ouverture de l'adresse publique depuis un autre réseau (le réseau de la session bloque les domaines vercel.app).

**Reste à faire** : recueillir les retours des testeurs ; décider ensuite si le MVP remplace l'app actuelle, et s'il faut des comptes (Supabase) pour garder les données entre appareils ; rappels par notification.

---

## 2026-11-30 — Claude (objectifs qui mesurent vraiment)

**Constat** (vérifié dans le code, à la demande de Pierre) : seul « Sortir de mes dettes » mesurait juste. Chaque objectif était lié d’office à la room Perso, donc « Épargner pour un projet », « Épargne de sécurité », « Autre chose » et « Développer mon activité » prenaient tout l’argent libre de Perso comme progression (300 000 F libres pour une voiture à 700 000 F = 43 %, même sans rien mettre de côté), et deux objectifs comptaient le même argent. « Y voir clair » ne mesurait rien. Plan validé par Pierre le 30 novembre.

**Fait** (PR « Objectifs qui mesurent vraiment »)

- Migration `20261130170000_objectifs_lieu.sql` : `objectives.place_id` (clé composite avec `user_id`, `on delete set null`), contrainte « un lieu ou une room, pas les deux », et retrait du lien automatique vers Perso (sauf pour l’objectif dettes, qui ne s’en sert pas). Testée sur PostgreSQL 16 local : lien vers un lieu, refus d’un lieu d’un autre compte, refus lieu + room, lieu supprimé → lien vidé.
- **Projet, sécurité, autre** : « Où tu ranges l’argent de cet objectif ? » (un lieu ou une room autre que Perso, facultatif). La progression suit le solde du lieu ou le libre de la room. Sans choix : pas de pourcentage, seulement le montant, l’effort par mois et une invitation à choisir.
- **Développer mon activité** : on choisit la room de l’activité (aux premiers pas, celle qu’on vient de créer) ; la carte suit son résultat du mois (entrées − sorties) face au résultat visé chaque mois.
- **Y voir clair** : score de clarté = moyenne de la fiabilité des soldes, de « rien à ranger » (−20 par opération à clarifier ou compléter) et des jours notés ce mois (au moins un jour sur deux), avec la piste la plus utile (« Encore 4 opérations à ranger »).
- **Mes objectifs** : chaque objectif affiche sa phrase et sa barre ; à 100 %, bouton « Je l’ai atteint 🎉 » (sauf clarté). Calculs dans `src/lib/objectives.ts` (`objectivePlan`, `planSentence`, `clarityScore`).
- Testé en démo à 400 px sans erreur console : moto sans lieu (montant + effort), liée à Banque (626 000 sur 650 000), sécurité sur Orange Money, activité Agence (+320 000 sur 500 000), clarté 71 %.

**À faire par Pierre** : appliquer la migration en prod (SQL Editor) **avant** de fusionner, sinon enregistrer un objectif échoue. Copie dans les fichiers du projet : `migrations/20261130170000_objectifs_lieu.sql`.

**Non vérifié** : vrai compte Supabase, iPhone.

---

## 2026-11-30 — Claude (objectif prioritaire → Mes objectifs)

**Retour de Pierre** : toucher « Objectif prioritaire » sur l’Accueil ouvrait « Dettes et créances » quand l’objectif est « Sortir de mes dettes », ce qui laissait croire que l’objectif n’était pas configurable.

**Fait** : la carte ouvre toujours « Mes objectifs » (nom, montant, date, ordre des objectifs ; l’objectif dettes y garde sa progression et son bouton vers le détail des dettes). Les dettes ont leur propre carte sur l’Accueil depuis la PR #14. Testé en démo à 400 px.

---

## 2026-11-30 — Claude (simplifier dettes, échéances et créances)

**Constat de Pierre** : il avait arrêté d’utiliser FinApp, trop complexe pour les dettes et crédits ; il rangeait ses créances dans les échéances et se perdait au moment de l’entrée d’argent. Les lieux, eux, sont réussis. Consigne : simplifier pour le grand public sans changer la structure de l’app. Plan validé par Pierre le 30 novembre avant le code.

**Fait** (PR « Simplifier dettes, échéances et créances », pas de migration)

- **« C’est… » dans la saisie rapide** (`src/components/DebtNature.tsx`) : sous le montant, en Sortie « Une dépense · Je rembourse · Je prête », en Entrée « Une entrée · J’emprunte · On me rembourse ». Un remboursement choisit la dette (ou créance) en cours, avec son reste, ou « Quelqu’un d’autre » (dette créée déjà soldée pour garder la trace). Emprunter ou prêter demande « À qui ? » et crée la dette ou la créance avec l’argent sur le lieu. Ce sont des mouvements de genre `debt` : hors dépenses et revenus du mois. Un remboursement qui ne laisse rien solde la dette. Le lieu est obligatoire pour ces choix.
- **Même choix dans « Compléter »** : une sortie ou entrée déjà notée peut devenir un remboursement ou un prêt (même identifiant, même date), et une opération de dette se rouvre maintenant dans ce formulaire (avant : lecture seule). Modifier le montant d’un emprunt fait suivre le montant de la dette s’il était identique. Calculs dans `src/lib/debts.ts` (`actionOf`, `newDebtRow`, `leftAfter`, `datedDebts`).
- **Accueil** : carte « Dettes et créances » toujours visible, « Je dois » / « On me doit » avec progression ; chaque moitié ouvre le bon onglet. Elle remplace la carte « Tes dettes ».
- **Échéances** : phrase d’explication en haut (les dates à ne pas rater ; les dettes sont dans Dettes et créances), la carte Dettes y est retirée. Les dettes et créances en cours avec une date apparaissent d’office dans la liste et dans les totaux du mois (sauf si une échéance les suit déjà). Dans « Nouvelle échéance », un encadré renvoie vers « Noter une créance » (À recevoir) ou « Noter une dette » (À payer). L’écran Dettes s’appelle « Dettes et créances ».
- **Lieu remis à jour après une pause** : vérifié, rien n’obligeait à justifier (« Plus tard »), mais l’écart restait en « à clarifier ». Après une vérification avec écart, et en haut de « Ranger un écart » : bouton **« Je repars de ce solde »** qui enregistre une ligne « Remise à niveau » (non identifiée, donc hors entrées et sorties du mois) dans la room qui a le plus d’argent sur ce lieu (`restartFrom` dans `src/lib/gap.ts`). Après un solde estimé, c’est une correction du solde de départ comme avant.
- Testé en démo (Chromium, 400 px et 1 280 px, aucune erreur console) : remboursement de 20 000 à Moussa (reste 150 000 → 130 000), emprunt de 100 000 à Awa (dette créée, « Je dois » 290 000), sortie de 12 000 transformée en prêt à Koffi puis rouverte, créance datée visible dans Échéances, Orange Money vérifié à 50 000 → « Je repars de ce solde » → lieu juste, plus rien à clarifier.

**Décisions de Pierre**

- Le bouton s’appelle « Je repars de ce solde », la ligne enregistrée « Remise à niveau ».
- Dettes et créances ont leur carte sur l’Accueil, plus dans l’onglet Échéances.

**Non vérifié**

- Avec un vrai compte Supabase (création de dette puis mouvement : deux écritures, pas une seule transaction ; si la seconde échoue, la dette existe sans l’argent et il suffit de noter l’opération) et sur iPhone.

---

## 2026-11-17 — Claude (corriger un solde mal saisi)

**Question de Pierre** : « pour Espèces, j'avais noté 10 000 F, et en fait c'est 5 000 F ou 15 000 F, mais l'écart n'est pas dû à une transaction ». Avant, l'app ne proposait que de ranger cet écart en dépense ou entrée non identifiée, ce qui faussait les chiffres du mois.

**Décision de Pierre** (17 novembre) : faire les deux corrections proposées. PR posée sur la PR #12 (« Erreur de saisie avant »), à fusionner après elle.

**Fait**

- `src/lib/corrections.ts` : un mouvement daté une seconde avant un contrôle lui est « attaché » (solde de départ de la création du lieu, de la première vérification, correction d'un solde estimé, ou ce qui a été rangé pour l'écart). Changer l'un change l'autre du même montant, sinon un faux écart apparaît. Aperçu de l'effet avant d'enregistrer (`previewCorrection`).
- Écran « Corriger le solde de départ » (`FixBalance.tsx`) : depuis « Ranger un écart » (« Mon solde de départ était faux », montant proposé = celui qui annule l'écart) et depuis « Modifier le lieu ». Le solde de départ change ; ce n'est ni une dépense ni une entrée. Si le lieu n'a pas été revérifié, son solde suit (10 000 → 5 000) ; sinon l'écart disparaît.
- Écran « Corriger ce contrôle » : depuis « Ranger un écart » (« J'ai mal tapé le solde vérifié »), l'écran du premier solde et la fin de « Vérifier un solde ». Changer le montant ou supprimer le contrôle (impossible s'il est le seul solde connu du lieu). Ce qui avait été rangé pour l'ancien écart est retiré et listé avant.
- Modifier un « Solde de départ » depuis la liste des opérations (ajouté par la PR #12) fait aussi suivre son contrôle attaché.
- `useFinApp.applyCorrection` : mouvements puis contrôles. Pas de migration (tables et droits existants).
- Testé en démo (Chromium, 400 px et 1 280 px, aucune erreur console) : lieu créé à 10 000 puis corrigé à 5 000 → solde 5 000 sans écart ; Carte prépayée vérifiée à 9 000 → « Mon solde de départ était faux » propose 4 000 → « Rien à ranger » ; Espèces vérifiée à 5 000 par erreur → corrigé à 12 500 → vérifié, sans écart ; contrôle à 4 000 supprimé → lieu juste.

**Non vérifié**

- Avec un vrai compte Supabase (les écritures passent par `save_movements` et des mises à jour de `balance_checks`, déjà autorisées par la RLS). Les deux écritures ne sont pas dans une seule transaction : si la seconde échoue, un écart apparaît et il suffit de recommencer.
- Sur iPhone.

---

## 2026-11-17 — Claude (corrections après le test du 17 novembre)

**Demandes de Pierre** (plan validé avant le code) : voir et corriger toutes les opérations depuis la Home, voir facilement les prêts entre rooms avec leur motif, afficher la dette dans le solde d'une room qui a emprunté, bouton Retour de « Modifier le lieu », et une option « erreur de saisie » pour les écarts.

**Fait** (PR « Corrections après le test du 17 novembre »)

- **Retour qui renvoyait à l'accueil** : le bouton Retour de `ScreenHeader`, placé dans un `<form>`, envoyait le formulaire (enregistrement + double retour). Tous les boutons de `src/components` ont maintenant un `type` explicite (`button`, ou `submit` pour les boutons d'enregistrement).
- **Toutes les opérations** : section « Dernières opérations » sur la Home (5 lignes) et lien « Tout voir » sur la Home et dans chaque room vers un nouvel écran `Operations.tsx`, avec recherche (note, catégorie, montant), filtres type / room / lieu / mois et total des entrées et sorties de la sélection. Calculs dans `src/lib/history.ts`.
- **Modifier une opération** : l'écran Compléter servait déjà pour les entrées et sorties. Les transferts, prêts, remboursements, rémunérations entre rooms et soldes de départ se modifient aussi maintenant (montant, sens, note, date) au lieu de seulement se supprimer. Un prêt créé avec une dépense se corrige depuis cette dépense.
- **Prêts entre rooms** : carte sur la Home (prêts en cours avec « Rembourser », puis les 5 derniers prêts et remboursements) et nouvel écran `RoomLoans.tsx` (tout l'historique). « Rembourser » ouvre le transfert entre rooms déjà rempli. Champ « Motif du prêt » dans le transfert entre rooms (enregistré dans la note du mouvement, pas de changement de schéma).
- **Solde d'une room qui a emprunté** : grand chiffre = libre − ce qu'elle doit (« Solde, prêts déduits »), avec dessous « X sur tes lieux · doit Y à Perso ». La room qui a prêté garde son libre et voit « On lui doit » à part (choix de Pierre). Même logique sur les tuiles de la Home, le floor (seuls les prêts à des rooms hors du floor sont déduits) et la carte Perso. Calculs dans `src/lib/roomLoans.ts`.
- **Écarts** : dans « Ranger un écart », section « Ou une erreur de saisie ? » qui liste les opérations du lieu datées avant le contrôle (d'abord la période du contrôle, puis les montants les plus proches de l'écart). Corriger ou supprimer l'opération recalcule l'écart.
- Testé dans la démo à 400 px (Playwright) : Retour depuis « Modifier le lieu » revient à Lieux ; recherche dans les opérations ; modification d'un prêt (15 000 → 20 000, motif) puis remboursement partiel de 5 000 → reste 15 000 ; room emprunteuse à 50 000 F net avec la ligne de dette ; écart Wave → l'option liste le transfert de 15 000 en premier et ouvre sa modification.

**Non vérifié**

- Sur un vrai compte (Supabase) et sur iPhone. Pas de migration dans cette PR.

**Reste à faire**

- Un autre fil prépare « Mon solde de départ était faux » et la correction d'un contrôle mal tapé dans les écarts, à partir de cette branche.

---

## 2026-11-16 — Claude (déconnexion dans Safari, icône maison)

**Constat**

- Pierre : dans l'app d'écran d'accueil, la session tient. Dans Safari sur iPhone, chaque actualisation ramène à l'écran de connexion. L'icône de l'écran d'accueil montre un « F » au lieu de la maison.
- Journaux Supabase : trois connexions par mot de passe depuis l'iPhone en trois minutes (14:50, 14:51, 14:53), sans aucun appel de renouvellement ni erreur entre elles. La session disparaît donc dans le navigateur lui-même, sans passer par le réseau.
- Deux causes possibles, non départagées faute d'iPhone pour tester : (1) Safari ne retrouve plus la session dans le localStorage ; (2) l'onglet Safari a gardé dans son adresse l'erreur d'un lien d'e-mail expiré (`#error=…&error_description=…`) : supabase-js efface alors la session à chaque chargement (`_initialize` → `_removeSession`), et Next.js remet ce fragment dans l'adresse au démarrage.
- Les icônes servies en prod sont bien la maison (vérifié) : le « F » est la lettre que l'iPhone dessine quand il n'a pas pu récupérer l'icône au moment de l'ajout.

**Fait** (PR « Garder la session dans Safari et l'icône maison »)

- `src/lib/authStorage.ts` : la session Supabase est écrite dans le localStorage **et** dans des cookies du site (découpés en morceaux de 3,5 Ko, 400 jours, `SameSite=Lax`, `Secure`). À la lecture, si le localStorage est vide, la copie des cookies est reprise.
- Adresse avec une erreur de lien : Supabase ne lit pas l'adresse pour ce chargement (`detectSessionInUrl` désactivé), le hook retire l'erreur de l'adresse et affiche « Ce lien ne marche plus ».
- Déconnexion hors ligne : si l'appel réseau échoue, la session de l'appareil (localStorage et cookies) est quand même effacée.
- Icônes : `/apple-touch-icon.png`, `/apple-touch-icon-precomposed.png` et `/favicon.ico` à la racine, et `?v=2` sur les icônes déclarées pour que l'iPhone ne reprenne pas une ancienne copie.
- Testé : adaptateur (découpage, reprise depuis les cookies, effacement), et dans Chromium avec un faux serveur Supabase : session présente seulement en cookie + adresse avec une erreur → l'app reste connectée, l'adresse est nettoyée ; déconnexion hors ligne puis actualisation → écran de connexion. Démo à 400 px sans erreur.

**Non vérifié**

- Sur un vrai iPhone dans Safari. À tester par Pierre : se connecter dans Safari, actualiser deux fois.

**Reste à faire**

- Pierre : supprimer l'icône FinApp de l'écran d'accueil, puis la rajouter depuis Safari sur `finapp.ascendiahub.com` une fois la page complètement chargée.
- Si Safari déconnecte encore : vérifier si c'est une navigation privée, et le réglage « Bloquer tous les cookies ».

## 2026-11-16 — Claude (check-in front-end du lot 1)

**Fait**

- Comparaison écran par écran entre la maquette validée (direction A, `docs/LOT1_FONDATIONS.md`) et la prod après la PR #8, à partir du code et de deux captures iPhone de Pierre : `docs/CHECKIN_FRONT_LOT1.md`.
- Home : ordre des blocs inversé (objectif avant À venir), À venir en bloc de texte sans pastille de date ni lieu, objectif sans progression ni plan, tuile « Nouvelle room » trop grande, floor sans son libre.
- Room : bandeau surchargé (toutes les pastilles de lieux), « Fin de mois », dettes et budgets absents (lots 3 et 4).
- Bugs trouvés : les entrées et sorties du mois comptent les écarts rangés ; un écart après un solde estimé devient une « entrée non identifiée » ; doublon d'écart rangé (double toucher probable).

**Reste à faire**

- Corrections faites dans la même PR après l'accord de Pierre (détail au §5 du check-in) : entrées et sorties du mois sans le non identifié, écart après un solde estimé rangé en correction du solde de départ, verrou contre les doubles enregistrements, bandeau de room à 3 lieux, Home réorganisée comme la maquette (À venir, objectif vert foncé avec plan, libre du floor, « + » pour une nouvelle room).
- Pierre doit supprimer à la main le doublon « Entrée non identifiée +29 180 · Wave ».
- « Paiement Wifi » est bien une entrée attendue (confirmé par Pierre) ; la Home marque désormais « à recevoir » et le montant en vert.
- Règle validée par Pierre le 16 novembre : un écart à la première vérification après un solde estimé corrige le solde de départ.
- Après la fusion de la PR #10 avant la #9 : conflit réglé, l'objectif « Sortir de mes dettes » garde la carte vert foncé et prend la progression réelle des dettes (`objectivePlan` accepte un avancement mesuré).
- À tester sur iPhone avec son compte.

---

## 2026-11-16 — Claude (module Dettes)

Choix de Pierre : les dettes avant les rappels par notification. Commits ajoutés à la [PR #10](https://github.com/Piter00/Finapp/pull/10) (une seule branche autorisée pour la session).

**Fait**

- Écran « Dettes » (depuis l'objectif « Sortir de mes dettes », la Home et l'onglet Échéances) avec deux onglets : « Je dois » et « On me doit ». Total restant, part déjà remboursée, liste rangée par priorité (flèches), date à rendre, prochaine échéance liée.
- Ajout et modification : à qui, pour quoi, montant (exact ou environ), date, room, note. Une dette ancienne se déclare sans toucher aux lieux ; pour un nouvel emprunt (ou un prêt qu'on vient de faire), une case enregistre aussi l'argent arrivé (ou parti) sur un lieu.
- « Je rembourse » / « On m'a remboursé » : montant, lieu, room. L'opération (genre `debt`) baisse le solde du lieu et de la room, et le reste de la dette. La dette est soldée automatiquement quand il ne reste rien ; « Marquer comme soldée » et « Remettre en cours » à la main. Historique des remboursements sur l'écran de modification.
- Échéances : une échéance peut être liée à une dette (« Rembourse une dette ») ; « C'est payé » rembourse alors la dette.
- L'objectif « Sortir de mes dettes » affiche la vraie progression (reste et pourcentage remboursé) sur la Home et dans « Mes objectifs ».
- Prêts entre rooms (room_loan / room_repayment) affichés à part, en lecture seule : ils ne comptent pas dans le total.
- Migration `20261117090000_dettes.sql` : table `debts` (RLS), `movements.debt_id`, `schedules.debt_id`, genre de mouvement `debt`, `save_movements` accepte `debt_id`. Testée sur PostgreSQL 16 local (RLS, isolation entre deux comptes, lien refusé vers la dette d'un autre, suppression d'une dette qui garde ses remboursements).
- Testé en démo à 400 px : remboursement partiel, réordonnancement, nouvel emprunt avec argent reçu, dette soldée, paiement d'une échéance liée, objectif dettes sur la Home.

**Décisions**

- Le reste d'une dette = montant de départ moins les remboursements liés. L'argent reçu au moment d'un emprunt ne change pas le reste.
- Une créance n'est jamais comptée comme argent disponible.

**Non vérifié**

- Migration appliquée en production le 16/11 (accord de Pierre, SQL Editor) et vérifiée (RLS, 4 politiques, colonnes `debt_id`, genre `debt`, `save_movements`, données existantes intactes). Parcours pas encore testé avec le vrai compte de Pierre.

**Reste à faire**

- Fusionner la PR #10, puis tester avec le vrai compte.
- Rappels d'échéances par notification (Web Push).
- Plus tard : messages WhatsApp de rappel, dettes avec une personne de la liste `people`.

## 2026-11-16 — Claude (échéances par room)

**Fait**

- Retour de Pierre : ses échéances d'AscendiaHub « apparaissent toutes dans Perso ». En base, elles sont bien rangées dans la bonne room (vérifié). Mais l'écran Échéances les mélangeait toutes, et la room AscendiaHub ne les montrait pas.
- Chaque room a maintenant une carte « Échéances » (les prochaines, le total à payer d'ici la fin du mois, un + qui pré-remplit la room). L'écran Échéances a un filtre par room, et son total suit ce filtre.
- Testé en démo à 400 px.

**Reste à faire**

- Module Dettes (lot 3) : Pierre demande où détailler ses dettes, l'objectif « Sortir de mes dettes » étant global. Ordre à décider avec lui : dettes ou rappels par notification d'abord.

## 2026-11-16 — Claude (retours du test mobile : lieux, objectifs, échéances, photo)

Une seule branche et une seule PR pour les six retours ([PR #8](https://github.com/Piter00/Finapp/pull/8)), avec un commit par sujet (contrainte de la session : une seule branche autorisée).

**Fait**

- Lieux : import d'un logo, écran « Modifier le lieu », archivage (sort des listes et du total, historique gardé ; refusé tant que le solde n'est pas à 0, avec raccourcis Transférer et Vérifier le solde), réactivation, suppression complète avec confirmation (ses opérations sont effacées, y compris les transferts).
- Photo de profil (écran Profil, affichée en haut de la Home).
- Objectifs : étape « Quel est ton objectif ? » au début des premiers pas (passable), carte sur la Home (ou invitation à choisir), écran « Mes objectifs » avec plusieurs objectifs classés par priorité (le premier est l'objectif principal), ajout, modification, atteint, suppression.
- Échéances : l'onglet devient réel. Ajout à la main (à payer ou à recevoir, montant exact ou environ, une fois / chaque jour / semaine / mois / année, date de fin, catégorie, room, lieu), total à payer et à recevoir d'ici la fin du mois, « Je l'ai payé » qui crée l'opération (montant et lieu modifiables) et passe à la prochaine date, « Pas cette fois ». Bloc « À venir cette semaine » sur la Home.
- Bug trouvé en testant : le champ de montant avait `pattern="[0-9]*"` alors qu'il affiche « 15 000 » ; dans un formulaire, tout montant à partir de 1 000 bloquait l'envoi (dont « Nouveau lieu »). Corrigé.
- Migration `20261116120000_retours_test_mobile.sql`, testée sur PostgreSQL 16 local (RLS, isolation entre deux comptes, `delete_place`).
- Tests : démo à 400 px et sur ordinateur (Playwright), premiers pas d'un compte simulé (vérifié que l'objectif est bien envoyé). **Pas testé avec un vrai compte ni sur iPhone.**

**Décisions** (Pierre, 16 novembre 2026)

- Un lieu fermé (compte clôturé, carte expirée) peut être archivé ou supprimé complètement.
- Plusieurs objectifs à la fois, classés par priorité.
- Rappels d'échéances : par notification sur le téléphone (app installée sur l'écran d'accueil, recommandée à tous les testeurs), dans le chantier suivant.

**Reste à faire**

- Pierre : fusionner la PR #8 (migration appliquée en production le 16 novembre via le SQL Editor, vérifiée : RLS et 4 règles par table, aucun accès anonyme, aucune nouvelle alerte de sécurité Supabase), puis réinstaller l'icône sur l'écran d'accueil et tester avec son vrai compte.
- Rappels par notification (service worker, Web Push, envoi programmé).
- Réserves et progression des objectifs (lot 5), alerte de solde sur les échéances.

## 2026-11-16 — Claude (correctif : déconnexion à l'actualisation sur mobile)

**Fait**

- Pierre est déconnecté à chaque actualisation sur iPhone (Safari 26). Journaux Supabase : chaque visite sur iPhone crée une nouvelle session qui n'est jamais renouvelée, alors que la session sur Mac (Chrome) se renouvelle normalement. Cause exacte **non confirmée** : soit la session n'est pas retrouvée dans le navigateur, soit l'appel réseau `getUser()` du démarrage échouait et l'app concluait à une déconnexion.
- Démarrage réécrit : la session est lue dans le navigateur (événement `INITIAL_SESSION`), sans appel réseau préalable. Si une session est enregistrée mais que son renouvellement échoue (réseau coupé), écran « Pas de connexion » avec « Réessayer » au lieu de l'écran de connexion (au plus 8 s d'attente). Le compte n'est plus rechargé à chaque `SIGNED_IN` répété.
- Accès au localStorage protégé (`src/lib/storage.ts`) ; si le navigateur bloque l'enregistrement, l'écran de connexion le dit.
- Pierre ouvre FinApp depuis une icône sur l'écran d'accueil de l'iPhone (il recommandera la même chose aux testeurs). Le site n'avait ni manifeste ni icône : ajout de `src/app/manifest.ts` (app plein écran, `start_url` et `scope` à `/`), des icônes dans `public/icons/` et des balises Apple. C'est aussi un prérequis des notifications sur iPhone.
- Testé dans Chromium (400 px) avec une session simulée : session valide, session expirée renouvelée, réseau coupé, démo après actualisation. **Pas testé sur un vrai iPhone.**

**Reste à faire**

- Pierre : après fusion, supprimer l'ancienne icône de l'écran d'accueil, la rajouter depuis Safari (Partager, Sur l'écran d'accueil), puis tester : connexion, actualisation, fermer et rouvrir.

## 2026-11-07 — Claude (correctif : chargement d'un vrai compte)

**Fait**

- Premier vrai compte de Pierre (sur téléphone) : « Chargement impossible : column profiles.id does not exist ». La lecture paginée triait toutes les tables par `id`, que la table V1 `profiles` n'a pas (sa clé est `user_id`). Reproduit sur l'API de production, corrigé et vérifié sur la même requête.
- Un compte connecté n'affiche plus jamais les données de la démo restées dans le navigateur (elles s'affichaient derrière l'erreur). Pendant le chargement, écran d'attente ; en cas d'échec, message avec « Réessayer » et « Me déconnecter » au lieu de l'écran de connexion.
- Domaine `finapp.ascendiahub.com` branché sur Vercel (CNAME chez Hostinger) ; Supabase Auth pointe dessus.

**Reste à faire**

- Pierre : se connecter avec son mot de passe après déploiement. Le lien de confirmation « expiré » vient probablement d'un lien déjà utilisé ou d'un e-mail plus ancien : le compte était bien connecté au moment de l'erreur. Pas vérifié dans les journaux Auth.
- Tester le reste du parcours (premiers pas, opérations, images, deux comptes isolés).

## 2026-11-07 — Claude (migration du lot 1 en production)

**Fait**

- PR #5 fusionnée et déployée par Vercel. Migration `lot1_fondations` appliquée sur Supabase avec l'accord de Pierre (version `20261107201018`). Vérifié : 8 nouvelles tables avec RLS, 56 règles RLS dans `public`, fonction `save_movements` non appelable sans connexion, bucket `images` privé avec ses 4 règles, tables V1 en lecture seule, aucune alerte de l'analyse de sécurité Supabase. La base n'avait aucun compte : rien à reprendre de la V1.

**Décisions**

- Les confirmations demandées par le connecteur Supabase s'affichent seulement quand la session est ouverte dans l'app Claude sur ordinateur, pas dans la vue du fil de projet. Prévenir Pierre avant chaque écriture en production.

**Reste à faire**

- Pierre : régler dans Supabase Auth l'URL du site et les URL de retour sur https://finapp-hazel-one.vercel.app.
- Tester le parcours avec un vrai compte (inscription, e-mail, premiers pas, images, deux comptes isolés) et sur un vrai Android : **pas encore vérifié**.

## 2026-11-07 — Claude (lot 1 : fondations)

**Fait**

- Migration `supabase/migrations/20261107200000_lot1_fondations.sql` : floors, rooms, lieux, soldes de référence, règles de frais, personnes, mouvements et écritures, fonction atomique `save_movements`, bucket privé `images`, RLS partout, reprise des données V1 (lieux = anciens comptes, solde identique à la V1). Testée sur un PostgreSQL 16 local, **pas appliquée en production**.
- Nouvelle app en direction A : premiers pas, Home, lieux, vérifier un solde, ranger un écart (avec « J'ai retrouvé autre chose »), à clarifier, saisie rapide, compléter (prêt, rémunération, plus tard), transferts avec frais en % ou en F retenus par trajet, déplacements entre rooms, rooms, floors, nouvelle room avec image, mode démo. Inscription corrigée (lien de retour, mot de passe oublié, erreurs en français), tutoiement partout. [PR #5](https://github.com/Piter00/Finapp/pull/5).

**Décisions** (à valider par Pierre, détail dans `docs/LOT1_FONDATIONS.md` §4)

- Genre de mouvement « solde de départ » ; calculs dans le navigateur plutôt qu'en vues SQL ; room reprise de la V1 nommée « Perso » ; tables V1 en lecture seule, budgets et objectifs masqués jusqu'à leur lot.

**Reste à faire**

- Relecture de la PR par Pierre, puis, avec son accord : appliquer la migration sur Supabase, régler les URL de retour de Supabase Auth sur le domaine Vercel, déployer, et tester le parcours avec un vrai compte (inscription, e-mail, premiers pas, images, deux comptes isolés) et sur un vrai Android.

## 2026-11-07 — Claude (directions visuelles)

**Fait**

- Deux directions visuelles cliquables pour téléphone (Home, room Agence, saisie rapide) : « A · La maison » et « B · Plein soleil ». Résumé et lien dans `docs/design/DIRECTIONS_VISUELLES.md`.
- Défauts de la V1 traités dans les maquettes : montants sans espaces (cause probable : U+202F produit par `Intl` fr-FR), courbe « trajectoire » remplacée par « Fin de mois » (prévu face à réel), conseil remonté en haut.
- Une fois la direction A choisie : maquettes cliquables de tous les écrans du lot 1 (premiers pas, Home, room, floor, nouvelle room, saisie rapide, compléter, à clarifier, transfert et versement, lieux, vérifier un solde) et proposition de structure des données dans `docs/LOT1_FONDATIONS.md` (mouvements + écritures, soldes de référence, reprise V1).
- Ajout, à la demande de Pierre, du cas des sorties oubliées : écran « Ranger un écart » (suggestions d'habitudes et de frais, puis « dépense non identifiée » suivie dans les rapports), section 1.9.
- Frais de transfert oubliés : question « Il y a eu des frais ? » à chaque transfert (en % ou en F, calculés par l'app, retenus si on coche la case), saisie du total débité, conseils sur les frais dans les analyses (section 1.7, table `place_fee_rules`).

**Décisions**

- Pierre choisit la direction A « La maison » (7 novembre 2026).
- Pierre valide `docs/LOT1_FONDATIONS.md` et ses six points (7 novembre 2026). Il précise qu'on peut se souvenir d'une sortie absente des suggestions : « J'ai retrouvé autre chose » ajouté.

**Reste à faire**

- Tester le rendu sur un vrai Android avant de figer.
- Pierre fusionne la PR #4.
- Ensuite : migration SQL et code du lot 1, dans une nouvelle branche.

## 2026-11-07 — Claude (modèle produit validé)

**Fait**

- Ajouts au modèle à la demande de Pierre : groupes de rooms (Floor), entrées et dépenses fixes avec prévisionnel du mois, rapports hebdomadaire et mensuel, premier module de leçons sur les notions de l'app, images pour rooms et lieux, cas pratique carte prépayée et pubs. [PR #3](https://github.com/Piter00/Finapp/pull/3).
- `AGENTS.md` (tutoiement partout, lire le modèle) et `docs/CONTEXTE.md` (nouveau cap) mis à jour.

**Décisions**

- Pierre valide `docs/MODELE_PRODUIT.md` le 7 novembre 2026.

**Reste à faire**

- Fusion de la PR #3 dans la branche de la PR #2, puis de la PR #2 dans `main`.
- Prochaine étape : spécifier les écrans et le schéma de données du lot 1 (fondations), puis prototyper.

## 2026-11-06 — Claude (modèle produit)

**Fait**

- Réponses de Pierre aux questions de suivi ajoutées à `docs/DECISIONS_PRODUIT.md` : dette interne = vraie dette, un tableau de bord par activité, motifs d'achat et budgets conservés (notables après la saisie), rappels 8 h / 13 h / 20 h, test seul d'abord, XOF au départ.
- Premier brouillon de `docs/MODELE_PRODUIT.md` : notions (espaces, lieux, opérations, dettes, échéances, réserves), règles de calcul, écrans, assistant, ordre de construction. [PR #3](https://github.com/Piter00/Finapp/pull/3).

**Reste à faire**

- Relecture du modèle par Pierre. Pas de code avant validation.

**Décisions (suite, même jour)**

- Budgets dans chaque room, patrimoine financier seulement, versement d'activité = dépense de l'activité + revenu perso, l'argent d'une activité lui appartient, noms Room et Home, ordre de remboursement par priorité puis échéance.

## 2026-11-06 — Claude (réponses de Pierre)

**Fait**

- Pierre a répondu au questionnaire sous forme de QCM dans le fil de discussion. Réponses et conséquences consignées dans `docs/DECISIONS_PRODUIT.md` (décidé, déduit, ouvert) : [PR #3](https://github.com/Piter00/Finapp/pull/3).

**Décisions**

- Voir `docs/DECISIONS_PRODUIT.md`. En bref : nouveau cap validé avec l'éducation au cœur, promesse « je sais où est mon argent, je connais mon objectif et j'ai un plan », public mixte et perso dès le départ, tu partout, usage mobile, saisie au montant seul, rappels 3 fois par jour, suivi manuel des wallets, vraies finances pendant la bêta. Pas de construction avant que le modèle produit soit relu.

**Reste à faire**

- Cinq questions de suivi (fin de `docs/DECISIONS_PRODUIT.md`), puis modèle produit détaillé à relire avec Pierre. Mettre à jour `AGENTS.md` (tu partout) et `docs/CONTEXTE.md` une fois le modèle validé.

## 2026-11-06 — Claude (relecture du questionnaire)

**Fait**

- Relecture de `docs/IDEATION_PARTAGEE.md` et `docs/QUESTIONNAIRE_PRODUIT.md` face à `CONTEXTE.md`, `ETAT_DES_LIEUX.md` et au code. Ajout dans le questionnaire de neuf points à clarifier (changement de cap budget → trésorerie, modèle de données à étendre, conflit avec la règle des objectifs, rappels sans notifications, données des proches, usage mobile, tu/vous) et passage à 13 questions : fusion des questions recoupées, ajout de « ce que devient la V1 », « trois fonctions de la bêta », canal des rappels, ordre de travail et ton.

**Décisions**

- Aucune : les points relevés attendent les réponses de Pierre.

**Reste à faire**

- Réponses de Pierre au questionnaire, puis modèle produit et périmètre de bêta rédigés avec Codex.

## 2026-11-06 — Codex

**Fait**

- Synthèse détaillée de l'idéation avec Pierre (`docs/IDEATION_PARTAGEE.md`) et proposition d'un questionnaire de cadrage pour Pierre et Claude (`docs/QUESTIONNAIRE_PRODUIT.md`) : [PR #2](https://github.com/Piter00/Finapp/pull/2). Les décisions, pistes et questions ouvertes sont séparées.
- Vérification : la [PR #1](https://github.com/Piter00/Finapp/pull/1) a été fusionnée le 6 novembre 2026. L'entrée précédente qui la dit « en relecture » est dépassée.

**Décisions**

- Le questionnaire est une proposition à relire avec Claude ; les réponses de Pierre préciseront le périmètre de la bêta. L'agencement des écrans sera jugé sur un prototype utilisé.

**Reste à faire**

- Relecture du questionnaire par Claude et réponses de Pierre ; définition du plan de bêta.

## 2026-11-06 — Claude

**Fait**

- Restructuration complète du code sans changement visible, plus ESLint et Prettier : [PR #1](https://github.com/Piter00/Finapp/pull/1). Rendu identique au pixel sur 18 captures de la démo.
- Ajout de la documentation partagée : `AGENTS.md`, `CLAUDE.md`, `docs/` (contexte, état des lieux, journal, maquette).
- Projet Supabase relancé (il était en pause, donc connexion et inscription impossibles sur le site). Analyse de sécurité Supabase sans alerte.
- Accès de Claude configurés : GitHub, Supabase, Vercel (équipe `ascendia-hub`).

**Décisions**

- Le dépôt GitHub est la source de vérité commune à Pierre, Claude et ChatGPT. Chaque assistant lit `AGENTS.md` et `docs/` avant de travailler et met à jour ce journal à la fin.
- Travail par branche et PR ; Pierre relit et fusionne.

**Reste à faire**

- Relecture et fusion de la PR #1 par Pierre.
- Atelier « affiner l'idée de l'app » avec Pierre, avant tout test du parcours réel.
- Ensuite : test du parcours réel, puis corrections pour la bêta (voir `docs/ETAT_DES_LIEUX.md`).

## 2026-11-04 — Claude

**Fait**

- Audit du dépôt (lecture seule) : stack, fonctionnalités prévues vs faites, qualité du code, problèmes. Résultat repris dans `docs/ETAT_DES_LIEUX.md`.

## 2026-09 — ChatGPT (Codex)

**Fait**

- Création de la V1 : Next.js + Supabase, schéma et RLS, toutes les fonctionnalités de base, mode démo, design responsive.
- Déploiement manuel sur Vercel (https://finapp-hazel-one.vercel.app/), migration appliquée à Supabase.
- Correction du résumé des budgets (seules les catégories budgétées comptent).
