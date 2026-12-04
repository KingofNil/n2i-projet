---
title: "Mise à jour du service worker : nouvelle version pour plus de cache"
date: 2026-12-04T03:48:32.342Z
type: avancee
branch: main
commits: [44e9cef]
---

# Mise à jour du service worker : nouvelle version pour plus de cache

> **Avancée** · 04/12/2026 04:48:32 · branche `main`

*Nous avons mis à jour le service worker pour gérer correctement le cache des ressources en mode hors ligne.*

La mise à jour de ce jour concerne le service worker, qui s'occupe de la gestion du cache dans l'application. Le nom du cache a été changé pour 'n2i-v3', afin de prendre en compte les dernières fonctionnalités intégrées, notamment l'écran de plan et l'API hors ligne.

Cette amélioration permettra à l'application de mieux gérer les requêtes API en cas de perte de connexion. En effet, elle essayera d'abord d'accéder à la version en ligne des données, puis se tournera vers le cache, même en cas d'erreur, ce qui est crucial pour l'expérience utilisateur durant les situations de réseau faible.

## En bref

- Changement de NOM_CACHE à 'n2i-v3'
- Gestion améliorée des requêtes API en mode hors ligne

## Et ensuite ?

Intégrer d'autres fonctionnalités en prévision de tests utilisateurs

## Commits

- [`44e9cef`](https://github.com/KingofNil/n2i-projet/commit/44e9cef420c5c0140312222cb9e090cc0ffaa57d) [R3-11.1] service worker : cache n2i-v3, écran plan, ondes et API hors ligne sans paramètres — carthxr

<sub>+10 / -5 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
