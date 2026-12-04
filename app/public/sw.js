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
