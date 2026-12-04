---
title: "Un fond OpenStreetMap pour une navigation améliorée"
date: 2026-12-04T04:53:11.578Z
type: avancee
branch: main
commits: [742cf8f]
---

# Un fond OpenStreetMap pour une navigation améliorée

> **Avancée** · 04/12/2026 05:53:11 · branche `main`

*La carte bénéficie désormais d'un vrai fond OpenStreetMap, offrant une expérience utilisateur plus riche et précise.*

Aujourd'hui, nous avons intégré un fond de carte OpenStreetMap sous le trajet en utilisant les tuiles récupérées par notre nouvelle API /api/tuile. Cela représente un changement significatif qui améliore non seulement l'esthétique de l'application, mais aussi sa fonctionnalité, notamment pour une navigation précise.

Des ajustements ont également été apportés pour s'assurer que le tracé de la carte est bien visible sur ce nouveau fond. Les modifications incluent un tracé plus épais avec un liseré clair, garantissant qu'il reste lisible quel que soit le zoom de la carte.

Avec cette mise à jour, toute référence au fond de carte est désormais accompagnée d'une attribution appropriée à OpenStreetMap, respectant ainsi les exigences de licence. Cette démarche éthique renforce la crédibilité de notre application.

## En bref

- Intégration d'un fond OpenStreetMap
- Étanchéité visuelle du tracé améliorée

## Commits

- [`742cf8f`](https://github.com/KingofNil/n2i-projet/commit/742cf8f045643122da8432dfc049f2135f8e6bd9) [R3-10.4] Carte : vrai fond OpenStreetMap sous le chemin réel (tuiles via /api/tuile, projection Mercator, rechargées au zoom), tracé avec liseré, mention OSM ; fait par Maixent (R6) en l'absence de R3 (issue #79) — Maixent59

<sub>+76 / -24 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
