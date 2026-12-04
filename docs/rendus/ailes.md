**89,4 Mo au pire, pour 300 Mo permis : notre appli tient plus de 3 fois sous la limite, sur chacun des 16 écrans.**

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

- **Carte légère.** L'écran Carte dessine le parcours en SVG. Le fond OpenStreetMap passe par notre serveur, qui garde 200 tuiles au plus.
- **Service worker.** `sw.js` garde les pages et les dernières réponses de l'API (cache `n2i-v4`).
  Pour l'API : réseau d'abord, cache si le réseau ne répond pas dans les 3 s.

Carte et service worker ont été construits après la mesure de 00:35 : ils n'y figurent pas.

**Mesure de la version finale (v2), vers 06:40.** 16 écrans, service worker actif, vrai Chrome 158, navigateur neuf à chaque écran, Carte avec son fond OpenStreetMap.
Majorant, tous les processus de rendu additionnés : 80,1 à 89,4 Mo (maximum sur l'inscription).
Processus de la page seul : 34,3 à 39,0 Mo. Tas JavaScript : 1,0 à 1,2 Mo. Aucune erreur JavaScript.
Chrome ouvre ici 3 processus de rendu, contre 2 lors de la mesure de 00:35 : les deux chiffres ne se comparent pas directement.
Détail écran par écran : `docs/defis/ailes.md`. Aucun vrai téléphone n'a été mesuré.

### En v2 : cache et replis

La v2 ajoute des données réelles sans alourdir le téléphone.

- **Le serveur appelle les services, jamais le navigateur.** Open-Meteo, Valhalla, Nominatim et Overpass passent tous par `app/api/externe.js`.
- **Chaque réponse est gardée en cache** par le serveur : 10 minutes par défaut, 7 jours pour le pays d'un point.
- **Un délai maximal** (6 s par défaut) : un service lent ne bloque pas l'appli.
- **Les services limités à 1 requête par seconde** (Nominatim) sont appelés en file, un par un.
- **Repli sur les données d'exemple** si un service ne répond pas : la réponse porte `"source": "mock"`.
- **Côté téléphone**, la météo garde ses dernières données (`n2i.meteo`) pour s'afficher sans réseau.
- `HORS_LIGNE=1` coupe tous les appels extérieurs, pour tester sans réseau.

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
