# Contrat de l'API (figé)

> Propriétaire : R0 (Jules pilote). **Gelé.** Pour changer un format, on demande à Jules, qui modifie
> ce fichier et le mock correspondant dans le même commit. Personne d'autre ne touche ce fichier ni `data/mock/`.
> **v2 (vendredi, 04:00)** : les ajouts sont décrits plus bas, dans « v2 — données réelles ». Rien de la v1 n'est retiré.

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

## v2 — données réelles (ajouts du vendredi, 04:00)

La v2 **ajoute** des routes et des champs. Rien de la v1 n'est retiré ni renommé : tout ce qui marchait marche encore.

**Trois règles**
1. **La position.** Les routes « au point demandé » prennent `?lat=…&lon=…`. Côté front, on n'écrit jamais ces paramètres
   à la main : `await N2I.apiIci('/api/meteo')` les ajoute tout seul, d'après `await N2I.position()`
   (mode démo, sinon GPS, sinon dernière position connue, sinon Sossusvlei). Voir `app/public/js/app.js`.
2. **Les services extérieurs.** Seul le **serveur** les appelle, jamais le navigateur, et toujours par
   `app/api/externe.js` (`appel(url, { ttl_s })` : cache, délai de 6 s, une seule requête à la fois par clé).
   Aucune clé, aucun compte.
3. **Le repli.** Si le service ne répond pas, la route répond quand même, avec le mock, et `"source": "mock"`.
   L'écran ne voit jamais d'erreur à cause d'un service extérieur.

| Méthode | Chemin | Module (propriétaire) | Rôle | Qui l'utilise |
|---|---|---|---|---|
| GET | `/api/meteo?lat=&lon=` | `app/api/meteo.js` (R5) | Météo réelle du point (Open-Meteo) | R1, R3 |
| GET | `/api/alertes?lat=&lon=` | `app/api/meteo.js` (R5) | Alertes calculées par règles | R1, R3 |
| GET | `/api/secours?lat=&lon=` | `app/api/secours.js` (R5) | Pays, numéros d'urgence, hôpital le plus proche | R5 |
| GET | `/api/lieux?lat=&lon=&type=eau\|hopital` | `app/api/secours.js` (R5) | Points d'eau ou hôpitaux autour (Overpass) | R3, R6 |
| GET | `/api/geo?q=` | `app/api/trajet.js` (R6) | Chercher un lieu par son nom | R2 |
| GET | `/api/biome?lat=&lon=` | `app/api/biome.js` (R6) | Biome automatique du point | R2 |
| GET | `/api/tuile?z=&x=&y=` | `app/api/index.js` | Tuile OpenStreetMap (PNG 256 px), via le serveur | R3 |
| GET | `/api/plan` | `app/api/index.js` | Le plan en cours (le mock tant qu'aucun n'est créé) | R3, R6 |
| POST | `/api/plan` | `app/api/plan.js` (R6) | Créer le plan à partir du trajet | R2 |

Sans `lat` ni `lon`, `/api/meteo` et `/api/alertes` répondent comme en v1 (le mock de Sossusvlei).
`lat` ou `lon` invalide : `400 { "erreur": "La latitude est invalide." }`.

### Météo v2 — `GET /api/meteo?lat=&lon=`
Même format qu'en v1, avec en plus :
```json
{ "lieu": "45.86, 6.83", "mis_a_jour": "…", "source": "open-meteo",
  "actuel": { "temperature_c": -9, "ressenti_c": -17, "humidite_pct": 62, "vent_kmh": 31, "rafales_kmh": 58, "uv": 2, "code": 71, "resume": "Neige faible" },
  "soleil": { "lever": "08:02", "coucher": "16:51" },
  "heures": [ { "heure": "09:00", "temperature_c": -10, "ressenti_c": -18, "resume": "Neige faible" } ],
  "jours": [ { "date": "2026-12-04", "min_c": -14, "max_c": -8, "ressenti_max_c": -15, "uv_max": 2, "rafales_max_kmh": 72, "pluie_mm": 3.1, "code": 71, "resume": "Neige faible", "risque_orage_pct": 0 } ] }
```
- `source` : `"open-meteo"` (réel) ou `"mock"` (repli). `heures` : 6 tranches de 3 h à partir de maintenant. `jours` : 5 jours.
- `code` : code météo WMO. `resume` : sa traduction en français (0 Dégagé, 1-3 Nuageux, 45-48 Brouillard, 51-67 Pluie, 71-77 Neige, 80-82 Averses, 95-99 Orage).
- `risque_orage_pct` : probabilité de pluie du jour si son code est 95, 96 ou 99, sinon 0.
- Mention obligatoire à l'écran (licence CC BY 4.0) : « Données météo : Open-Meteo.com ».

