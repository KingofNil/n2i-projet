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

  // Bouton « Appeler le QG » : lien tel: vers urgences.qg.telephone.
  // Le bouton reste visible même si la donnée manque (il est alors grisé).
  function afficherQG(urgences) {
    var tel = String((urgences && urgences.qg && urgences.qg.telephone) || '').replace(/[^+\d]/g, '');
    if (!tel) throw new Error('Pas de numéro.');
    var b = $('appel-qg');
    b.setAttribute('href', 'tel:' + tel);
    b.removeAttribute('aria-disabled');
  }

  function afficherIndisponible() {
    var m = $('message');
    m.innerHTML = '⚠ Données indisponibles. Réessayez plus tard.';
    m.hidden = false;
  }

  // Les données arrivent en parallèle.
  Promise.all([N2I.api('/api/profil'), N2I.api('/api/meteo')])
    .then(function (r) { afficherEntete(r[0], r[1]); })
    .catch(afficherErreur);

  // Le numéro du QG est indépendant : une panne météo ne le bloque pas.
  N2I.api('/api/urgences').then(afficherQG).catch(afficherIndisponible);
})();
