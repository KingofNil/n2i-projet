# Rendu · Sujet national

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Concevoir l'assistance numérique d'un explorateur seul en conditions extrêmes (sujet 2018, Stéphane Lévin).

## Ce que nous avons fait

« L'assistant de l'explorateur » : une appli web mobile pour 121 jours seul dans le Namib, à +47 °C.
Elle reste lisible même épuisé : gros chiffres, une action par écran, icône et mot pour chaque état.
Un seul serveur Node, sans dépendance ni build. HTML, CSS et JavaScript natifs.

Depuis la v2 (4 décembre, 04:00), l'appli utilise des **données réelles, partout dans le monde** :
vrai itinéraire à pied, vraie météo, vrais numéros d'urgence, vrais hôpitaux et points d'eau.
Seul notre serveur appelle ces services. Sans réseau, il se replie sur ses données d'exemple.

### Axe 1 · Check-list et planification

- **Inscription** (`/inscription/`) : 3 étapes, compte, profil, trajet. La fiche médicale reste sur le téléphone.
- **Plan réel** (`/plan/`, onglet « Trajet ») : « Créer mon plan » calcule l'itinéraire à pied (Valhalla).
  Le serveur y ajoute altitudes et météo (Open-Meteo), puis les points d'eau (Overpass).
  Il en tire les jours de marche, l'eau à porter, la nourriture, les dangers et le sac.
- **Routine** (`/taches/`) : les tâches du jour avec leur heure, à cocher.
- **Mon sac** (`/sac/`) : check du matin (eau, nourriture, matériel), puis contrôle avant une sortie.
  Valider le check déclare l'écart d'eau en perte et prévient le QG.
- **Mes stocks** (`/stocks/`) : stocks restants, déclarer une perte.
- **Rationnement** (`/rations/`) : combien manger et boire par jour, selon les stocks.
- **Mon parcours** (`/parcours/`) : décrire son parcours, voir les étapes importantes et dangereuses.
  Après un plan, les étapes viennent du plan.

### Axe 2 · Cockpit portable

- **Accueil** (`/accueil/`) : ressenti en gros, bulletin du matin, jour du plan, eau face au besoin, rappel du check.
- **Vraie météo** (`/meteo/`) : la météo de la position (Open-Meteo). Ressenti en gros, UV, rafales, humidité, soleil, 5 jours.
  Alertes par règles (chaleur, orage, vent, UV, froid), la plus grave d'abord.
- **Carte** (`/carte/`) : tracé SVG du parcours, position actuelle, zoom. Aucune tuile chargée.
- **Position commune** : mode démo, sinon GPS, sinon dernière position, sinon Sossusvlei.
  Le mode démo simule 6 lieux, du Mont-Blanc au Svalbard ; l'écran l'indique.
- **Biomes** (`/reglages/`) : 6 thèmes de couleurs (désert, montagne, jungle, banquise, océan, savane).

### Axe 3 · Télé-assistance

- **Tout va bien ?** (`/vigilance/`) : tests de réflexe, de mémoire et de logique. Résultats envoyés, conseil donné, bouton « Prévenir le QG ».
- **Secours réels** (`/urgence/`) : vrai numéro d'urgence du pays, coordonnées en gros, hôpital réel le plus proche, SMS de secours.
- **Bouton SOS** : sur toutes les pages. Un appui de 2 s envoie une seule alerte au QG.
- **Suivi** (`app/public/js/suivi.js`) : envoi de la position, détection d'immobilité. Rien n'est envoyé en mode démo.

### Au-delà de l'écran

- Une **API JSON** au contrat figé : `contracts/api.md`.
- Une **version terminal** (défi curl-moi ça) : `docs/rendus/curl.md`.
- Un **serveur MCP** pour qu'une IA suive l'explorateur (défi IA qu'à demander) : `docs/rendus/mcp.md`.

## Où le voir

- En ligne : `http://83.228.210.76` (HTTP, sans HTTPS pour l'instant : pas de GPS ni de hors connexion dans le navigateur ; le mode démo des Réglages place l'appli où vous voulez).
- Code : dépôt `KingofNil/n2i-projet`, dossier `app/public/` (un dossier par écran).
- Ouvrez l'appli en mode téléphone : 390 px de large.

## Le tester en une commande

```bash
node app/server.js
```

Puis ouvrez `http://localhost:8080` en mode téléphone. Sans profil, l'appli ouvre l'inscription.
Remplissez les 3 étapes, puis « Créer mon plan » : l'appli ouvre votre plan.
