---
title: "Mise à jour de l'adresse en ligne de l'application"
date: 2026-12-04T05:54:12.170Z
type: avancee
branch: main
commits: [ba5b606]
---

# Mise à jour de l'adresse en ligne de l'application

> **Avancée** · 04/12/2026 06:54:12 · branche `main`

*L'adresse de l'application en ligne a été ajustée pour refléter les modifications du pare-feu.*

Après vérification, l'adresse de l'application a été mise à jour dans le README, passant de port 8080 à port 80. Cela est crucial car le port 8080 est bloqué par le pare-feu du serveur virtuel privé (VPS).

Cette mise à jour permet une meilleure accessibilité pour les utilisateurs, assurant un accès à l'application via http://83.228.210.76, tout en évitant les messages d'erreur précédemment rencontrés.

Les équipes devront maintenant s'assurer que tous les outils et scripts utilisant l'ancienne adresse sont également actualisés pour éviter toute confusion.

## En bref

- Changement d'adresse en ligne de l'appli
- Accès désormais par le port 80
- Mise à jour du README pour tous

## Commits

- [`ba5b606`](https://github.com/KingofNil/n2i-projet/commit/ba5b6064c9b796a0d343184d3b1d3ca2e8a27685) [R0-11][R6-05] MCP : adresse en ligne à jour dans le README (port 80) — KingofNil

<sub>+2 / -2 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
