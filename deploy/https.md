# Mettre l'appli en ligne en HTTPS (tâche R0-12)

Sans HTTPS, un téléphone refuse la géolocalisation, le service worker et les capteurs.
Adresse visée : **https://n2i.halfnil.fr**. Le VPS a déjà nginx et certbot.

Trois étapes demandent Jules (DNS et `sudo`). Le reste se fait sans droits d'administration.

## 1. Le nom de domaine (Jules, chez l'hébergeur du domaine)

Ajoutez un enregistrement **A** : `n2i` → `83.228.210.76`.
Vérifiez depuis votre PC, jusqu'à ce que l'adresse s'affiche :

```bash
nslookup n2i.halfnil.fr
```

## 2. L'appli sur le VPS (sans sudo)

```bash
git clone --branch main git@github.com:KingofNil/n2i-projet.git ~/n2i/app
cd ~/n2i/app
PORT=8080 pm2 start app/server.js --name n2i-app
pm2 start deploy/auto-deploy.sh --name n2i-deploy --interpreter bash
pm2 save
curl -s -H "Accept: text/html" localhost:8080/api/meteo | head -c 80
```

`n2i-deploy` regarde `main` toutes les 60 s : chaque merge part en ligne tout seul.

## 3. nginx (Jules, avec sudo)

```bash
sudo cp ~/n2i/app/deploy/nginx-n2i.conf /etc/nginx/sites-available/n2i.halfnil.fr
sudo ln -s /etc/nginx/sites-available/n2i.halfnil.fr /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

## 4. Le certificat (Jules, avec sudo, une fois le DNS actif)

```bash
sudo certbot --nginx -d n2i.halfnil.fr --redirect
```

## 5. Vérifier

```bash
curl -sL https://n2i.halfnil.fr | head -20        # la version texte, 80 colonnes
curl -s https://n2i.halfnil.fr/api/meteo | head -c 120
```

Puis sur un téléphone : ouvrez https://n2i.halfnil.fr, acceptez la géolocalisation,
passez en mode avion et rechargez (le hors connexion doit tenir).

Le port 8080 n'a pas besoin d'être ouvert au public : nginx parle à l'appli en local.
