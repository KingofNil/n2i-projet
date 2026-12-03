// Écran « Accueil » (cockpit). propriétaire : Arthur C. (R3), tâche R3-01
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // En-tête : « Jour 3 sur 121 », chiffre vital (température) et résumé.
  function afficherEntete(profil, meteo) {
    var m = profil.mission || {};
    $('jour').innerHTML = 'Jour ' + N2I.esc(m.jour) + ' sur ' + N2I.esc(m.duree_jours);
    $('chiffre').innerHTML = N2I.esc(meteo.actuel.temperature_c) + ' °C';
    $('resume').innerHTML = N2I.esc(meteo.actuel.resume);
  }

  function afficherErreur(e) {
    $('entete').classList.add('erreur');
    $('jour').textContent = 'Données indisponibles';
    $('chiffre').textContent = '⚠ Erreur';
    $('resume').innerHTML = N2I.esc((e && e.message) || 'Erreur inconnue. Réessayez.');
  }

  // Les données arrivent en parallèle.
  Promise.all([N2I.api('/api/profil'), N2I.api('/api/meteo')])
    .then(function (r) { afficherEntete(r[0], r[1]); })
    .catch(afficherErreur);
})();
