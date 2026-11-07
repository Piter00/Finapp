# Directions visuelles (lot 1, fondations)

**État :** proposées par Claude le 7 novembre 2026. **Pierre a choisi la direction A « La maison » le 7 novembre 2026.** La B est gardée pour mémoire. Les écrans du lot 1 dans cette direction sont décrits dans `docs/LOT1_FONDATIONS.md`.

Maquettes cliquables (téléphone, 390 × 844) : https://claude.ai/artifact/5u3m13qPYu7qi94mBSXEgX (lien privé, ouvert par Pierre). Chaque direction montre la Home et la room « Agence » ; la saisie rapide (bouton +) est commune et prend le style de chaque direction.

## Ce que les deux directions corrigent par rapport à la V1

| Défaut de la V1                                                                                                                                              | Correction                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Montants collés (« 450000 »). `money()` utilise `Intl` fr-FR, qui sépare les milliers par U+202F, une espace fine peu couverte par les polices web chargées. | Séparateur U+00A0 (espace insécable classique), à remplacer dans `src/lib/format.ts` au lot 1. Cause probable, à confirmer sur un vrai téléphone. |
| Courbe « trajectoire » tracée par ordre de saisie, sans dates.                                                                                               | Supprimée. Remplacée dans chaque room par « Fin de mois » : prévu face à ce qui est en route, en une phrase et deux barres.                       |
| Conseil du jour relégué en bas.                                                                                                                              | Le conseil devient une ligne d'action en haut (A : dans « à clarifier » ; B : carte « Vérifier » sous le libre).                                  |
| Tableau de bord pensé pour l'ordinateur, réduit sur mobile.                                                                                                  | Pensé d'abord pour le pouce : libre, à clarifier, échéances et objectif visibles sans défiler, bouton + toujours à portée.                        |

## A · La maison

Doux et chaleureux, dans la continuité de la maquette : fond menthe, cartes blanches très arrondies, Plus Jakarta Sans. Les rooms sont des tuiles (photo, logo ou monogramme) rangées sous un toit, « Ta maison · 3 rooms · 1 floor ». Le + est un bouton rond au centre de la barre du bas. La room ouvre sur un bandeau à sa couleur.

## B · Plein soleil

Pensée pour lire dehors sur un Android modeste : bandeau vert profond, chiffres très grands, bordures franches, Atkinson Hyperlegible (police conçue pour la lisibilité). Les rooms sont une liste de « portes » sans image, plus légère en données. Le + devient un bouton « Noter » en bas à droite. La room a trois onglets : Ce mois, Lieux, Dettes.

## Communs aux deux

- Contraste du texte d'au moins 4,5:1 sur les couleurs choisies, cibles tactiles d'au moins 44 px.
- Une seule police web, chiffres à chasse fixe ; repli sur la police du système si elle ne charge pas.
- Saisie rapide : type (sortie, entrée, transfert), clavier numérique, dernier lieu et dernière room proposés, « Enregistrer » ; ce qui manque part dans « à compléter ».

**Non vérifié :** rendu sur un vrai téléphone Android, en plein soleil, et poids réel des polices. À tester avant de figer la direction.
