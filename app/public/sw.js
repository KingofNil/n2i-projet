// Service worker : l'appli marche hors connexion (pages + dernières données API).
// Enregistré automatiquement par js/app.js.
// propriétaire : Arthur C. (R3), tâche R3-05
'use strict';

var NOM_CACHE = 'n2i-v1';

var ECRANS = [
  'accueil',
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
  '/js/suivi.js',
  '/reglages/biomes.css',
  '/reglages/biomes.js',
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

// GET /api/* : réseau d'abord, copie en cache ; sinon cache ; sinon 503 JSON.
function strategieApi(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copie = res.clone();
      caches.open(NOM_CACHE).then(function (cache) { cache.put(req, copie); });
    }
    return res;
  }).catch(function () {
    return caches.open(NOM_CACHE).then(function (cache) {
      return cache.match(req);
    }).then(function (enCache) {
      return enCache || reponseHorsLigneApi();
    });
  });
}

// Autres GET : cache d'abord, puis réseau (avec mise en cache au passage).
function strategieStatique(req, url) {
  return caches.open(NOM_CACHE).then(function (cache) {
    return cache.match(req).then(function (enCache) {
      if (enCache) return enCache;
      if (url.pathname.slice(-11) === '/index.html') {
        return cache.match(url.pathname.slice(0, -10));
      }
      if (url.pathname.indexOf('.') < 0 && url.pathname.slice(-1) !== '/') {
        return cache.match(url.pathname + '/');
      }
      return null;
    }).then(function (trouve) {
      if (trouve) return trouve;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          cache.put(req, res.clone());
        }
        return res;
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
