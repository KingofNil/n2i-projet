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
- **2026-12-03** · Avancée · [Mise à jour de l'écran Urgence : fonctionnalités essentielles ajoutées](news/2026-12-03-22-52-mise-a-jour-de-l-ecran-urgence-fonctionnalites-ess.md)
- **2026-12-03** · Correctif · [Correction du calcul pour le centre d'urgence le plus proche](news/2026-12-03-22-51-correction-du-calcul-pour-le-centre-d-urgence-le-p.md)
- **2026-12-03** · Avancée · [Nouvelle étape dans le parcours d'inscription : 5 étapes ajoutées](news/2026-12-03-22-50-nouvelle-etape-dans-le-parcours-d-inscription-5-et.md)
- **2026-12-03** · Avancée · [Introduction des tests de réflexe : une étape clé franchie](news/2026-12-03-22-49-introduction-des-tests-de-reflexe-une-etape-cle-fr.md)
- **2026-12-03** · Avancée · [Sécurisation des données et journalisation améliorée](news/2026-12-03-22-48-securisation-des-donnees-et-journalisation-amelior.md)
- **2026-12-03** · Avancée · [Calcul du centre d'urgence le plus proche enfin opérationnel](news/2026-12-03-22-46-calcul-du-centre-d-urgence-le-plus-proche-enfin-op.md)
- **2026-12-03** · Avancée · [Timothé rejoint la danse avec sa présentation](news/2026-12-03-22-46-timothe-rejoint-la-danse-avec-sa-presentation.md)
- **2026-12-03** · Avancée · [Présentation d'Arthur C. : un nouveau membre en vue](news/2026-12-03-22-44-presentation-d-arthur-c-un-nouveau-membre-en-vue.md)
- **2026-12-03** · Avancée · [Ajout de nouveaux outils d'action pour l'équipe sur le terrain](news/2026-12-03-22-42-ajout-de-nouveaux-outils-d-action-pour-l-equipe-su.md)
- **2026-12-03** · Avancée · [Nouveaux outils ajoutés pour les situations d'urgence et la météo](news/2026-12-03-22-39-nouveaux-outils-ajoutes-pour-les-situations-d-urge.md)
- **2026-12-03** · Avancée · [Sasha se présente : entre vigilance et tests de réflexe](news/2026-12-03-22-35-sasha-se-presente-entre-vigilance-et-tests-de-refl.md)
- **2026-12-03** · Avancée · [Présentation de Jules : dev web fan d'automatisation](news/2026-12-03-22-33-presentation-de-jules-dev-web-fan-d-automatisation.md)
- **2026-12-03** · Avancée · [Nouvelle présentation de Maixent pour mieux le connaître](news/2026-12-03-22-28-nouvelle-presentation-de-maixent-pour-mieux-le-con.md)
- **2026-12-03** · Avancée · [Validation des inscriptions et sauvegarde des états en mémoire](news/2026-12-03-22-26-validation-des-inscriptions-et-sauvegarde-des-etat.md)
- **2026-12-03** · Avancée · [Présentation d'Arthur P. : un nouvel acteur dans l'équipe](news/2026-12-03-22-19-presentation-d-arthur-p-un-nouvel-acteur-dans-l-eq.md)
<!-- NEWS:END -->
