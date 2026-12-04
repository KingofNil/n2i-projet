---
title: "Mise à jour de l'API : accès à OpenStreetMap pour les tuiles"
date: 2026-12-04T04:50:48.237Z
type: avancee
branch: main
commits: [8267039]
---

# Mise à jour de l'API : accès à OpenStreetMap pour les tuiles

> **Avancée** · 04/12/2026 05:50:48 · branche `main`

*Nous avons introduit une nouvelle route /api/tuile pour récupérer les tuiles OpenStreetMap à travers notre serveur.*

Cette mise à jour permet d'accéder aux tuiles OpenStreetMap directement via notre API. Au lieu de faire appel à OpenStreetMap depuis le navigateur, toutes les requêtes passeront par notre serveur, ce qui améliore la gestion du cache.

Le cache est configuré pour stocker jusqu'à 200 tuiles, et leur validité est de 7 jours. Cela garantit que les utilisateurs reçoivent rapidement les données sans solliciter OpenStreetMap à chaque fois, ce qui améliore l'efficacité et respecte les règles d'usage du service externe.

Cependant, le workflow de contrôle des fichiers a échoué en lien avec cette modification. Nous devrons régler ce problème pour garantir que toutes les dépendances sont correctement gérées et ne causent pas de conflits.

## En bref

- Introduction de la route /api/tuile pour récupérer des tuiles OSM.
- Amélioration de la gestion du cache avec une expiration de 7 jours.
- Échec du workflow de contrôle des fichiers à résoudre.

## Et ensuite ?

Vérifier et corriger le workflow de contrôle des fichiers pour éviter des problèmes futurs.

## Workflows en échec

- [Contrôle des fichiers propriétaires](https://github.com/KingofNil/n2i-projet/actions/runs/47269463516) sur `maixent/R6-08-tuiles`

## Commits

- [`8267039`](https://github.com/KingofNil/n2i-projet/commit/8267039248bf4f0ac4fa63604c89d26cb27bbf86) [R6-08.5] Route /api/tuile : fond OpenStreetMap passé par le serveur (cache à part de 200 tuiles, 7 jours), contrat à jour ; fichiers gelés modifiés par Maixent en l'absence de R1 (issue #78) — Maixent59

<sub>+47 / -14 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