### Alertes v2 — `GET /api/alertes?lat=&lon=`
Même format qu'en v1 (`{ alertes, niveaux }`) plus `"source"`. Les alertes sont calculées sur les 5 jours de la météo :

| Règle | `type` | `niveau` |
|---|---|---|
| ressenti max > 40 °C | `chaleur` | `danger` |
| code 95, 96 ou 99 | `orage` | `danger` |
| rafales max > 60 km/h | `vent` | `attention` |
| UV max > 8 | `autre` (titre « UV très forts ») | `attention` |
| ressenti min < −10 °C | `froid` | `attention` (`danger` sous −25 °C) |

Une alerte par règle et par jour au plus, la plus proche d'abord. Aucune règle touchée : `"alertes": []`.

### Secours — `GET /api/secours?lat=&lon=`
```json
{ "position": { "lat": 45.86, "lon": 6.83 }, "pays": { "code": "FR", "nom": "France" },
  "numeros": { "general": "112", "police": "17", "ambulance": "15", "pompiers": "18" },
  "hopital": { "nom": "Hôpitaux du Pays du Mont-Blanc", "lat": 45.93, "lon": 6.87, "distance_km": 8.4, "telephone": "+33…" },
  "qg": { "nom": "QG de l'expédition", "telephone": "+33…" }, "source": "overpass" }
```
- `pays` : `null` en mer. `numeros.general` est **toujours** présent (112 par défaut) ; les autres seulement s'ils sont sûrs.
  En mer : `"numeros": { "general": "112", "mer": "Canal 16 (VHF)" }`.
- `hopital` : le plus proche à moins de 300 km, sinon `null`. `telephone` peut être `null`.
- `/api/urgences` et `/api/urgences/proche` (v1) ne changent pas.

### Lieux — `GET /api/lieux?lat=&lon=&type=eau|hopital`
`{ "type": "eau", "lieux": [ { "id", "nom", "type": "source"|"puits"|"robinet"|"hopital"|"clinique", "lat", "lon", "distance_km", "telephone": "…"|null } ], "rayon_km": 50, "source": "overpass"|"mock" }`
Triés du plus proche au plus loin, 20 au plus. `type` absent = `eau`. Autre valeur : `400`.

### Recherche d'un lieu — `GET /api/geo?q=`
`{ "resultats": [ { "nom": "Chamonix-Mont-Blanc", "pays": "France", "code_pays": "FR", "lat": 45.9237, "lon": 6.8693, "altitude_m": 1060 } ], "source": "open-meteo"|"mock" }`
5 résultats au plus. `q` de moins de 2 lettres : `400`. Aucun résultat : `"resultats": []`.

### Tuile de carte — `GET /api/tuile?z=&x=&y=`
Image PNG de 256 × 256 px (fond OpenStreetMap), en projection Web Mercator : `z` de 1 à 19, `x` et `y` de 0 à 2^z − 1.
Le serveur va la chercher et la garde 7 jours ; le navigateur ne contacte jamais OpenStreetMap.
Paramètres invalides : `400 { "erreur" }`. Service injoignable : `502 { "erreur" }` (la carte garde alors son fond uni).
Mention obligatoire à l'écran : « © les contributeurs d'OpenStreetMap ».

