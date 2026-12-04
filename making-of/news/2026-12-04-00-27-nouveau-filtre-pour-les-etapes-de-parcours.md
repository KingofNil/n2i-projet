---
title: "Nouveau filtre pour les étapes de parcours"
date: 2026-12-04T00:27:17.345Z
type: avancee
branch: main
commits: [c39020d, e16d633]
---

# Nouveau filtre pour les étapes de parcours

> **Avancée** · 04/12/2026 01:27:17 · branche `main`

*Nous avons ajouté une interface pour filtrer les étapes du parcours, permettant une navigation plus intuitive.*

Aujourd'hui, nous avons déployé une fonctionnalité importante qui permet de filtrer les étapes de parcours en fonction de leur type. L'utilisateur peut maintenant choisir de visualiser toutes les étapes, uniquement les étapes importantes, ou celles considérées comme dangereuses. Cela améliore considérablement l'expérience utilisateur en rendant les informations plus accessibles.

Avec cette mise à jour, la structure HTML et les styles CSS ont été adaptés pour intégrer ces nouveaux filtres qui apparaissent sous forme de boutons. Cela permet d'orienter l'utilisateur vers les informations les plus pertinentes selon ses besoins.

Le script JavaScript a également été enrichi pour gérer ces nouvelles options de filtrage, et pour afficher dynamiquement les étapes filtrées. Ces changements posent les bases d'une interface plus interactive et réactive.

## En bref

- Ajout d'un filtre pour les étapes : facilitation de la navigation
- Amélioration de l'interfaçage utilisateur avec des pastilles de filtrage
- Mise à jour du JavaScript pour gérer les interactions dynamiques

## Et ensuite ?

Poursuivre les tests utilisateurs pour valider ces changements.

## Commits

- [`c39020d`](https://github.com/KingofNil/n2i-projet/commit/c39020dd4a0e039fa4ea8ffe9926024df5c7b520) [R3-03.2] parcours : filtre les étapes par type et met à jour le résumé — carthxr
- [`e16d633`](https://github.com/KingofNil/n2i-projet/commit/e16d633f737932055fd8b773e7520c520bf64a87) [R3-03.1] parcours : frise verticale des étapes importantes et dangereuses — carthxr

<sub>+135 / -11 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
