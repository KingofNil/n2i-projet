# Déployer l'appli sur le VPS

Propriétaire : Timothé (R1), tâche R1-05. À lancer **une seule fois** par R6, qui a l'accès SSH.

Ensuite, tout est automatique : `auto-deploy.sh` vérifie `main` toutes les 60 s.
Si `main` a bougé, il met le serveur à jour et redémarre l'appli.

- Serveur : `83.228.210.76`, appli sur le port `8080`.
- Dossier : `~/n2i/app` (clone du dépôt `KingofNil/n2i-projet`, branche `main`).
- Processus pm2 : `n2i-app` (l'appli) et `n2i-deploy` (le déploiement automatique).

## 0. Prérequis

Node 18 ou plus, git et pm2. Vérifiez :

```bash
node -v && git --version && pm2 -v
```

pm2 manque ? Installez-le : `sudo npm install -g pm2`.

## 1. La clé de déploiement

Le dépôt est privé. Le serveur le lit avec une clé SSH à lui, en lecture seule.
La clé existe déjà dans `~/.ssh/n2i_deploy` ? Passez à l'étape 2.

```bash
ssh-keygen -t ed25519 -N "" -C "n2i-deploy" -f ~/.ssh/n2i_deploy
cat ~/.ssh/n2i_deploy.pub
```

Copiez la ligne affichée dans GitHub : dépôt → Settings → Deploy keys → Add deploy key.
Laissez « Allow write access » **décoché**.
Ne copiez jamais la clé privée (`n2i_deploy` sans `.pub`) : elle reste sur le serveur.

## 2. Cloner le dépôt

```bash
mkdir -p ~/n2i
GIT_SSH_COMMAND="ssh -i ~/.ssh/n2i_deploy -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new" \
  git clone --branch main git@github.com:KingofNil/n2i-projet.git ~/n2i/app
```

Puis gardez la clé dans la config du clone : `auto-deploy.sh` en a besoin à chaque `fetch`.

```bash
git -C ~/n2i/app config core.sshCommand "ssh -i ~/.ssh/n2i_deploy -o IdentitiesOnly=yes"
git -C ~/n2i/app fetch origin main && echo "Clé OK"
```

## 3. Lancer l'appli

```bash
cd ~/n2i/app
PORT=8080 pm2 start app/server.js --name n2i-app
```

## 4. Lancer le déploiement automatique

```bash
cd ~/n2i/app
pm2 start deploy/auto-deploy.sh --name n2i-deploy --interpreter bash
```

## 5. Sauvegarder pour le redémarrage

```bash
pm2 save
pm2 startup
```

`pm2 startup` affiche une commande `sudo …`. Copiez-la et lancez-la : pm2 repartira après un redémarrage du VPS.

## 6. Ouvrir le port 8080

```bash
sudo ufw allow 8080/tcp
sudo ufw status
```

Pas de `ufw` ? Ouvrez le port 8080 (TCP, entrant) dans le pare-feu de l'hébergeur.

## 7. Vérifier

Depuis n'importe quel ordinateur :

```bash
curl -s http://83.228.210.76:8080/api/meteo | head -c 100
```

On doit voir le début du JSON météo, par exemple `{"lieu":…`.
Rien ne s'affiche ? Lancez `pm2 status` sur le serveur, puis `pm2 logs n2i-app`.

Puis la version terminal et le site :

```bash
curl -s http://83.228.210.76:8080 | head -5
```

Et sur le téléphone : `http://83.228.210.76:8080`.

## Au quotidien

| Besoin | Commande (sur le VPS) |
|---|---|
| Voir l'état | `pm2 status` |
| Voir les déploiements | `pm2 logs n2i-deploy` ou `tail ~/n2i/deploy.log` |
| Voir les erreurs de l'appli | `pm2 logs n2i-app` |
| Forcer un redémarrage | `pm2 restart n2i-app` |
| Après un changement de `auto-deploy.sh` | `pm2 restart n2i-deploy` |

Un déploiement réussi écrit une ligne comme :
`2026-12-04 01:12:00 DÉPLOYÉ 1ea34e6 (avant 4188f02) : [R3-02] météo : affiche les alertes`

Aucun secret dans ce dossier : seule la clé privée du serveur donne l'accès, et elle n'est jamais committée.