### Biome automatique — `GET /api/biome?lat=&lon=`
`{ "biome": "montagne", "raison": "Altitude : 3 623 m.", "altitude_m": 3623, "pays": "FR", "source": "regles" }`
`biome` vaut un des 6 biomes, ou **`null`** quand aucune règle ne s'applique : l'écran garde alors le biome déjà choisi.
Règles, dans cet ordre (la première vraie gagne) :
1. **Montagne** : altitude > 1 500 m.
2. **Banquise** : latitude au-delà de 60° (nord ou sud) et température moyenne de l'année < 0 °C.
3. **Océan** : aucun pays à cet endroit.
4. **Désert** : moins de 250 mm de pluie par an.
5. **Jungle** : entre les tropiques (latitude entre −23,5° et 23,5°) et plus de 1 500 mm de pluie par an.
6. **Savane** : entre les tropiques et de 500 à 1 500 mm de pluie par an.
7. Sinon `null`.

### Plan — `POST /api/plan`, `GET /api/plan`
`POST` reçoit le trajet préparé à l'inscription :
```json
{ "depart": { "nom": "Chamonix", "lat": 45.9237, "lon": 6.8693 }, "arrivee": { "nom": "Courmayeur", "lat": 45.7969, "lon": 6.9689 },
  "type": "aller_simple", "passages": [ { "nom": "…", "lat": 0, "lon": 0 } ],
  "date_depart": "2026-12-10", "heures_par_jour": 6, "rythme": "normal", "poids_kg": 74 }
```
Seuls `depart` et `arrivee` (avec `lat` et `lon`) sont obligatoires. `type` : `aller_simple` (défaut), `boucle` (retour au départ
par un autre chemin : on ferme la boucle), `aller_retour` (même chemin : distance et durée doublées). `passages` : 5 au plus.
`heures_par_jour` : 1 à 12 (défaut 6). `rythme` : `tranquille`, `normal` (défaut), `soutenu`. `poids_kg` : défaut, celui du profil.
Réponse `201` : le plan (ci-dessous). Entrée invalide : `400 { "erreur" }`. `GET /api/plan` renvoie le dernier plan créé.

```json
{ "id": "plan-1", "cree_le": "…", "source": "valhalla",
  "depart": { "nom", "lat", "lon" }, "arrivee": { "nom", "lat", "lon" }, "type": "aller_simple", "passages": [],
  "date_depart": "2026-12-10", "heures_par_jour": 6, "rythme": "normal", "poids_kg": 74,
  "distance_km": 62.2, "denivele_plus_m": 205, "denivele_moins_m": 0, "altitude_min_m": 575, "altitude_max_m": 780,
  "duree_marche_h": 12.8, "nb_jours": 3,
  "trace": [ [-24.7275, 15.342], [-24.72, 15.37] ],
  "profil": [ { "km": 0, "altitude_m": 575 } ],
  "jours": [ { "jour": 1, "date": "2026-12-10", "km": 20.7, "denivele_plus_m": 68, "duree_h": 4.3,
               "depart": { "nom", "lat", "lon" }, "arrivee": { "nom", "lat", "lon" },
               "fenetres": [ { "debut": "06:00", "fin": "10:30" }, { "debut": "16:30", "fin": "19:30" } ],
               "eau_l": 6.4, "nourriture_kcal": 3685, "resume": "Phrase courte." } ],
  "eau": { "litres_par_heure": 1, "par_jour_l": 6.4, "total_l": 19.2, "portage_max_l": 12.8,
           "points": [ { "nom", "type": "source"|"puits"|"robinet", "lat", "lon", "km": 13.9 } ] },
  "nourriture": { "kcal_par_jour": 3685, "poids_par_jour_g": 877, "poids_total_kg": 2.6 },
  "dangers": [ { "type": "pente"|"sans_eau"|"chaleur"|"froid"|"orage"|"vent", "niveau": "attention"|"danger", "titre", "message", "consigne", "jour"?: 1, "km"?: 13.9 } ],
  "sac": [ { "nom": "Eau", "quantite": "12,8 L", "pourquoi": "Phrase courte.", "obligatoire": true } ],
  "meteo": "prevision", "attribution": "Itinéraire : Valhalla (FOSSGIS), © les contributeurs d'OpenStreetMap. Altitude et météo : Open-Meteo.com." }
```
- `source` : `valhalla` (itinéraire à pied réel), `ligne_droite` (repli : pas de sentier trouvé) ou `mock`.
- `trace` : 200 points au plus, `[lat, lon]`. `profil` : 60 points au plus, du départ à l'arrivée.
- `meteo` : `prevision` si tout le trajet tient dans les 16 prochains jours, sinon `habituelle` (conditions habituelles de la saison).

