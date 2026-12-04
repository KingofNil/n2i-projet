---
title: "Optimisation du service worker pour la version 2 de l'appli"
date: 2026-12-04T02:48:07.063Z
type: avancee
branch: main
commits: [3190c69]
---

# Optimisation du service worker pour la version 2 de l'appli

> **Avancée** · 04/12/2026 03:48:07 · branche `main`

*Le service worker a été révisé pour prioriser le téléchargement en réseau, améliorant ainsi la stabilité de l'application.*

Aujourd'hui, une mise à jour importante a été réalisée sur le service worker, qui gère le cache et le réseau. L'ancienne stratégie de chargement par cache a été remplacée par une approche 'réseau d'abord', ce qui garantit que les utilisateurs reçoivent toujours la version la plus récente de l'application.

Le cache est désormais nommé 'n2i-v2' et il est automatiquement supprimé à l'activation pour éviter d'éventuels conflits avec les anciennes versions. La stratégie mise en œuvre permet également un accès hors ligne satisfaisant, tant que les données sont disponibles dans le cache, ce qui a été vérifié avec succès dans Chrome.

Cette amélioration est cruciale pour éviter que les utilisateurs ne soient bloqués avec d'anciennes versions de l'application, ce qui pourrait causer des problèmes de compatibilité avec les nouvelles fonctionnalités introduites dans la version 2.

## En bref

- Mise à jour du service worker pour une meilleure gestion du cache.
- Priorisation du réseau pour les pages et scripts, améliorant l'expérience utilisateur.
- Validation des performances hors ligne réussie.

## Commits

- [`3190c69`](https://github.com/KingofNil/n2i-projet/commit/3190c696355eab655794af27b1aa4ce6b532d224) [R0-11] Service worker : réseau d'abord, pour que le nouveau socle arrive partout (#55) — KingofNil

<sub>+49 / -22 sur 4 fichier(s) · rédigé par gpt-4o-mini</sub>
