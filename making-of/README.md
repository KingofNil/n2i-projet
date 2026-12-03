# Making-of

Le carnet de bord du projet, **écrit automatiquement par une IA** à chaque changement poussé sur GitHub.

À chaque push sur `main`, le workflow [`making-of.yml`](../.github/workflows/making-of.yml) :

1. récupère les commits du push et leur diff (hors dossier `making-of/`) ;
2. regarde les workflows GitHub en échec depuis la dernière news ;
3. envoie tout ça à l'API OpenAI avec les 5 dernières news (pour la continuité) ;
4. publie la news rédigée : avancée, échec, correctif, design, documentation, infra ou pivot ;
5. committe le résultat dans ce dossier.

**Toutes les heures**, le workflow [`making-of-reel.yml`](../.github/workflows/making-of-reel.yml) monte un **réel TikTok / Instagram** à partir des news pas encore racontées :

1. OpenAI écrit le scénario d'un épisode de 20 à 35 s (accroche, 2 à 4 plans, cliffhanger, légende et hashtags) ;
2. la synthèse vocale OpenAI enregistre la voix off, plan par plan ;
3. Chrome headless dessine chaque plan en 1080×1920 aux couleurs de la charte (heure, compte à rebours, sous-titres) ;
4. ffmpeg assemble la vidéo (zoom lent, fondus) ;
5. le réel est committé dans `reels/<id>/` et apparaît en haut de la page, avec la légende à copier.

S'il n'y a aucune news nouvelle dans l'heure, rien n'est produit. **Publication** : `git pull`, ouvrir `index.html`, « Télécharger la vidéo » + « Copier la légende », poster sur TikTok et Instagram (ajouter une musique tendance dans l'appli). Le réel est aussi téléchargeable depuis l'onglet Actions (artefact du run).

## Contenu

| Fichier | Rôle |
| --- | --- |
| [`index.html`](index.html) | Le journal en page web (charte graphique du projet), filtrable par type |
| [`news/`](news/) | Une news par fichier Markdown |
| `news.json` | Toutes les news en données brutes (source de vérité) |
| `reels/` + `reels.json` | Les réels horaires : `reel.mp4`, `cover.png`, `caption.txt`, `script.json` |
| [`scripts/generate-reel.mjs`](scripts/generate-reel.mjs) | Le monteur de réels (Node 20 + `playwright-core` + ffmpeg) |
| [`scripts/generate-news.mjs`](scripts/generate-news.mjs) | Le générateur (Node 20, aucune dépendance) |

## Mise en place

1. Sur GitHub : **Settings › Secrets and variables › Actions › New repository secret**
   - `API_OPENAI_KEY` : votre clé OpenAI ;
   - `API_OPENAI_MODEL` : le modèle à utiliser, ex. `gpt-4o-mini` (optionnel, c'est la valeur par défaut).
2. **Settings › Actions › General › Workflow permissions** : cocher *Read and write permissions*.
3. Pousser sur `main`. La news apparaît quelques secondes plus tard.

Lancement manuel : onglet **Actions › Making-of (news IA) › Run workflow** (avec une plage git optionnelle, ex. `2ee1845..HEAD` pour raconter tout l'historique).

## En local (optionnel)

La clé vit dans les secrets GitHub ; pour un test ponctuel en local, passez-la en ligne de commande :

```bash
node making-of/scripts/generate-news.mjs --dry-run              # voir ce qui serait envoyé à l'IA
OPENAI_API_KEY=sk-... node making-of/scripts/generate-news.mjs  # générer une vraie news
node making-of/scripts/generate-news.mjs --render               # régénérer index.html et ce README
npm i --no-save playwright-core                                 # une fois, pour les réels (ffmpeg + Chrome requis)
PREVIEW=true FORCE=true node making-of/scripts/generate-reel.mjs --no-ai   # aperçu d'un réel dans making-of/.preview/
```

Lancement manuel d'un réel : **Actions › Making-of (réel horaire) › Run workflow** (cocher *force* pour en monter un même sans news nouvelle).

Astuce : des messages de commit clairs (« revert : … », « fix : le login plantait ») donnent de bien meilleures news.

## Dernières news

<!-- NEWS:START -->
- **2026-12-03** · Avancée · [Nouvelle charte graphique par biome ajoutée](news/2026-12-03-20-30-nouvelle-charte-graphique-par-biome-ajoutee.md)
- **2026-12-03** · Avancée · [Ajout de fonctionnalités clés pour l'application](news/2026-12-03-20-26-ajout-de-fonctionnalites-cles-pour-l-application.md)
- **2026-12-03** · Avancée · [Configuration des secrets OpenAI pour le making-of](news/2026-12-03-20-08-configuration-des-secrets-openai-pour-le-making-of.md)
<!-- NEWS:END -->
