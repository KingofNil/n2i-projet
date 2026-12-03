// Service worker : l'appli marche hors connexion (pages + dernières données API).
// Enregistré automatiquement par js/app.js.
// propriétaire : Timothé, tâche R3-05
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
