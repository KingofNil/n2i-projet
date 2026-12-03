# Défi GreenSkill : notre code passé à la loupe

Équipe 120F · propriétaire : Maixent (R6) · tâche R6-07.

Nous avons écrit une skill Claude Code, `/greenskill-analyser`, qui traque le code gourmand
(voir `.claude/skills/greenskill-analyser/`). Ici, nous l'appliquons à tout notre dépôt.
Nous mesurons avant, nous corrigeons, puis nous mesurons après.

## 1. Méthode

1. Lancer `/greenskill-analyser` sur tout le dépôt (3 décembre 2026, vers minuit).
2. Relire chaque ligne signalée et écarter les faux positifs.
3. Mesurer avant de corriger.
4. Corriger nous-mêmes seulement `app/mcp/` et `matrice/server.js` : ce sont nos fichiers et ceux de l'outillage.
5. Pour les fichiers des autres : une issue GitHub par propriétaire, avec le correctif proposé (tâche bonus B-04).

Fichiers analysés :

| Zone | Fichiers | Chemin chaud ? |
|---|---|---|
| Appli (serveur) | `app/server.js`, `app/api/index.js`, `app/curl/index.js` | oui : chaque requête |
| MCP | `app/mcp/*.js` | oui : chaque appel d'outil |
| Appli (navigateur) | `app/public/**/*.js` | oui : chaque écran |
| Matrice | `matrice/server.js` | oui : polling git toutes les 30 s, toute la nuit |
| Matrice (navigateur) | `matrice/public/app.js` | peu : écouteurs posés une fois |
| Outils lancés une fois | `matrice/prompts/*.mjs`, `making-of/scripts/generate-news.mjs` | non : signalés seulement s'ils sont très lourds |

## 2. Mesures avant

Machine : Mac Apple M5, Node 26.14.0, données de `data/mock/`.

### Appli : mémoire et temps de réponse

Mesure : un petit script charge `app/server.js` sans le modifier et affiche `process.memoryUsage().rss`.
Les requêtes viennent de `curl`, hors du process mesuré.

| Moment | RSS du process |
|---|---|
| Au démarrage | 14,5 Mo |
| Après 1 requête | 15,6 Mo |
| **Après 100 requêtes** (`/api/meteo`) | **18,9 Mo** |
| Après 500 requêtes | 22,0 Mo |

Temps de réponse de `/api/meteo`, 20 mesures avec `curl -s -o /dev/null -w "%{time_total}"` :

| min | médiane | max |
|---|---|---|
| 0,4 ms | 0,6 ms | 0,8 ms |

Lecture : l'appli est très loin des 300 Mo du défi « Prends tes ailes ».
La montée de 15,6 à 22,0 Mo en 500 requêtes reste à surveiller après correction.

### Matrice : coût d'un passage de polling

Mesure : les 8 commandes `git` de `lireGit()` (`matrice/server.js:107-128`), lancées sur ce dépôt, sans le `fetch` réseau.

| Passage | Processus git | Durée | Données lues |
|---|---|---|---|
| 1 | 8 | 67 ms | 605 Ko |
| 2 | 8 | 46 ms | 605 Ko |
| 3 | 8 | 45 ms | 605 Ko |

Avec 90 commits dans `main` et 26 branches, cela fait **605 Ko relus toutes les 30 s**, même quand personne n'a poussé.
Sur la nuit (22 h → 8 h), cela fait 1 200 passages, soit environ 700 Mo lus et 9 600 processus git.
Le coût grossit avec chaque commit.

## 3. Rapport

9 problème(s) : 1 haute, 3 moyenne, 5 basse.
Aucun problème dans `app/mcp/`.

### Fichiers que nous corrigeons nous-mêmes (`matrice/server.js`)

#### M1. Tout l'historique git relu toutes les 30 s · gravité haute

- **Où** : `matrice/server.js:107-128` (`lireGit`), appelé toutes les 30 s (ligne 409).
- **Ce qui se passe** : après le `fetch`, on relance 7 commandes `git` et on reparse tout l'historique.
  On le fait même si aucune branche n'a bougé.
