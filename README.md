# Assistant de l'explorateur

## Le projet

Un explorateur part seul pendant 121 jours dans le désert du Namib, jusqu'à +47 °C. Cette application web mobile (420 px de large au maximum) vous aide à rester concentré et en sécurité, même épuisé. Elle réunit check-lists, cockpit (météo, alertes, carte, parcours), tests de vigilance et suivi par un QG.

## Lancer en local

Aucune installation n'est requise : il suffit de Node.js 18 ou plus.

```bash
node app/server.js
```

Ouvrez ensuite `http://localhost:8080` dans votre navigateur en mode téléphone (390 px de large).

Pour la version terminal (80 colonnes) :

```bash
curl -s http://localhost:8080
```

**Adresse en ligne :** `http://83.228.210.76` (en ligne depuis le 4 décembre, 06:47). Version terminal : `curl -sL 83.228.210.76`.
L'adresse est en HTTP, pas encore en HTTPS : le navigateur ne donne donc ni le GPS ni le mode hors connexion.
Pour tester ailleurs qu'à Sossusvlei, ouvrez Réglages et touchez un lieu de « Me placer à… ».
La mise en ligne sur le VPS est décrite dans [deploy/README.md](deploy/README.md).

## Architecture

Un seul serveur Node.js sans dépendance (`app/server.js`) répond sur le port `8080` et distribue les quatre points d'entrée :

- **Le site mobile** (`app/public/`) : HTML, CSS et JavaScript natifs, sans framework ni étape de build. La balise `<html>` porte `data-biome` (`desert`, `montagne`, `jungle`, `banquise`, `ocean`, `savane`) et n'utilise que `var(--encre)`, `var(--surface)`, `var(--fond)` et `var(--alerte)`.
- **L'API JSON** (`/api/*`, implémentée dans `app/api/`) : suit le contrat figé dans [contracts/api.md](contracts/api.md), avec les données de test dans `data/mock/`.
- **La version terminal** (`app/curl/`) : déclenchée automatiquement sur `GET /` quand le client est un terminal (`curl`, `wget`, etc.).
- **Le serveur MCP** (`/mcp`, implémenté dans `app/mcp/`) : serveur HTTP JSON-RPC 2.0 connecté à l'API.

## Les écrans

**La barre du bas** a 5 onglets : **Accueil · Trajet** (`/plan/`) **· Météo · Sac · Routine** (`/taches/`).
Un **bouton SOS** flotte sur toutes les pages. Un appui de 2 secondes ouvre `/urgence/?sos=1` et prévient le QG.

| Écran | URL | Ce qu'il fait |
|---|---|---|
| Entrée | `/` | Redirige vers l'inscription sans profil, sinon vers l'accueil |
| Accueil | `/accueil/` | Ressenti en gros, bulletin du matin, jour du plan, eau face au besoin du jour, rappel du check du matin |
| Inscription | `/inscription/` | 3 étapes : compte, profil (fiche médicale gardée sur le téléphone), trajet |
| Votre plan (Trajet) | `/plan/` | Plan de marche jour par jour : distance, profil d'altitude, eau à porter, dangers, liste de sac |
| Météo | `/meteo/` | Vraie météo de la position : ressenti, UV, rafales, humidité, soleil, 5 jours, alertes triées |
| Mon parcours | `/parcours/` | Décrire son parcours, voir les étapes importantes et dangereuses |
| Carte | `/carte/` | Tracé SVG du parcours, position actuelle, zoom, sans tuiles |
| Routine | `/taches/` | Les tâches du jour, à cocher |
| Mon sac | `/sac/` | Check du matin (prévient le QG), puis contrôle du sac avant une sortie |
| Tout va bien ? | `/vigilance/` | Tests de réflexe, de mémoire et de logique |
| Mes stocks | `/stocks/` | Stocks restants, déclarer une perte |
| Rationnement | `/rations/` | Combien manger et boire par jour |
| Urgence | `/urgence/` | Vrai numéro d'urgence du pays, coordonnées en gros, hôpital le plus proche, SMS de secours |
| Réglages | `/reglages/` | Se placer à un lieu de démonstration, biome automatique ou forcé |
| À propos | `/a-propos/` | Équipe, licence, sources de données et crédits |

## Le parcours v2

Depuis la v2 (vendredi 4 décembre, 04:00), l'appli utilise des données réelles, partout dans le monde.

1. **Inscription en 3 étapes.** Compte, profil, puis « Votre trajet » : départ, arrivée, type, date, heures et rythme. La fiche médicale reste sur le téléphone (`n2i.medical`), jamais sur le serveur.
2. **Le plan.** « Créer mon plan » envoie `POST /api/plan`. Le serveur assemble l'itinéraire à pied (Valhalla), les altitudes et la météo (Open-Meteo), les points d'eau (Overpass). Il en tire des jours de marche, l'eau et la nourriture à porter, les dangers et le sac. L'appli ouvre ensuite `/plan/`. Le parcours, l'accueil, curl et le MCP suivent ce plan.
3. **La position.** Toute l'appli lit la même position : mode démo, sinon GPS, sinon dernière position connue, sinon Sossusvlei.
4. **Le mode démo.** Il simule une position parmi 6 lieux : Sossusvlei, Mont-Blanc, Amazonie, Svalbard, Atlantique, Serengeti. L'écran Météo affiche alors « Position simulée ». Le suivi n'envoie aucune position au QG en mode démo.
5. **Le bouton SOS.** Sur toutes les pages. Appui de 2 s : l'écran Urgence s'ouvre et envoie une seule alerte au QG.
6. **Le biome automatique.** `GET /api/biome` déduit le biome d'un point par des règles : altitude, pays, climat.

