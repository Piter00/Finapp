# FinApp — contexte du projet

Document de référence partagé entre Pierre et les assistants IA. Dernière mise à jour : 7 novembre 2026.

## Le produit

FinApp est une application web de gestion et d'éducation financière personnelle, en français, pensée d'abord pour des personnes qui gèrent leur argent en francs CFA (XOF). Elle doit être simple, rassurante, utile au quotidien et visuellement soignée.

Elle permet de :

- suivre ses revenus et ses dépenses ;
- fixer des budgets mensuels par catégorie ;
- progresser vers des objectifs d'épargne ;
- apprendre les bases de la finance avec des leçons courtes ;
- comprendre **pourquoi** on dépense, en indiquant si un achat répond à un besoin, un plaisir, une habitude, une impulsion, une pression sociale ou une urgence.

Ambition : un espace clair, rassurant et agréable qui aide chacun à prendre de meilleures décisions financières, sans jugement.

**Hors périmètre V1** : connexion bancaire, Mobile Money, paiements, trading, cryptomonnaies.

**Nouveau cap validé le 7 novembre 2026** : FinApp devient une app de clarté financière pour la vie perso et les activités (rooms, lieux d'argent suivis à la main, dettes et créances, échéances, prévisionnel, patrimoine financier, rapports), avec l'éducation financière au cœur. Promesse : « Je sais où est mon argent, je connais mon objectif et j'ai un plan pour y arriver. » La description ci-dessus est celle de la V1 actuelle ; la cible est décrite dans `docs/MODELE_PRODUIT.md`, les décisions dans `docs/DECISIONS_PRODUIT.md`. Mobile Money : suivi manuel des soldes autorisé, pas de connexion automatique.

## Version MVP de test (`mvp/`)

Depuis le 1er décembre 2026, une app séparée et simplifiée vit dans `mvp/` (Vite + React, sans serveur, données dans le navigateur). Elle sert aux tests de Pierre avec ses proches, à l'adresse https://finappmvp.ascendiahub.com (aussi https://finapp-test.vercel.app ; projet Vercel `finapp-mvp`, CNAME `finappmvp` chez Hostinger). Détails : `mvp/README.md` et les entrées du 1er et du 3 décembre dans `docs/JOURNAL.md`. Depuis le 3 décembre, le MVP a son propre design (A « Aurore » : verre dépoli, dégradés bleu-vert, sombre automatique), un onglet Transactions, une visite guidée, des objectifs multiples (3 en gratuit) et des rooms à lieux partagés (Perso + 1 en gratuit) et un onglet Prêts (dettes / créances).

## Design

Maquette de référence de la V1 : [`docs/design/finapp-mockup.png`](design/finapp-mockup.png). Direction visuelle choisie pour la suite (7 novembre 2026) : A « La maison », voir `docs/design/DIRECTIONS_VISUELLES.md` et `docs/LOT1_FONDATIONS.md`. Interface claire, cartes arrondies, accents et dégradés verts et bleus, barre latérale sur ordinateur et barre de navigation en bas sur mobile.

Éléments de la maquette **pas encore dans l'app** : recherche et notifications dans l'en-tête, écran « Rapports », lien « Aide », courbe du solde par mois avec axe chiffré, variations en % sur les cartes de stats, filtres et illustrations dans « Apprendre », navigation par mois dans « Mon budget ». Note : la maquette affiche des euros, l'app utilise les F CFA.

## Infrastructure

| Élément    | Valeur                                                                                                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dépôt      | https://github.com/Piter00/Finapp (branche `main`)                                                                                                                                                                    |
| Production | https://finapp-hazel-one.vercel.app/                                                                                                                                                                                  |
| Vercel     | projet `finapp`, équipe `ascendia-hub`. **Déploiement manuel** (Vercel CLI) : l'intégration GitHub n'est pas installée, un push sur `main` ne déploie rien. Dernier déploiement : septembre 2026.                     |
| Supabase   | projet `Finapp`, référence `odlqsyzsaajljyxebfwc`, région eu-west-1. Offre gratuite : le projet **se met en pause** après une période sans activité (cela s'est produit avant le 6 novembre 2026 ; il a été relancé). |

Variables d'environnement (publiques, côté client) : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Voir `.env.example`.

## Technique

- Next.js 16.3.5 (App Router), React 19.1, TypeScript 5.9 strict, `pnpm`.
- Supabase (`@supabase/supabase-js`) appelé directement depuis le navigateur ; la sécurité repose sur Supabase Auth et les politiques RLS.
- Icônes Lucide ; graphiques faits main (donut en CSS, courbe en SVG).
- ESLint + Prettier ; `pnpm check` et `pnpm build` doivent passer.
- Organisation du code : voir le `README.md`.

## Données

Migrations : `supabase/migrations/20260921180000_finapp_v1.sql` (appliquée en production) et `20261107200000_lot1_fondations.sql` (lot 1, appliquée en production le 7 novembre 2026 avec l'accord de Pierre ; la base n'avait encore aucun compte, la reprise V1 n'a donc rien repris).

Migration `20261116120000_retours_test_mobile.sql` (appliquée en production le 16 novembre 2026 avec l'accord de Pierre, depuis le SQL Editor de Supabase) : colonne `profiles.avatar_path`, tables `objectives` (plusieurs objectifs, `position` 0 = objectif principal) et `schedules` (échéances ponctuelles ou récurrentes, `anchor_day` pour garder « le 31 »), fonction `delete_place` (supprime un lieu et toutes ses opérations en une transaction). RLS sur les deux tables.

Migration `20261117090000_dettes.sql` (appliquée en production le 16 novembre 2026 avec l'accord de Pierre, depuis le SQL Editor de Supabase) : table `debts` (sens `owe` / `owed`, montant de départ, `position` pour la priorité, `settled_at`), colonne `debt_id` sur `movements` et `schedules`, genre de mouvement `debt`, `save_movements` mis à jour. Le reste d'une dette est calculé à partir des mouvements liés.

Lot 1 : `floors`, `rooms`, `places`, `balance_checks`, `place_fee_rules`, `people`, `movements`, `entries`, plus la fonction `save_movements` et le bucket privé `images`. RLS partout (`auth.uid() = user_id`), clés étrangères composites `(id, user_id)`, montants en francs entiers (`bigint`). Les tables V1 (`accounts`, `transactions`, `budgets`, `goals`, `goal_contributions`) sont reprises puis passent en lecture seule ; `profiles` reste utilisée (prénom, premiers pas terminés). Détails et écarts avec la spécification : `docs/LOT1_FONDATIONS.md`, §4.

Règles de calcul (`src/lib/treasury.ts`) : solde d'un lieu = dernier contrôle connu + écritures datées après ; libre d'une room = somme de ses écritures ; écart d'un lieu = solde − somme de ses écritures ; à clarifier = écarts + opérations sans room.

## Fonctionnalités en place (lot 1, PR #5, en relecture)

- Inscription avec lien de retour vers le site, connexion, mot de passe oublié et nouveau mot de passe, erreurs en français, tutoiement.
- Premiers pas : objectif principal, lieux, soldes de départ (vérifié, estimé, inconnu), activité.
- PR #8 : logo, modification, archivage (lieu fermé : historique gardé, solde à 0 d'abord) et suppression complète des lieux ; photo de profil ; objectifs (plusieurs, classés par priorité, atteints) ; échéances ajoutées à la main avec « C'est payé » qui crée l'opération ; manifeste et icônes pour l'app sur l'écran d'accueil.
- Home (libre Perso, total des lieux, fiabilité, à clarifier, maison), rooms, floors, nouvelle room avec image, lieux et répartition par room, vérification d'un solde, ranger un écart, à clarifier, saisie rapide, compléter une opération (prêt, rémunération ou plus tard), transferts entre lieux avec frais retenus, déplacements entre rooms.
- PR #10 : échéances par room ; module Dettes (dettes et créances classées par priorité, remboursements liés à un lieu, échéance liée à une dette, progression de l'objectif « Sortir de mes dettes »).
- Leçons V1 dans Apprendre. Pas encore : rappels d'échéances par notification, réserves et progression des autres objectifs.
- Mode démo stocké dans le `localStorage` (clé `finapp-demo-v2`), jamais envoyé à Supabase.

## Ce qui n'a jamais été vérifié avec un vrai compte

Migration du lot 1 appliquée. Reste à régler dans Supabase Auth l'URL du site et les URL de retour sur le domaine Vercel (à faire par Pierre).

Réception et lien de l'e-mail de confirmation (URL de retour à configurer dans Supabase vers le domaine Vercel), onboarding après une vraie inscription, lecture et écriture Supabase depuis une session, isolation entre deux utilisateurs.
