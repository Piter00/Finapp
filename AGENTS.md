# Règles communes pour les assistants IA

FinApp est développé par Pierre avec plusieurs assistants IA (Claude, ChatGPT/Codex). Ce fichier est la règle commune : **tout assistant le lit avant de modifier le dépôt**, et le dépôt GitHub est la seule source de vérité partagée.

## Avant de commencer

1. Lire, dans cet ordre :
   - `docs/CONTEXTE.md` : le produit, la stack, l'infrastructure, ce qui est fait.
   - `docs/JOURNAL.md` : les dernières sessions et décisions, et le travail en cours.
   - `docs/ETAT_DES_LIEUX.md` : les problèmes connus et les priorités.
   - La maquette de référence : `docs/design/finapp-mockup.png`.
2. Récupérer la dernière version de `main`, et vérifier qu'aucune PR ouverte ne touche déjà les mêmes fichiers.

## Pendant le travail

- **Une branche et une PR par sujet.** Jamais de push direct sur `main`. Pierre relit et fusionne.
- **Avant chaque push** : `pnpm check` (typecheck, ESLint, Prettier) et `pnpm build` doivent passer.
- Tester le mode démo (« Explorer la démo ») sur ordinateur et en largeur mobile (environ 400 px) pour tout changement visible.
- Respecter l'organisation du code décrite dans le `README.md` : calculs dans `src/lib/`, état et accès aux données dans `src/hooks/useFinApp.ts`, un fichier par écran dans `src/components/views/`, styles dans `src/styles/`.
- Toute modification du schéma passe par un **nouveau** fichier dans `supabase/migrations/`, sans jamais modifier un fichier existant. RLS obligatoire sur toute nouvelle table.

## Produit et ton

- Interface en français, **tutoiement partout** (décision de Pierre, 6 novembre 2026). Le code actuel vouvoie encore certains écrans : à corriger au fil des chantiers.
- Le modèle produit validé est `docs/MODELE_PRODUIT.md` (décisions dans `docs/DECISIONS_PRODUIT.md`) : le lire avant toute fonctionnalité.
- Montants en francs CFA (XOF), sans décimales, formatés avec `money()` / `shortMoney()` de `src/lib/format.ts`.
- Ton rassurant, sans jugement. Hors périmètre V1 : connexion bancaire, Mobile Money, paiements, trading, crypto.

## Sécurité

- Ne jamais committer de secret. Seules `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sont côté client. Jamais de clé `service_role` dans le code ni dans une variable `NEXT_PUBLIC_`.
- Ne pas déclarer un parcours « validé » sans l'avoir réellement testé ; écrire ce qui n'a pas été vérifié.

## À la fin de chaque session

Ajouter une entrée **en haut** de `docs/JOURNAL.md` : date, assistant, ce qui a été fait (avec le lien de la PR), décisions prises, ce qui reste à faire. Mettre à jour `docs/CONTEXTE.md` ou `docs/ETAT_DES_LIEUX.md` si l'information qu'ils contiennent a changé. Ces mises à jour font partie de la même PR que le code.

## Notes Next.js

Next.js 16 (App Router, Turbopack). Consulter la documentation de la version installée (`node_modules/next/dist/docs/` si présent) plutôt que des souvenirs d'anciennes versions : certaines API et conventions ont changé (par exemple `next lint` n'existe plus, ESLint se lance avec `pnpm lint`).
