---
title: "Des polices allégées et auto-hébergées pour l'appli"
date: 2026-12-03T23:30:12.100Z
type: avancee
branch: main
commits: [eb69dbe, e46f413]
---

# Des polices allégées et auto-hébergées pour l'appli

> **Avancée** · 04/12/2026 00:30:12 · branche `main`

*Nous avons réduit notre dépendance à Google Fonts en auto-hébergeant des polices, allégeant ainsi notre application.*

Aujourd'hui, l'équipe a réussi à mettre en place des polices auto-hébergées pour l'application, passant de Google Fonts à des fichiers locaux. Cela a permis de réduire le poids des requêtes et d'éliminer les dépendances externes, ce qui est une avancée cruciale pour la performance.

Le bilan est plutôt positif, avec une réduction de 16,1 Ko (soit 22%) dans le poids des fichiers transférés. Auparavant, nous avions quatre requêtes vers Google Fonts, maintenant, nous n'avons plus aucune. Cela améliore non seulement la vitesse de chargement, mais renforce également notre indépendance technologique.

Un nouveau document a été créé pour détailler ce défi, incluant les mesures de performance avant et après la transition. Cela nous permettra de mieux suivre nos progrès et d'informer l'équipe sur les impacts de ces changements.

## En bref

- Passage à des polices auto-hébergées
- Réduction de 16,1 Ko dans les fichiers transférés
- Aucune requête vers Google Fonts

## Et ensuite ?

Exploration d'autres domaines pour optimiser les performances

## Commits

- [`eb69dbe`](https://github.com/KingofNil/n2i-projet/commit/eb69dbef8bc8b80e9f6a438a615dcb0af901253e) [R2-07.2] Doc Prends tes ailes : polices passées de 73,6 Ko à 57,5 Ko, zéro requête Google — KingofNil
- [`e46f413`](https://github.com/KingofNil/n2i-projet/commit/e46f4138a51496eed74212c811f47032870333a3) [R2-07.1] Polices auto-hébergées en woff2 latin : plus aucune requête vers Google Fonts — KingofNil

<sub>+290 / -4 sur 6 fichier(s) · rédigé par gpt-4o-mini</sub>
