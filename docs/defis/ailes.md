# Défi Prends tes ailes : 300 Mo de mémoire au maximum

Équipe 120F · propriétaire : Jules (R2) · tâche R2-08.

Le défi : l'appli doit tenir sous 300 Mo de mémoire pendant la visite.
Nous avons mesuré chaque écran, un par un, sur un téléphone simulé de 390 px.

## 1. Le résultat

**Version finale (v2) : 89,4 Mo au pire (écran `/inscription/`). Limite : 300 Mo.**
Les 16 écrans restent sous la limite, avec plus de 3 fois moins que permis.
C'est un majorant : nous additionnons tous les processus de rendu de Chrome. Le processus de la page pèse seul 34,3 à 39,0 Mo.

Première mesure (v1, 00:35) : 62,3 Mo au pire sur 14 écrans. Les deux mesures sont détaillées ci-dessous.

## 2. Mesure de chaque écran, v1

Mesure automatique du 4 décembre 2026, vers 00:35. Chrome 157, serveur local (`node app/server.js`).
Chaque écran est ouvert seul, dans un onglet neuf. On attend 3 secondes, puis on mesure.

- **Empreinte de l'onglet** : mémoire privée des processus de rendu de l'onglet, lue dans Windows.
  C'est la mesure de la colonne « Empreinte mémoire » du Gestionnaire de tâches de Chrome.
  Chrome ouvre ici 2 processus par onglet : nous les additionnons. C'est donc un **majorant**.
- **Tas JS** : mémoire des objets JavaScript, après nettoyage (ramasse-miettes).

| Écran | Empreinte de l'onglet (majorant) | Tas JS | Sous 300 Mo ? |
|---|---:|---:|:---:|
| `/` (QG) | 55,2 Mo | 0,8 Mo | ✓ Oui |
| `/accueil/` | 57,7 Mo | 0,7 Mo | ✓ Oui |
| `/inscription/` | 56,1 Mo | 0,8 Mo | ✓ Oui |
| `/meteo/` | 55,6 Mo | 0,7 Mo | ✓ Oui |
| `/carte/` | 54,3 Mo | 0,7 Mo | ✓ Oui |
| `/parcours/` | 54,9 Mo | 0,7 Mo | ✓ Oui |
| `/sac/` | 57,1 Mo | 0,8 Mo | ✓ Oui |
| `/taches/` | 57,7 Mo | 0,8 Mo | ✓ Oui |
| `/rations/` | 58,9 Mo | 0,7 Mo | ✓ Oui |
| `/stocks/` | 55,3 Mo | 0,7 Mo | ✓ Oui |
| `/vigilance/` | 58,2 Mo | 0,8 Mo | ✓ Oui |
| `/urgence/` | 58,7 Mo | 0,8 Mo | ✓ Oui |
| `/reglages/` | **62,3 Mo** (maximum) | 0,8 Mo | ✓ Oui |
| `/a-propos/` | 58,3 Mo | 0,7 Mo | ✓ Oui |

Aucune erreur JavaScript sur les 14 écrans.
Le processus qui affiche la page pèse seul entre 26 et 35 Mo (mesuré sur `/accueil/`).

**Instantané du tas sur `/accueil/`** (Outils de développement › Mémoire) : **1,3 Mo**, pour 35 849 objets.

## 3. Mesure de chaque écran, version finale (v2)

Mesure automatique du 4 décembre 2026, vers 06:40. Vrai Chrome 158, serveur local (`node app/server.js`), téléphone simulé de 390 px.
L'appli a un profil et un plan réel (Chamonix → Courmayeur, 6 jours). Le service worker est actif. La Carte charge son fond OpenStreetMap.
Chaque écran est ouvert seul, dans un navigateur neuf. On attend 3 secondes, puis on mesure.

- **Majorant** : somme de la mémoire privée de tous les processus de rendu du navigateur, lue dans Windows.
  Chrome en ouvre ici 3 (2 lors de la v1). Nous les additionnons tous.
- **Processus de la page** : le plus gros des 3, celui qui affiche l'écran.
- **Tas JS** : mémoire des objets JavaScript, après nettoyage (ramasse-miettes).