**Formules du plan** (les mêmes partout : écran, curl, MCP)
- **Durée** (Naismith) : `distance_km / 5 + denivele_plus_m / 600` heures. En `ligne_droite` (hors sentier, Aitken) : `distance_km / 4`.
  Rythme : `tranquille` × 1,2 · `normal` × 1 · `soutenu` × 0,85.
- **Jours** : `nb_jours = arrondi au-dessus (duree_marche_h / heures_par_jour)`, puis des jours de durée égale.
- **Fenêtres de marche** : si le max du jour dépasse 30 °C, deux fenêtres aux heures fraîches (du lever du soleil à 10 h 30,
  puis de 16 h 30 au coucher). Sinon une seule, d'une heure après le lever à une heure avant le coucher.
- **Eau** : `litres_par_heure` = 0,5 (max du jour < 20 °C), 0,75 (de 20 à 30 °C), 1 (au-dessus de 30 °C, plafond).
  `eau_l` du jour = `(duree_h × litres_par_heure + 1 L de camp) × 1,2`. `portage_max_l` = l'eau à porter sur le plus long
  tronçon entre deux points d'eau (tout le trajet s'il n'y en a aucun).
- **Nourriture** : `kcal_par_jour = 7 × poids_kg × duree_h + 1 × poids_kg × (24 − duree_h)` (7 MET en marche, 1 au repos).
  `poids_par_jour_g = kcal_par_jour / 4,2`.
- **Dangers** : pente de plus de 20 % (`pente`) · plus de 20 km sans point d'eau (`sans_eau`) · ressenti > 40 °C (`chaleur`, danger) ·
  ressenti < −10 °C (`froid`) · code météo 95, 96 ou 99 un jour du trajet (`orage`, danger) · rafales > 60 km/h (`vent`).

**Ce que `POST /api/plan` met aussi à jour**, pour que l'accueil, les étapes, la carte, curl et le MCP suivent sans rien changer :
- `GET /api/parcours` : `description`, `depart`, `arrivee` et `etapes` déduites du plan (une étape `importante` par fin de journée
  et par point d'eau, une étape `dangereuse` par danger situé), au format v1 ;
- `GET /api/profil` : `mission` = `{ "nom": "Départ → Arrivée", "debut": date_depart, "duree_jours": nb_jours, "jour": 1 }` ;
- `GET /api/rations` : `jours_restants_mission` = nb_jours, `prochain_ravitaillement` = la fin du trajet dans nb_jours jours,
  et le besoin d'eau par jour = `eau.par_jour_l` (le rationnement suit le plan).

### Ce qui reste sur le téléphone
La **fiche médicale** (groupe sanguin, allergies, traitements, contact proche) n'est **jamais** envoyée au serveur :
elle est gardée dans `localStorage`, clé `n2i.medical`, `{ "groupe", "allergies", "traitements", "contact_nom", "contact_tel" }`.
Le **check du matin** est gardé sous `n2i.check` : `{ "date": "2026-12-04", "eau_l": 5.5, "nourriture_j": 2, "ok": true }`.
Le **mode démo** est gardé sous `n2i.demo` (géré par `N2I.setDemo`).

## Hors API

- `GET /` avec un User-Agent de terminal (`curl`, `wget`…) : version texte, 80 colonnes (`app/curl/`, R5).
- `POST /mcp` : serveur MCP en HTTP (`app/mcp/`, R6).
