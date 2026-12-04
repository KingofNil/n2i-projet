---
title: "Mesure des performances : des chiffres à la hausse pour l'appli"
date: 2026-12-04T05:53:07.303Z
type: avancee
branch: main
commits: [710dbb3]
---

# Mesure des performances : des chiffres à la hausse pour l'appli

> **Avancée** · 04/12/2026 06:53:07 · branche `main`

*Une nouvelle évaluation des performances a été réalisée, illustrant l'évolution des mesures de mémoire de l'application au fil du temps.*

Ce matin, une mesure de performance approfondie a été effectuée, assurant que toutes les pages de l'application restent bien en deçà de la limite fatidique de 300 Mo. La version finale affiche un pic à 89,4 Mo pour l'écran d'inscription, mais rassurez-vous, cela reste plus de trois fois sous la limite permise.

La mesure a été réalisée sur un véritable navigateur Chrome, avec un service worker actif et une carte d'OpenStreetMap fonctionnelle. Cela signifie que nous avons des données plus réalistes, même si on utilise encore un simulateur de téléphone. Pas d'erreurs JavaScript ont été signalées pendant l'évaluation, ce qui est un bon signe.

Nous avons également mis à jour la documentation des performances avec ces nouvelles mesures, pour permettre une meilleure compréhension de notre application par l'équipe et les utilisateurs. Notez que les limites de ces mesures sont clairement indiquées : aucune évaluation sur des appareils réels n'a encore été réalisée.

## En bref

- Version finale à 89,4 Mo au pire pour l'écran d'inscription
- Aucune erreur JavaScript détectée
- Mesures actualisées dans la documentation

## Et ensuite ?

Prévoir des tests sur de vrais appareils pour valider les performances

## Commits

- [`710dbb3`](https://github.com/KingofNil/n2i-projet/commit/710dbb3529b40fb6d1618a0fa3bb3f12e782d232) [R2-08] Prends tes ailes : mesure de la version finale (16 écrans, 89,4 Mo au pire) — KingofNil

<sub>+53 / -9 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
