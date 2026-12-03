# Recette du Merge 1

Propriétaire : Timothé (R1), tâche R1-04.
Date : 4 décembre 2026, 00:30, sur `main` à jour.

## Comment

- Serveur : `node app/server.js`, puis `http://localhost:8080/<ecran>/`.
- Edge piloté par script, écran de 390 × 844 px, mode mobile.
- Un profil de test posé dans le localStorage (`n2i.profil`).
- Relevé par écran : contenu, erreurs JavaScript, requêtes en échec, débordement.

Bilan : 13 écrans, **8 ✓ OK, 5 ○ vides, 0 ✗ cassé**.
Aucune erreur JavaScript, aucune requête en échec, aucun débordement à 390 px.

## Écran par écran

| Écran | Propriétaire (rôle) | État | Remarque |
|---|---|---|---|
| Accueil `/accueil/` | Arthur C. (R3) | ✓ OK | Jour 3 sur 121, 47 °C, alerte chaleur, étape, eau, bouton QG. Pas de titre `h1`. |
| Météo `/meteo/` | Arthur C. (R3) | ○ vide | « Écran à construire ». R3-02 en retard, branche pas mergée. |
| Parcours `/parcours/` | Arthur C. (R3) | ○ vide | « Écran à construire ». R3-03 en retard. |
| Carte `/carte/` | Arthur C. (R3) | ○ vide | « Écran à construire ». R3-04 prévue avant 03:30. |
| Inscription `/inscription/` | Jules (R2) | ✓ OK | Étape 1 sur 5 : mail, téléphone, Continuer. |
| Réglages `/reglages/` | Jules (R2) | ✓ OK | 6 biomes, choix marqué « ✓ Choisi », bouton position. |
| Tâches `/taches/` | Jules (R2) | ✓ OK | 6 tâches avec heure, « ✓ Faite » ou « ○ À faire ». |
| Sac `/sac/` | Jules (R2) | ✓ OK | 8 objets, « ! Obligatoire », alerte « Il manque 6 objets ». |
| Vigilance `/vigilance/` | Sasha (R4) | ✓ OK | « Tout va bien ? » : réflexe, mémoire, logique. |
| Stocks `/stocks/` | Sasha (R4) | ○ vide | « Écran à construire ». R4-05 en retard. |
| Rations `/rations/` | Sasha (R4) | ○ vide | « Écran à construire ». R4-06 prévue avant 03:30. |
| Urgence `/urgence/` | Arthur P. (R5) | ✓ OK | QG, 112, 5 situations, suivi « OK ». |
| À propos `/a-propos/` | Timothé (R1) | ✓ OK | Équipe, projet, licence MIT, crédits, lien making-of. |

## À corriger avant 03:30

- **R3 (Arthur C.)** : merger Météo et Parcours, construire la Carte. Ajouter un `h1` à l'Accueil. Retirer « Propriétaire : Timothé » des écrans vides.
- **R4 (Sasha)** : merger Stocks, construire Rations.
