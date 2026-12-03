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
- **2026-12-03** · Avancée · [Mise à jour des tâches : gestion hors connexion et résumé intégré](news/2026-12-03-23-13-mise-a-jour-des-taches-gestion-hors-connexion-et-r.md)
- **2026-12-03** · Avancée · [Trois questions de logique ajoutées à l'application !](news/2026-12-03-23-07-trois-questions-de-logique-ajoutees-a-l-applicatio.md)
- **2026-12-03** · Avancée · [Optimisations significatives de GreenSkill appliquées](news/2026-12-03-23-05-optimisations-significatives-de-greenskill-appliqu.md)
- **2026-12-03** · Avancée · [Intégration des biomes : un sélecteur qui change la donne](news/2026-12-03-23-04-integration-des-biomes-un-selecteur-qui-change-la-.md)
- **2026-12-03** · Avancée · [Contrôle des fichiers : une nouvelle sécurité pour les PR](news/2026-12-03-23-02-controle-des-fichiers-une-nouvelle-securite-pour-l.md)
- **2026-12-03** · Avancée · [Des améliorations bien ressenties sur l'écran d'accueil !](news/2026-12-03-23-02-des-ameliorations-bien-ressenties-sur-l-ecran-d-ac.md)
- **2026-12-03** · Avancée · [Un nouveau test de mémoire fait son apparition](news/2026-12-03-23-01-un-nouveau-test-de-memoire-fait-son-apparition.md)
- **2026-12-03** · Avancée · [Les inscriptions prennent forme : mot de passe en direct](news/2026-12-03-22-58-les-inscriptions-prennent-forme-mot-de-passe-en-di.md)
- **2026-12-03** · Avancée · [Améliorations du GreenSkill : Checklist et rapport détaillé](news/2026-12-03-22-57-ameliorations-du-greenskill-checklist-et-rapport-d.md)
- **2026-12-03** · Avancée · [Nouvelles alertes d'immobilité pour le centre d'urgence](news/2026-12-03-22-56-nouvelles-alertes-d-immobilite-pour-le-centre-d-ur.md)
- **2026-12-03** · Avancée · [Le README : un guide complet pour l'application explorateur](news/2026-12-03-22-54-le-readme-un-guide-complet-pour-l-application-expl.md)
- **2026-12-03** · Avancée · [Documentation enrichie pour le serveur MCP](news/2026-12-03-22-53-documentation-enrichie-pour-le-serveur-mcp.md)
- **2026-12-03** · Avancée · [Mise à jour de l'écran Urgence : fonctionnalités essentielles ajoutées](news/2026-12-03-22-52-mise-a-jour-de-l-ecran-urgence-fonctionnalites-ess.md)
- **2026-12-03** · Correctif · [Correction du calcul pour le centre d'urgence le plus proche](news/2026-12-03-22-51-correction-du-calcul-pour-le-centre-d-urgence-le-p.md)
- **2026-12-03** · Avancée · [Nouvelle étape dans le parcours d'inscription : 5 étapes ajoutées](news/2026-12-03-22-50-nouvelle-etape-dans-le-parcours-d-inscription-5-et.md)
<!-- NEWS:END -->
