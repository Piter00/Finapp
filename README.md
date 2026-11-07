# FinApp

Application de gestion et d’éducation financière personnelle. Interface en français, montants en F CFA (XOF), responsive pour ordinateur et mobile.

## Documentation

- [`docs/CONTEXTE.md`](docs/CONTEXTE.md) : produit, infrastructure, données.
- [`docs/ETAT_DES_LIEUX.md`](docs/ETAT_DES_LIEUX.md) : problèmes connus et priorités.
- [`docs/JOURNAL.md`](docs/JOURNAL.md) : historique des sessions et décisions.
- [`AGENTS.md`](AGENTS.md) : règles de travail pour les assistants IA (Claude, ChatGPT).

## Fonctionnalités (lot 1)

Clarté sur son argent, par lieux (Wave, Orange Money, espèces…) et par rooms (Perso, chaque activité, regroupées en floors). Voir `docs/MODELE_PRODUIT.md` et `docs/LOT1_FONDATIONS.md`.

- Inscription, connexion, mot de passe oublié (Supabase Auth), premiers pas.
- Home : libre Perso, total des lieux, fiabilité, à clarifier, maison.
- Saisie rapide (le montant suffit), compléter une opération, transferts avec frais, déplacements entre rooms.
- Vérifier un solde, ranger un écart, à clarifier.
- Mode démo local au navigateur, jamais envoyé à Supabase.

## Démarrer

1. Copier `.env.example` vers `.env.local` et renseigner l’URL et la clé **publishable** du projet Supabase.
2. Installer les dépendances : `pnpm install`.
3. Appliquer les migrations de `supabase/migrations/` dans l'ordre, dans le projet Supabase.
4. Lancer `pnpm dev`.

La clé service role ne doit jamais être placée dans une variable `NEXT_PUBLIC_`.

## Organisation du code

```
src/
  app/                 page, layout (ordre des feuilles CSS) et styles de base
  components/
    FinApp.tsx         assemble l'application : écrans, pile de navigation, saisie rapide
    AuthScreen.tsx     connexion, inscription, mot de passe oublié, démo
    FirstSteps.tsx     premiers pas (lieux, soldes de départ, activité)
    QuickAdd.tsx       saisie rapide (le +)
    navigation.tsx     barre du bas
    ui/                petits composants réutilisables (Keypad, Chips, Avatar…)
    views/             un fichier par écran (Home, Places, Room, Complete, SortGap…)
  hooks/useFinApp.ts   session Supabase, chargement par pages, écritures, mode démo
  lib/                 types, constantes, format, calculs (treasury.ts), mouvements, démo
  styles/              CSS des composants et des écrans
```

## Vérifications

- `pnpm check` : typecheck, ESLint et Prettier.
- `pnpm build` : compilation de production.
- `pnpm format` : remet le code en forme.

## Données

Voir `docs/CONTEXTE.md` (section Données). Les mouvements et leurs écritures passent par la fonction `save_movements` (une transaction). Toutes les tables sont protégées par RLS.

## Limites

Pas de connexion bancaire ni Mobile Money (soldes suivis à la main), pas de paiements, trading ni crypto. Dettes, échéances, objectifs, budgets par room et rapports arrivent aux lots suivants (`docs/MODELE_PRODUIT.md`, §8).
