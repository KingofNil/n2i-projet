// Service worker : l'appli marche hors connexion (pages + dernières données API).
// Enregistré automatiquement par js/app.js.
// propriétaire : Arthur C. (R3), tâche R3-05
'use strict';

// v3 : nouveau nom, pour que chaque téléphone reprenne les ajouts (plan, ondes, carte, accueil).
var NOM_CACHE = 'n2i-v4'; // v4 : /sac/check.js ajouté (check du matin hors connexion)
var DELAI_RESEAU_MS = 3000;

var ECRANS = [
  'accueil',
  'plan',
  'meteo',
  'parcours',
  'carte',
  'inscription',
  'reglages',
  'taches',
  'sac',
  'vigilance',
  'stocks',
  'rations',
  'urgence',
  'a-propos'
];

var RESSOURCES = [
  '/',
  '/css/charte.css',
  '/css/fonts.css',
  '/fonts/atkinson-hyperlegible-400-latin.woff2',
  '/fonts/atkinson-hyperlegible-700-latin.woff2',
  '/fonts/bricolage-grotesque-800-latin.woff2',
  '/js/app.js',
  '/js/ondes.js',
  '/js/suivi.js',
  '/reglages/biomes.css',
  '/reglages/biomes.js',
  '/sac/check.js',
  '/vigilance/reflexe.js',
  '/vigilance/memoire.js',
  '/vigilance/logique.js'
];

ECRANS.forEach(function (ecran) {
  RESSOURCES.push('/' + ecran + '/');
  RESSOURCES.push('/' + ecran + '/' + ecran + '.css');
  RESSOURCES.push('/' + ecran + '/' + ecran + '.js');
});

function mettreEnCache(cache, liste) {
  return cache.addAll(liste).catch(function () {
    return Promise.all(liste.map(function (url) {
      return cache.add(url).catch(function () { /* un fichier manquant ne bloque pas le reste */ });
    }));
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(NOM_CACHE)
      .then(function (cache) { return mettreEnCache(cache, RESSOURCES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (noms) {
        return Promise.all(
          noms
            .filter(function (nom) { return nom !== NOM_CACHE; })
            .map(function (nom) { return caches.delete(nom); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

function reponseHorsLigneApi() {
  return new Response(JSON.stringify({ erreur: 'Hors connexion.' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

// GET /api/* : réseau d'abord, copie en cache (jamais une erreur) ; sans réseau : la dernière copie
// de la route ; sinon 503 JSON.
// Clé de cache d'une route d'API : sans lat ni lon. Une seule copie par route, toujours la dernière
// (avant : une copie par position, et hors connexion c'était la plus ancienne qui revenait).
function cleApi(req) {
  var u = new URL(req.url);
  u.searchParams.delete('lat');
  u.searchParams.delete('lon');
  return u.pathname + u.search;
}

function strategieApi(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok && res.status < 400) {
      var copie = res.clone();
      caches.open(NOM_CACHE).then(function (cache) { cache.put(cleApi(req), copie); });
    }
    return res;
  }).catch(function () {
    return caches.open(NOM_CACHE).then(function (cache) {
      return cache.match(cleApi(req));
    }).then(function (enCache) {
      return enCache || reponseHorsLigneApi();
    });
  });
}

function depuisCache(cache, req, url) {
  // Sans tenir compte des paramètres : hors connexion, /urgence/?sos=1 (appui long SOS) doit ouvrir l'écran Urgence.
  return cache.match(req, { ignoreSearch: true }).then(function (enCache) {
    if (enCache) return enCache;
    if (url.pathname.slice(-11) === '/index.html') {
      return cache.match(url.pathname.slice(0, -10));
    }
    if (url.pathname.indexOf('.') < 0 && url.pathname.slice(-1) !== '/') {
      return cache.match(url.pathname + '/');
    }
    return null;
  });
}

function depuisReseau(cache, req) {
  return fetch(req).then(function (res) {
    if (res && res.status === 200) {
      cache.put(req, res.clone());
    }
    return res;
  });
}

// Autres GET : réseau d'abord (toujours la dernière version), copie en cache au passage.
// Réseau absent, ou muet depuis 3 s : la copie en cache. Les polices ne changent jamais : cache d'abord.
function strategieStatique(req, url) {
  return caches.open(NOM_CACHE).then(function (cache) {
    if (url.pathname.indexOf('/fonts/') === 0) {
      return depuisCache(cache, req, url).then(function (trouve) { return trouve || depuisReseau(cache, req); });
    }
    return new Promise(function (ok, ko) {
      var fini = false;
      var minuteur = setTimeout(function () {
        depuisCache(cache, req, url).then(function (trouve) { if (trouve && !fini) { fini = true; ok(trouve); } });
      }, DELAI_RESEAU_MS);
      depuisReseau(cache, req).then(function (res) {
        clearTimeout(minuteur);
        if (!fini) { fini = true; ok(res); }
      }, function () {
        clearTimeout(minuteur);
        depuisCache(cache, req, url).then(function (trouve) {
          if (fini) return;
          fini = true;
          if (trouve) ok(trouve); else ko(new Error('Hors connexion.'));
        });
      });
    });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/mcp' || url.pathname.indexOf('/mcp/') === 0) return;

  if (url.pathname.indexOf('/api/') === 0) {
    event.respondWith(strategieApi(req));
    return;
  }

  event.respondWith(strategieStatique(req, url));
});
