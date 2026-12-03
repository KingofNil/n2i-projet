# Défi « curl-moi ça » — Version terminal

L'application fonctionne aussi sans navigateur, directement dans un terminal en 80 colonnes maximum.

## Comment le serveur reconnaît un terminal

Dans `app/server.js`, la fonction `estTerminal(req)` oriente toute requête `GET` ou `HEAD` (hors `/api/` et `/mcp`) vers `app/curl/index.js` dans deux cas :

1. Le `User-Agent` commence par `curl`, `wget`, `httpie` ou `xh` (insensible à la casse).
2. L'en-tête `Accept` contient `text/plain` sans contenir `text/html`.

La réponse est envoyée en `text/plain; charset=utf-8` avec `Cache-Control: no-store`. Les données viennent directement de l'état en mémoire de `app/api/` : elles restent identiques à celles de l'application web.

## Routes disponibles

| Route | Contenu |
|---|---|
| `/` | Vue complète : en-tête, météo, alertes, prochaines étapes, stocks, suivi, urgences |
| `/meteo` | Météo actuelle, prévisions par heure, sur 5 jours et alertes |
| `/parcours` | Itinéraire complet et consignes de chaque étape |
| `/stocks` | Stocks avec jours restants et dernières pertes déclarées |
| `/urgence` | État du suivi et numéros d'urgence (112, QG, centres) |
| `/aide` | Liste des routes disponibles |

Toute route inconnue renvoie l'aide avec la liste des routes (statut `404` en `text/plain; charset=utf-8`).

## Commandes de test

Depuis un poste connecté au serveur de l'équipe :

```bash
curl -sL --max-time 10 http://83.228.210.76:8080
wget -qO- http://83.228.210.76:8080
curl -H "Accept: text/plain" http://83.228.210.76:8080/meteo
```

En local (`node app/server.js`), pour vérifier que la largeur ne dépasse pas 80 colonnes :

```bash
curl -sL --max-time 10 http://localhost:8080 | awk '{ print length }' | sort -n | tail -1
```

## Sortie réelle (`curl -s localhost:8080`)

```text
════════════════════════════════════════════════════════════════════════════════
  L'ASSISTANT DE L'EXPLORATEUR · version terminal
  Stéphane Lévin · biome : desert
  Traversée du Namib · Jour 3/121
════════════════════════════════════════════════════════════════════════════════

┌─ MÉTÉO · Sossusvlei, Namibie ────────────────────────────────────────────────┐
│ 47 °C (ressenti 51 °C) · Très chaud et sec                                   │
│ Vent 22 km/h · Humidité 8% · UV 11                                           │
└──────────────────────────────────────────────────────────────────────────────┘
Date       │   Min │   Max │ Orage │ Prévision                                  
───────────┼───────┼───────┼───────┼────────────────────────────────────────────
2026-12-04 │   21° │   46° │    5% │ Très chaud                                 
2026-12-05 │   22° │   47° │   10% │ Très chaud                                 
2026-12-06 │   20° │   41° │   60% │ Orage possible le soir                     
2026-12-07 │   19° │   39° │   30% │ Nuageux                                    
2026-12-08 │   21° │   44° │    5% │ Chaud                                      

┌─ ALERTES ────────────────────────────────────────────────────────────────────┐
│ [!] DANGER · Coup de chaleur : Il fera 47 °C à 15 h. Restez à l'ombre de 12  │
│ h à 16 h.                                                                    │
│ [~] ATTENTION · Orage possible : Orage samedi soir. Évitez le canyon de      │
│ Sesriem.                                                                     │
│ [i] INFO · Vipères signalées : Vipères vues près du camp. Secouez vos        │
│ chaussures le matin.                                                         │
└──────────────────────────────────────────────────────────────────────────────┘

┌─ PROCHAINES ÉTAPES ──────────────────────────────────────────────────────────┐
│ [!] J3 Dune 45 : Pente forte, sable mou, 45 °C à midi. Montez avant 9 h. Pas │
│ après.                                                                       │
│ [•] J6 Deadvlei : Repère visible de loin. Vérifiez votre cap ici.            │
│ [!] J14 Canyon de Sesriem : Crue soudaine possible en cas d'orage. Sortez du │
│ canyon si le ciel gronde.                                                    │
│ [•] J48 Puits de Homeb : Dernière eau sûre avant la côte. Faites le plein.   │
│ Notez votre stock.                                                           │
│ [!] J80 Mer de dunes : Aucun repère, risque de se perdre. Suivez la          │
│ boussole. Signalez-vous au QG.                                               │
└──────────────────────────────────────────────────────────────────────────────┘

  STOCKS
Stock                    │         Qté │    Reste │ État                        
─────────────────────────┼─────────────┼──────────┼─────────────────────────────
Eau                      │        38 L │    6.3 j │ OK                          
Rations lyophilisées     │    22 repas │    7.3 j │ OK                          
Barres énergétiques      │   15 barres │    7.5 j │ OK                          
Sels de réhydratation    │  10 sachets │      5 j │ OK                          
Piles                    │     8 piles │     16 j │ OK                          
Crème solaire            │     2 tubes │     10 j │ OK                          

┌─ SUIVI ──────────────────────────────────────────────────────────────────────┐
│ [OK] · Tout va bien. Dernier signe il y a 5 min.                             │
│ Dernière position : -24.7311, 15.3901 (2026-12-03T21:00:00+01:00)            │
└──────────────────────────────────────────────────────────────────────────────┘

┌─ URGENCES ───────────────────────────────────────────────────────────────────┐
│ [!] Urgence universelle : 112                                                │
│ QG de l'expédition : +33100000000                                            │
│ Hôpital de Walvis Bay (chaleur, blessure, serpent) : +264642183111           │
│ Clinique de Swakopmund (chaleur, blessure) : +264644124200                   │
│ Poste de secours de Sesriem (chaleur, blessure, perdu) : +264636830000       │
│ Centre antipoison de Windhoek (serpent, scorpion) : +264612032000            │
│ Hélicoptère de secours (MRCC) (perdu, blessure, chaleur) : +264642050000     │
└──────────────────────────────────────────────────────────────────────────────┘

  Aide et routes : curl -sL localhost:8080/aide
```
