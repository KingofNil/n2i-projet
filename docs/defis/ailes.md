# Défi Prends tes ailes : 300 Mo de mémoire au maximum

Équipe 120F · propriétaire : Jules (R2) · tâche R2-08.

Le défi : l'appli doit tenir sous 300 Mo de mémoire pendant la visite.
Nous mesurons chaque écran, un par un, sur un téléphone simulé de 390 px.

## 1. Mesure de chaque écran

Mesure automatique du 4 décembre 2026, vers 00:35. Chrome 157, serveur local (`node app/server.js`).
Chaque écran est ouvert seul, dans un onglet neuf. On attend 3 secondes, puis on mesure.

- **Empreinte de l'onglet** : mémoire privée des processus de rendu de l'onglet, lue dans Windows.
  C'est la mesure de la colonne « Empreinte mémoire » du Gestionnaire de tâches de Chrome.
  Ici, Chrome ouvre 2 processus par onglet : nous les additionnons. C'est donc un **majorant**.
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
| `/reglages/` | 62,3 Mo | 0,8 Mo | ✓ Oui |
| `/a-propos/` | 58,3 Mo | 0,7 Mo | ✓ Oui |

**Maximum : 62,3 Mo (Réglages), soit environ 5 fois moins que 300 Mo.**
Aucune erreur JavaScript sur les 14 écrans.

Le processus qui affiche la page pèse seul entre 26 et 35 Mo (mesuré sur `/accueil/`).

## 2. Instantané du tas sur l'accueil

Outils de développement › Mémoire › Instantané du tas, sur `/accueil/` :
**1,3 Mo**, pour 35 849 objets.

## 3. Refaire la mesure à la main

1. Lancez `node app/server.js`, puis ouvrez Chrome.
2. Ouvrez les outils de développement (F12), puis le mode téléphone (Ctrl+Maj+M). Largeur : 390.
3. Ouvrez le Gestionnaire de tâches de Chrome : Maj+Échap.
   Ajoutez la colonne « Empreinte mémoire » si elle manque (clic droit sur l'en-tête).
4. Ouvrez chaque écran, attendez 3 secondes, notez la ligne « Onglet : … ».
5. Sur `/accueil/` : F12 › Mémoire › « Instantané du tas » › « Prendre un instantané ». Notez la taille.
