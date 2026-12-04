# Accessibilité : tous les écrans testés

Équipe 120F · tâche bonus B-05 · mesures du 4 décembre 2026, entre 06:38 et 07:11.

## 1. Le résultat

**Lighthouse, catégorie Accessibilité : 100 / 100 au minimum, sur 15 écrans et 3 biomes (45 mesures).**
Aucun contrôle automatique en échec.

Un score de 100 ne prouve pas tout : la partie 6 dit ce que nous n'avons pas testé.

## 2. La méthode

- **Outil** : Lighthouse 13.7.0, catégorie Accessibilité seule, émulation de téléphone (412 px de large).
- **Navigateur** : vrai Chrome 158, sur un ordinateur.
- **Appli** : serveur local (`node app/server.js`), avec un profil et un plan réel (Chamonix → Courmayeur, 6 jours).
- **Biomes** : désert, jungle et banquise. Le biome change les couleurs, donc les contrastes : nous mesurons les trois.
  Le biome est posé dans le téléphone simulé avant la mesure. Nous avons vérifié après chaque série qu'il était bien appliqué.
- **Contrôles** : Lighthouse en passe entre 19 et 24 par écran (contrastes, libellés, titres, langue, zones tactiles, repères de page).

## 3. Les scores, écran par écran

| Écran | Adresse | Désert | Jungle | Banquise | Contrôles réussis |
|---|---|:---:|:---:|:---:|---:|
| Accueil | `/accueil/` | 100 / 100 | 100 / 100 | 100 / 100 | 22 |
| Inscription | `/inscription/` | 100 / 100 | 100 / 100 | 100 / 100 | 22 |
| Votre plan | `/plan/` | 100 / 100 | 100 / 100 | 100 / 100 | 23 |
| Météo | `/meteo/` | 100 / 100 | 100 / 100 | 100 / 100 | 21 |
| Mon parcours | `/parcours/` | 100 / 100 | 100 / 100 | 100 / 100 | 24 |
| Carte | `/carte/` | 100 / 100 | 100 / 100 | 100 / 100 | 24 |
| Mes tâches | `/taches/` | 100 / 100 | 100 / 100 | 100 / 100 | 23 |
| Mon sac | `/sac/` | 100 / 100 | 100 / 100 | 100 / 100 | 24 |
| Tout va bien ? | `/vigilance/` | 100 / 100 | 100 / 100 | 100 / 100 | 20 |
| Mes stocks | `/stocks/` | 100 / 100 | 100 / 100 | 100 / 100 | 20 |
| Rationnement | `/rations/` | 100 / 100 | 100 / 100 | 100 / 100 | 19 |
| Urgence | `/urgence/` | 100 / 100 | 100 / 100 | 100 / 100 | 22 |
| Réglages | `/reglages/` | 100 / 100 | 100 / 100 | 100 / 100 | 23 |
| À propos | `/a-propos/` | 100 / 100 | 100 / 100 | 100 / 100 | 19 |
| QG | `/qg/` | 100 / 100 | 100 / 100 | 100 / 100 | 22 |

L'entrée `/` redirige vers l'accueil ou l'inscription : elle n'a pas de score à elle.

**Seconde mesure, après les derniers correctifs.** 4 écrans ont changé après la première série (liens ajoutés, bouton « Renvoyer l'alerte », taille du ✓). Nous les avons remesurés.

| Écran | Adresse | Désert | Jungle | Banquise |
|---|---|:---:|:---:|:---:|
| Mon sac | `/sac/` | 100 / 100 | 100 / 100 | 100 / 100 |
| Mes stocks | `/stocks/` | 100 / 100 | 100 / 100 | 100 / 100 |
| Urgence | `/urgence/` | 100 / 100 | 100 / 100 | 100 / 100 |
| Mes tâches | `/taches/` | 100 / 100 | 100 / 100 | 100 / 100 |

## 4. Les contrôles faits à la main, à 390 px

Un script ouvre chaque écran dans un téléphone simulé de 390 px et mesure la page affichée.
Dernier passage sur l'appli en ligne (`http://83.228.210.76`), vers 07:10 : 16 écrans, dans 2 biomes (désert, puis banquise en mode démo Svalbard).
Résultat :

- aucune zone tactile de moins de 48 px ;
- aucun champ sans libellé ;
- aucun débordement horizontal ;
- aucun texte de moins de 16 px (après correction du ✓ des cases, voir plus bas) ;
- un titre `h1`, un `<title>` et `lang="fr"` sur chaque écran ;
- aucune erreur JavaScript, aucune requête en échec.

La charte impose aussi : jamais la couleur seule (toujours une icône et un mot), vouvoiement, phrases courtes.
Ces règles sont relues à la main, pas mesurées.

## 5. Les défauts trouvés cette nuit, et corrigés

| Défaut | Écran | Correction |
|---|---|---|
| Pas de titre `h1` | Accueil | Titre « Accueil » pour les lecteurs d'écran |
| Pas de repère `<main>` (Lighthouse : 98 / 100) | Inscription | Formulaire placé dans `<main>` : 100 / 100 |
| ✓ des cases à 13 px | Mes tâches, Mon sac | 16 px |
| Le bandeau « Tout va bien ? » recouvrait le bouton SOS | Tous | Bandeau placé au-dessus du bouton |
| La fin de page passait sous le bouton SOS | Tous | Marge de bas de page agrandie dans la charte |
| Cinq alertes identiques lues à la suite | Météo | Une seule carte, avec les autres jours |

## 6. Ce que nous n'avons pas testé

- **Aucun lecteur d'écran réel** (TalkBack, VoiceOver). Lighthouse vérifie les libellés, pas le confort d'écoute.
- **Aucun vrai téléphone.** Tout est mesuré en téléphone simulé, sur un ordinateur.
- **Les trois autres biomes** (montagne, océan, savane) n'ont pas de mesure Lighthouse.
- **La navigation au clavier seule** n'a pas été testée écran par écran.
- **Le bouton « Afficher … de plus »** des écrans Plan et Parcours est arrivé après la mesure Lighthouse.
  Sa hauteur (52 px) est vérifiée au navigateur, pas par Lighthouse.
- **Le zoom du texte à 200 %** n'a pas été essayé.

## 7. Refaire la mesure

1. Lancez `node app/server.js`, puis ouvrez Chrome sur `http://localhost:8080/accueil/`.
2. Ouvrez les outils de développement (F12), onglet « Lighthouse ».
3. Cochez seulement « Accessibilité », appareil « Mobile », puis « Analyser la page ».
4. Changez de biome dans Réglages (« Forcer un biome »), puis recommencez.
