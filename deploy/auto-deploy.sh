#!/usr/bin/env bash
# Déploiement automatique de l'appli. propriétaire : Timothé (R1), tâche R1-05
#
# Toutes les 60 s : récupère origin/main. Si main a bougé, met le serveur à jour
# et redémarre l'appli avec pm2. Une ligne de journal par déploiement.
#
# Lancer (sur le serveur) :  pm2 start deploy/auto-deploy.sh --name n2i-deploy --interpreter bash
# Réglages possibles (variables d'environnement) :
#   DEPOT=~/n2i/app   APP_PM2=n2i-app   INTERVALLE=60   JOURNAL=~/n2i/deploy.log
#
# Aucun secret ici : le dépôt est cloné en HTTPS public ou avec la clé SSH du serveur.

set -u   # variable non définie = erreur. Pas de set -e : la boucle ne doit jamais s'arrêter.

DEPOT="${DEPOT:-$HOME/n2i/app}"
APP_PM2="${APP_PM2:-n2i-app}"
INTERVALLE="${INTERVALLE:-60}"
JOURNAL="${JOURNAL:-$HOME/n2i/deploy.log}"

# Écrit une ligne datée à l'écran (logs pm2) et dans le journal.
noter() {
  local ligne
  ligne="$(date '+%Y-%m-%d %H:%M:%S') $*"
  echo "$ligne"
  echo "$ligne" >> "$JOURNAL" 2>/dev/null || true
}

mkdir -p "$(dirname "$JOURNAL")" 2>/dev/null || true
noter "Surveillance de $DEPOT lancée. Vérification toutes les ${INTERVALLE} s."

while true; do
  if ! git -C "$DEPOT" fetch --quiet origin main; then
    noter "ERREUR : fetch impossible. Vérifiez le réseau et le dépôt."
  else
    local_sha="$(git -C "$DEPOT" rev-parse HEAD 2>/dev/null || echo inconnu)"
    distant_sha="$(git -C "$DEPOT" rev-parse origin/main 2>/dev/null || echo inconnu)"

    if [ "$distant_sha" = "inconnu" ]; then
      noter "ERREUR : origin/main introuvable. Vérifiez le clone."
    elif [ "$local_sha" != "$distant_sha" ]; then
      if git -C "$DEPOT" reset --hard --quiet origin/main; then
        titre="$(git -C "$DEPOT" log -1 --format='%s' 2>/dev/null)"
        if pm2 restart "$APP_PM2" > /dev/null 2>&1; then
          noter "DÉPLOYÉ ${distant_sha:0:7} (avant ${local_sha:0:7}) : $titre"
        else
          noter "ERREUR : ${distant_sha:0:7} récupéré, mais pm2 restart $APP_PM2 a échoué. Lancez pm2 logs $APP_PM2."
        fi
      else
        noter "ERREUR : reset vers ${distant_sha:0:7} impossible. Vérifiez $DEPOT."
      fi
    fi
  fi
  sleep "$INTERVALLE"
done
