---
title: "Chaque tâche avance de manière autonome grâce à Git"
date: 2026-12-03T21:30:23.710Z
type: avancee
branch: main
commits: [4421d50, 71b12e7]
---

# Chaque tâche avance de manière autonome grâce à Git

> **Avancée** · 03/12/2026 22:30:23 · branche `main`

*Introduction d'une matrice pour gérer les tâches et leur état d'avancement en temps réel.*

Aujourd'hui, une avancée majeure a été réalisée avec l'ajout de la matrice. Chaque tâche est désormais gérée indépendamment, permettant ainsi une meilleure coordination entre les membres de l'équipe. Le fichier 'matrice/tasks.json' organise les informations de manière à refléter l'état d'avancement de chaque tâche pour chacun des six membres conformément aux commits effectués dans la branche principale.

Le serveur a également été configuré pour vérifier l'état des tâches toutes les 30 secondes. Cela permettre aux membres de suivre leurs progrès en temps réel : une branche ouverte indique que la tâche est en cours, et un commit sur la branche principale indique qu'elle a été validée.

Cette fonctionnalité est essentielle pour assurer une synchronisation optimale de l'équipe et permet de visualiser facilement qui travaille sur quoi, réduisant ainsi le risque de chevauchement dans les tâches.

## En bref

- Matrice introduite pour un suivi autonome des tâches
- Vérification de l'état toutes les 30 secondes
- Amélioration de la coordination entre les membres

## Et ensuite ?

Continuer à intégrer les fonctionnalités manquantes et à tester la matrice

## Commits

- [`4421d50`](https://github.com/KingofNil/n2i-projet/commit/4421d5018e8faefd97d79aec93095d6666489580) [R0-03] Matrice : chaque tâche avance toute seule grâce à git — KingofNil
- [`71b12e7`](https://github.com/KingofNil/n2i-projet/commit/71b12e7e7a9811ef140334ba144ca4f71d07f90f) [R0-01][R0-02][R0-04] Fondations : squelette de l'appli, contrat d'API et données de test — KingofNil

<sub>+2493 / -0 sur 77 fichier(s) · rédigé par gpt-4o-mini</sub>
