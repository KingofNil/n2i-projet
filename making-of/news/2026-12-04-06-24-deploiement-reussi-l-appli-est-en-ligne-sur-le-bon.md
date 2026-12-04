---
title: "Déploiement réussi : l'appli est en ligne sur le bon port"
date: 2026-12-04T06:24:57.438Z
type: avancee
branch: main
commits: [7390d7c]
---

# Déploiement réussi : l'appli est en ligne sur le bon port

> **Avancée** · 04/12/2026 07:24:57 · branche `main`

*L'application est désormais accessible en ligne via le port 80 après quelques réglages nécessaires.*

Aujourd'hui, nous avons mis en ligne l'application sur le port 80 avec l'adresse http://83.228.210.76, ce qui corrige une erreur de configuration précédente. Le port 8080, annoncé initialement, est fermé par le pare-feu et nécessite un mot de passe sudo pour être utilisé.

Pour contourner ce problème, un relais pm2 a été mis en place, ce qui permet de rediriger l'accès du port 80 vers l'application. Les étapes pour restaurer le montage initial sont aussi documentées, ce qui facilitera la gestion du déploiement à l'avenir.

De plus, rappelons que le protocole MCP fonctionne sans l'exigence d'un jeton, permettant un accès simplifié. Cependant, l'application ne propose pas encore de HTTPS, ce qui signifie que certaines fonctionnalités comme le GPS et le mode hors connexion ne sont pas disponibles.

## En bref

- Application en ligne sur le port 80.
- Relais pm2 pour pallier la fermeture du port 8080.
- MCP accessible sans jeton.

## Commits

- [`7390d7c`](https://github.com/KingofNil/n2i-projet/commit/7390d7c13f415fe94c3308b7b77528d2504458b9) [R0-12] Déploiement : ce qui tourne réellement sur le VPS — KingofNil

<sub>+15 / -0 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
