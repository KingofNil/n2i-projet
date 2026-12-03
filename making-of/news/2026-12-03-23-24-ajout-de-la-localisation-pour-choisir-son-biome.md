---
title: "Ajout de la localisation pour choisir son biome"
date: 2026-12-03T23:24:15.378Z
type: avancee
branch: main
commits: [6430757]
---

# Ajout de la localisation pour choisir son biome

> **Avancée** · 04/12/2026 00:24:15 · branche `main`

*Un nouveau système permet de proposer un biome basé sur la position GPS de l'utilisateur, enrichissant ainsi l'expérience.*

Cette mise à jour permet aux utilisateurs d'obtenir automatiquement une suggestion de biome en fonction de leur position géographique. Un bouton 'Utiliser ma position' a été ajouté dans les réglages, accompagné d'une réponse dynamique qui informe l'utilisateur du biome correspondant.

Le code a été considérablement enrichi avec des fonctions qui intègrent la localisation via l'API Geolocation de JavaScript. Cela facilitera le choix du biome, rendant l'interaction plus intuitive et personnalisée.

Cette fonctionnalité est importante car elle répond à un besoin d'adaptation aux environnements réels des utilisateurs, augmentant ainsi l'engagement avec l'application.

## En bref

- Introduction d'un bouton pour utiliser la position GPS
- Suggestion de biome automatique basée sur la localisation
- Amélioration de l'expérience utilisateur

## Et ensuite ?

Tester la nouvelle fonctionnalité avec différents emplacements

## Commits

- [`6430757`](https://github.com/KingofNil/n2i-projet/commit/643075767e3bfd457c04ad68db91e9f7535798dc) [R2-06.1] Réglages : proposer le biome selon la position GPS, avec Appliquer — KingofNil

<sub>+69 / -2 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
