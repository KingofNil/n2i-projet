# Défi Prends tes ailes : des polices plus légères

Équipe 120F · propriétaire : Jules (R2) · tâche R2-07.

L'appli utilise deux polices libres (licence SIL OFL) : Bricolage Grotesque pour les titres,
Atkinson Hyperlegible pour le texte. Au départ, elles venaient de Google Fonts.
Nous les avons auto-hébergées et allégées. Voici la mesure avant et après.

## 1. Mesures

Page `/accueil/`, téléphone 390 px, cache désactivé. On compte les octets transférés
pour les polices et leur CSS (3 décembre 2026, vers minuit).

| | Requêtes | Ko transférés | Requêtes vers Google |
|---|---:|---:|---:|
| **Avant** (Google Fonts) | 5 | **73,6 Ko** | 4 |
| **Après** (auto-hébergées) | 4 | **57,5 Ko** | **0** |
| **Gain** | −1 | **−16,1 Ko (−22 %)** | −4 |

Détail, fichier par fichier :

| Fichier | Avant | Après |
|---|---:|---:|
| `css/fonts.css` | 0,5 Ko | 1,7 Ko |
| CSS de Google Fonts (`fonts.googleapis.com`) | 1,1 Ko | — |
| Atkinson Hyperlegible 400 | 16,8 Ko | 17,0 Ko |
| Atkinson Hyperlegible 700 | 17,1 Ko | 17,3 Ko |
| Bricolage Grotesque 800 | 38,0 Ko | 21,5 Ko |

Mesure identique sur `/inscription/`, `/taches/`, `/sac/`, `/reglages/` et `/meteo/` : 57,5 Ko, 0 requête vers Google.

## 2. Pourquoi c'est plus léger

- **Sous-ensemble latin.** Chaque fichier ne contient que les caractères latins
  (français compris : accents, œ, €, guillemets). Le `unicode-range` du `@font-face` le déclare.
- **Format woff2.** C'est le format le plus compressé pour les polices web.
  Google servait déjà du woff2 latin : sur Atkinson, le poids ne change presque pas.
- **Bricolage sans axe « opsz ».** Google envoyait une police variable, qui adapte le dessin
  à la taille du texte. Nous gardons seulement l'instance 800 : 21,5 Ko au lieu de 38,0 Ko.
  Comparé à 34 px et à 112 px, le rendu change à peine. C'est l'essentiel du gain en Ko.
- **Plus aucune requête tierce.** Avant : 2 domaines Google en plus (`fonts.googleapis.com`,
  `fonts.gstatic.com`), donc 2 connexions de plus à ouvrir. Après : tout vient de notre serveur.
  Utile avec un réseau satellite lent. Et Google ne voit plus passer les visites.
- **Un seul petit coût.** Notre `fonts.css` passe de 0,5 à 1,7 Ko : il contient les 3 `@font-face`
  au lieu d'un `@import`. Il remplace le CSS de Google (1,1 Ko), donc le bilan reste positif.

## 3. Ce qui a changé dans le code

- `app/public/fonts/` : 3 fichiers woff2 et `LICENCE-OFL.txt` (les deux licences, sans modification).
- `app/public/css/fonts.css` : 3 `@font-face` locaux, avec `font-display: swap`.
  Le texte s'affiche tout de suite, la police arrive ensuite.

## 4. Refaire la mesure

1. Lancez `node app/server.js`, puis ouvrez http://localhost:8080/accueil/.
2. Ouvrez les outils de développement (F12), onglet Réseau. Cochez « Désactiver le cache ».
3. Filtrez sur « Police », puis rechargez la page.
4. Vous devez voir 3 fichiers `/fonts/…woff2`, et aucun domaine `fonts.g…`.
