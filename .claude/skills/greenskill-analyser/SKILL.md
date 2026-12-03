---
name: greenskill-analyser
description: Analyse un code pour réduire sa consommation (mémoire, CPU, entrées-sorties) et propose des correctifs localisés en diff. À utiliser quand on demande de « réduire la consommation », de traquer du « code gourmand », de rendre le code plus « green » ou sobre, de tenir sous 300 Mo de mémoire, ou avec /greenskill-analyser suivi d'un dossier ou d'un fichier.
---

# GreenSkill : analyser le code gourmand

Vous cherchez ce qui consomme pour rien : mémoire, CPU, disque, réseau.
Vous rendez un rapport précis : où, à quel point c'est grave, ce qu'on gagne, comment corriger.

Contexte du projet « Assistant de l'explorateur » :
- un seul serveur Node, zéro dépendance, aucun build ;
- défi « Prends tes ailes » : 300 Mo de mémoire au maximum ;
- l'appli tourne longtemps (121 jours de mission) : une petite fuite devient grave.

## Règle d'or

**Vous ne modifiez que les fichiers de la personne qui demande.**
Pour tous les autres, vous écrivez le correctif dans le rapport, sans toucher au fichier.
En cas de doute sur le propriétaire, lisez le commentaire `propriétaire :` en haut du fichier.
Sinon, demandez. Ne modifiez jamais les fichiers gelés : `app/server.js`, `app/public/css/charte.css`,
`app/public/js/app.js`, `contracts/`, `data/mock/`, `making-of/`.

Par défaut, vous n'appliquez rien : vous rendez le rapport.
Vous corrigez seulement si on vous le demande, et seulement dans les fichiers autorisés.

## Méthode, étape par étape

### 1. Délimiter la cible

- Prenez le chemin donné après `/greenskill-analyser` (par défaut : `app/`).
- Listez les fichiers `.js`, `.html` et `.css` de la cible. Ignorez `node_modules/`, `data/state/` et les fichiers générés.
- Notez qui possède chaque fichier (commentaire `propriétaire :`). Vous en aurez besoin pour la règle d'or.

### 2. Comprendre ce qui tourne souvent

Avant de chercher des défauts, repérez les chemins chauds. C'est là que le gaspillage compte.
- Côté serveur : le gestionnaire de requêtes, chaque route de l'API, le MCP.
- Côté navigateur : les `setInterval`, les écouteurs (`scroll`, `resize`, `pointermove`), les boucles d'animation.
- Le code exécuté une seule fois au démarrage compte peu : ne le signalez que s'il est très lourd.

### 3. Chercher les problèmes de mémoire

- **Fuites** : tableaux, `Map` ou objets qui grossissent à chaque requête, sans limite ni ménage.
- **Gros objets gardés** : fichier entier ou réponse complète gardés en mémoire alors qu'un extrait suffit.
- **Écouteurs jamais retirés** : `addEventListener`, `on('data')` ou `setInterval` sans `removeEventListener`,
  `off` ni `clearInterval`, surtout s'ils sont ajoutés à chaque affichage d'écran.
- **Fermetures** qui retiennent de gros objets bien après leur usage.
- **Caches sans plafond** : un cache utile doit avoir une taille maximale ou une durée de vie.

### 4. Chercher les problèmes de CPU

- **Boucles inutiles** : même calcul refait à chaque tour, `find` dans une boucle (coût au carré), tri répété.
- **Polling trop fréquent** : `setInterval` de moins de quelques secondes pour des données qui changent rarement.
- **Regex lourdes** : regex recompilées à chaque appel, retour arrière catastrophique (`(a+)+`), regex sur un texte énorme.
- **JSON en trop** : `JSON.parse(JSON.stringify(x))` pour copier, sérialisation répétée du même objet.
- **Travail fait sans être affiché** : calculs pour un écran caché, animations hors de l'écran.

### 5. Chercher les problèmes d'entrées-sorties

- **Fichier relu à chaque requête** : `readFileSync` ou `readFile` dans un gestionnaire, au lieu d'une lecture au démarrage.
- **Fetch en double** : la même URL appelée deux fois pour un même écran, ou à chaque frappe sans délai.
- **Pas de cache** : réponses statiques sans `Cache-Control`, données stables rechargées à chaque fois.
- **Écritures trop fréquentes** : fichier réécrit en entier à chaque petit changement.
- **Réponses trop lourdes** : on renvoie tout alors que l'écran n'utilise que quelques champs.

### 6. Vérifier chaque problème

- Ouvrez le fichier et relisez la ligne. Ne signalez rien que vous n'avez pas lu.
- Vérifiez que le code est vraiment sur un chemin chaud (étape 2).
- Écartez les faux positifs : un `readFileSync` au démarrage n'est pas un problème.

### 7. Noter la gravité et le gain

Gravité :
- **Haute** : grossit sans limite, ou s'exécute à chaque requête ou à chaque image. Menace les 300 Mo ou le CPU.
- **Moyenne** : coût réel mais borné, sur un chemin fréquent.
- **Basse** : gain faible, ou chemin rare.

Gain estimé : donnez un ordre de grandeur honnête, avec son calcul.
Par exemple : « 1 lecture disque de 4 Ko par requête évitée », « 1 appel réseau sur 2 », « 28 réveils par minute en moins ».
Si vous ne pouvez pas l'estimer, écrivez « non mesuré » plutôt que d'inventer.

### 8. Proposer le correctif en diff

- Un diff unifié court par problème, sur le fichier réel, avec ses lignes de contexte.
- Gardez le comportement identique : même format de réponse (le contrat `contracts/api.md` est figé).
- Zéro dépendance : uniquement les modules `node:` et les API du navigateur.
- Si le fichier n'appartient pas à la personne qui demande, écrivez à côté : « À transmettre à <rôle> ».

### 9. Rendre le rapport

En français, vouvoiement, phrases courtes : ce qui se passe, puis quoi faire.
Triez du plus grave au moins grave. Utilisez ce format :

~~~markdown
# Rapport GreenSkill : <cible>

<N> problème(s) : <x> haute, <y> moyenne, <z> basse.

## 1. <titre court> · gravité haute

- **Où** : `app/api/index.js:42`
- **Ce qui se passe** : le fichier est relu à chaque requête.
- **Gain estimé** : 1 lecture disque par appel évitée.
- **Propriétaire** : R5. À transmettre (fichier d'un autre rôle).

```diff
- const data = JSON.parse(fs.readFileSync(f, 'utf8'));
+ // lu une seule fois au démarrage
+ const DATA = JSON.parse(fs.readFileSync(f, 'utf8'));
```

## Ce qui est déjà sobre

- <une ligne par bonne pratique trouvée>
~~~

Terminez par la section « Ce qui est déjà sobre ». Elle évite de « corriger » ce qui marche déjà.

## Pour aller plus loin

Si le dossier `references/` existe à côté de ce fichier, lisez-le avant d'analyser.
Il contient la checklist détaillée (Node et navigateur) et un exemple de rapport.
