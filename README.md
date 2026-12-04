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

## Architecture

Un seul serveur Node.js sans dépendance (`app/server.js`) répond sur le port `8080` et distribue les quatre points d'entrée :

- **Le site mobile** (`app/public/`) : HTML, CSS et JavaScript natifs, sans framework ni étape de build. La balise `<html>` porte `data-biome` (`desert`, `montagne`, `jungle`, `banquise`, `ocean`, `savane`) et n'utilise que `var(--encre)`, `var(--surface)`, `var(--fond)` et `var(--alerte)`.
- **L'API JSON** (`/api/*`, implémentée dans `app/api/`) : suit le contrat figé dans [contracts/api.md](contracts/api.md), avec les données de test dans `data/mock/`.
- **La version terminal** (`app/curl/`) : déclenchée automatiquement sur `GET /` quand le client est un terminal (`curl`, `wget`, etc.).
- **Le serveur MCP** (`/mcp`, implémenté dans `app/mcp/`) : serveur HTTP JSON-RPC 2.0 connecté à l'API.

## Les écrans

| Écran | URL | Ce qu'il fait |
|---|---|---|
| Entrée | `/` | Redirige vers l'inscription sans profil, sinon vers l'accueil |
| Accueil | `/accueil/` | Chiffre vital, alerte la plus grave, prochaine étape, bouton « Appeler le QG » |
| Inscription | `/inscription/` | Stepper : contact, identité, corps, mot de passe, biome |
| Météo et alertes | `/meteo/` | Prévisions par heure et sur 5 jours, liste des alertes |
| Mon parcours | `/parcours/` | Décrire son parcours, voir les étapes importantes et dangereuses |
| Carte | `/carte/` | Carte hors connexion du parcours et position actuelle |
| Mes tâches | `/taches/` | Les tâches du jour, à cocher |
| Mon sac | `/sac/` | Contrôle du sac avant une sortie |
| Tout va bien ? | `/vigilance/` | Tests de réflexe, de mémoire et de logique |
| Mes stocks | `/stocks/` | Stocks restants, déclarer une perte |
| Rationnement | `/rations/` | Combien manger et boire par jour |
| Urgence | `/urgence/` | Appeler le centre d'urgence le plus proche, suivi d'immobilité |
| Réglages | `/reglages/` | Choisir son biome (la couleur de l'appli change) |
| À propos | `/a-propos/` | Équipe, licence, crédits des ressources libres |

## Les défis

L'application répond au **sujet national** (2018, Stéphane Lévin) avec ses trois axes : check-lists et planification, cockpit portable (position, itinéraire, météo, alertes) et télé-assistance (vigilance et remontée au QG). Elle relève aussi les cinq défis de l'équipe :

**curl-moi ça** *(en cours)* — Une version terminal en texte brut (`text/plain; charset=utf-8`), limitée à 80 colonnes, est servie sur `http://localhost:8080` via `curl -s http://localhost:8080`. Le code se trouve dans `app/curl/` (`app/curl/index.js`), actuellement en version minimale de démonstration avant l'ajout de toutes les rubriques.

**GreenSkill** *(en cours)* — Une skill IA dédiée chasse le code gourmand (requêtes inutiles, scripts lourds, dépendances superflues) sur l'ensemble du projet. L'audit et l'application systématique restent à finaliser.

**IA qu'à demander** — Le serveur MCP en HTTP JSON-RPC 2.0 est accessible en `POST` sur `http://localhost:8080/mcp` et implémenté dans `app/mcp/` (`index.js`, `outils.js`, `securite.js`). Il expose des outils branchés sur l'API pour consulter l'état de l'explorateur, la météo, le parcours, le centre d'urgence, et agir avec confirmation (`MCP_TOKEN`, contrôle d'`Origin` et limite de 30 appels par minute).

**Making-of** — Le journal du projet est généré automatiquement à chaque avancée sur `main` grâce aux workflows GitHub Actions. Vous pouvez le consulter dans le dossier `making-of/` (`making-of/index.html` et `making-of/news/`).

**Prends tes ailes** *(en cours)* — L'application vise une empreinte mémoire inférieure à 300 Mo et des polices allégées. Les polices (`Atkinson Hyperlegible` et `Bricolage Grotesque`) sont configurées dans `app/public/css/fonts.css` et doivent encore être auto-hébergées en `.woff2` allégé.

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
