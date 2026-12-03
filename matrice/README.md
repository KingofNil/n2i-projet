# La Matrice de l'équipe 120F

Qui fait quoi pendant la Nuit de l'Info, en direct. **Personne ne coche rien** : l'état de chaque tâche est calculé depuis git.

- `/` : vue d'ensemble (complétion par personne, par défi, globale ; jalons et comptes à rebours ; derniers commits).
- `/p/<prenom>` : page perso (prochaine tâche en haut, détails, fichiers autorisés, commandes git à copier, tâches bonus).
- `/api/state` : tout l'état en JSON. `/events` : le même état en direct (Server-Sent Events).
- `POST /hook` : webhook GitHub optionnel (signature `X-Hub-Signature-256` vérifiée), hors authentification.

Node 18 ou plus, **zéro dépendance**, aucun build : `server.js` + `public/` + `tasks.json`.

## Comment une tâche avance

Le serveur garde un clone dans `REPO_DIR`. Toutes les `FETCH_EVERY` secondes (et à chaque webhook), il lance
`git fetch --prune origin '+refs/heads/*:refs/remotes/origin/*'`, relit `matrice/tasks.json` **depuis origin/main**, puis :

| État | Règle |
|---|---|
| À faire | aucune trace |
| En cours | une branche distante porte le nom `branch` de la tâche (ou contient son ID), ou un commit `[ID]` existe hors de main |
| Validée | un commit dont le message contient `[ID]` est atteignable depuis `origin/main` |
| En retard | pas validée et `merge_by` est dépassé |

La complétion est pondérée par `weight` (1 à 3). Les tâches bonus (`owner: null`) ne comptent pas.

## Convention de commit

`[R3-02] météo : affiche les alertes`. Plusieurs IDs : `[R3-02][R3-06] …` ou `[R3-02, R3-06] …`.
IDs reconnus : `R<n>-<nn>` et `B-<nn>`.

## Ajouter ou corriger une tâche

Modifiez `matrice/tasks.json`, puis committez et poussez sur main (`git pull --rebase` d'abord). La matrice se met à jour toute seule
en moins de 30 s. Champs d'une tâche : `id`, `owner` (slug de `equipe`, ou `null` pour un bonus), `order`, `title`, `details` (étapes),
`files`, `branch` (`{prenom}` est remplacé pour les bonus), `done_when`, `merge_by` (ISO avec fuseau), `weight`, `defis`.
Vérifiez le JSON avant de pousser : `node -e "JSON.parse(require('fs').readFileSync('matrice/tasks.json','utf8'))"`.

## Lancer en local

```bash
MATRICE_USER=equipe MATRICE_PASS=secret REPO_DIR=/tmp/n2i-repo PORT=8420 node matrice/server.js
# http://localhost:8420  (identifiant equipe / secret)
```

Sans `MATRICE_USER` et `MATRICE_PASS`, le serveur **refuse de démarrer**.

## Configuration

| Variable | Défaut | Rôle |
|---|---|---|
| `MATRICE_USER`, `MATRICE_PASS` | — (obligatoires) | authentification basique |
| `PORT` | `8420` | port HTTP |
| `REPO_URL` | `https://github.com/KingofNil/n2i-projet.git` | dépôt suivi |
| `REPO_DIR` | `~/n2i/repo` | clone local (créé s'il manque) |
| `FETCH_EVERY` | `30` | secondes entre deux fetch |
| `SSH_KEY` | — | clé de déploiement **lecture seule** (dépôt privé) ; à utiliser avec `REPO_URL=git@github.com:KingofNil/n2i-projet.git` |
| `GITHUB_TOKEN` | — | alternative en https : jeton lecture seule, passé en en-tête HTTP, jamais écrit ni affiché |
| `HOOK_SECRET` | — | active `POST /hook` |
| `ENV_FILE` | `~/n2i/.env` | fichier `CLE=valeur` lu au démarrage (l'environnement a priorité) |

## Déployer (VPS `half`)

Le code de la matrice est copié depuis un clone local ; le serveur crée lui-même `~/n2i/repo` et y fait ses fetch
avec le jeton (qui ne passe jamais sur une ligne de commande).

```bash
# depuis la racine d'un clone du dépôt, sur la machine de Jules
ssh half 'mkdir -p ~/n2i/logs'
scp -r matrice half:~/n2i/
ssh half 'pm2 start ~/n2i/matrice/server.js --name matrice --cwd ~/n2i -o ~/n2i/logs/matrice.out.log -e ~/n2i/logs/matrice.err.log && pm2 save'
ssh half 'sudo ufw allow 8420/tcp'
```

Accès au dépôt privé : clé de déploiement lecture seule `~/.ssh/n2i_deploy` sur le VPS, déclarée dans GitHub › Settings › Deploy keys (« matrice VPS »).

`~/n2i/.env` (`chmod 600`, jamais dans le dépôt) contient `MATRICE_USER`, `MATRICE_PASS`, `REPO_URL=git@github.com:KingofNil/n2i-projet.git`, `SSH_KEY=~/.ssh/n2i_deploy` et éventuellement `HOOK_SECRET`.

- **Redémarrer** : `ssh half 'pm2 restart matrice'`
- **Logs** : `ssh half 'pm2 logs matrice --lines 50'` (ou `~/n2i/logs/`)
- **Mettre à jour le code de la matrice** : `scp -r matrice half:~/n2i/ && ssh half 'pm2 restart matrice'`
  (inutile pour les tâches : `tasks.json` est relu depuis origin/main tout seul).

Webhook (optionnel) : GitHub › Settings › Webhooks › Add webhook. Payload URL `http://83.228.210.76:8420/hook`,
content type `application/json`, secret = `HOOK_SECRET`, événement « Just the push event ».
