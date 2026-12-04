# Recette finale

Propriétaire : Timothé (R1), tâche R1-07.
Date : 4 décembre 2026, 01:30, sur `main` à jour.

## 1. Téléphones et navigateurs testés

| Test | Appareil | Navigateur | Largeur | Biome | Adresse |
|---|---|---|---|---|---|
| A | iPhone simulé (émulation) | Edge, identité Safari iOS 18 | 390 px | Désert | `http://localhost:8080` |
| B | Android simulé (émulation) | Edge, identité Chrome Android 14 | 412 px | Banquise | `http://localhost:8080` |
| C | Vrai téléphone 1 | à remplir | — | à remplir | à remplir |
| D | Vrai téléphone 2 | à remplir | — | à remplir | à remplir |

Tests A et B : Edge piloté par script, mode mobile et tactile, écran par écran.
Pour chaque écran : biome appliqué, erreurs JavaScript, requêtes en échec, débordement, cibles de moins de 44 px.
Tests C et D : **pas encore faits**. Le VPS ne répond pas à 01:31.

## 2. Écran par écran

Légende : ✓ OK, ○ vide, ✗ cassé.

| Écran | A (Désert) | B (Banquise) | C | D | Remarque |
|---|---|---|---|---|---|
| Entrée `/` sans profil | ✓ | ✓ | | | Mène bien à l'inscription. |
| Inscription `/inscription/` | ✓ | ✓ | | | Étape 1 sur 5. Couleurs du désert avant le choix du biome : normal. |
| Accueil `/accueil/` | ✓ | ✓ | | | Le bouton fixe « Appeler le QG » couvre un raccourci. Visible après défilement. |
| Météo `/meteo/` | ✓ | ✓ | | | |
| Parcours `/parcours/` | ✓ | ✓ | | | 7 étapes, dont 3 dangereuses, filtres icône + mot. |
| Carte `/carte/` | ○ | ○ | | | « Écran à construire » (R3-04). |
| Tâches `/taches/` | ✓ | ✓ | | | |
| Sac `/sac/` | ✓ | ✓ | | | |
| Vigilance `/vigilance/` | ✓ | ✓ | | | |
| Stocks `/stocks/` | ✓ | ✓ | | | |
| Rations `/rations/` | ✓ | ✓ | | | |
| Urgence `/urgence/` | ✓ | ✓ | | | |
| Réglages `/reglages/` | ✓ | ✓ | | | |
| À propos `/a-propos/` | ✓ | ✓ | | | |

Bilan A et B : **13 ✓, 1 ○, 0 ✗.**
Aucune erreur JavaScript. Aucune requête en échec. Aucun débordement horizontal. Aucune cible de moins de 44 px.
Le biome change bien les couleurs : encre `#383100` en Désert, `#0B2545` en Banquise.

## 3. Version terminal (curl)

Critères du défi : `text/plain`, 80 colonnes au maximum, moins de 10 s.

### En local, 01:30

Commande : `curl -sL --max-time 10 -w "\n%{content_type} %{time_total}s\n" http://localhost:8080`

| Route | Type | Temps | Lignes | Largeur max. | Résultat |
|---|---|---|---|---|---|
| `/` | `text/plain; charset=utf-8` | 0,04 s | 66 | 80 | ✓ |
| `/meteo` | `text/plain; charset=utf-8` | 0,02 s | 35 | 80 | ✓ |
| `/parcours` | `text/plain; charset=utf-8` | 0,003 s | 24 | 80 | ✓ |
| `/stocks` | `text/plain; charset=utf-8` | 0,004 s | 19 | 80 | ✓ |
| `/urgence` | `text/plain; charset=utf-8` | 0,003 s | 21 | 80 | ✓ |
| `/aide` | `text/plain; charset=utf-8` | 0,003 s | 18 | 80 | ✓ |

### Sur le VPS (`http://83.228.210.76:8080`)

| Heure | Résultat |
|---|---|
| 01:29 | ✗ Pas de réponse en 10 s. |
| 01:31 | ✗ Pas de réponse en 10 s. L'appli n'est pas déployée. La matrice répond sur `:8420`. |

## 4. À corriger

- **R6 (Maixent)** : déployer l'appli sur le VPS (`deploy/README.md`), avec un `MCP_TOKEN`.
- **R3 (Arthur C.)** : construire la Carte (R3-04).
- **R1 (Timothé)** : refaire le curl sur le VPS et tester 2 vrais téléphones après le déploiement.
