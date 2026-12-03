// Écran « Mon parcours ». propriétaire : Arthur C. (R3), tâche R3-03
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Pastille : icône + mot (jamais la couleur seule).
  var TRIANGLE = '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>';
  var DRAPEAU = '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>';

  function pastille(type) {
    var danger = type === 'dangereuse';
    return '<span class="pastille"><svg viewBox="0 0 24 24" aria-hidden="true">' + (danger ? TRIANGLE : DRAPEAU) + '</svg>' +
      (danger ? 'Dangereuse' : 'Importante') + '</span>';
  }

  function uneEtape(e) {
    var danger = e.type === 'dangereuse';
    return '<li class="' + (danger ? 'dangereuse' : 'importante') + '"><span class="rond" aria-hidden="true"></span>' +
      '<article class="carte etape">' +
      '<span class="jour">Jour ' + N2I.esc(e.jour) + '</span>' +
      '<h3 class="nom">' + N2I.esc(e.nom) + '</h3>' +
      pastille(e.type) +
      '<p>' + N2I.esc(e.raison) + '</p>' +
      '<p><strong>' + N2I.esc(e.consigne) + '</strong></p>' +
      '</article></li>';
  }

  function afficher(data) {
    var etapes = ((data && data.etapes) || []).slice().sort(function (a, b) { return (a.ordre || 0) - (b.ordre || 0); });
    var n = etapes.length;
    var d = etapes.filter(function (e) { return e.type === 'dangereuse'; }).length;
    if (!n) {
      $('etapes').innerHTML = '<h2 id="t-etapes" class="resume">Aucune étape.</h2><p>Décrivez votre parcours pour les voir ici.</p>';
      return;
    }
    $('etapes').innerHTML = '<h2 id="t-etapes" class="resume">' + n + (n > 1 ? ' étapes' : ' étape') +
      ', dont ' + d + (d > 1 ? ' dangereuses.' : ' dangereuse.') + '</h2>' +
      '<ol class="frise">' + etapes.map(uneEtape).join('') + '</ol>';
  }

  function erreur(e) {
    $('etapes').innerHTML = '<h2 id="t-etapes" class="resume">Parcours indisponible.</h2>' +
      '<p class="alerte">⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.') + '</p>';
  }

  N2I.api('/api/parcours').then(afficher).catch(erreur);
})();
