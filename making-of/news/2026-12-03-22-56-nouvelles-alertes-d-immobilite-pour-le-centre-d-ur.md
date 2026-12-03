---
title: "Nouvelles alertes d'immobilité pour le centre d'urgence"
date: 2026-12-03T22:56:22.250Z
type: avancee
branch: main
commits: [23fe3cb, f08b9b8]
---

# Nouvelles alertes d'immobilité pour le centre d'urgence

> **Avancée** · 03/12/2026 23:56:22 · branche `main`

*Des notifications automatiques sont désormais envoyées lors de l'immobilité.*

Dans la dernière mise à jour, nous avons introduit une logique pour notifier automatiquement le centre d'urgence lorsque l'immobilité est détectée. Cette fonctionnalité est cruciale pour garantir une réponse rapide en cas de situation d'urgence.

Nous avons également affiné le calcul de l'immobilité, qui vérifie désormais si une position a été immobile pendant moins de 50 mètres sur une période définie par une nouvelle constante, SEUIL_MIN. Cela permet une évaluation plus précise du statut de la personne suivie.

Ces améliorations renforcent notre système de suivi et contribuent à une meilleure gestion des alertes. L'équipe se concentre sur la validation et les tests pour assurer la fiabilité du système avant le lancement.

## En bref

- Implémentation des notifications automatiques au centre lors de l'immobilité.
- Affinement du calcul d'immobilité avec un seuil configurable.
- Renforcement de la gestion des alertes pour le suivi des utilisateurs.

## Commits

- [`23fe3cb`](https://github.com/KingofNil/n2i-projet/commit/23fe3cbd5677fcdf419d3cc655d38dfd36ef4b16) [R5-04.2] Suivi : notification automatique au centre lors du passage à l'immobilité et limite 280 car. sur /centre/alerte — b4l0z
- [`f08b9b8`](https://github.com/KingofNil/n2i-projet/commit/f08b9b80e03f259d81e9dca7e21f6afec9bab0b6) [R5-04.1] Suivi : calcul de l'immobilité (< 50 m sur SEUIL_MIN minutes) à chaque POST /api/positions — b4l0z

<sub>+73 / -9 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
