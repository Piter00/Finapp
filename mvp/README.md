# FinApp MVP (version de test)

App séparée de l'app principale, pensée pour être testée par des proches de Pierre.

- Promesse : « Je sais où est mon argent, où il part, qui me doit et à qui je dois. J'ai un objectif et un plan pour y arriver. »
- Écrans : premiers pas, Accueil, saisie rapide (+), Dépenses du mois, Dettes, Échéances, Objectif, 5 leçons, Réglages.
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
