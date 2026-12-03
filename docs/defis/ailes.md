# Défi Prends tes ailes : 300 Mo de mémoire au maximum

Équipe 120F · propriétaire : Jules (R2) · tâche R2-08.

Le défi : l'appli doit tenir sous 300 Mo de mémoire pendant la visite.
Nous avons mesuré chaque écran, un par un, sur un téléphone simulé de 390 px.

## 1. Le résultat

**Maximum mesuré : 62,3 Mo (écran Réglages). Limite : 300 Mo.**
Tous les écrans restent sous la limite, avec environ 5 fois moins que permis.

## 2. Mesure de chaque écran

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

## 3. Nos techniques

Chaque point a été vérifié dans le dépôt au moment de la mesure.

- **Zéro framework.** Pas de React ni de Vue : du HTML, du CSS et du JavaScript natifs. Rien à charger en plus.
- **Zéro build.** Aucun `package.json`, aucune étape de compilation. Le serveur Node n'a aucune dépendance.
- **Une page par écran.** 13 écrans, 13 dossiers dans `app/public/`. Quitter un écran libère toute sa mémoire.
- **Un CSS commun unique.** Les 13 écrans partagent `css/charte.css`. Chaque écran n'ajoute qu'un petit fichier.
- **Polices allégées.** 3 fichiers woff2 latins, auto-hébergés : 57,5 Ko au lieu de 73,6 Ko (voir `ailes-polices.md`).
- **SVG au lieu d'images.** Aucune image PNG ni JPG dans `app/public/`. Les icônes de la navigation sont des SVG dans le code.
- **Carte dessinée sans tuiles.** Prévu pour l'écran Carte (tâche R3-04). Pas encore construit au moment de la mesure : aucune tuile n'est chargée.
- **Service worker.** `sw.js` est enregistré sur chaque page (tâche R3-05). Il ne met encore rien en cache au moment de la mesure.
- **Pas de polling agressif.** La position part une fois par minute. Le contrôle de vigilance tourne toutes les 5 secondes, mais en local, sans réseau.

## 4. Refaire la mesure à la main

1. Lancez `node app/server.js`, puis ouvrez Chrome.
2. Ouvrez les outils de développement (F12), puis le mode téléphone (Ctrl+Maj+M). Largeur : 390.
3. Ouvrez le Gestionnaire de tâches de Chrome : Maj+Échap.
   Ajoutez la colonne « Empreinte mémoire » si elle manque (clic droit sur l'en-tête).
4. Ouvrez chaque écran, attendez 3 secondes, notez la ligne « Onglet : … ».
5. Sur `/accueil/` : F12 › Mémoire › « Instantané du tas » › « Prendre un instantané ». Notez la taille.
