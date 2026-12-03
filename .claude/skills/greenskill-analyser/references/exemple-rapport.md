# Rapport GreenSkill : app/

Exemple réel : `/greenskill-analyser app/` lancé par Maixent (R6) le 4 décembre 2026, vers 00 h.
Chaque ligne citée a été relue. Les tailles viennent de `data/mock/`.

5 problème(s) : 0 haute, 2 moyenne, 3 basse.
Aucun ne concerne les fichiers de R6 : tous les correctifs sont à transmettre.

## 1. Toutes les positions triées à chaque position reçue · gravité moyenne

- **Où** : `app/api/index.js:202-205` (`recalculerSuivi`), appelé par chaque `POST /api/positions` (ligne 299).
- **Ce qui se passe** : à chaque position reçue, on recrée deux tableaux de 500 éléments, puis on les trie.
  Or les positions arrivent presque toujours dans l'ordre.
- **Gain estimé** : par position reçue, 1 tri de 500 éléments (environ 4 500 comparaisons) et 2 tableaux de 500 évités.
- **Propriétaire** : R5 (Arthur P.). À transmettre.

```diff
-  const triees = liste
-    .map((p) => ({ p, t: Date.parse(p.date) }))
-    .filter((x) => !Number.isNaN(x.t))
-    .sort((a, b) => a.t - b.t);
+  // Les positions arrivent presque toujours dans l'ordre : on ne trie que si besoin.
+  const triees = [];
+  let enOrdre = true;
+  for (const p of liste) {
+    const t = Date.parse(p.date);
+    if (Number.isNaN(t)) continue;
+    if (triees.length && t < triees[triees.length - 1].t) enOrdre = false;
+    triees.push({ p, t });
+  }
+  if (!enOrdre) triees.sort((a, b) => a.t - b.t);
```

## 2. Fichier d'état réécrit en entier à chaque POST · gravité moyenne

- **Où** : `app/api/index.js:59-69` (`sauver`), appelé par chaque POST (lignes 263, 273, 285, 300, 314, 369).
- **Ce qui se passe** : chaque POST réécrit tout le fichier, et refait `mkdir` à chaque fois.
  Avec 500 positions, `positions.json` pèse 42 Ko. Chaque position reçue réécrit aussi `suivi.json`.
  Deux POST rapprochés font deux écritures complètes.
- **Gain estimé** : 1 appel `mkdir` évité par POST. En rafale, N écritures de 42 Ko deviennent 2.
  Le gain total dépend du rythme d'envoi de `suivi.js` (encore vide) : non mesuré.
- **Propriétaire** : R5 (Arthur P.). À transmettre.
- **Piste plus forte** : pour les positions, ajouter une ligne à un fichier `.ndjson` au lieu de tout réécrire.

```diff
 const files = new Map();
+const prevues = new Map(); // nom -> écriture en file, pas encore commencée
+let dossier = null;        // mkdir une seule fois
 function sauver(nom) {
+  if (prevues.has(nom)) return prevues.get(nom); // elle écrira l'état le plus récent
   const suite = (files.get(nom) || Promise.resolve()).then(async () => {
-    await fs.promises.mkdir(STATE, { recursive: true });
+    prevues.delete(nom);
+    dossier ??= fs.promises.mkdir(STATE, { recursive: true });
+    await dossier;
     const cible = path.join(STATE, nom + '.json');
     const tmp = cible + '.tmp';
     await fs.promises.writeFile(tmp, JSON.stringify(lireEtat(nom)), { mode: 0o600 });
     await fs.promises.rename(tmp, cible);
   });
+  prevues.set(nom, suite);
   files.set(nom, suite.catch(() => {}));
   return suite;
 }
```

## 3. Même état resérialisé à chaque GET · gravité basse

- **Où** : `app/api/index.js:341`, puis `JSON.stringify` dans `json()` (ligne 74).
- **Ce qui se passe** : chaque GET resérialise l'état, même s'il n'a pas changé.
  Pour `/api/positions`, cela fait 42 Ko à chaque appel.
  L'écran Urgence (`app/public/urgence/urgence.js:51-55`) télécharge tout l'historique pour garder la dernière position.
