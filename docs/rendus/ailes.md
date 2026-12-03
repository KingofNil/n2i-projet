**62,3 Mo au pire, pour 300 Mo permis : notre appli tient 5 fois sous la limite, sur chacun des 14 écrans.**

# Rendu · Prends tes ailes

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Faire tenir l'appli sous 300 Mo de mémoire.

## Ce que nous avons fait

### Nous avons mesuré chaque écran

Mesure du 4 décembre 2026, vers 00:35. Chrome, téléphone simulé de 390 px, serveur local.
Chaque écran est ouvert seul, dans un onglet neuf. On attend 3 secondes, puis on mesure.

- **Maximum : 62,3 Mo** (Réglages). Minimum : 54,3 Mo (Carte).
- **Tas JavaScript : 0,7 à 0,8 Mo** par écran.
- Instantané du tas sur l'accueil : 1,3 Mo.
- Aucune erreur JavaScript sur les 14 écrans.

L'empreinte additionne les 2 processus de chaque onglet : c'est un majorant.
Côté serveur, le process Node pèse 18,9 Mo après 100 requêtes (rapport GreenSkill).

### Nos techniques de réduction

- **Zéro framework.** HTML, CSS et JavaScript natifs : rien à charger en plus.
- **Zéro build, zéro dépendance.** Pas de `package.json`. Un seul serveur Node.
- **Une page par écran.** Quitter un écran libère toute sa mémoire.
- **Un seul CSS commun.** `charte.css` est partagé. Chaque écran n'ajoute qu'un petit fichier.
- **Polices allégées.** 3 woff2 latins auto-hébergés : 57,5 Ko au lieu de 73,6 Ko (− 22 %), plus aucune requête vers Google.
- **SVG au lieu d'images.** Aucune image PNG ni JPG dans l'appli.
- **Pas de polling agressif.** La position part une fois par minute.
- **Code sobre vérifié par IA.** Notre skill GreenSkill a traqué les gaspillages (voir `greenskill.md`).

Carte sans tuiles et cache du service worker : TODO, pas encore construits au moment de la mesure.

## Où le voir

- Les mesures, écran par écran : `docs/defis/ailes.md`.
- Les polices, avant et après : `docs/defis/ailes-polices.md`.
- Le code des polices : `app/public/fonts/` et `app/public/css/fonts.css`.

## Le tester en une commande

```bash
node app/server.js
```

Puis, dans Chrome : ouvrez `http://localhost:8080/accueil/` et appuyez sur Maj+Échap.
La colonne « Empreinte mémoire » de l'onglet doit rester bien sous 300 Mo.
