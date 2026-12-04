# Recette finale

Propriétaire : Timothé (R1), tâche R1-07.
Date : 4 décembre 2026, à partir de 01:30.

## 1. Version terminal (curl)

Critères du défi : `text/plain`, 80 colonnes au maximum, réponse en moins de 10 s.

### En local (`node app/server.js`), 01:30

Commande : `curl -sL --max-time 10 -w "\n%{content_type} %{time_total}s\n" http://localhost:8080`

| Route | Code | Type | Temps | Lignes | Largeur max. | Résultat |
|---|---|---|---|---|---|---|
| `/` | 200 | `text/plain; charset=utf-8` | 0,04 s | 66 | 80 | ✓ OK |
| `/meteo` | 200 | `text/plain; charset=utf-8` | 0,02 s | 35 | 80 | ✓ OK |
| `/parcours` | 200 | `text/plain; charset=utf-8` | 0,003 s | 24 | 80 | ✓ OK |
| `/stocks` | 200 | `text/plain; charset=utf-8` | 0,004 s | 19 | 80 | ✓ OK |
| `/urgence` | 200 | `text/plain; charset=utf-8` | 0,003 s | 21 | 80 | ✓ OK |
| `/aide` | 200 | `text/plain; charset=utf-8` | 0,003 s | 18 | 80 | ✓ OK |

### Sur le VPS (`http://83.228.210.76:8080`)

| Heure | Résultat |
|---|---|
| 01:29 | ✗ Pas de réponse en 10 s. L'appli n'est pas encore déployée (la matrice répond sur `:8420`). |
| À refaire | Après le déploiement par R6 (`deploy/README.md`). |

## 2. Téléphones

Deux vrais téléphones, deux biomes différents, chaque écran parcouru.

| | Téléphone 1 | Téléphone 2 |
|---|---|---|
| Modèle et navigateur | à remplir | à remplir |
| Adresse testée | à remplir | à remplir |
| Biome | à remplir | à remplir |

Légende : ✓ OK, ○ vide, ✗ cassé.

| Écran | Téléphone 1 | Téléphone 2 | Remarque |
|---|---|---|---|
| Entrée `/` (sans profil) | à tester | à tester | |
| Inscription `/inscription/` | à tester | à tester | |
| Accueil `/accueil/` | à tester | à tester | |
| Météo `/meteo/` | à tester | à tester | |
| Parcours `/parcours/` | à tester | à tester | Vide sur `main` à 01:29. |
| Carte `/carte/` | à tester | à tester | Vide sur `main` à 01:29. |
| Tâches `/taches/` | à tester | à tester | |
| Sac `/sac/` | à tester | à tester | |
| Vigilance `/vigilance/` | à tester | à tester | |
| Stocks `/stocks/` | à tester | à tester | |
| Rations `/rations/` | à tester | à tester | |
| Urgence `/urgence/` | à tester | à tester | |
| Réglages `/reglages/` | à tester | à tester | |
| À propos `/a-propos/` | à tester | à tester | |

## 3. À corriger

À remplir après les tests.
