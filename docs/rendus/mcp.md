# Rendu · IA qu'à demander

Équipe 120F (B1 EPSI Lille) · Nuit de l'Info 2026 · rédigé par Timothé (R1).

## Ce que le défi demande

Ouvrir l'appli à une IA par un serveur MCP, pour qu'on puisse lui poser des questions.

## Ce que nous avons fait

Un serveur MCP intégré au serveur de l'appli, en `POST /mcp`.
Il passe par l'API : l'IA voit les mêmes données que le site.
JSON-RPC 2.0, transport « Streamable HTTP », version MCP `2025-06-18`.

### 10 outils, dont 3 ajoutés en v2

| Outil | Ce qu'il fait |
|---|---|
| `ping_explorateur` | Vérifie que l'appli répond. Donne la mission et le jour. |
| `etat_explorateur` | Profil, suivi, dernier test de vigilance. |
| `meteo_et_alertes` | Météo actuelle, 5 jours, alertes triées par gravité. |
| `etapes_du_parcours` | Étapes du parcours, filtre `importante` ou `dangereuse`. |
| `centre_urgence_proche` | Centre de secours adapté le plus proche. |
| `plan_de_marche` | **v2** : résumé du plan actuel (jours, distance, eau, dangers). |
| `meteo_du_point` | **v2** : vraie météo d'un point donné. |
| `secours_du_point` | **v2** : numéros d'urgence du pays et hôpital le plus proche d'un point. |
| `declarer_perte` | **Action** : retire une quantité d'un stock. |
| `alerter_le_qg` | **Action** : envoie une alerte au QG. |

Les 3 outils v2 sont en lecture seule. Les deux actions demandent une confirmation. Sans `confirmer: true`, elles renvoient un simple aperçu.

### Sécurité

- Jeton `MCP_TOKEN` : sans lui, réponse 401.
- Contrôle de l'en-tête `Origin` : 403 si inconnu.
- 64 Ko par message, 30 appels par minute et par adresse IP.
- Textes venus des données isolés : protection contre l'injection de prompt.
- Journal sans texte libre ni position exacte.

### Usage inattendu

Claude joue le QG et rassure l'explorateur.
Exemple : « Tu es le QG. Regarde l'état de l'explorateur et la météo, puis rassure-le en trois phrases. »

## Où le voir

- En ligne : pas encore publié. Une fois en ligne : la même adresse que l'appli, suivie de `/mcp`.
- Code : `app/mcp/` (`index.js`, `outils.js`, `securite.js`).
- Notice complète (Claude Code, Claude Desktop, MCP Inspector) : `app/mcp/README.md`.
- Jeton : jamais dans le dépôt. Il est remis au jury à part.

## Le tester en une commande

```bash
curl -s -X POST http://localhost:8080/mcp -H "Content-Type: application/json" -H "Authorization: Bearer <jeton>" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

On doit voir la liste des 10 outils. Vérifié en local le 4 décembre à 04:38 : 10 outils listés.

Avec Claude Code :

```bash
claude mcp add --transport http explorateur http://localhost:8080/mcp --header "Authorization: Bearer <jeton>"
```
