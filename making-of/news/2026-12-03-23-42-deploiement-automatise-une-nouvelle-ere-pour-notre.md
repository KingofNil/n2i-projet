---
title: "Déploiement automatisé : une nouvelle ère pour notre appli"
date: 2026-12-03T23:42:34.910Z
type: avancee
branch: main
commits: [90c0f8b, a3ac164]
---

# Déploiement automatisé : une nouvelle ère pour notre appli

> **Avancée** · 04/12/2026 00:42:34 · branche `main`

*Nous avons ajouté un système de déploiement automatique, facilitant les mises à jour de l'application sur le VPS.*

Aujourd'hui, nous avons mis en place un script de déploiement automatique qui vérifie toutes les 60 secondes si des modifications ont été apportées à la branche principale de notre dépôt. En cas de changement, il met à jour le serveur et redémarre l'application, rendant ainsi les déploiements plus fluides et moins sujet aux erreurs humaines.

Nous avons également documenté cette procédure dans un nouveau fichier `README.md`, précisant les étapes à suivre, y compris la configuration SSH nécessaire pour le déploiement. Cela devrait permettre à toute personne ayant accès au VPS d'effectuer des déploiements rapidement, sans intervention technique lourde.

Ces ajouts visent à réduire le temps et l'effort nécessaires pour maintenir notre application à jour, tout en assurant un suivi clair des déploiements grâce à un fichier de log.

## En bref

- Nouveau système de déploiement automatique mis en place.
- Documentation complète pour déployer l'appli sur le VPS.
- Réduction de l'intervention manuelle lors des mises à jour.

## Et ensuite ?

Tests du script de déploiement sur le serveur pour assurer sa fiabilité.

## Commits

- [`90c0f8b`](https://github.com/KingofNil/n2i-projet/commit/90c0f8bf783c17e3044b0de8cad99ae3143f4969) [R1-05.2] notice de déploiement sur le VPS : clé, clone, pm2, port 8080 et vérification — Timothé Desprez
- [`a3ac164`](https://github.com/KingofNil/n2i-projet/commit/a3ac164baff095b2b7f20cdf28eaead88042b334) [R1-05.1] script de déploiement automatique : fetch toutes les 60 s, reset et pm2 restart si main a bougé — Timothé Desprez

<sub>+169 / -0 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
