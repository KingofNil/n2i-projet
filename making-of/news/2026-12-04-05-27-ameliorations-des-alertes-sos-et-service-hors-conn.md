---
title: "Améliorations des alertes SOS et service hors connexion"
date: 2026-12-04T05:27:48.629Z
type: avancee
branch: main
commits: [a4c317c]
---

# Améliorations des alertes SOS et service hors connexion

> **Avancée** · 04/12/2026 06:27:48 · branche `main`

*Des ajustements ont été réalisés sur le mécanisme SOS et le service worker, renforçant l'application sur les réseaux lents.*

Aujourd'hui, nous avons effectué des changements cruciaux concernant le signalement d'alerte SOS. Auparavant, une longue pression sur le bouton renvoyait l'utilisateur vers une page sans alerte en cas de lenteur du réseau. Désormais, après un appui de 2 secondes, le lien passe directement en ?sos=1, garantissant qu'une alerte sera toujours envoyée, même si la page met un peu plus de temps à charger.

En parallèle, le service worker a été mis à jour pour inclure le fichier '/sac/check.js' dans la mise en cache. Cela signifie que lors de vérifications du matin en mode hors connexion, l'application pourra fonctionner correctement, ce qui représente un pas en avant pour l'expérience utilisateur dans des conditions réseau défavorables.

## En bref

- Amélioration du mécanisme SOS sur réseau lent
- Service worker désormais opérationnel hors connexion
- Consolidation de l'expérience utilisateur

## Et ensuite ?

Suite à ces changements, l'équipe se concentrera sur d'autres tests d'ergonomie et de fiabilité.

## Commits

- [`a4c317c`](https://github.com/KingofNil/n2i-projet/commit/a4c317c55c4711fde2966ba0c7c463a61f2accc2) [R0-11] Contrôle final · SOS fiable sur réseau lent, check du matin hors connexion — KingofNil

<sub>+4 / -2 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
