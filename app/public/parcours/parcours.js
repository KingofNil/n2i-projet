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
  var ETAPES_AFFICHEES = 30; // un très long parcours s'affiche par tranches
  var limite = ETAPES_AFFICHEES;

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
    var montrees = visibles.slice(0, limite);
    var reste = visibles.length - montrees.length;
    var n = Math.min(reste, ETAPES_AFFICHEES);
    $('liste-etapes').innerHTML = '<ol class="frise">' + montrees.map(uneEtape).join('') + '</ol>' +
      (reste > 0
        ? '<p class="aide">Étapes 1 à ' + montrees.length + ' sur ' + visibles.length + '.</p>' +
          '<button type="button" class="bouton-2" id="etapes-suite">Afficher ' + n + (n > 1 ? ' étapes' : ' étape') + ' de plus</button>'
        : '');
  }

  function afficher(data) {
    var desc = (data && data.description) ? String(data.description).trim() : '';
    var pDesc = $('description-parcours');
    if (desc) {
      pDesc.textContent = desc;
      pDesc.hidden = false;
    } else {
      pDesc.textContent = '';
      pDesc.hidden = true;
    }

    try { localStorage.setItem('n2i.parcours', JSON.stringify(data)); } catch (e) { /* stockage indisponible */ }

    toutesEtapes = ((data && data.etapes) || []).slice().sort(function (a, b) { return (a.ordre || 0) - (b.ordre || 0); });
    $('filtres').hidden = !toutesEtapes.length;
    limite = ETAPES_AFFICHEES;
    rendre();
  }

  function erreur(e) {
    $('t-etapes').textContent = 'Parcours indisponible.';
    $('description-parcours').hidden = true;
    $('filtres').hidden = true;
    $('liste-etapes').innerHTML = '<p class="alerte">⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.') + '</p>';
  }

  function afficherErreurForm(texte) {
    var zone = $('erreur-form');
    zone.innerHTML = '<span aria-hidden="true">⚠</span><span>' + N2I.esc(texte) + '</span>';
    zone.hidden = false;
  }

  $('form-parcours').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var champ = $('champ-description');
    var description = String(champ.value || '').trim();
    if (!description) {
      afficherErreurForm('Décrivez votre parcours. Puis calculez.');
      champ.focus();
      return;
    }

    var btn = $('btn-calculer');
    $('erreur-form').hidden = true;
    btn.disabled = true;
    btn.textContent = 'Calcul en cours…';

    N2I.api('/api/parcours', { body: { description: description } })
      .then(function (data) {
        filtreActif = 'toutes';
        afficher(data);
      })
      .catch(function (e) {
        afficherErreurForm((e && e.message) || 'Calcul impossible. Réessayez plus tard.');
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = 'Calculer les étapes';
      });
  });

  $('filtres').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-filtre]');
    if (!btn) return;
    filtreActif = btn.getAttribute('data-filtre');
    limite = ETAPES_AFFICHEES;
    rendre();
  });

  // « Afficher N étapes de plus » : la première étape ajoutée prend le focus, sans faire sauter la page.
  $('liste-etapes').addEventListener('click', function (ev) {
    if (!ev.target.closest('#etapes-suite')) return;
    var avant = limite;
    limite += ETAPES_AFFICHEES;
    rendre();
    var etapes = $('liste-etapes').querySelectorAll('.frise > li');
    var titre = etapes[avant] && etapes[avant].querySelector('h3');
    if (titre) { titre.setAttribute('tabindex', '-1'); titre.focus({ preventScroll: true }); }
  });

  N2I.api('/api/parcours').then(afficher).catch(erreur);
})();