- **Gain estimé** : quand rien n'a bougé, 6 processus git sur 8 et 605 Ko de lecture évités par passage.
- **Correctif** : comparer la liste des refs avec celle du passage précédent. Si elle est identique, garder les données déjà lues.
  `construire()` tourne quand même : les retards dépendent de l'heure.

```diff
+let refsVues = null; // refs du dernier passage : si rien n'a bougé, inutile de relire l'historique
 async function lireGit() {
   await git(['fetch', '--prune', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*']);
+  const brut = await git(['for-each-ref', '--format=%(refname:short)%09%(objectname)%09%(committerdate:iso-strict)', 'refs/remotes/origin']);
+  if (G && brut === refsVues && !process.env.TASKS_LOCAL) return G;
+  refsVues = brut;
   const def = await lireFichierMain('matrice/tasks.json');
```

#### M2. L'état sérialisé deux fois à chaque passage · gravité moyenne

- **Où** : `matrice/server.js:255-262` (`publier`).
- **Ce qui se passe** : pour savoir si l'état a changé, on sérialise l'ancien et le nouveau. On le fait à chaque passage.
- **Gain estimé** : 1 `JSON.stringify` de l'état complet évité par passage, soit 1 200 par nuit.

```diff
 let etatJson = JSON.stringify(etat);
+let signature = ''; // état sérialisé sans « maj » : comparé au suivant sans le refaire
 function publier(n, raison) {
-  const avant = JSON.stringify({ ...etat, maj: undefined });
-  if (JSON.stringify(n) !== avant) {
+  const sig = JSON.stringify(n);
+  if (sig !== signature) {
+    signature = sig;
     etat = n; etat.maj = new Date().toISOString(); etatJson = JSON.stringify(etat);
```

#### M3. Regex recompilées à chaque construction · gravité basse

- **Où** : `matrice/server.js:176` et `matrice/server.js:225` (`construire`).
- **Ce qui se passe** : on crée une regex par tâche (60), à chaque passage.
  À la ligne 225, on en recrée 60 de plus par commit sans ID (1 seul cette nuit).
- **Gain estimé** : 60 compilations de regex par passage. Faible.

```diff
+  const idRes = new Map((def.taches || []).map((t) => [String(t.id).toUpperCase(), new RegExp('(^|[/_-])' + t.id + '($|[/_.-])', 'i')]));
@@
-    const idRe = new RegExp('(^|[/_-])' + id + '($|[/_.-])', 'i');
+    const idRe = idRes.get(id);
@@
-    if (!tachesC.length && c.ref && c.ref !== 'main') tachesC = taches.filter((t) => new RegExp('(^|[/_-])' + t.id + '($|[/_.-])', 'i').test(c.ref));
+    if (!tachesC.length && c.ref && c.ref !== 'main') tachesC = taches.filter((t) => idRes.get(t.id).test(c.ref));
```

#### M4. Pages relues sur le disque à chaque visite · gravité basse

- **Où** : `matrice/server.js:315-321` (`fichier`).
- **Ce qui se passe** : chaque visite relit le fichier sur le disque. Les 5 fichiers font 46 Ko en tout et ne changent qu'au déploiement.
- **Gain estimé** : 1 lecture disque par page vue.

```diff
+const statiques = new Map(); // nom -> contenu : ces fichiers ne changent qu'au déploiement
 function fichier(res, nom) {
+  const enCache = statiques.get(nom);
+  if (enCache) return envoyerStatique(res, nom, enCache);
   fs.readFile(path.join(PUBLIC, nom), (err, buf) => {
     if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable'); return; }
+    statiques.set(nom, buf);
```

### Fichiers des autres rôles : correctifs à transmettre

Le détail, avec les diffs, est dans `.claude/skills/greenskill-analyser/references/exemple-rapport.md`.
Les lignes ont été revérifiées sur `main` vers minuit.