## Les défis

L'application répond au **sujet national** (2018, Stéphane Lévin) avec ses trois axes : check-lists et planification, cockpit portable (position, itinéraire, météo, alertes) et télé-assistance (vigilance et remontée au QG). Elle relève aussi les cinq défis de l'équipe :

**curl-moi ça** — Une version terminal en texte brut (`text/plain; charset=utf-8`), en 80 colonnes au maximum. `curl -s http://localhost:8080` affiche l'accueil texte. Six routes : `/`, `/meteo`, `/parcours`, `/stocks`, `/urgence` et `/aide`. Le code est dans `app/curl/` (`index.js`, `format.js`). Détails : [docs/rendus/curl.md](docs/rendus/curl.md).

**GreenSkill** — La skill `/greenskill-analyser` (`.claude/skills/greenskill-analyser/`) traque le code gourmand et propose des correctifs en diff. Appliquée à tout le dépôt : 9 problèmes trouvés, 4 corrigés, 5 transmis par issue. Détails : [docs/rendus/greenskill.md](docs/rendus/greenskill.md).

**IA qu'à demander** — Le serveur MCP en HTTP JSON-RPC 2.0 répond en `POST` sur `http://83.228.210.76/mcp` (en local : `http://localhost:8080/mcp`, code dans `app/mcp/`). Aucun jeton n'est demandé. Il expose 10 outils branchés sur l'API, dont 3 ajoutés en v2 : `plan_de_marche`, `meteo_du_point` et `secours_du_point`. Les deux actions (`declarer_perte`, `alerter_le_qg`) demandent une confirmation. Sécurité : contrôle d'`Origin`, 30 appels par minute, jeton `MCP_TOKEN` en option. Détails : [docs/rendus/mcp.md](docs/rendus/mcp.md).

**Making-of** — Le journal du projet est généré automatiquement à chaque avancée sur `main` grâce aux workflows GitHub Actions. Vous pouvez le consulter dans le dossier `making-of/` (`making-of/index.html` et `making-of/news/`).

**Prends tes ailes** — Limite : 300 Mo de mémoire. Version finale : 89,4 Mo au pire sur 16 écrans (majorant : les 3 processus de rendu de Chrome 158 additionnés, mesure du 4 décembre vers 06:40). Le processus de la page pèse seul 34 à 39 Mo. Première mesure, avant la v2 : 62,3 Mo au pire. Zéro framework, zéro dépendance, polices auto-hébergées en `.woff2` allégé (`app/public/fonts/`). En v2, le serveur garde en cache chaque réponse des services extérieurs, et se replie sur ses données d'exemple sans réseau. Détails : [docs/rendus/ailes.md](docs/rendus/ailes.md).

## Sources de données et licences

Depuis la v2, l'appli utilise des données réelles, partout dans le monde :

| Donnée | Source | Licence / mention |
|---|---|---|
| Météo, altitude et recherche de lieux | [Open-Meteo.com](https://open-meteo.com/) | CC BY 4.0 — « Données météo : Open-Meteo.com » |
| Itinéraires à pied | [Valhalla](https://github.com/valhalla/valhalla), serveur de [FOSSGIS e.V.](https://www.fossgis.de/) | données © les contributeurs d'OpenStreetMap |
| Pays, hôpitaux et points d'eau | © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), via [Nominatim](https://nominatim.org/) et [Overpass](https://overpass-api.de/) | ODbL |

Les règles :

- **Le serveur appelle ces services, jamais le navigateur** (`app/api/externe.js`, une requête à la fois, avec un délai maximal).
- **Chaque réponse est mise en cache** par le serveur, pour ménager ces services gratuits.
- **Sans réseau, l'appli se replie sur ses données d'exemple** (`data/mock/`) : la réponse porte alors `"source": "mock"`.
- La fiche médicale reste sur le téléphone (`localStorage`, clé `n2i.medical`) : elle n'est jamais envoyée au serveur.
- En mode démo (« Me placer à… »), la position est simulée.

Ces mentions sont aussi sur l'écran « À propos » (`/a-propos/`).

## L'équipe

Équipe **120F** (B1 EPSI Lille) — Nuit de l'Info 2026 :

- **Timothé Desprez (R1)** : intégration et rendus (`docs/equipe/timothe.md`)
- **Jules Larzillière (R2)** : inscription et biomes (`docs/equipe/jules.md`)
- **Arthur Carpentier (R3)** : cockpit et carte (`docs/equipe/arthur-c.md`)
- **Sasha Vlamynck (R4)** : vigilance et ressources (`docs/equipe/sasha.md`)
- **Arthur Prévot (R5)** : back et urgence (`docs/equipe/arthur-p.md`)
- **Maixent Cauwet (R6)** : IA, MCP et GreenSkill (`docs/equipe/maixent.md`)

## Licence

Le code du projet est distribué sous licence MIT (voir [LICENSE](LICENSE)). Les polices de la charte (`Atkinson Hyperlegible` et `Bricolage Grotesque`, déclarées dans `app/public/css/fonts.css`) sont sous licence libre SIL Open Font License (OFL).
