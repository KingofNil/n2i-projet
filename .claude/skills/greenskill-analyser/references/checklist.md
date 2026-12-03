# Checklist GreenSkill : 15 points concrets

Pour chaque point : ce qu'il faut chercher, comment le repérer, puis le correctif type.
Signalez un point seulement s'il est sur un chemin fréquent (requête, image, minuteur).

## Côté serveur (Node)

### 1. Fichier relu à chaque requête

- **Chercher** : `readFileSync`, `readFile` ou `fs.promises.readFile` dans un gestionnaire de requête.
- **Repérer** : `grep -n "readFile" app/` puis vérifier si l'appel est dans `createServer` ou une route.
- **Corriger** : lire une fois au démarrage et garder en mémoire. Ou garder un cache invalidé par `mtime`.

### 2. JSON reparsé ou resérialisé pour rien

- **Chercher** : `JSON.parse(JSON.stringify(x))` pour copier. `JSON.stringify` du même objet à chaque requête.
- **Corriger** : `structuredClone(x)` si une copie est vraiment utile. Sinon, sérialiser une fois et garder la chaîne.

### 3. Tableau ou Map qui grossit sans limite

- **Chercher** : `push`, `set` ou `+=` sur une variable de module, sans `splice`, `delete` ni plafond.
- **Repérer** : variables déclarées hors des fonctions et modifiées dans un gestionnaire.
- **Corriger** : un plafond (`MAX_…`) et un ménage régulier, ou une fenêtre glissante.

### 4. Corps de requête lu sans limite

- **Chercher** : `req.on('data')` qui concatène tout, sans taille maximale.
- **Corriger** : refuser au-delà d'une taille (64 Ko suffisent pour du JSON), vérifier `content-length` d'abord.

### 5. Recherche linéaire dans une boucle

- **Chercher** : `find`, `filter`, `includes` ou `indexOf` à l'intérieur d'un `map`, `for` ou `forEach`.
- **Corriger** : construire une `Map` ou un `Set` une fois, puis chercher en temps constant.

### 6. Regex recompilée ou dangereuse

- **Chercher** : `new RegExp(...)` dans une fonction appelée souvent. Des motifs comme `(a+)+`, `(.*)*`, `(\w+\s?)+`.
- **Corriger** : remonter la regex en constante de module. Réécrire les motifs imbriqués sans quantificateurs empilés.

### 7. Écriture disque trop fréquente

- **Chercher** : `writeFile` du fichier entier à chaque petite modification.
- **Corriger** : regrouper les écritures (une écriture au plus toutes les N ms), écrire dans un fichier temporaire puis renommer.

### 8. Appel réseau sans délai maximal ni cache

- **Chercher** : `fetch` côté serveur sans `signal: AbortSignal.timeout(...)`. Mêmes données redemandées à chaque appel.
- **Corriger** : délai maximal, et cache en mémoire avec durée de vie pour les données stables.

### 9. Fichiers statiques sans cache HTTP

- **Chercher** : réponses statiques sans `Cache-Control`, ou fichiers lus en entier au lieu d'être streamés.
- **Corriger** : `Cache-Control: public, max-age=…` pour CSS, JS et images. `no-cache` pour le HTML. `createReadStream(...).pipe(res)`.

## Côté navigateur

### 10. Polling trop fréquent

- **Chercher** : `setInterval` de moins de 10 s qui appelle l'API.
- **Corriger** : allonger l'intervalle, le suspendre quand l'onglet est caché (`visibilitychange`), ou ne recharger que sur action.

### 11. Minuteur ou écouteur jamais retiré

- **Chercher** : `setInterval`, `setTimeout` en boucle, `addEventListener` sans `clearInterval` ni `removeEventListener`.
- **Repérer** : un écran qui ajoute des écouteurs à chaque affichage.
- **Corriger** : garder la référence et nettoyer en quittant l'écran. Utiliser `{ once: true }` ou un `AbortController`.

### 12. Écouteur coûteux sur un événement rapide

- **Chercher** : `scroll`, `resize`, `pointermove`, `input` qui font un calcul ou un fetch à chaque événement.
- **Corriger** : `{ passive: true }`, `requestAnimationFrame` ou un délai (debounce) de 200 à 300 ms.

### 13. Fetch en double

- **Chercher** : la même URL appelée deux fois dans un même écran, ou par deux fonctions qui s'ignorent.
- **Corriger** : un seul appel partagé (une promesse gardée en variable), puis réutilisée.

### 14. Mise en page forcée en boucle

- **Chercher** : lecture de `offsetHeight` ou `getBoundingClientRect` juste après une écriture de style, dans une boucle.
- **Corriger** : lire d'abord toutes les mesures, puis écrire tous les styles. Ou passer par `requestAnimationFrame`.

### 15. DOM reconstruit en entier

- **Chercher** : `innerHTML = …` d'une liste complète à chaque mise à jour, ou un `appendChild` par élément dans une boucle.
- **Corriger** : ne modifier que ce qui change, ou construire dans un `DocumentFragment` puis l'insérer une fois.
