// Suivi de l'explorateur : envoi de la position, détection d'immobilité côté serveur.
// Chargé automatiquement sur toutes les pages par js/app.js.
// propriétaire : Arthur P., tâche R5-05
'use strict';

(function () {
  if (!navigator.geolocation || !window.N2I) return;

  var DELAI_MS = 60000;
  var timer = null;
  var refusee = false;

  function arreter() {
    refusee = true;
    if (timer) { clearInterval(timer); timer = null; }
  }

  function envoyerPosition() {
    if (refusee) return;
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var corps = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          precision_m: Math.round(pos.coords.accuracy || 0)
        };
        N2I.api('/api/positions', { body: corps }).catch(function (e) {
          console.debug('[suivi] envoi position ignoré :', e && e.message);
        });
      },
      function (err) {
        console.debug('[suivi] géolocalisation indisponible :', err && err.message);
        if (err && err.code === 1) arreter(); // Permission refusée : on ne redemande plus.
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  function demarrer() {
    envoyerPosition();
    timer = setInterval(envoyerPosition, DELAI_MS);
  }

  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'geolocation' }).then(function (etat) {
      if (etat.state === 'denied') { arreter(); return; }
      demarrer();
    }).catch(demarrer);
  } else {
    demarrer();
  }
})();
