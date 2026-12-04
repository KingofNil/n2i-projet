---
title: "Amélioration du service worker : réseau et cache optimisés"
date: 2026-12-04T00:54:23.230Z
type: avancee
branch: main
commits: [7907e37, 816ff1d]
---

# Amélioration du service worker : réseau et cache optimisés

> **Avancée** · 04/12/2026 01:54:23 · branche `main`

*Le service worker a été fondamentalement révisé pour prioriser le réseau pour les API et le cache pour les pages, offrant ainsi une expérience utilisateur améliorée.*

Dans les derniers commits, nous avons enrichi le service worker avec deux stratégies clés. D'abord, pour les requêtes API, le réseau est consulté en priorité, suivie d'une réponse par le cache si nécessaire, et en dernier recours, une erreur 503 est renvoyée. Cela permet aux utilisateurs de toujours avoir accès aux données les plus récentes lorsqu'ils sont en ligne.

De plus, pour les ressources statiques comme les pages, le cache est désormais utilisé en premier. Cela devrait réduire les temps de chargement pour les utilisateurs, tout en maintenant des réponses fiables lorsque l'application est hors connexion.

L'ajout de nouveaux fichiers dans les caches va faciliter l'accès aux ressources, même sans connexion, ce qui est essentiel pour une application moderne.

Ce travail s'inscrit dans notre objectif d'améliorer continuellement l'expérience utilisateur, notamment après les récentes avancées dans la gestion des cartes et des filtres.

## En bref

- Priorité au réseau pour les API, au cache pour les pages.
- Réponses optimisées pour une application hors connexion.
- Nouvelles stratégies de mise en cache appliquées.

## Et ensuite ?

Poursuivre les tests sur la performance du service worker.

## Workflows en échec

- [Making-of (news IA)](https://github.com/KingofNil/n2i-projet/actions/runs/47238639339) sur `main`

## Commits

- [`7907e37`](https://github.com/KingofNil/n2i-projet/commit/7907e37a9038bac9b832af10822b132bea34f601) [R3-05.2] service worker : réseau d'abord pour l'API et cache d'abord pour les pages — carthxr
- [`816ff1d`](https://github.com/KingofNil/n2i-projet/commit/816ff1df6a73d7460414c1700dd478a13558a581) [R3-05.1] service worker : pré-cache n2i-v1 de toutes les pages et nettoyage — carthxr

<sub>+136 / -3 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