- **Gain estimé** : 1 `JSON.stringify` par GET évité tant que l'état ne change pas.
- **Propriétaire** : R5 (Arthur P.). À transmettre.
  Une route « dernière position » demanderait de changer le contrat : à voir avec R1.

```diff
+const cacheJson = new Map(); // nom -> texte JSON déjà prêt, vidé à chaque modification
 function sauver(nom) {
+  cacheJson.delete(nom);
   const suite = (files.get(nom) || Promise.resolve()).then(async () => {
@@
-    if (LECTURE[route]) return json(res, 200, lireEtat(LECTURE[route]));
+    if (LECTURE[route]) {
+      const nom = LECTURE[route];
+      if (!cacheJson.has(nom)) cacheJson.set(nom, JSON.stringify(lireEtat(nom)));
+      const corps = cacheJson.get(nom);
+      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
+        'Content-Length': Buffer.byteLength(corps), 'Cache-Control': 'no-store' });
+      return res.end(corps);
+    }
```

Attention : `etat.set('profil', …)` (ligne 368) doit aussi vider le cache. C'est le cas, car `sauver('profil')` suit.

## 4. Copies profondes inutiles pour la version curl · gravité basse

- **Où** : `app/curl/index.js:22-24`.
- **Ce qui se passe** : `lireMock` fait un `structuredClone` de la météo, des alertes et du profil à chaque requête.
  Le code ne fait que lire ces données.
- **Gain estimé** : 3 copies profondes (environ 2 Ko) évitées par requête curl.
- **Propriétaire** : R5 (Arthur P.). À transmettre.

```diff
-const { lireMock } = require('../api');
+const { lireEtat } = require('../api'); // lecture seule : pas besoin de copie
@@
-  const meteo = lireMock('meteo');
-  const alertes = lireMock('alertes');
-  const profil = lireMock('profil');
+  const meteo = lireEtat('meteo');
+  const alertes = lireEtat('alertes');
+  const profil = lireEtat('profil');
```

## 5. Un objet créé par caractère échappé · gravité basse

- **Où** : `app/public/js/app.js:41`, dans `N2I.esc`, appelée par tous les écrans pour chaque texte affiché.
- **Ce qui se passe** : la table des entités HTML est recréée à chaque caractère spécial trouvé.
- **Gain estimé** : 1 objet alloué par caractère `& < > " '` en moins. Faible, mais gratuit.
- **Propriétaire** : R1 (fichier gelé). À transmettre à R1.

```diff
+  var ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
   function esc(s) {
     return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
-      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
+      return ENTITES[c];
     });
   }
```

## Ce qui est déjà sobre

- API : l'état est chargé une fois en mémoire, jamais relu à chaque requête (`app/api/index.js:47-50`).
- API : les listes ont un plafond (`MAX_POSITIONS`, `MAX_PERTES`…) et `garderDerniers` les coupe.
- API : les écritures sont atomiques (`.tmp` puis renommage) et passent une par une.
- API : le hachage `scrypt` est asynchrone et ne bloque pas le serveur.
- API : `centreLePlusProche` fait un seul passage sur les centres.
- Serveur : les fichiers statiques sont streamés, avec `Cache-Control` (`max-age=300`, `no-cache` pour le HTML).
- MCP : corps limité à 64 Ko, liste des outils calculée une fois, `/api/urgences` lu une seule fois.
- MCP : compteur d'appels plafonné, ménage au plus une fois par minute, `fetch` avec délai de 5 s.
- MCP : les outils passent par l'API en HTTP local. C'est un coût choisi : le MCP utilise vraiment le site.
- Vigilance : `reflexe.js` arrête son minuteur à chaque essai et quand on quitte le test.
- Urgence : les réponses en retard sont ignorées. Aucun polling.
