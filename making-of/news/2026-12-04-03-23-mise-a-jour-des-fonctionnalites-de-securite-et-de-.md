---
title: "Mise à jour des fonctionnalités de sécurité et de suivi GPS"
date: 2026-12-04T03:23:53.656Z
type: avancee
branch: main
commits: [81da9be, d90fe2e]
---

# Mise à jour des fonctionnalités de sécurité et de suivi GPS

> **Avancée** · 04/12/2026 04:23:53 · branche `main`

*Des améliorations significatives ont été apportées au suivi GPS et aux fonctionnalités d'assistance.*

Nous avons intégré des améliorations pour le suivi GPS, en veillant à ce que l'envoi de la position ne se fasse que lorsque la source est le GPS réel, et en ajoutant une pré-alerte si l'utilisateur reste immobile pendant plus de deux tiers du seuil prévu. Cela devrait rendre l'application plus réactive et précise dans ses alertes.

Du côté des secours, nous avons désormais accès à des points d'eau et des hôpitaux réels grâce à des requêtes à Overpass et Nominatim. Cela enrichit énormément notre capacité à fournir des informations cruciales aux utilisateurs en cas d'urgence, rendant l'application plus utile sur le terrain.

Ces changements sont la suite d'une réflexion sur comment rendre nos outils de sécurité plus robustes et fiables, surtout dans des situations potentiellement critiques.

## En bref

- Envoi de position uniquement si source GPS
- Pré-alerte en cas d'immobilité prolongée
- Accès à des points d'eau et hôpitaux via APIs

## Commits

- [`81da9be`](https://github.com/KingofNil/n2i-projet/commit/81da9be7add1b3547c25f3d7a4229f7f59ec190e) [R5-11.2] Suivi v2 : envoi uniquement si source === 'gps' (pas en mode démo) et pré-alerte au-delà des 2/3 du seuil — b4l0z
- [`d90fe2e`](https://github.com/KingofNil/n2i-projet/commit/d90fe2ea6ad259c96374e8e502bbf05826d6aaeb) [R5-11.1] Secours v2 : points d'eau et hôpitaux réels autour du point via Overpass/Nominatim — b4l0z

<sub>+124 / -48 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
