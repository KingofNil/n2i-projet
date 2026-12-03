# Contrat de l'API (figé)

> Propriétaire : Maixent (R1). **Gelé à 22:30.** Pour changer un format, on demande à R1, qui modifie
> ce fichier et le mock correspondant dans le même commit. Personne d'autre ne touche ce fichier ni `data/mock/`.

Le front, la version curl et le MCP codent **contre ce contrat**. Dès les fondations, chaque endpoint
répond avec le fichier `data/mock/<nom>.json`. Le back (R5) remplace les mocks par du vrai **sans changer le format**.

- Base : `http://localhost:8080/api/` (même origine que les pages : `fetch('/api/meteo')`).
- Tout est en JSON UTF-8. Dates : ISO 8601 avec fuseau (`2026-12-04T12:00:00+01:00`).
- Erreur : code HTTP 4xx/5xx et corps `{ "erreur": "Phrase courte." }`.
- Côté front, utilisez `N2I.api('/api/meteo')` (dans `app/public/js/app.js`) : il gère les erreurs et le hors-ligne.

## Tableau des endpoints

| Méthode | Chemin | Mock | Rôle | Qui l'utilise |
|---|---|---|---|---|
| GET | `/api/profil` | `profil.json` | Profil de l'explorateur | R2, R3, R5, R6 |
| POST | `/api/profil` | — | Inscription / mise à jour du profil | R2 |
| GET | `/api/biomes` | `biomes.json` | Les 6 biomes, couleurs, zones GPS | R2 |
| GET | `/api/parcours` | `parcours.json` | Parcours et étapes (importantes / dangereuses) | R3, R5, R6 |
| POST | `/api/parcours` | — | Décrire un parcours, recevoir les étapes | R3 |
| GET | `/api/meteo` | `meteo.json` | Météo actuelle, par heure, 5 jours | R3, R5, R6 |
| GET | `/api/alertes` | `alertes.json` | Alertes (chaleur, orage, serpent…) | R3, R5, R6 |
| GET | `/api/stocks` | `stocks.json` | Stocks et pertes | R4, R5, R6 |
| POST | `/api/stocks/pertes` | — | Déclarer une perte | R4, R6 |
| GET | `/api/rations` | `rations.json` | Besoins par jour, ravitaillement | R4 |
| GET | `/api/positions` | `positions.json` | Historique des positions | R3, R5 |
| POST | `/api/positions` | — | Envoyer sa position | R5 (suivi.js) |
| GET | `/api/suivi/statut` | `suivi.json` | Immobile ou non, dernier signe de vie | R5, R6 |
| GET | `/api/tests` | `tests.json` | Résultats des tests + questions de logique | R4, R6 |
| POST | `/api/tests` | — | Enregistrer un résultat de test | R4 |
| GET | `/api/urgences` | `urgences.json` | QG et centres d'urgence | R3, R5 |
| GET | `/api/urgences/proche?lat=&lon=&situation=` | — | Centre le plus proche adapté à la situation | R5, R6 |
| GET | `/api/centre/notifications` | `notifications.json` | Notifications reçues par le centre (QG) | R5, R6 |
| POST | `/api/centre/alerte` | — | Envoyer une alerte au centre | R5, R6 |
| GET | `/api/taches` | `taches.json` | Tâches du jour | R2 |
| POST | `/api/taches` | — | Cocher / décocher une tâche | R2 |
| GET | `/api/sac` | `sac.json` | Contrôle du sac avant une sortie | R2 |

## Ressources

Les exemples complets sont dans `data/mock/`. Les champs listés ici sont garantis ; on peut **ajouter**
des champs, jamais en retirer ni en renommer.

### Profil — `GET /api/profil`, `POST /api/profil`
```json
{ "id": "explo-1", "email": "…", "telephone": "+33…", "nom": "Lévin", "prenom": "Stéphane",
  "age": 52, "poids_kg": 74, "taille_cm": 178, "biome": "desert", "inscrit_le": "…",
  "mission": { "nom": "…", "debut": "2026-12-01", "duree_jours": 121, "jour": 3 } }
```
`POST` reçoit les mêmes champs plus `mot_de_passe` (8 caractères min., une majuscule, un chiffre, un caractère spécial).
Réponse `201` : le profil **sans jamais** le mot de passe. Erreur `400` si un champ est invalide.

### Biomes — `GET /api/biomes`
`{ "biomes": [ { "id", "nom", "donnee_vitale", "couleurs": { "encre", "surface", "fond", "alerte" }, "zone": { "lat_min", "lat_max", "lon_min", "lon_max" } } ], "par_defaut": "desert" }`
Les `id` sont exactement les valeurs de `data-biome` dans `app/public/css/charte.css`.

