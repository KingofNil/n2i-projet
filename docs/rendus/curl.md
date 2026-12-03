# Rendu · curl-moi ça

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Servir le site en texte brut lisible dans un terminal, avec `curl`, en 80 colonnes au maximum.

## Ce que nous avons fait

Le même serveur reconnaît un terminal (`curl`, `wget`…) par son User-Agent.
Il répond alors en `text/plain; charset=utf-8`, au lieu du HTML.
Mêmes données que l'appli : elles viennent de la même API.

L'accueil texte montre, encadrés :

- l'en-tête : explorateur, biome, jour de mission ;
- la météo et les alertes ;
- les prochaines étapes ;
- les stocks ;
- le suivi (immobile ou non) ;
- les urgences (QG, centres).

D'autres routes donnent le détail :

| Route | Contenu |
|---|---|
| `/meteo` | Météo par heure, 5 jours, alertes |
| `/parcours` | Toutes les étapes du parcours |
| `/stocks` | Tous les stocks |
| `/urgence` | Suivi et centres d'urgence |
| `/aide` | La liste des routes |

Les lignes sont coupées sur les mots, jamais au milieu. Les caractères Unicode sont comptés un par un.

### Mesures (en local, 4 décembre, 00:45)

- Réponse `200`, type `text/plain; charset=utf-8`.
- 66 lignes, **80 colonnes au maximum**.
- Temps de réponse : 0,03 s (limite du défi : 10 s).
- Mesure sur le VPS : TODO, le serveur ne répond pas encore.

## Où le voir

- En ligne : `http://83.228.210.76:8080` (TODO : à vérifier une fois déployé).
- Code : `app/curl/index.js` (routes et blocs), `app/curl/format.js` (mise en page 80 colonnes).

## Le tester en une commande

```bash
curl -sL --max-time 10 http://83.228.210.76:8080
```

En local : `curl -sL localhost:8080`, puis `curl -sL localhost:8080/aide` pour les routes.
