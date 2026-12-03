# Travailler cette nuit (à lire en 3 minutes)

Votre page perso de la **Matrice** vous dit quoi faire : `http://83.228.210.76:8420/p/<votre-prenom>`
(prénoms : `maixent`, `arthur-c`, `timothe`, `sasha`, `arthur-p`, `jules`).

1. **Choisissez votre rôle** sur votre page (R1 à R6) : premier arrivé, premier servi.
2. **Collez le « Prompt 0 · Démarrage »** une fois dans votre IA (Claude Code, Cursor ou ChatGPT).
3. **Pour chaque étape**, copiez son prompt : l'IA travaille, committe `[R3-02.1] …` et pousse. L'étape passe « Faite » toute seule.
4. **La dernière étape** de chaque tâche ouvre la Pull Request (titre `[R3-02] …`) et la merge : la tâche passe « Validée ».

## La règle d'or

**Une tâche = une branche. L'ID entre crochets dans chaque commit. On ne touche qu'à ses fichiers. On merge avant l'heure indiquée.**

1. **Une tâche = une branche**, nommée exactement comme sur votre page : `prenom/ID-mot-cle` (ex. `timothe/R3-02-meteo`).
2. **L'ID entre crochets** dans chaque commit : `[R3-02] météo : affiche les alertes`. Plusieurs tâches : `[R3-02][R3-06] …`.
   C'est ce qui fait avancer la matrice (personne ne coche rien à la main) et ce que l'IA du making-of raconte : écrivez des messages clairs.
3. **On ne touche qu'à ses fichiers** : la liste « Fichiers autorisés » de la tâche. Aucun fichier n'appartient à deux personnes.
   Besoin de changer un fichier commun (`app/server.js`, `app/public/css/charte.css`, `app/public/js/app.js`, `contracts/api.md`, `data/mock/`) ? Demandez à Maixent (R1).
4. **On merge soi-même**, avant l'heure `merge_by`, dès que le critère « C'est fini quand » est vrai. Pas besoin d'attendre quelqu'un : les fichiers ne se chevauchent pas, donc pas de conflit.

## États dans la matrice (calculés depuis git toutes les 30 s)

| État | Quand |
|---|---|
| ○ À faire | aucune trace |
| ◐ En cours | votre branche existe sur GitHub, ou un commit `[ID]` est hors de main |
| ✓ Validée | un commit `[ID]` est dans main (mergé) : **seul cet état compte** |
| ⚠ En retard | pas validée et l'heure `merge_by` est passée |

## Les commandes (copiables aussi depuis votre page perso)

```bash
git checkout main && git pull --rebase
git checkout -b timothe/R3-02-meteo
# ... travailler uniquement dans les fichiers listés ...
git add app/public/meteo/ && git commit -m "[R3-02] météo : affiche les alertes"
git push -u origin timothe/R3-02-meteo
# puis sur GitHub : « Compare & pull request » → « Create pull request » → « Merge pull request »
```

Avant chaque push sur main : `git pull --rebase` (le bot du making-of committe juste après chaque push).
Préférez « Create a merge commit » ou « Squash and merge » : les deux gardent l'ID dans main.

## Lancer l'appli en local

```bash
node app/server.js          # puis http://localhost:8080 (Node 18 ou plus, rien à installer)
curl -s localhost:8080      # la version terminal
```

Ouvrez les outils de développement en mode téléphone (390 px de large) : l'appli est **mobile uniquement**.

## Où est quoi

| Dossier | Contenu | Propriétaire |
|---|---|---|
| `app/server.js` | serveur unique : site, API, curl, MCP | R1 (gelé) |
| `app/public/css/charte.css`, `app/public/js/app.js` | tokens de la charte, navigation, `N2I.api()` | R1 (gelé) |
| `app/public/<ecran>/` | un dossier par écran (html + css + js) | voir le commentaire en haut de chaque `index.html` |
| `app/api/` | l'API (factice au départ, vraie ensuite) | R5 |
| `app/curl/` | la version terminal | R5 |
| `app/mcp/` | le serveur MCP | R6 |
| `contracts/api.md`, `data/mock/` | le contrat d'API figé et les données de test | R1 (gelé) |
| `matrice/` | la matrice (`tasks.json` : ajouter ou corriger une tâche) | R1 |
| `making-of/` | le journal automatique | n'y touchez pas |

## La charte en 6 règles

Aplats et filets fins, jamais d'ombre ni de contour épais. Rayon 12 px (999 px pour les pastilles).
Zones tactiles de 48 px au moins, 64 px pour l'action principale. Texte de 16 px au moins.
Jamais la couleur seule : icône + mot. Aucune couleur en dur : `var(--encre)`, `var(--surface)`, `var(--fond)`, `var(--alerte)`.
Vouvoiement, phrases de 10 mots max. : ce qui se passe, puis quoi faire.
Référence : `docs/design/charte-graphique-biomes.html`.
