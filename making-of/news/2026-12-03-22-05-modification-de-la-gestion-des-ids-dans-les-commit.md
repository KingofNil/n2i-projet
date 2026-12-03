---
title: "Modification de la gestion des IDs dans les commits"
date: 2026-12-03T22:05:20.554Z
type: avancee
branch: main
commits: [0242c92]
---

# Modification de la gestion des IDs dans les commits

> **Avancée** · 03/12/2026 23:05:20 · branche `main`

*Les méthodes de lecture des IDs dans les commits de la matrice ont été clarifiées.*

Dans un souci de clarté et pour éviter les erreurs, la gestion des IDs dans les commits a été modifiée. Désormais, seuls les IDs présents dans le titre du commit seront pris en compte, rendant caduques les références dans le corps des messages, sauf pour les commits de merge.

Cette mise à jour s'accompagne de modifications dans la documentation, notamment dans le fichier README.md, qui explique clairement cette nouvelle convention. L'objectif est de simplifier le suivi des tâches et d'améliorer la lisibilité des commits pour tous les membres de l'équipe.

On espère que cette clarification aidera à éviter les confusions qui ont pu survenir par le passé lorsque des exemples d'IDs étaient mentionnés dans les corps de messages.

## En bref

- Les IDs ne se lisent plus que dans les titres de commit
- Les corps de commit n’impactent plus la validation des tâches

## Et ensuite ?

Poursuivre avec des tests pour s'assurer que cette modification ne cause pas d'autres problèmes.

## Commits

- [`0242c92`](https://github.com/KingofNil/n2i-projet/commit/0242c928f864d44310a007c6bcbf45fb71f43b84) [R0-08] Matrice : les IDs se lisent seulement dans le titre du commit — KingofNil

<sub>+6 / -2 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