| Écran | Majorant (3 processus) | Processus de la page | Tas JS | Sous 300 Mo ? |
|---|---:|---:|---:|:---:|
| `/` (entrée) | 80,1 Mo | 34,3 Mo | 1,1 Mo | ✓ Oui |
| `/accueil/` | 85,8 Mo | 35,8 Mo | 1,1 Mo | ✓ Oui |
| `/inscription/` | **89,4 Mo** (maximum) | 37,4 Mo | 1,1 Mo | ✓ Oui |
| `/plan/` | 86,9 Mo | 36,9 Mo | 1,2 Mo | ✓ Oui |
| `/meteo/` | 83,3 Mo | 35,0 Mo | 1,1 Mo | ✓ Oui |
| `/parcours/` | 85,1 Mo | 35,7 Mo | 1,1 Mo | ✓ Oui |
| `/carte/` | 86,8 Mo | 37,0 Mo | 1,2 Mo | ✓ Oui |
| `/taches/` | 83,9 Mo | 36,4 Mo | 1,1 Mo | ✓ Oui |
| `/sac/` | 87,1 Mo | 35,6 Mo | 1,1 Mo | ✓ Oui |
| `/vigilance/` | 81,7 Mo | 35,1 Mo | 1,1 Mo | ✓ Oui |
| `/stocks/` | 86,6 Mo | 39,0 Mo | 1,1 Mo | ✓ Oui |
| `/rations/` | 89,0 Mo | 38,3 Mo | 1,1 Mo | ✓ Oui |
| `/urgence/` | 82,5 Mo | 35,8 Mo | 1,1 Mo | ✓ Oui |
| `/reglages/` | 85,4 Mo | 35,8 Mo | 1,1 Mo | ✓ Oui |
| `/a-propos/` | 83,1 Mo | 35,5 Mo | 1,0 Mo | ✓ Oui |
| `/qg/` | 81,8 Mo | 35,5 Mo | 1,1 Mo | ✓ Oui |

Aucune erreur JavaScript sur les 16 écrans.
Majorant : de 80,1 à 89,4 Mo. Tas JavaScript : de 1,0 à 1,2 Mo.

**Ce que nous ne comptons pas.** La mémoire totale de Chrome (plusieurs centaines de Mo, avec ou sans notre appli) :
c'est celle du navigateur lui-même, de sa carte graphique et de son réseau, pas celle de l'appli.

**Limites de cette mesure.** Elle est faite sur un ordinateur, en téléphone simulé. Aucun vrai téléphone n'a été mesuré.
Elle date de 06:40 : les derniers correctifs (liens ajoutés, marges) sont arrivés après.

Côté serveur, le cache des services extérieurs est borné : 300 réponses JSON et 200 tuiles de carte au plus (`app/api/externe.js`).

## 4. Nos techniques

Chaque point a été vérifié dans le dépôt au moment de la mesure v1. Ce qui a changé en v2 est dit à la fin de chaque ligne.

- **Zéro framework.** Pas de React ni de Vue : du HTML, du CSS et du JavaScript natifs. Rien à charger en plus.
- **Zéro build.** Aucun `package.json`, aucune étape de compilation. Le serveur Node n'a aucune dépendance.
- **Une page par écran.** 13 écrans, 13 dossiers dans `app/public/` (16 écrans en v2). Quitter un écran libère toute sa mémoire.
- **Un CSS commun unique.** Les 13 écrans partagent `css/charte.css`. Chaque écran n'ajoute qu'un petit fichier.
- **Polices allégées.** 3 fichiers woff2 latins, auto-hébergés : 57,5 Ko au lieu de 73,6 Ko (voir `ailes-polices.md`).
- **SVG au lieu d'images.** Aucune image PNG ni JPG dans `app/public/`. Les icônes de la navigation sont des SVG dans le code.
- **Carte légère.** Pas encore construite au moment de la mesure v1. En v2 : tracé en SVG, et un fond OpenStreetMap de quelques tuiles, passé par notre serveur.
- **Service worker.** `sw.js` est enregistré sur chaque page (tâche R3-05). Il ne mettait rien en cache à la mesure v1. En v2 : cache `n2i-v4`, pages et dernière réponse de chaque route d'API.
- **Pas de polling agressif.** La position part une fois par minute. Le contrôle de vigilance tourne toutes les 5 secondes, mais en local, sans réseau.

## 5. Refaire la mesure à la main

1. Lancez `node app/server.js`, puis ouvrez Chrome.
2. Ouvrez les outils de développement (F12), puis le mode téléphone (Ctrl+Maj+M). Largeur : 390.
3. Ouvrez le Gestionnaire de tâches de Chrome : Maj+Échap.
   Ajoutez la colonne « Empreinte mémoire » si elle manque (clic droit sur l'en-tête).
4. Ouvrez chaque écran, attendez 3 secondes, notez la ligne « Onglet : … ».
5. Sur `/accueil/` : F12 › Mémoire › « Instantané du tas » › « Prendre un instantané ». Notez la taille.
