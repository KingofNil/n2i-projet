---
title: "Les inscriptions prennent forme : mot de passe en direct"
date: 2026-12-03T22:58:07.533Z
type: avancee
branch: main
commits: [dd5f6a4, e908151]
---

# Les inscriptions prennent forme : mot de passe en direct

> **Avancée** · 03/12/2026 23:58:07 · branche `main`

*Nous avons enrichi la page d'inscription avec une étape dédiée au mot de passe, incluant des règles en temps réel.*

Dans notre quête d'une meilleure expérience utilisateur, nous avons ajouté une section pour la saisie du mot de passe sur la page d'inscription. L'utilisateur peut maintenant visualiser le mot de passe grâce à un bouton 'Afficher', ce qui facilite sa vérification.

De plus, quatre règles de validation du mot de passe sont affichées en temps réel : longueur, présence d'une majuscule, d'un chiffre et d'un caractère spécial. Cela permet aux utilisateurs de savoir immédiatement si leur mot de passe respecte les critères requis, un ajout qui renforce la sécurité.

Les engagements de non-stockage du mot de passe dans le localStorage ou les logs, ainsi que la suppression complète des données sensibles avant toute redirection, assurent la protection des informations de l'utilisateur.

## En bref

- Ajout d'un champ de mot de passe avec affichage en direct
- Validation instantanée grâce à quatre règles
- Aucune donnée sensible stockée sur le système

## Commits

- [`dd5f6a4`](https://github.com/KingofNil/n2i-projet/commit/dd5f6a4af7769e63adebf35204975dda58c89020) [R2-02.2] Inscription : envoi du profil à POST /api/profil puis accueil, sans stocker le mot de passe — KingofNil
- [`e908151`](https://github.com/KingofNil/n2i-projet/commit/e908151eeab8f3698167fc6966399bc0af200c55) [R2-02.1] Inscription : étape mot de passe avec 4 règles en direct et bouton Afficher — KingofNil

<sub>+96 / -3 sur 3 fichier(s) · rédigé par gpt-4o-mini</sub>
