# FinApp MVP (version de test)

App séparée de l'app principale, pensée pour être testée par des proches de Pierre.

- Promesse : « Je sais où est mon argent, où il part, qui me doit et à qui je dois. J'ai un objectif et un plan pour y arriver. »
- Écrans : premiers pas, visite guidée, Accueil (avec sélecteur de room), saisie rapide (+, pavé numérique), Transactions (dépenses / entrées, période libre), Prêts (dettes / créances, avec date pour rendre), Échéances, Objectifs (3 en gratuit), 5 leçons, Réglages (photo, rooms, catégories perso, sauvegarde).
- Design A « Aurore » : verre dépoli, dégradés bleu-vert, mode sombre selon le téléphone (`src/styles.css`).
- Rooms : les lieux sont partagés, chaque opération porte une room (`roomId`), passages entre rooms (`transfert`).
- Limites de la version gratuite : `FREE_GOALS` et `FREE_ROOMS` dans `src/lib.ts`.
- **Aucun serveur** : les données restent dans le navigateur (`localStorage`, clé `finapp-mvp-v1`). Sauvegarde et restauration en fichier JSON dans Réglages.
- Stack : Vite + React 19 + TypeScript, sans dépendance de l'app Next.js.

## Commandes

```
cd mvp
pnpm install --ignore-workspace
pnpm dev      # développement
pnpm build    # typecheck + build dans dist/
```

## Déploiement

Projet Vercel séparé `finapp-mvp` (équipe ascendia-hub), répertoire racine `mvp`, framework Vite.
