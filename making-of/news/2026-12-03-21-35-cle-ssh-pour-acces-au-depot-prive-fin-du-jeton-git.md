---
title: "Clé SSH pour accès au dépôt privé, fin du jeton GitHub"
date: 2026-12-03T21:35:01.269Z
type: avancee
branch: main
commits: [d0ebfd2]
---

# Clé SSH pour accès au dépôt privé, fin du jeton GitHub

> **Avancée** · 03/12/2026 22:35:01 · branche `main`

*La mise à jour permet désormais d'utiliser une clé SSH pour accéder au dépôt privé, simplifiant l'authentification.*

Dans notre dernier commit, nous avons remplacé l'utilisation du jeton GitHub par une clé SSH pour le clonage et le fetch de notre dépôt privé. Cette modification permet une gestion plus sécurisée et simplifiée, sans avoir à manipuler de jetons d'authentification.

Le fichier `README.md` a été mis à jour pour inclure de nouvelles instructions sur l'utilisation de la clé SSH pour accéder au dépôt. Cela devrait faciliter les étapes d'installation pour les membres de l'équipe et renforcer la sécurité de nos accès.

Dans le fichier `server.js`, des ajustements ont également été faits pour intégrer correctement la variable d'environnement `SSH_KEY`, rendant le système plus robuste face aux erreurs potentielles de configuration.

## En bref

- Passage à l'authentification par clé SSH
- Fin de la dépendance au jeton GitHub pour l'accès
- Améliorations notables des instructions et de la sécurité

## Et ensuite ?

Poursuivre les tests de la matrice et s'assurer que tout fonctionne correctement avec la nouvelle configuration

## Commits

- [`d0ebfd2`](https://github.com/KingofNil/n2i-projet/commit/d0ebfd229d2249e863a5323dcbd491acfb080555) [R0-05] Matrice : lecture du dépôt privé par clé de déploiement SSH — KingofNil

<sub>+11 / -5 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
