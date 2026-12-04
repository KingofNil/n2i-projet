# Journal des versions

## v2.0 — vendredi 4 décembre

La v2 passe l'appli aux **données réelles, partout dans le monde**. Lancée à 04:00 (fondations R0-11 posées à 03:42).
Seul notre serveur appelle les services extérieurs (`app/api/externe.js`), avec cache et délai.
Sans réseau, chaque route se replie sur les données d'exemple et renvoie `"source": "mock"`.

Depuis, sont entrés dans `main` : le mode démo dans les Réglages (R2-11), la carte v2 avec fond OpenStreetMap (R3-10),
le hors connexion v2 (R3-11) et l'écran du QG (B-01). Pas encore dans `main` : le HTTPS (R0-12).

### Corrigé au contrôle final (05:00 – 07:00)

- **Serveur** : deux adresses piégées (`GET //`) arrêtaient le process. Elles répondent 400.
- **SOS** : sur réseau lent, l'appui de 2 s n'envoyait aucune alerte. Corrigé.
- **Plan** : le rationnement suit le plan ; l'arrivée reste la dernière étape.
- **curl** : météo du plan en cours, adresse réelle dans les exemples.
- **MCP** : `secours_du_point` donne le 15, le 17 et le 18 ; un lot d'appels compte dans la limite.
- **API** : 413 au-delà de 64 Ko, date de plan impossible refusée, suivi mis à jour après un test.
- **Écrans** : titre `h1` sur l'accueil, alertes météo répétées regroupées, repère `<main>` sur l'inscription.
- **Hors connexion** : le check du matin est en cache (cache `n2i-v4`).
- **Carte et accueil** : le cap et la prochaine étape suivent le jour en cours du plan ; plus de position par défaut dessinée.
- **Urgence** : l'appui long SOS marche hors connexion, bouton « Renvoyer l'alerte », coordonnées et SMS sans attendre les secours.
- **Stocks, sac, tâches** : liens permanents vers Stocks et Rationnement, perte plus grande que le stock refusée, coche faite sans réseau renvoyée.
- **Charte** : la fin de chaque page reste lisible au-dessus du bouton SOS.
- **Sobriété** (B-04) : deux fonctions allégées après l'analyse GreenSkill.
- **Plan et parcours** : un très long plan (455 jours) s'affiche par tranches, avec un bouton pour la suite.
- **MCP** : aucun jeton n'est demandé. `MCP_TOKEN` reste une option du serveur.
- **En ligne** : appli publiée à 06:47 sur `http://83.228.210.76`, avec déploiement automatique de `main`.
- **Mesures finales** : accessibilité 100 / 100 sur 15 écrans et 3 biomes (`docs/accessibilite.md`), mémoire 89,4 Mo au pire (`docs/defis/ailes.md`).

### Ajouté

- **Fondations v2** (R0-11) : contrat v2, un module d'API par domaine, position commune, mode démo à 6 lieux, barre du bas, bouton SOS.
- **Recherche de lieu réelle** (R6-08) : `/api/geo` interroge Open-Meteo Geocoding.
- **Itinéraire à pied réel** (R6-08) : Valhalla, trace réduite à 200 points, altitudes Open-Meteo. Repli en ligne droite.
- **Plan de marche** (R6-09) : `POST /api/plan` assemble itinéraire, altitudes, météo et points d'eau.
  Durée par Naismith ou Aitken, jours de durée égale, eau, nourriture, dangers et liste de sac.
  Le plan met à jour le parcours et la mission du profil.
- **Écran « Votre plan »** (R3-08, `/plan/`) : résumé, profil d'altitude SVG, eau, nourriture, dangers triés, sac.
- **Inscription en 3 étapes** (R2-09, R2-10) : compte, profil, trajet. « Créer mon plan » crée le plan.
- **Fiche médicale sur le téléphone** (R2-09) : gardée dans `n2i.medical`, jamais envoyée au serveur.
- **Météo réelle** (R5-08) : prévisions Open-Meteo. Alertes par règles : chaleur, orage, vent, UV, froid.
- **Secours réels** (R5-09, R5-11) : numéro d'urgence du pays, hôpital le plus proche, points d'eau réels (Overpass, Nominatim).
- **Biome automatique** (R6-10) : par règles, d'après l'altitude, le pays et le climat.
- **MCP v2** (R6-11) : 3 outils en lecture seule, `plan_de_marche`, `meteo_du_point` et `secours_du_point`. 10 outils en tout.
- **Check du matin** (R1-11, `/sac/`) : 3 cases, eau et nourriture restantes. L'écart d'eau devient une perte, le QG est prévenu.
- **Ondes des en-têtes** (R1-09) : courbes de niveau propres à chaque biome, fondu au changement.
- **Sources de données** (R1-12) : Open-Meteo (CC BY 4.0), OpenStreetMap (ODbL), Valhalla, Nominatim, Overpass, dans `/a-propos/` et le README.

### Modifié

- **Accueil** (R3-09) : ressenti en gros, bulletin du matin, jour du plan, eau face au besoin, rappel du check du matin.
- **Météo** (R1-10, `/meteo/`) : vraie météo de la position. Ressenti en gros, UV, rafales, humidité, soleil, 5 jours.
  Pastilles « Données d'exemple » et « Position simulée », bouton « Actualiser », mention Open-Meteo.
- **Urgence** (R5-10, `/urgence/`) : vrai numéro du pays, coordonnées en gros, hôpital le plus proche, SMS de secours.
  Avec `?sos=1`, une seule alerte part au QG.
- **Suivi** (R5-11) : la position n'est envoyée qu'avec un vrai GPS, jamais en mode démo. Pré-alerte aux 2/3 du seuil.
- **Navigation** (R0-11) : 5 onglets, Accueil, Trajet, Météo, Sac, Routine.
- **README et rendus** (R1-13) : décrivent la v2, plus aucun « TODO ».

### Corrigé

Depuis la v1.0 (01:38), ces manques sont réglés :

- **Carte** (R3-04) : tracé SVG du parcours, position « Vous », distance à la prochaine étape, zoom.
- **Hors connexion** (R3-05) : le service worker garde les pages et les dernières réponses de l'API.
- **Vibration** de l'accueil sur nouveau danger (R3-06).
- **Décrire son parcours** et recalculer les étapes (R3-07).
- **Service worker** (R0-11) : réseau d'abord, pour que le nouveau socle arrive sur chaque téléphone.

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

- **Pas de HTTPS.** L'appli est en ligne depuis 06:47 sur `http://83.228.210.76` (port 80), avec déploiement automatique de `main`.
  Sans HTTPS, le navigateur ne donne ni le GPS ni le mode hors connexion : le mode démo des Réglages sert à se placer. Le port 8080 reste fermé par le pare-feu.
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
