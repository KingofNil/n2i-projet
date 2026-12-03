---
title: "Mesures de mémoire : l'appli reste bien en dessous de la limite"
date: 2026-12-03T23:36:33.818Z
type: avancee
branch: main
commits: [d975186, 6db1e47]
---

# Mesures de mémoire : l'appli reste bien en dessous de la limite

> **Avancée** · 04/12/2026 00:36:33 · branche `main`

*Les mesures récentes montrent que notre appli utilise moins de 63 Mo de mémoire, bien en deçà de la limite de 300 Mo.*

Suite à un engagement de l'équipe, nous avons testé la mémoire utilisée par notre application sur différents écrans. Le résultat est plutôt encourageant : le maximum mesuré est de 62,3 Mo sur l'écran des Réglages, restant sous la barre des 300 Mo fixée. Cela prouve que nos optimisations portent leurs fruits.

Chaque écran a été mesuré méthodiquement sur un simulateur, et nous avons fait le point sur les techniques utilisées pour atteindre cet excellent résultat. Par exemple, nous n'utilisons aucun framework, et notre approche s'articule uniquement autour de HTML, CSS et JavaScript natifs. Cela minimise le poids de l'application.

Les détails fournis dans notre nouveau document 'Prends tes ailes' montrent que tous les écrans sont optimisés et que nous avons par ailleurs évité le recours à des images lourdes grâce à l'utilisation de SVG. Cela nous permet de rester agiles et réactifs, tout en offrant une expérience fluide aux utilisateurs.

## En bref

- Mémoire maximale mesurée : 62,3 Mo
- Aucun écran n'atteint la limite de 300 Mo
- Optimisations techniques rendues possibles par l'absence de frameworks

## Et ensuite ?

Poursuivre les optimisations et préparer la mise en production des dernières améliorations

## Commits

- [`d975186`](https://github.com/KingofNil/n2i-projet/commit/d975186b81fcd81ca02a5a9f9a8ee60e834fb9a5) [R2-08.2] Doc Prends tes ailes : 62 Mo au plus face aux 300 Mo, et nos techniques vérifiées — KingofNil
- [`6db1e47`](https://github.com/KingofNil/n2i-projet/commit/6db1e470e1385436c35aabad9a3e98f05112431e) [R2-08.1] Mémoire mesurée sur les 14 écrans : 62 Mo au plus, sous les 300 Mo — KingofNil

<sub>+66 / -0 sur 1 fichier(s) · rédigé par gpt-4o-mini</sub>
