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

## 5. Recette de la version finale (v2)

Faite le 4 décembre 2026, entre 05:00 et 07:30, par Claude (assistant de l'équipe) à la demande de Jules, sur `main` à jour.
Les parties 1 à 4 décrivent l'état de 01:30 : elles sont gardées telles quelles.

### En ligne : `http://83.228.210.76`

L'appli répond depuis 06:47, avec déploiement automatique de `main` (vérifié : deux mises à jour reprises en moins de 2 minutes).
Un script ouvre chaque écran dans un téléphone simulé de 390 px, à l'adresse en ligne (passage de 07:00 à 07:11).
Colonne 1 : biome Désert. Colonne 2 : biome Banquise, en mode démo Svalbard.
Pour chaque écran : erreurs JavaScript, requêtes en échec, appels vers l'extérieur, débordement, texte de moins de 16 px, cibles de moins de 48 px, champs sans libellé, titre `h1`.

Légende : ✓ OK, ✗ cassé.

| Écran | Désert | Banquise (démo) | Remarque |
|---|---|---|---|
| Entrée `/` | ✓ | ✓ | Mène à /accueil/. |
| Accueil | ✓ | ✓ | Titre « Accueil ». |
| Inscription | ✓ | ✓ | Titre « Inscription ». |
| Votre plan | ✓ | ✓ | Titre « Votre plan ». |
| Météo | ✓ | ✓ | Titre « Météo ». |
| Mon parcours | ✓ | ✓ | Titre « Mon parcours ». |
| Carte | ✓ | ✓ | Titre « Carte ». |
| Mes tâches | ✓ | ✓ | Titre « Mes tâches ». |
| Mon sac | ✓ | ✓ | Titre « Mon sac ». |
| Tout va bien ? | ✓ | ✓ | Titre « Tout va bien ? ». |
| Mes stocks | ✓ | ✓ | Titre « Mes stocks ». |
| Rationnement | ✓ | ✓ | Titre « Rationnement ». |
| Urgence | ✓ | ✓ | Titre « Urgence ». |
| Réglages | ✓ | ✓ | Titre « Réglages ». |
| À propos | ✓ | ✓ | Titre « À propos ». |
| QG | ✓ | ✓ | Titre « QG ». |

Bilan en ligne : **32 ✓, 0 ✗** sur 16 écrans et 2 biomes.

Version terminal en ligne, `curl -sL 83.228.210.76`, à 06:50 :

| Route | Type | Temps | Lignes | Largeur max. | Résultat |
|---|---|---|---|---|---|
| `/` | `text/plain; charset=utf-8` | 0,06 s | 67 | 80 | ✓ |
| `/meteo` | `text/plain; charset=utf-8` | 0,27 s | 36 | 80 | ✓ |
| `/parcours` | `text/plain; charset=utf-8` | 0,26 s | 25 | 80 | ✓ |
| `/stocks` | `text/plain; charset=utf-8` | 0,27 s | 20 | 80 | ✓ |
| `/urgence` | `text/plain; charset=utf-8` | 0,30 s | 22 | 80 | ✓ |
| `/aide` | `text/plain; charset=utf-8` | 0,07 s | 19 | 80 | ✓ |

**Très long plan.** Au moment du passage, l'appli en ligne portait un plan d'essai Paris → Las Vegas de 455 jours.
Les écrans Plan et Parcours faisaient alors plus de 110 000 px de haut. Corrigé à 07:15 : affichage par tranches.
Revérifié en ligne à 07:19 : Plan, 14 jours puis un bouton (6 350 px) ; Parcours, 30 étapes puis un bouton (8 171 px).

Serveur MCP en ligne (`POST /mcp`), à 07:17 : aucun jeton demandé, `tools/list` renvoie les 10 outils.
Carte en ligne : `/api/tuile` renvoie bien une image du fond OpenStreetMap.

### En local, sur des copies isolées

| Contrôle | Résultat |
|---|---|
| 16 écrans × 2 biomes, mêmes mesures qu'en ligne, avec un plan réel Chamonix → Courmayeur | ✓ aucun défaut après correction |
| Serveur, API, curl et MCP : 42 contrôles en réseau réel, puis 42 en `HORS_LIGNE=1` | ✓ 0 échec |
| Carte, accueil, suivi, parcours, hors connexion : 12 contrôles au navigateur | ✓ 0 échec |
| Urgence, stocks, sac, tâches, vigilance, rations : 21 contrôles au navigateur | ✓ 20 ; le 21e échec venait du test, pas de l'appli |
| Plan de 455 jours et parcours de 465 étapes : 9 contrôles au navigateur | ✓ 0 échec |
| Lighthouse, accessibilité : 15 écrans × 3 biomes | ✓ 100 / 100 partout (`docs/accessibilite.md`) |
| Mémoire : 16 écrans dans Chrome 158 | ✓ 89,4 Mo au pire pour 300 permis (`docs/defis/ailes.md`) |

### Ce que cette recette a fait corriger

Les corrections sont listées dans le `CHANGELOG.md` (« Corrigé au contrôle final »). Les plus graves :
deux adresses qui arrêtaient le serveur, l'appui long SOS sans effet sur réseau lent ou hors connexion,
et le rationnement qui ne suivait pas le plan.

### Ce qui reste

- **Vrais téléphones (tests C et D) : toujours pas faits.** Tout est mesuré en téléphone simulé.
- **Pas de HTTPS.** En HTTP, le navigateur ne donne ni le GPS ni le mode hors connexion.
  En ligne, on se place avec le mode démo des Réglages. Le hors connexion n'a été vérifié qu'en local.
- **Port 8080 fermé** par le pare-feu du VPS : l'appli passe par le port 80.
- **Plan sans plafond de durée** : un trajet de 455 jours est accepté. Les écrans l'affichent par tranches.
- **Pré-alerte « Vous ne bougez plus »** : elle ne s'affiche jamais, le serveur ne l'annonce qu'une fois le seuil atteint.
- **Vidéo de démo (B-03) et installation sur l'écran d'accueil (B-02)** : pas faites.
- **Parcours** : le formulaire « décrire son parcours » ne change pas les étapes quand un plan existe.
- **GreenSkill** : les points 2 et 3 de l'issue #25 ne sont pas appliqués.
