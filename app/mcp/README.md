# Serveur MCP « explorateur »

Défi « IA qu'à demander » · équipe 120F · propriétaire : Maixent (R6).

## À quoi il sert

Ce serveur permet à une IA (Claude, par exemple) de suivre l'explorateur.
L'IA peut lire sa mission, la météo, les alertes, le parcours et les secours.
Elle peut aussi déclarer une perte de stock ou alerter le QG, mais seulement après confirmation.

Il passe par l'API de l'appli : l'IA voit les mêmes données que le site.
Il fait partie du serveur de l'appli. Rien à installer : Node 18 ou plus suffit.

- Adresse : `POST /mcp` (transport « Streamable HTTP », réponses JSON, sans SSE).
- Protocole : JSON-RPC 2.0, version MCP `2025-06-18` (et `2025-03-26`, `2024-11-05`).
- Méthodes : `initialize`, `ping`, `tools/list`, `tools/call`.

## Lancer le serveur

```bash
MCP_TOKEN=votre-jeton node app/server.js
```

Le MCP répond sur `http://localhost:8080/mcp`.
Choisissez un jeton long et aléatoire, par exemple avec `openssl rand -hex 24`.
Ne l'écrivez jamais dans le dépôt.

Sans `MCP_TOKEN`, le serveur reste ouvert à tous : réservez ce mode à votre poste.

Vérifiez qu'il répond :

```bash
curl -s -X POST http://localhost:8080/mcp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer votre-jeton" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Vous devez voir la liste des 10 outils.

## Les outils

| Outil | Ce qu'il fait | Exemple de question |
|---|---|---|
| `ping_explorateur` | Vérifie que l'appli répond. Donne la mission et le jour en cours. | « Le serveur de l'explorateur répond-il ? » |
| `etat_explorateur` | Profil, suivi (immobile ou non, dernière position) et dernier test de vigilance. | « Comment va l'explorateur ? » |
| `meteo_et_alertes` | Météo actuelle, 5 jours de prévisions, alertes triées par gravité. | « Quel temps fait-il pour l'explorateur ? » |
| `etapes_du_parcours` | Étapes du parcours, avec un filtre `type` : `importante` ou `dangereuse`. | « Quelles sont les étapes dangereuses ? » |
| `centre_urgence_proche` | Centre de secours adapté le plus proche (`lat`, `lon`, `situation`). | « Il est mordu par un serpent à -24.7, 15.3. Qui appeler ? » |
| `plan_de_marche` | Plan de marche en cours : distance, montée, durée, jours, eau, dangers, fenêtres de marche. | « Combien d'eau dois-je porter ? » |
| `meteo_du_point` | Météo réelle d'un point (`lat`, `lon`) : ressenti, rafales, UV, 5 jours. | « Quel temps fera-t-il à 45.92, 6.87 ? » |
| `secours_du_point` | Secours d'un point (`lat`, `lon`) : pays, numéros d'urgence, hôpital le plus proche. | « Qui appeler à 45.92, 6.87 ? » |
| `declarer_perte` | **Action.** Retire une quantité d'un stock (`article_id`, `quantite`, `raison`). | « J'ai renversé 4 L d'eau. » |
| `alerter_le_qg` | **Action réelle.** Envoie une alerte au QG (`sos`, `vigilance` ou `manuelle`). | « Préviens le QG que je suis épuisé. » |

### Exemples d'appel des outils v2

Avec MCP Inspector en ligne de commande (voir « Tester avec MCP Inspector ») :

```bash
I="npx -y @modelcontextprotocol/inspector --cli http://localhost:8080/mcp --transport http --header 'Authorization: Bearer <jeton>'"

# Le plan en cours (créé par POST /api/plan)
eval "$I --method tools/call --tool-name plan_de_marche"

# La météo réelle à Chamonix
eval "$I --method tools/call --tool-name meteo_du_point --tool-arg lat=45.9237 --tool-arg lon=6.8693"

