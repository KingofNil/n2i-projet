---
title: "Nouvelles fonctionnalités pour l'itinéraire et l'altitude"
date: 2026-12-04T02:59:50.514Z
type: avancee
branch: main
commits: [72c2283, 1350184]
---

# Nouvelles fonctionnalités pour l'itinéraire et l'altitude

> **Avancée** · 04/12/2026 03:59:50 · branche `main`

*Intégration des services Open-Meteo pour une expérience enrichie de l'itinéraire à pied et des altitudes.*

Cette mise à jour apporte une connexion aux services de géocodage et d'élévation d'Open-Meteo, permettant ainsi de récupérer des données réelles pour la recherche de lieux et les altitudes lors de la création d'itinéraires à pied.

Dans le commit 1350184, la recherche de lieu a été améliorée. Désormais, l'application interroge l'API d'Open-Meteo Geocoding tout en gardant une option de secours sur le mock en cas d'échec. Ce nouveau système améliore la pertinence des lieux suggérés et la robustesse de la fonctionnalité.

Le commit 72c2283 apporte la fonctionnalité d'itinéraire à pied avec le service Valhalla, limitant la trace à 200 points pour une représentation plus claire, tout en gérant les situations où le service est injoignable grâce à un repli sur une ligne droite.

## En bref

- Intégration du géocodage Open-Meteo pour une meilleure recherche de lieux.
- Fonctionnalité d'itinéraire à pied via Valhalla ajoutée, avec backup en cas d'échec.

## Commits

- [`72c2283`](https://github.com/KingofNil/n2i-projet/commit/72c2283fa6c114b30894200618942c4f6a1f6901) [R6-08.2] Itinéraire à pied réel (Valhalla, trace décodée et réduite à 200 points, repli en ligne droite avec un point tous les 2 km) et altitudes Open-Meteo par lots de 100 — Maixent59
- [`1350184`](https://github.com/KingofNil/n2i-projet/commit/1350184978b14b92fb500c0ff49232e860f58734) [R6-08.1] Recherche de lieu réelle : /api/geo interroge Open-Meteo Geocoding, garde les lieux du mock en tête (5 max, sans doublon) et se replie sur le mock si le service ne répond pas — Maixent59

<sub>+167 / -8 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