### Parcours — `GET /api/parcours`, `POST /api/parcours`
`{ "id", "description", "depart": {nom,lat,lon}, "arrivee": {nom,lat,lon}, "etapes": [ { "id", "ordre", "nom", "lat", "lon", "jour", "type": "importante"|"dangereuse", "raison", "consigne" } ] }`
`POST` reçoit `{ "description": "texte libre", "depart"?: {...}, "arrivee"?: {...} }` et renvoie un parcours complet (même format).

### Météo — `GET /api/meteo`
`{ "lieu", "mis_a_jour", "actuel": { "temperature_c", "ressenti_c", "humidite_pct", "vent_kmh", "uv", "resume" }, "heures": [ { "heure": "HH:MM", "temperature_c", "resume" } ], "jours": [ { "date", "min_c", "max_c", "resume", "risque_orage_pct" } ] }`

### Alertes — `GET /api/alertes`
`{ "alertes": [ { "id", "type": "chaleur"|"orage"|"serpent"|"vent"|"froid"|"autre", "niveau": "info"|"attention"|"danger", "titre", "message", "consigne", "debut", "fin"|null } ], "niveaux": [...] }`
Affichage : toujours icône + mot du niveau, jamais la couleur seule.

### Stocks — `GET /api/stocks`, `POST /api/stocks/pertes`
`{ "mis_a_jour", "articles": [ { "id", "nom", "categorie", "quantite", "unite", "conso_jour", "seuil_alerte_jours" } ], "pertes": [ { "id", "article_id", "quantite", "raison", "date" } ] }`
`POST /api/stocks/pertes` reçoit `{ "article_id", "quantite", "raison" }` et renvoie `201 { "ok": true, "article": {…article mis à jour} }`, ou `404` si l'article est inconnu.

### Rations — `GET /api/rations`
`{ "jours_restants_mission", "prochain_ravitaillement": { "nom", "dans_jours" }, "besoins_jour": [ { "article_id", "par_jour", "unite", "pourquoi" } ], "regles": { "eau_min_par_jour", "repas_min_par_jour" } }`
Jours de stock pour un article = `quantite / conso_jour` (stocks).

### Positions et suivi — `GET/POST /api/positions`, `GET /api/suivi/statut`
Positions : `{ "positions": [ { "lat", "lon", "date", "precision_m" } ] }`. `POST` reçoit `{ "lat", "lon", "date"?, "precision_m"? }` et renvoie `201 { "ok": true, "recu": {…} }`.
Statut : `{ "immobile": bool, "immobile_depuis_min", "seuil_min", "derniere_position": {lat,lon,date}, "dernier_test_vigilance": {date,score}, "etat": "ok"|"attention"|"alerte", "message" }`.
Immobile = déplacement de moins de 50 m pendant plus de `seuil_min` minutes.

### Tests de vigilance — `GET/POST /api/tests`
`{ "seuil_vigilance": 60, "resultats": [ { "id", "type": "reflexe"|"memoire"|"logique", "score": 0-100, "detail": {…}, "date" } ], "questions_logique": [ { "id", "question", "choix": [..], "reponse": index } ] }`
`POST` reçoit `{ "type", "score", "detail" }` et renvoie `201 { "ok": true, "resultat": {…avec id et date} }`.

### Urgences — `GET /api/urgences`, `GET /api/urgences/proche`
`{ "qg": { "nom", "telephone" }, "centres": [ { "id", "nom", "type", "telephone", "lat", "lon", "competences": [..] } ], "situations": [..], "numero_universel": "112" }`
`/proche?lat=-24.7&lon=15.3&situation=serpent` renvoie `{ "centre": {…}, "distance_km": 12.3, "raison": "Phrase courte." }`.
Choix : le centre le plus proche **parmi ceux dont `competences` contient la situation** (sinon le plus proche tout court).

### Centre (QG) — `GET /api/centre/notifications`, `POST /api/centre/alerte`
`{ "notifications": [ { "id", "date", "type": "immobilite"|"vigilance"|"manuelle"|"sos", "message", "statut": "envoyee"|"vue"|"traitee", "action"? } ] }`
`POST /api/centre/alerte` reçoit `{ "type", "message" }` et renvoie `201 { "ok": true, "notification": {…} }`.

### Tâches et sac — `GET/POST /api/taches`, `GET /api/sac`
Tâches : `{ "taches": [ { "id", "titre", "moment": "HH:MM", "categorie", "faite": bool } ] }`. `POST` reçoit `{ "id", "faite" }` et renvoie `{ "ok": true, "id", "faite" }`.
Sac : `{ "sortie", "elements": [ { "id", "nom", "obligatoire": bool, "coche": bool } ] }`.

## Hors API

- `GET /` avec un User-Agent de terminal (`curl`, `wget`…) : version texte, 80 colonnes (`app/curl/`, R5).
- `POST /mcp` : serveur MCP en HTTP (`app/mcp/`, R6).