| # | Gravité | Où | Problème | Propriétaire |
|---|---|---|---|---|
| A1 | moyenne | `app/api/index.js:202-205` | `recalculerSuivi` trie les 500 positions à chaque position reçue | R5 (Arthur P.) |
| A2 | moyenne | `app/api/index.js:59-69` | chaque POST réécrit tout le fichier d'état (jusqu'à 42 Ko) et refait `mkdir` | R5 (Arthur P.) |
| A3 | basse | `app/api/index.js:341` | l'état est resérialisé à chaque GET, même inchangé | R5 (Arthur P.) |
| A4 | basse | `app/curl/index.js:22-24` | 3 copies profondes inutiles par requête curl | R5 (Arthur P.) |
| A5 | basse | `app/public/js/app.js:41` | `esc()` recrée un objet par caractère échappé | R1 (fichier gelé) |

### Ce qui est déjà sobre

- API : état chargé une fois en mémoire, listes plafonnées (`MAX_POSITIONS`…), écritures atomiques.
- Serveur : fichiers statiques streamés, avec `Cache-Control`.
- MCP : corps limité à 64 Ko, liste des outils calculée une fois, `/api/urgences` lu une seule fois.
- MCP : compteur d'appels plafonné, `fetch` avec délai de 5 s.
- Matrice : nombre de commits d'avance gardé en cache (`avanceCache`), plafonné à 2 000 entrées.
- Matrice : diffusion en direct (SSE) au lieu d'un polling par chaque navigateur.
- Matrice (navigateur) : écouteurs posés une seule fois, par délégation.
- Navigateur : aucun `setInterval` de polling dans l'appli. Le test de réflexe arrête son minuteur.

## 4. Correctifs appliqués (R6-07.2)

M1, M2, M3 et M4 sont corrigés dans `matrice/server.js`, en suivant les diffs ci-dessus, avec deux précisions :
- **M2** : en cas d'erreur de mise à jour, la signature est vidée. Le prochain bon état est donc republié, et le message d'erreur ne reste pas affiché.
- **M4** : un `stat` vérifie que le fichier n'a pas changé sur le disque. Un déploiement sans redémarrage est donc pris en compte.

Rien à corriger dans `app/mcp/` : l'analyse n'y a rien trouvé.

Fichiers des autres rôles : correctifs envoyés par issue, à appliquer en bonus B-04.
- R5 (Arthur P.), A1 à A4 : https://github.com/KingofNil/n2i-projet/issues/25
- R1 (Timothé), A5 : https://github.com/KingofNil/n2i-projet/issues/26

## 5. Mesures avant / après

### Matrice : même scénario, ancienne et nouvelle version

Banc d'essai : un miroir du dépôt GitHub (19 branches, 97 commits dans `main`) sert d'« origin » local.
Un petit script compte les processus `git`, les octets lus, les lectures de fichiers et la mémoire, sans modifier le serveur.
Les deux versions de `matrice/server.js` jouent exactement le même scénario. Les passages sont déclenchés par le webhook signé, comme GitHub.

| Scénario | Mesure | Avant | Après | Gain |
|---|---|---|---|---|
| 10 passages **sans aucun push** | processus git | 90 | **20** | − 78 % |
| | données lues | 6 066 Ko | **18 Ko** | − 99,7 % |
| | temps passé dans git | 819 ms | **326 ms** | − 60 % (le reste est le `fetch`) |
| | mémoire (RSS) à la fin | 68,8 Mo | **26,2 Mo** | − 42,6 Mo |
| 20 pages `app.js` servies | lectures disque | 20 | **1** | − 95 % |
| 1 passage **après un push** | processus git | 10 | 10 | identique : l'historique est bien relu |
| Démarrage | processus git | 29 | 29 | identique |

Contrôles :
- **L'état publié est identique** entre les deux versions : 104 542 octets, comparés sans le champ `maj`.
- Après le push simulé, la nouvelle branche apparaît bien dans l'état, avec les deux versions.

Sur une nuit (1 200 passages, presque tous sans push) : 9 processus git par passage avant, 2 après.
Cela fait environ 8 400 processus git et 700 Mo de lecture évités.

### Appli : mémoire et temps de réponse

| Mesure | Avant | Après |
|---|---|---|
| RSS après 100 requêtes | 18,9 Mo | non remesuré : code de l'appli non modifié |
| `/api/meteo`, médiane | 0,6 ms | non remesuré : code de l'appli non modifié |

Les gains côté appli dépendent des issues #25 et #26 (bonus B-04).