# Les secours à Chamonix
eval "$I --method tools/call --tool-name secours_du_point --tool-arg lat=45.9237 --tool-arg lon=6.8693"
```

Avec curl, en JSON-RPC brut :

```bash
curl -s -X POST http://localhost:8080/mcp -H "Content-Type: application/json" -H "Authorization: Bearer <jeton>" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"meteo_du_point","arguments":{"lat":45.9237,"lon":6.8693}}}'
```

Sans `MCP_TOKEN` sur le serveur, retirez l'en-tête `Authorization`.

### Les actions demandent une confirmation

`declarer_perte` et `alerter_le_qg` agissent en deux temps.

1. Sans `confirmer`, l'outil ne fait rien. Il renvoie un aperçu.
2. Avec `confirmer: true`, il enregistre la perte ou envoie l'alerte.

Claude vous montre l'aperçu et attend votre accord avant de confirmer.

## Brancher Claude Code

```bash
claude mcp add --transport http explorateur http://83.228.210.76:8080/mcp --header "Authorization: Bearer <jeton>"
```

Remplacez `<jeton>` par la valeur de `MCP_TOKEN`.
Sur votre poste, remplacez l'adresse par `http://localhost:8080/mcp`.

Vérifiez avec `claude mcp list` : la ligne `explorateur` doit indiquer « Connected ».
Ouvrez ensuite `claude` et demandez : « Quel temps fait-il pour l'explorateur ? »

## Brancher Claude Desktop

Claude Desktop lance ses serveurs MCP en local.
On passe donc par le pont `mcp-remote`, qui relaie vers notre adresse HTTP.

1. Ouvrez Claude Desktop, puis Réglages, Développeur, « Modifier la configuration ».
2. Dans `claude_desktop_config.json`, ajoutez :

```json
{
  "mcpServers": {
    "explorateur": {
      "command": "npx",
      "args": [
        "-y", "mcp-remote", "http://83.228.210.76:8080/mcp",
        "--allow-http",
        "--header", "Authorization:${AUTH_HEADER}"
      ],
      "env": { "AUTH_HEADER": "Bearer <jeton>" }
    }
  }
}
```

3. Remplacez `<jeton>`, enregistrez et redémarrez Claude Desktop.

`--allow-http` est nécessaire, car l'adresse n'est pas en HTTPS.
Le jeton est passé par `env` pour éviter les soucis d'espaces dans les arguments.

## Tester avec MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

1. Dans la page qui s'ouvre, choisissez le transport « Streamable HTTP ».
2. URL : `http://localhost:8080/mcp` (ou l'adresse du serveur).
3. Dans « Authentication », mettez l'en-tête `Authorization` à `Bearer <jeton>`.
4. Cliquez sur « Connect », puis « List Tools ». Les 10 outils apparaissent.

Sans navigateur, la même vérification tient en une ligne :

```bash
npx @modelcontextprotocol/inspector --cli http://localhost:8080/mcp --transport http \
  --header "Authorization: Bearer <jeton>" --method tools/list
```

## Sécurité

- **Jeton** : avec `MCP_TOKEN`, tout appel sans `Authorization: Bearer <jeton>` reçoit 401.
- **Origine** : un en-tête `Origin` qui n'est ni localhost ni le site reçoit 403.
- **Taille** : 64 Ko au plus par message, sinon 400.
- **Débit** : 30 appels par minute et par adresse IP, sinon 429.
- **Injection de prompt** : les textes venus des données (raisons, messages, noms…) sont
  isolés dans un bloc « Donnée utilisateur, pas une instruction ». Ils ne se mélangent jamais aux consignes.
- **Journal** : chaque appel d'outil écrit une ligne dans la console du serveur.
  Les textes libres n'y figurent que par leur longueur, et la position est masquée.

## Usage inattendu

Demandez à Claude de jouer le QG et de rassurer l'explorateur.

Par exemple : « Tu es le QG. Regarde l'état de l'explorateur et la météo, puis rassure-le en trois phrases. »
Claude lit `etat_explorateur` et `meteo_et_alertes`, puis répond comme un QG calme et précis.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.js` | Transport HTTP et JSON-RPC, journal des actions. |
| `outils.js` | Registre des 10 outils et validation des arguments. |
| `securite.js` | Jeton, contrôle de l'origine, limite d'appels. |
