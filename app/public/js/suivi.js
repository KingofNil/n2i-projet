// Suivi de l'explorateur : envoi de la position, détection d'immobilité et bandeau « Tout va bien ? ».
// Chargé automatiquement sur toutes les pages par js/app.js.
// propriétaire : Arthur P., tâche R5-05
'use strict';

(function () {
  if (!window.N2I) return;

  // --- 1. Envoi périodique de la position GPS ---
  var DELAI_POS_MS = 60000;
  var timerPos = null;
  var refusee = false;

  function arreterPos() {
    refusee = true;
    if (timerPos) { clearInterval(timerPos); timerPos = null; }
  }

  function envoyerPosition() {
    if (refusee || !navigator.geolocation) return;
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
        if (err && err.code === 1) arreterPos();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  if (navigator.geolocation) {
    var demarrerPos = function () {
      envoyerPosition();
      timerPos = setInterval(envoyerPosition, DELAI_POS_MS);
    };
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (etat) {
        if (etat.state === 'denied') { arreterPos(); return; }
        demarrerPos();
      }).catch(demarrerPos);
    } else {
      demarrerPos();
    }
  }

  // --- 2. Contrôle de vigilance : bandeau « Tout va bien ? » ---
  var CLE_OK = 'n2i.dernier_ok';
  var CLE_TEST = 'n2i.test_suivi';
  var bandeau = null;
  var timerSansReponse = null;

  function enModeTest() {
    try { return localStorage.getItem(CLE_TEST) === '1'; } catch (e) { return false; }
  }

  function lireDernierOk() {
    try {
      var val = Number(localStorage.getItem(CLE_OK));
      if (Number.isFinite(val) && val > 0) return val;
      var maintenant = Date.now();
      localStorage.setItem(CLE_OK, String(maintenant));
      return maintenant;
    } catch (e) { return Date.now(); }
  }

  function noterOk() {
    try { localStorage.setItem(CLE_OK, String(Date.now())); } catch (e) {}
  }

  function fermerBandeau() {
    if (timerSansReponse) { clearTimeout(timerSansReponse); timerSansReponse = null; }
    if (bandeau) { bandeau.remove(); bandeau = null; }
  }

  function injecterStyles() {
    if (document.getElementById('suivi-bandeau-style')) return;
    var s = document.createElement('style');
    s.id = 'suivi-bandeau-style';
    s.textContent =
      '.suivi-bandeau{position:fixed;left:50%;transform:translateX(-50%);' +
      'bottom:calc(var(--hauteur-nav,76px) + var(--e2,8px));' +
      'width:min(calc(100% - 16px),calc(var(--largeur-max,420px) - 16px));' +
      'z-index:20;flex-direction:column;gap:var(--e2,8px);}' +
      '.suivi-bandeau-ligne{display:flex;gap:var(--e2,8px);align-items:center;}' +
      '.suivi-bandeau-actions{display:flex;gap:var(--e2,8px);width:100%;}' +
      '.suivi-bandeau-actions .bouton-2{background:var(--fond);color:var(--encre);min-height:48px;flex:1;font-size:16px;}';
    document.head.appendChild(s);
  }

  function afficherBandeau() {
    if (bandeau || !document.body) return;
    injecterStyles();

    var el = document.createElement('div');
    el.className = 'alerte suivi-bandeau';
    el.setAttribute('role', 'alert');
    el.innerHTML =
      '<div class="suivi-bandeau-ligne">' +
        '<span aria-hidden="true">⚠</span>' +
        '<p style="margin:0"><strong>Tout va bien ?</strong> Confirmez ou faites un test.</p>' +
      '</div>' +
      '<div class="suivi-bandeau-actions">' +
        '<button type="button" class="bouton-2" id="suivi-oui">Oui</button>' +
        '<a class="bouton-2" href="/vigilance/" id="suivi-test">Faire un test</a>' +
      '</div>';
    document.body.appendChild(el);
    bandeau = el;

    el.querySelector('#suivi-oui').addEventListener('click', function () {
      noterOk();
      fermerBandeau();
    });
    el.querySelector('#suivi-test').addEventListener('click', function () {
      noterOk();
      fermerBandeau();
    });

    var delaiReponse = enModeTest() ? 30000 : 300000;
    timerSansReponse = setTimeout(function () {
      N2I.api('/api/centre/alerte', {
        body: { type: 'vigilance', message: 'Pas de réponse à « Tout va bien ? ».' }
      }).catch(function (e) {
        console.debug('[suivi] alerte non envoyée :', e && e.message);
      });
      noterOk();
      fermerBandeau();
    }, delaiReponse);
  }

  function verifierVigilance() {
    var intervalle = enModeTest() ? 60000 : 7200000;
    if (!bandeau && Date.now() - lireDernierOk() >= intervalle) {
      afficherBandeau();
    }
  }

  function demarrerVigilance() {
    lireDernierOk();
    setInterval(verifierVigilance, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrerVigilance);
  } else {
    demarrerVigilance();
  }
})();
