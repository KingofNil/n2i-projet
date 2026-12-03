---
title: "Contrôle des fichiers : une nouvelle sécurité pour les PR"
date: 2026-12-03T23:02:47.242Z
type: avancee
branch: main
commits: [7a5258e, 75b25d4, d9c3874]
---

# Contrôle des fichiers : une nouvelle sécurité pour les PR

> **Avancée** · 04/12/2026 00:02:47 · branche `main`

*Nous avons mis en place un workflow GitHub pour s'assurer que seuls les fichiers autorisés sont modifiés dans chaque tâche.*

Dans un effort d'amélioration continue, nous avons ajouté un nouveau workflow dans notre dépôt GitHub. Ce workflow vérifie que les fichiers modifiés lors des pull requests correspondent bien à ceux autorisés par tâche. Cela vise à renforcer la qualité du code et à éviter les changements non désirés.

Concrètement, un script de vérification a été intégré, s'assurant que chaque branche possède un identifiant de tâche valide et que les fichiers modifiés figurent bien sur la liste des fichiers autorisés. Si un fichier inapproprié est détecté, le processus informe immédiatement le développeur.

Ce changement devrait réduire les erreurs humaines lors des contributions et permettre une meilleure visibilité sur les modifications apportées par chaque tâche, tout en assurant une conformité stricte avec les directives établies.

## En bref

- Nouveau workflow GitHub pour le contrôle des fichiers
- Vérification des fichiers autorisés par tâche
- Meilleure qualité de code attendue

## Et ensuite ?

Se préparer à ajuster le script en fonction des retours de l'équipe

## Commits

- [`7a5258e`](https://github.com/KingofNil/n2i-projet/commit/7a5258eb2e649fca92f191b98d2d9a696aa3d0d2) [R1-02.2] récupère origin/main avant le diff dans la PR — Timothé Desprez
- [`75b25d4`](https://github.com/KingofNil/n2i-projet/commit/75b25d488852d71f0aebe23d305a3f21fedf633d) [R1-02.2] workflow GitHub Actions de contrôle des fichiers sur PR — Timothé Desprez
- [`d9c3874`](https://github.com/KingofNil/n2i-projet/commit/d9c387481de84281e839d16bff993cfccd53ddad) [R1-02.1] script de contrôle des fichiers autorisés par tâche — Timothé Desprez

<sub>+87 / -0 sur 2 fichier(s) · rédigé par gpt-4o-mini</sub>
