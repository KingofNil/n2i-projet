---
title: "Modifications majeures sur le protocole MCP et affichage des données"
date: 2026-12-04T06:18:28.047Z
type: avancee
branch: main
commits: [5b52892, bf0ca2b]
---

# Modifications majeures sur le protocole MCP et affichage des données

> **Avancée** · 04/12/2026 07:18:28 · branche `main`

*Le protocole MCP ne nécessite plus de jeton par défaut et l'affichage des plans longs est amélioré.*

Suite à une demande de Jules, le protocole MCP a été modifié pour ne plus exiger de jeton par défaut. Cela facilite l'accès au serveur sans complications supplémentaires. Cela dit, le jeton reste une option pour ceux qui souhaitent l'utiliser, garantissant ainsi une flexibilité pour les utilisateurs.

Du côté de l'affichage, les plans et parcours très longs ont été optimisés. Au lieu d'afficher toutes les étapes d'un bloc, les utilisateurs verront maintenant les données par tranche : 14 jours pour les plans et 30 étapes pour les parcours, avec la possibilité de charger plus en un clic. Cela devrait rendre l'expérience utilisateur beaucoup plus fluide.

## En bref

- MCP sans jeton par défaut, plus accessible.
- Affichage des plans et parcours amélioré par tranches.

## Et ensuite ?

Finaliser la documentation de ces changements pour les utilisateurs.

## Commits

- [`5b52892`](https://github.com/KingofNil/n2i-projet/commit/5b5289269ad78204e9fce7a201089ffb95b91c8f) [R0-11][R6-05] MCP : aucun jeton demandé, notice mise à jour — KingofNil
- [`bf0ca2b`](https://github.com/KingofNil/n2i-projet/commit/bf0ca2b467ff7227c8a0c2da4978fcfb62d80076) [R0-11][R2-10][R3-02] Plan et parcours très longs : affichage par tranches — KingofNil

<sub>+66 / -25 sur 4 fichier(s) · rédigé par gpt-4o-mini</sub>
