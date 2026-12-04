# Making-of

Le carnet de bord du projet, **écrit automatiquement par une IA** à chaque changement poussé sur GitHub.

À chaque push sur `main`, le workflow [`making-of.yml`](../.github/workflows/making-of.yml) :

1. récupère les commits du push et leur diff (hors dossier `making-of/`) ;
2. regarde les workflows GitHub en échec depuis la dernière news ;
3. envoie tout ça à l'API OpenAI avec les 5 dernières news (pour la continuité) ;
4. publie la news rédigée : avancée, échec, correctif, design, documentation, infra ou pivot ;
5. committe le résultat dans ce dossier.

## Contenu

| Fichier | Rôle |
| --- | --- |
| [`index.html`](index.html) | Le journal en page web (charte graphique du projet), filtrable par type |
| [`news/`](news/) | Une news par fichier Markdown |
| `news.json` | Toutes les news en données brutes (source de vérité) |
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
```

Astuce : des messages de commit clairs (« revert : … », « fix : le login plantait ») donnent de bien meilleures news.

## Dernières news

<!-- NEWS:START -->
- **2026-12-04** · Avancée · [Nouveaux outils pour la sécurité et la météo intégrés !](news/2026-12-04-03-17-nouveaux-outils-pour-la-securite-et-la-meteo-integ.md)
- **2026-12-04** · Avancée · [Inscription améliorée avec fiche médicale et nouvelles étapes](news/2026-12-04-03-16-inscription-amelioree-avec-fiche-medicale-et-nouve.md)
- **2026-12-04** · Avancée · [Améliorations de l'écran d'accueil pour une meilleure expérience](news/2026-12-04-03-15-ameliorations-de-l-ecran-d-accueil-pour-une-meille.md)
- **2026-12-04** · Avancée · [Introduction d'un biome automatique par règles](news/2026-12-04-03-14-introduction-d-un-biome-automatique-par-regles.md)
- **2026-12-04** · Avancée · [Intégration du plan de marche dans l'application](news/2026-12-04-03-11-integration-du-plan-de-marche-dans-l-application.md)
- **2026-12-04** · Avancée · [Amélioration du système de secours avec numéros d'urgence et hôpitaux](news/2026-12-04-03-10-amelioration-du-systeme-de-secours-avec-numeros-d-.md)
- **2026-12-04** · Avancée · [Des ondulations graphiques pour chaque biome](news/2026-12-04-03-07-des-ondulations-graphiques-pour-chaque-biome.md)
- **2026-12-04** · Avancée · [Neuf ajouts pour l'écran ‘Votre plan’ avec tri et indications](news/2026-12-04-03-06-neuf-ajouts-pour-l-ecran-votre-plan-avec-tri-et-in.md)
- **2026-12-04** · Avancée · [Intégration des prévisions météorologiques en version 2](news/2026-12-04-03-03-integration-des-previsions-meteorologiques-en-vers.md)
- **2026-12-04** · Avancée · [Nouvelles fonctionnalités pour l'itinéraire et l'altitude](news/2026-12-04-02-59-nouvelles-fonctionnalites-pour-l-itineraire-et-l-a.md)
- **2026-12-04** · Avancée · [Optimisation du service worker pour la version 2 de l'appli](news/2026-12-04-02-48-optimisation-du-service-worker-pour-la-version-2-d.md)
- **2026-12-04** · Avancée · [Transition vers la v2 : l'appli se connecte aux données réelles](news/2026-12-04-02-42-transition-vers-la-v2-l-appli-se-connecte-aux-donn.md)
- **2026-12-04** · Avancée · [Formulaire de description du parcours ajouté](news/2026-12-04-01-10-formulaire-de-description-du-parcours-ajoute.md)
- **2026-12-04** · Avancée · [Amélioration du service worker : réseau et cache optimisés](news/2026-12-04-00-54-amelioration-du-service-worker-reseau-et-cache-opt.md)
- **2026-12-04** · Avancée · [Améliorations majeures sur la carte : fonctionnalité hors ligne](news/2026-12-04-00-46-ameliorations-majeures-sur-la-carte-fonctionnalite.md)
<!-- NEWS:END -->
