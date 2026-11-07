# FinApp — état des lieux et priorités

Audit du code fait le 4 novembre 2026 sur `main` (commit `574735e`), mis à jour le 6 novembre 2026 après la restructuration (PR #1). Cocher ou retirer les lignes au fur et à mesure.

## Fonctionnalités : prévu vs fait

| Fonctionnalité               | État                       | Manques                                                                         |
| ---------------------------- | -------------------------- | ------------------------------------------------------------------------------- |
| Revenus et dépenses en F CFA | Fait                       | Pas de modification d'un mouvement, ni de filtre par mois, ni de recherche      |
| Comptes                      | Fait                       | Pas de virement entre comptes                                                   |
| Budgets mensuels             | Fait                       | Mois en cours seulement, sans historique                                        |
| Objectifs d'épargne          | Fait                       | Pas de modification ; les contributions ne débitent aucun compte (choix assumé) |
| Leçons courtes               | Minimal                    | 4 paragraphes, sans suivi « lu », sans quiz ni exemple chiffré                  |
| Motif d'achat                | Saisi, peu exploité        | Seul le total « impulsion » du mois est affiché ; aucune répartition par motif  |
| Auth et onboarding           | Codé, jamais testé en réel | Pas de « mot de passe oublié », pas d'`emailRedirectTo`                         |
| Mode démo                    | Fait                       |                                                                                 |
| Responsive                   | Fait                       | L'onglet « Dépenses » manque dans la barre mobile                               |

## Points forts

- Sécurité des données bien pensée (RLS, clés composites, contraintes).
- Ton bienveillant et cohérent avec la promesse.
- Périmètre raisonnable, mode démo très pratique.

## Problèmes connus

### Corrigés

- [x] Code de l'interface dans un seul fichier de 38 Ko sur 82 lignes → découpé (PR #1).
- [x] Pas de lint ni de formatage → ESLint + Prettier, `pnpm check` (PR #1).
- [x] Un seul état de formulaire partagé : ouvrir une modale effaçait une modification de profil en cours (PR #1).

### À corriger

- [ ] **Limite de 1 000 lignes** : `load()` lit toutes les transactions sans pagination ; au-delà de 1 000, des mouvements disparaissent et les soldes sont faux.
- [ ] Chaque ajout recharge les 6 tables entières.
- [ ] **Courbe « trajectoire »** tracée par ordre de saisie et non par date ; libellés « Début / Ce mois / Aujourd'hui » fixes.
- [ ] **Épargne comptée deux fois** dans la démo : compte « Épargne » (680 000 F) inclus dans le solde total, plus la carte « Épargne déclarée » (680 000 F).
- [ ] Suppression d'un compte : simple `confirm()` du navigateur, puis suppression en cascade de ses mouvements sans avertissement.
- [ ] Messages d'erreur Supabase affichés bruts, souvent en anglais.
- [ ] Toasts : plusieurs minuteurs peuvent se chevaucher.
- [ ] Accessibilité : boutons icônes sans `aria-label`, modales sans gestion du focus ni fermeture par Échap.
- [ ] Mélange vous / tu dans l'interface (à trancher).

## Lot 1 (PR #5, 7 novembre 2026)

Le lot 1 remplace les écrans V1. Il règle au passage : limite des 1 000 lignes (lecture par pages), rechargement complet après chaque ajout (les écritures sont appliquées en mémoire), courbe « trajectoire » (supprimée), épargne comptée deux fois (plus d'épargne déclarée), suppression en cascade sans avertissement (on n'efface plus de lieu), erreurs Supabase en anglais, toasts qui se chevauchent, mot de passe oublié, `emailRedirectTo`, montants collés (U+00A0), mélange vous / tu. Restent ouverts : accessibilité des boutons et dialogues à revoir écran par écran, modale de saisie sans gestion du focus, pas de tests unitaires des calculs.

## Prochaines étapes recommandées

1. ~~Restructurer le code sans changer le comportement~~ (PR #1, en relecture).
2. Affiner l'idée produit avec Pierre (en cours) : public, promesse, place des motifs d'achat, leçons, bêta.
3. Tester le parcours réel avec un vrai compte, sur ordinateur et mobile : inscription, e-mail de confirmation, onboarding, compte, revenu, dépense avec motif, budget, objectif, reconnexion, isolation entre deux comptes.
4. Corriger ce qui gêne la bêta : modification des mouvements, erreurs en français, mot de passe oublié, onglet Dépenses sur mobile, courbe par date, clarté de l'épargne, confirmation de suppression, limite des 1 000 lignes.
5. Mettre en valeur les motifs d'achat : répartition par motif, évolution d'un mois à l'autre, conseils et leçons liés.
6. Enrichir les leçons : étapes, exemples en F CFA, petit quiz, suivi des leçons lues.
7. Brancher Vercel sur GitHub (aperçu par PR, déploiement à la fusion) et une CI (check + build).
8. Tests unitaires des calculs de `src/lib/finance.ts`.
