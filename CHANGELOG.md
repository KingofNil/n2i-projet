# Journal des versions

## v1.0 — 4 décembre 2026, 07:15

Première version complète de « L'assistant de l'explorateur », par l'équipe 120F (B1 EPSI Lille).
Commencée le 3 décembre à 20:02, pendant la Nuit de l'Info 2026.

Bilan de la matrice à 01:38 : **50 tâches validées sur 55**. La 51e est cette version (R1-08).
188 commits dans `main`. Recette : `docs/recette-finale.md`.

### Ce qui marche

**L'appli mobile (13 écrans sur 14 construits)**

- **Entrée** (`/`) : inscription sans profil, accueil sinon. Message clair sans JavaScript.
- **Inscription** (`/inscription/`) : 5 étapes, dont mot de passe vérifié et choix du biome.
- **Accueil** (`/accueil/`) : jour de mission, température en grand, alerte la plus grave, prochaine étape, eau, bouton « Appeler le QG ».
- **Météo et alertes** (`/meteo/`) : prévisions par heure et sur 5 jours, alertes.
- **Mon parcours** (`/parcours/`) : étapes importantes et dangereuses, avec filtres.
- **Mes tâches** (`/taches/`) : tâches du jour à cocher.
- **Mon sac** (`/sac/`) : contrôle avant une sortie, objets obligatoires signalés.
- **Tout va bien ?** (`/vigilance/`) : tests de réflexe, de mémoire et de logique. Résultats envoyés, conseil donné, QG prévenu si besoin.
- **Mes stocks** (`/stocks/`) : stocks restants, perte déclarée, stocks bas signalés.
- **Rationnement** (`/rations/`) : combien manger et boire par jour.
- **Urgence** (`/urgence/`) : QG, 112, centre adapté le plus proche selon la situation.
- **Réglages** (`/reglages/`) : 6 biomes, couleurs changées tout de suite, biome proposé selon la position.
- **À propos** (`/a-propos/`) : équipe, licence MIT, crédits.

**Derrière l'écran**

- **API JSON persistante** (`/api/*`), conforme au contrat figé `contracts/api.md`.
- **Suivi** : position envoyée, immobilité détectée, centre prévenu.
- **Un seul serveur Node**, zéro dépendance, zéro build.
- **Contrôle automatique des fichiers** sur chaque Pull Request (`tools/verifier-fichiers.mjs`).
- **Déploiement automatique prêt** : `deploy/auto-deploy.sh` et sa notice `deploy/README.md`.

**Recette finale (01:30)**

- 14 écrans testés en émulation mobile, en Désert (390 px) et en Banquise (412 px).
- 13 ✓, 1 ○ (Carte), 0 ✗.
- Aucune erreur JavaScript, aucun débordement, aucune cible tactile de moins de 44 px.

### Ce qui ne marche pas encore

Nous préférons le dire clairement.

- **L'appli n'est pas en ligne sur le VPS.** `http://83.228.210.76:8080` ne répondait pas à 01:38. Le déploiement est prêt, mais pas encore lancé.
- **Pas testée sur de vrais téléphones.** La recette finale a été faite en émulation et en local.
- **Carte hors connexion** (`/carte/`) : écran encore vide (R3-04).
- **Hors connexion** : le service worker est enregistré, mais ne met rien en cache (R3-05).
- **Vibration** de l'accueil sur alerte grave : pas faite (R3-06).
- **Décrire son parcours** et recevoir les étapes : pas fait (R3-07). Le parcours affiché vient des données de test.
- **Accueil** : pas de titre `h1` pour les lecteurs d'écran.
- **Position** : sur une adresse `http://` hors `localhost`, le navigateur bloque la géolocalisation.
- **Correctifs GreenSkill** pour l'API, le curl et `app.js` : proposés (issues #25 et #26), pas encore appliqués.
- **Bonus** non faits : écran du QG, installation de l'appli (manifeste), vidéo de démo, test d'accessibilité complet.

### Les défis

| Défi | Ce que nous rendons | Où |
|---|---|---|
| **Sujet national** | Appli mobile sur les 3 axes : check-lists, cockpit, télé-assistance. | `docs/rendus/national.md` |
| **curl-moi ça** | Version terminal en `text/plain`, 80 colonnes max., 6 routes, 0,04 s en local. | `docs/rendus/curl.md`, `app/curl/` |
| **IA qu'à demander** | Serveur MCP, 7 outils, actions avec confirmation, jeton et limites d'appels. | `docs/rendus/mcp.md`, `app/mcp/` |
| **GreenSkill** | Skill `/greenskill-analyser`. Sur notre code : 9 problèmes trouvés, − 78 % de processus git. | `docs/rendus/greenskill.md`, `.claude/skills/greenskill-analyser/` |
| **Making-of** | Journal écrit par une IA à chaque push : 47 news à 01:38. | `docs/rendus/making-of.md`, `making-of/` |
| **Prends tes ailes** | 62,3 Mo au pire par écran, pour 300 Mo permis. Polices allégées de 22 %. | `docs/rendus/ailes.md`, `docs/defis/ailes.md` |
