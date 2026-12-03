# Rendu · Sujet national

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Concevoir l'assistance numérique d'un explorateur seul en conditions extrêmes (sujet 2018, Stéphane Lévin).

## Ce que nous avons fait

« L'assistant de l'explorateur » : une appli web mobile pour 121 jours seul dans le Namib, à +47 °C.
Elle reste lisible même épuisé : gros chiffres, une action par écran, icône et mot pour chaque état.
Un seul serveur Node, sans dépendance ni build. HTML, CSS et JavaScript natifs.

### Axe 1 · Check-list et planification

- **Inscription** (`/inscription/`) : contact, identité, corps, mot de passe, biome, en 5 étapes.
- **Mes tâches** (`/taches/`) : les tâches du jour avec leur heure, à cocher.
- **Mon sac** (`/sac/`) : contrôle avant une sortie, objets obligatoires signalés.
- **Mes stocks** (`/stocks/`) : stocks restants, déclarer une perte.
- **Rationnement** (`/rations/`) : combien manger et boire par jour, selon les stocks.
- **Mon parcours** (`/parcours/`) : TODO, écran encore vide.

### Axe 2 · Cockpit portable

- **Accueil** (`/accueil/`) : jour de mission, température en grand, alerte la plus grave, prochaine étape, eau.
- **Météo et alertes** (`/meteo/`) : prévisions par heure et sur 5 jours, alertes chaleur, orage, serpent.
- **Carte** (`/carte/`) : TODO, écran encore vide.
- **Biomes** (`/reglages/`) : 6 thèmes de couleurs (désert, montagne, jungle, banquise, océan, savane).

### Axe 3 · Télé-assistance

- **Tout va bien ?** (`/vigilance/`) : tests de réflexe, de mémoire et de logique. Résultats envoyés, conseil donné, bouton « Prévenir le QG ».
- **Urgence** (`/urgence/`) : appeler le QG ou le 112, centre adapté le plus proche selon la situation.
- **Suivi** (`app/public/js/suivi.js`) : envoi de la position, détection d'immobilité.

### Au-delà de l'écran

- Une **API JSON** au contrat figé : `contracts/api.md`.
- Une **version terminal** (défi curl-moi ça) : `docs/rendus/curl.md`.
- Un **serveur MCP** pour qu'une IA suive l'explorateur (défi IA qu'à demander) : `docs/rendus/mcp.md`.

## Où le voir

- En ligne : `http://83.228.210.76:8080`. TODO : le VPS ne répond pas encore (4 décembre, 00:45).
- Code : dépôt `KingofNil/n2i-projet`, dossier `app/public/` (un dossier par écran).
- Ouvrez l'appli en mode téléphone : 390 px de large.

## Le tester en une commande

```bash
node app/server.js
```

Puis ouvrez `http://localhost:8080` en mode téléphone. Sans profil, l'appli ouvre l'inscription.
