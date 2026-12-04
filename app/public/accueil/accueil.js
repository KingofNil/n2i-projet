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

  // Alerte la plus grave : danger > attention > info, et vibration sur nouveau danger.
  var CLE_ALERTES_VUES = 'n2i.alertes_vues';
  var DELAI_ALERTES_MS = 60000;
  var MAX_ALERTES_VUES = 200;
  var timerAlertes = null;

  var NIVEAUX = {
    danger: { rang: 3, mot: 'Danger', icone: '⚠' },
    attention: { rang: 2, mot: 'Attention', icone: '!' },
    info: { rang: 1, mot: 'Info', icone: 'ℹ' }
  };
  var INDISPO = '<p>⚠ Données indisponibles. Réessayez plus tard.</p>';

  function lireAlertesVues() {
    try {
      var v = JSON.parse(localStorage.getItem(CLE_ALERTES_VUES));
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function ecrireAlertesVues(ids) {
    try {
      localStorage.setItem(CLE_ALERTES_VUES, JSON.stringify(ids.slice(-MAX_ALERTES_VUES)));
    } catch (e) { /* stockage indisponible */ }
  }

  function vibrerAlerteGrave() {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([200, 100, 200]); } catch (e) { /* vibration bloquée par le navigateur */ }
    }
  }

  function afficherAlerte(data) {
    var liste = (data && data.alertes) || [];
    var vues = lireAlertesVues();
    var modifie = false;
    var nouvelleDanger = null;

    liste.forEach(function (a) {
      if (!a || !a.id) return;
      if (vues.indexOf(a.id) < 0) {
        if (a.niveau === 'danger') nouvelleDanger = a;
        vues.push(a.id);
        modifie = true;
      }
    });

    if (modifie) ecrireAlertesVues(vues);
    if (nouvelleDanger) vibrerAlerteGrave();

    var pire = null;
    if (nouvelleDanger) {
      pire = { rang: 3, alerte: nouvelleDanger };
    } else {
      liste.forEach(function (a) {
        var r = (NIVEAUX[a.niveau] || { rang: 0 }).rang;
        if (!pire || r >= pire.rang) pire = { rang: r, alerte: a };
      });
    }

    var zone = $('alerte');
    if (!pire) { zone.innerHTML = '<p class="carte">✔ Aucune alerte. Continuez prudemment.</p>'; return; }
    var a = pire.alerte, n = NIVEAUX[a.niveau] || { mot: 'Alerte', icone: '!' };
    zone.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">' + n.icone + '</span>' +
      '<div class="alerte-corps"><strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.consigne) + '</p></div></div>';
  }

  // Prochaine étape : première étape du parcours.
  function afficherEtape(data) {
    var e = ((data && data.etapes) || [])[0];
    if (!e) throw new Error('Pas d\'étape.');
    $('etape').innerHTML = '<h2 id="t-etape">Prochaine étape</h2>' +
      '<p class="grand">' + N2I.esc(e.nom) + '</p>' +
      '<p>Jour ' + N2I.esc(e.jour) + '. ' + N2I.esc(e.consigne) + '</p>';
  }

  // Eau : article « eau » des stocks.
  function afficherEau(data) {
    var a = ((data && data.articles) || []).filter(function (x) { return x.id === 'eau'; })[0];
    if (!a) throw new Error('Pas d\'eau.');
    $('eau').innerHTML = '<h2 id="t-eau">Eau</h2>' +
      '<p class="grand">' + N2I.esc(a.quantite) + ' ' + N2I.esc(a.unite) + '</p>' +
      '<p>En stock.</p>';
  }

  function enPanne(id, titre) {
    return function () { $(id).innerHTML = '<h2>' + titre + '</h2>' + INDISPO; };
  }

  function chargerAlertes() {
    return N2I.api('/api/alertes').then(afficherAlerte).catch(function () {
      if (!$('alerte').innerHTML) {
        $('alerte').innerHTML = '<p class="alerte" role="alert">⚠ Alertes indisponibles. Réessayez plus tard.</p>';
      }
    });
  }

  function arreterSuiviAlertes() {
    if (timerAlertes !== null) {
      clearInterval(timerAlertes);
      timerAlertes = null;
    }
  }

  function demarrerSuiviAlertes() {
    if (document.visibilityState === 'hidden') return;
    if (timerAlertes === null) {
      timerAlertes = setInterval(function () {
        if (document.visibilityState === 'hidden') {
          arreterSuiviAlertes();
          return;
        }
        chargerAlertes();
      }, DELAI_ALERTES_MS);
    }
  }

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        arreterSuiviAlertes();
      } else {
        chargerAlertes();
        demarrerSuiviAlertes();
      }
    });
  }

  chargerAlertes();
  demarrerSuiviAlertes();
  N2I.api('/api/parcours').then(afficherEtape).catch(enPanne('etape', 'Prochaine étape'));
  N2I.api('/api/stocks').then(afficherEau).catch(enPanne('eau', 'Eau'));
})();
