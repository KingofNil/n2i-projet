---
title: "Nouvelle étape dans le parcours d'inscription : 5 étapes ajoutées"
date: 2026-12-03T22:50:26.282Z
type: avancee
branch: main
commits: [fbf281e, 63fcf67, 8ccc232]
---

# Nouvelle étape dans le parcours d'inscription : 5 étapes ajoutées

> **Avancée** · 03/12/2026 23:50:26 · branche `main`

*Le processus d'inscription a été structuré en cinq étapes, incluant la validation des champs essentiels et des alertes d'erreur.*

Le commit d'aujourd'hui a vu l'ajout d'une structure pour le formulaire d'inscription, désormais divisé en cinq étapes. Cela permet de guider l'utilisateur pas à pas, rendant l'expérience plus intuitive et moins accablante.

Les trois premières étapes incluent des champs obligatoires pour renseigner des informations personnelles telles que l'email, le téléphone, le nom et le prénom. Des validations ont été mises en place pour garantir l'exactitude des données saisies, comme la vérification du format des emails et des numéros de téléphone.

Il est également à noter qu'une alerte d'erreur s'affiche si les données ne respectent pas les règles définies, assurant ainsi un retour immédiat à l'utilisateur.

## En bref

- Formulaire d'inscription structuré en 5 étapes
- Validation des champs avec des messages d'erreur
- Amélioration de l'expérience utilisateur

## Et ensuite ?

Il faudra maintenant tester le fonctionnement des étapes et ajuster en fonction des retours utilisateurs.

## Commits

- [`fbf281e`](https://github.com/KingofNil/n2i-projet/commit/fbf281e5e41c43f6f5c57ea53694b2921b81be94) [R2-01.3] Inscription : validation des étapes 1 à 3 avec alerte, aria-invalid et focus — KingofNil
- [`63fcf67`](https://github.com/KingofNil/n2i-projet/commit/63fcf67aa40ac4f63f4e154226cc22540fd1fe61) [R2-01.2] Inscription : les 7 champs des étapes 1 à 3 avec labels et noms du contrat — KingofNil
- [`8ccc232`](https://github.com/KingofNil/n2i-projet/commit/8ccc2329c4f0201a68b5a34af21e6de08c5a8f7f) [R2-01.1] Inscription : structure du stepper en 5 étapes avec Continuer et Retour — KingofNil

<sub>+167 / -12 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
