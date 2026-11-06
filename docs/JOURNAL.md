# Journal de bord

Une entrée par session de travail, **la plus récente en haut**. Format : date, assistant, ce qui a été fait, décisions, reste à faire. Voir `AGENTS.md`.

---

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
