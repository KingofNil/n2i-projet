---
title: "Amélioration du système de secours avec numéros d'urgence et hôpitaux"
date: 2026-12-04T03:10:19.228Z
type: avancee
branch: main
commits: [943e747, bb58a3b]
---

# Amélioration du système de secours avec numéros d'urgence et hôpitaux

> **Avancée** · 04/12/2026 04:10:19 · branche `main`

*De nouvelles fonctionnalités ont été ajoutées pour la recherche des hôpitaux et des numéros d'urgence par pays, optimisant ainsi l'assistance lors des urgences.*

Aujourd'hui, deux commits significatifs ont été intégrés au projet. Le premier, ajoutant une base de données des numéros d'urgence par pays dans le fichier 'numeros.json', permet à l'application d'afficher les bons contacts en fonction de la localisation de l'utilisateur.

Le second commit met à jour le fichier 'secours.js' afin d'améliorer la recherche de l'hôpital le plus proche. Grâce à l'intégration de services externes tels qu'Overpass et Nominatim, l'application peut désormais véritablement localiser des hôpitaux dans un rayon de 300 km, ce qui pourrait sauver des vies lors de situations critiques.

Ces ajouts renforcent donc l'efficacité de notre application dans les situations d'urgence, rendant plus accessible l'aide adéquate pour nos utilisateurs.

## En bref

- Ajout d'une base de données des numéros d'urgence par pays
- Intégration des services Overpass et Nominatim pour trouver des hôpitaux

## Commits

- [`943e747`](https://github.com/KingofNil/n2i-projet/commit/943e747d61c96d52fe9c92d9992f3162bcd8a043) [R5-09.2] Secours v2 : recherche de l'hôpital le plus proche via Overpass puis Nominatim (< 300 km, repli mock) — b4l0z
- [`bb58a3b`](https://github.com/KingofNil/n2i-projet/commit/bb58a3b88e47a5bf523b68ec249995621ac28b1b) [R5-09.1] Secours v2 : table des numéros d'urgence par pays et détection du pays (ou en mer) via Nominatim — b4l0z

<sub>+131 / -11 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
