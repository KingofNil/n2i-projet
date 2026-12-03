# Recette

Propriétaire : Timothé (R1). Une section par recette.

## Recette du Merge 1 (R1-04)

Faite le 4 décembre 2026 vers 00:50, sur `main` à jour (commit `e265acb`).

### Comment

- Serveur lancé avec `node app/server.js`, puis `http://localhost:8080/<ecran>/`.
- Navigateur Edge piloté par script, écran de 390 × 844 px, mode mobile.
- Un profil de test posé dans le localStorage (`n2i.profil`).
- Pour chaque écran : contenu affiché, erreurs JavaScript, requêtes en échec, débordement horizontal.

### Résultat global

- 13 écrans testés : **8 OK, 5 vides, 0 cassé**.
- Aucune erreur JavaScript. Aucune requête en échec.
- Aucun débordement horizontal à 390 px.

### Écran par écran

| Écran | URL | Constat | Remarque |
|---|---|---|---|
| Accueil | `/accueil/` | OK | Jour 3 sur 121, 47 °C, alerte coup de chaleur, étape, eau, bouton QG. Pas de titre `h1`. |
| Météo | `/meteo/` | Vide | « Écran à construire » (R3-02). Branche `arthur-c/R3-02-meteo` pas encore mergée. |
| Parcours | `/parcours/` | Vide | « Écran à construire » (R3-03). |
| Carte | `/carte/` | Vide | « Écran à construire » (R3-04, prévu avant 03:30). |
| Inscription | `/inscription/` | OK | Étape 1 sur 5 : mail, téléphone, bouton Continuer. |
| Réglages | `/reglages/` | OK | 6 biomes, choix actuel marqué « ✓ Choisi », bouton position. |
| Tâches | `/taches/` | OK | 6 tâches avec heure, état « ✓ Faite » ou « ○ À faire ». |
| Sac | `/sac/` | OK | 8 objets, pastilles « ! Obligatoire », alerte « Il manque 6 objets ». |
| Vigilance | `/vigilance/` | OK | « Tout va bien ? » : 3 tests de 30 s (réflexe, mémoire, logique). |
| Stocks | `/stocks/` | Vide | « Écran à construire » (R4-05). |
| Rations | `/rations/` | Vide | « Écran à construire » (R4-06, prévu avant 03:30). |
| Urgence | `/urgence/` | OK | Appeler le QG, appeler le 112, 5 situations, suivi « OK ». |
| À propos | `/a-propos/` | OK | Équipe, projet, licence MIT, crédits, lien making-of. |

### À signaler

- **En retard (prévus avant 00:30) :** Météo (R3-02), Parcours (R3-03), Stocks (R4-05).
- Les écrans vides de R3 affichent « Propriétaire : Timothé ». Ce texte est périmé : R3 n'est pas mon rôle.
- Accueil : ajouter un titre `h1`, même caché, pour les lecteurs d'écran.
