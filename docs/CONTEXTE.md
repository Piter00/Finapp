# FinApp — contexte du projet

Document de référence partagé entre Pierre et les assistants IA. Dernière mise à jour : 6 novembre 2026.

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

Migration : `supabase/migrations/20260921180000_finapp_v1.sql` (appliquée en production).

Six tables : `profiles`, `accounts`, `transactions`, `budgets`, `goals`, `goal_contributions`. RLS activée partout, politiques limitées à `auth.uid() = user_id`. Les transactions et contributions utilisent des clés étrangères composites `(id, user_id)` pour rester dans les comptes et objectifs du même utilisateur. Montants en `numeric(14,2)` positifs. Budget : un par `(user_id, category, month)`, le mois étant le 1er du mois. L'analyse de sécurité Supabase ne signalait aucune alerte le 6 novembre 2026.

## Fonctionnalités en place

- Inscription, connexion, déconnexion par e-mail et mot de passe.
- Onboarding : prénom, revenu mensuel estimé, solde du compte principal, épargne déclarée.
- Tableau de bord : solde, revenus et dépenses du mois, répartition par catégorie, courbe du solde, objectifs, conseil, insights simples.
- Comptes (courant, épargne, espèces), mouvements avec motif d'achat facultatif, budgets du mois, objectifs et contributions.
- Quatre leçons texte, intégrées au code (`src/lib/lessons.ts`).
- Mode démo stocké dans le `localStorage`, jamais envoyé à Supabase.

Règles métier : solde d'un compte = solde initial + revenus − dépenses. Les contributions aux objectifs ne débitent pas de compte. L'épargne déclarée à l'onboarding est informative.

## Ce qui n'a jamais été vérifié avec un vrai compte

Réception et lien de l'e-mail de confirmation (URL de retour à configurer dans Supabase vers le domaine Vercel), onboarding après une vraie inscription, lecture et écriture Supabase depuis une session, isolation entre deux utilisateurs.
