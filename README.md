# FinApp

Application de gestion et d’éducation financière personnelle. Interface en français, montants en F CFA (XOF), responsive pour ordinateur et mobile.

## Documentation

- [`docs/CONTEXTE.md`](docs/CONTEXTE.md) : produit, infrastructure, données.
- [`docs/ETAT_DES_LIEUX.md`](docs/ETAT_DES_LIEUX.md) : problèmes connus et priorités.
- [`docs/JOURNAL.md`](docs/JOURNAL.md) : historique des sessions et décisions.
- [`AGENTS.md`](AGENTS.md) : règles de travail pour les assistants IA (Claude, ChatGPT).

## Fonctionnalités

- Authentification par e-mail et mot de passe avec Supabase Auth.
- Onboarding avec prénom, revenu estimé, solde de départ et épargne déclarée.
- Comptes et mouvements (revenus et dépenses), avec motif comportemental facultatif pour les dépenses.
- Budgets mensuels par catégorie, objectifs et contributions.
- Tableau de bord avec soldes, répartition des dépenses, évolution calculée du solde et insights simples.
- Quatre leçons courtes d’éducation financière.
- Mode démo local au navigateur, sans compte, avec données fictives. Les données du mode démo ne sont jamais envoyées à Supabase.

## Démarrer

1. Copier `.env.example` vers `.env.local` et renseigner l’URL et la clé **publishable** du projet Supabase.
2. Installer les dépendances : `pnpm install`.
3. Appliquer `supabase/migrations/20260921180000_finapp_v1.sql` dans le projet Supabase.
4. Lancer `pnpm dev`.

La clé service role ne doit jamais être placée dans une variable `NEXT_PUBLIC_`.

## Organisation du code

```
src/
  app/                 page, layout (ordre des feuilles CSS) et styles de base
  components/
    FinApp.tsx         assemble l'application : écrans, navigation, modales
    AuthScreen.tsx     connexion, inscription, accès à la démo
    Onboarding.tsx     premier paramétrage
    navigation.tsx     barre latérale, en-tête, barre mobile
    EntryModal.tsx     formulaire de saisie (mouvement, compte, budget, objectif, contribution)
    LessonModal.tsx    lecture d'une leçon
    ui/                petits composants réutilisables (Stat, Progress, Empty…)
    views/             un fichier par écran (Dashboard, Accounts, Transactions…)
  hooks/useFinApp.ts   session Supabase, chargement, enregistrement, mode démo
  lib/                 types, constantes, formatage, calculs (finance.ts), leçons, données démo
  styles/              CSS par zone
```

## Vérifications

- `pnpm check` : typecheck, ESLint et Prettier.
- `pnpm build` : compilation de production.
- `pnpm format` : remet le code en forme.

## Données

Le schéma contient `profiles`, `accounts`, `transactions`, `budgets`, `goals` et `goal_contributions`. Chaque table est protégée par RLS et liée à l’utilisateur authentifié. Les transactions et les contributions imposent aussi une clé étrangère composite pour rester dans les comptes et objectifs de ce même utilisateur.

Les contributions servent à mesurer l’avancement d’un objectif. Elles ne débitent pas automatiquement un compte. Les soldes sont calculés à partir des soldes initiaux et des transactions saisies manuellement.

## Limites V1

Pas de synchronisation bancaire, Mobile Money, paiements, trading ni crypto. Les leçons sont intégrées à l’application. Le mode démo est stocké seulement dans le navigateur. Les revenus estimés saisis pendant l’onboarding ne deviennent pas une transaction réelle.
