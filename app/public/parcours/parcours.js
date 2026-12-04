// Écran « Mon parcours ». propriétaire : Arthur C. (R3), tâche R3-03
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Pastille : icône + mot (jamais la couleur seule).
  var TRIANGLE = '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>';
  var DRAPEAU = '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>';

  var toutesEtapes = [];
  var filtreActif = 'toutes';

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

  function texteResume(filtre, visibles) {
    var n = visibles.length;
    if (filtre === 'dangereuse') {
      if (!n) return 'Aucune étape dangereuse.';
      return n + (n > 1 ? ' étapes dangereuses.' : ' étape dangereuse.');
    }
    if (filtre === 'importante') {
      if (!n) return 'Aucune étape importante.';
      return n + (n > 1 ? ' étapes importantes.' : ' étape importante.');
    }
    if (!n) return 'Aucune étape.';
    var d = visibles.filter(function (e) { return e.type === 'dangereuse'; }).length;
    return n + (n > 1 ? ' étapes' : ' étape') + ', dont ' + d + (d > 1 ? ' dangereuses.' : ' dangereuse.');
  }

  function rendre() {
    var visibles = filtreActif === 'toutes'
      ? toutesEtapes
      : toutesEtapes.filter(function (e) { return e.type === filtreActif; });

    $('t-etapes').textContent = texteResume(filtreActif, visibles);

    var boutons = $('filtres').querySelectorAll('[data-filtre]');
    for (var i = 0; i < boutons.length; i++) {
      var actif = boutons[i].getAttribute('data-filtre') === filtreActif;
      boutons[i].setAttribute('aria-pressed', actif ? 'true' : 'false');
    }

    if (!toutesEtapes.length) {
      $('liste-etapes').innerHTML = '<p>Décrivez votre parcours pour voir les étapes ici.</p>';
      return;
    }
    if (!visibles.length) {
      $('liste-etapes').innerHTML = '<p class="carte">Aucune étape dans ce filtre. Affichez toutes les étapes.</p>';
      return;
    }
    $('liste-etapes').innerHTML = '<ol class="frise">' + visibles.map(uneEtape).join('') + '</ol>';
  }

  function afficher(data) {
    toutesEtapes = ((data && data.etapes) || []).slice().sort(function (a, b) { return (a.ordre || 0) - (b.ordre || 0); });
    $('filtres').hidden = !toutesEtapes.length;
    rendre();
  }

  function erreur(e) {
    $('t-etapes').textContent = 'Parcours indisponible.';
    $('filtres').hidden = true;
    $('liste-etapes').innerHTML = '<p class="alerte">⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.') + '</p>';
  }

  $('filtres').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-filtre]');
    if (!btn) return;
    filtreActif = btn.getAttribute('data-filtre');
    rendre();
  });

  N2I.api('/api/parcours').then(afficher).catch(erreur);
})();
