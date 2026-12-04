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
- **2026-12-04** · Avancée · [Mesure des performances : des chiffres à la hausse pour l'appli](news/2026-12-04-05-53-mesure-des-performances-des-chiffres-a-la-hausse-p.md)
- **2026-12-04** · Avancée · [L'application est désormais en ligne : adresse et accessibilité](news/2026-12-04-05-50-l-application-est-desormais-en-ligne-adresse-et-ac.md)
- **2026-12-04** · Avancée · [Contrôles finaux et mises à jour pour la gestion des urgences](news/2026-12-04-05-49-controles-finaux-et-mises-a-jour-pour-la-gestion-d.md)
- **2026-12-04** · Correctif · [Corrections applicatives et optimisation des performances](news/2026-12-04-05-42-corrections-applicatives-et-optimisation-des-perfo.md)
- **2026-12-04** · Avancée · [Ajustements de l'interface et du service hors connexion](news/2026-12-04-05-38-ajustements-de-l-interface-et-du-service-hors-conn.md)
- **2026-12-04** · Avancée · [Contrôle final et mises à jour importantes dans le projet](news/2026-12-04-05-29-controle-final-et-mises-a-jour-importantes-dans-le.md)
- **2026-12-04** · Avancée · [Améliorations des alertes SOS et service hors connexion](news/2026-12-04-05-27-ameliorations-des-alertes-sos-et-service-hors-conn.md)
- **2026-12-04** · Avancée · [Un fond OpenStreetMap pour une navigation améliorée](news/2026-12-04-04-53-un-fond-openstreetmap-pour-une-navigation-ameliore.md)
- **2026-12-04** · Avancée · [Mise à jour de l'API : accès à OpenStreetMap pour les tuiles](news/2026-12-04-04-50-mise-a-jour-de-l-api-acces-a-openstreetmap-pour-le.md)
- **2026-12-04** · Avancée · [Ajout d'itinéraires longs : exploration repensée](news/2026-12-04-04-46-ajout-d-itineraires-longs-exploration-repensee.md)
- **2026-12-04** · Avancée · [Nouveau QG : Un écran pour suivre l'explorateur en direct](news/2026-12-04-04-34-nouveau-qg-un-ecran-pour-suivre-l-explorateur-en-d.md)
- **2026-12-04** · Avancée · [Contrôles finaux : synchronisation de l'API et correction des alertes](news/2026-12-04-04-27-controles-finaux-synchronisation-de-l-api-et-corre.md)
- **2026-12-04** · Avancée · [Mise à jour du service worker : nouvelle version pour plus de cache](news/2026-12-04-03-48-mise-a-jour-du-service-worker-nouvelle-version-pou.md)
- **2026-12-04** · Avancée · [Nouveaux ajouts sur la carte : points d'eau et direction](news/2026-12-04-03-45-nouveaux-ajouts-sur-la-carte-points-d-eau-et-direc.md)
- **2026-12-04** · Avancée · [Lancement de la v2.0 : une étape majeure vers la réalité](news/2026-12-04-03-44-lancement-de-la-v2-0-une-etape-majeure-vers-la-rea.md)
<!-- NEWS:END -->
