// Écran « Urgence ». propriétaire : Arthur P., tâche R5-05
// Données : voir contracts/api.md (GET /api/urgences, /api/urgences/proche, /api/positions, /api/suivi/statut).
// Le 112 et les 5 situations sont dans le HTML : ils marchent même sans réseau.
'use strict';

(function () {
  var qg = document.getElementById('appel-qg');
  var message = document.getElementById('message');
  var resultat = document.getElementById('resultat');
  var suivi = document.getElementById('suivi');
  var boutons = document.querySelectorAll('[data-situation]');
  var NOMS = { chaleur: 'Chaleur', blessure: 'Blessure', serpent: 'Serpent', scorpion: 'Scorpion', perdu: 'Perdu' };
  var dernier = 0; // numéro de la dernière demande : on ignore les réponses en retard

  var ICONES = {
    tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    attention: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
    alerte: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>'
  };
  function icone(nom) { return '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[nom] + '</svg>'; }

  // Garde seulement les chiffres et le « + » : le numéro vient des données.
  function numero(tel) { return String(tel == null ? '' : tel).replace(/[^+\d]/g, ''); }

  function alerte(zone, texte) {
    zone.innerHTML = '<div class="alerte"><span aria-hidden="true">⚠</span><p><strong>Attention.</strong> ' +
      N2I.esc(texte) + '</p></div>';
  }

  // 1. Numéro du QG
  N2I.api('/api/urgences').then(function (u) {
    var tel = numero(u && u.qg && u.qg.telephone);
    if (!tel) throw new Error('Numéro du QG absent.');
    qg.href = 'tel:' + tel;
    qg.removeAttribute('aria-disabled');
  }).catch(function (e) {
    alerte(message, 'Numéro du QG indisponible. Appelez le 112. ' + (e && e.message ? e.message : ''));
  });

  // 2. Position : GPS, sinon la dernière connue (/api/positions)
  function positionGps() {
    return new Promise(function (ok, ko) {
      if (!navigator.geolocation) return ko(new Error('Pas de GPS.'));
      navigator.geolocation.getCurrentPosition(function (p) {
        ok({ lat: p.coords.latitude, lon: p.coords.longitude, source: 'GPS' });
      }, function () { ko(new Error('GPS refusé.')); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
    });
  }
  function dernierePosition() {
    return N2I.api('/api/positions').then(function (d) {
      var l = d && d.positions;
      if (!l || !l.length) throw new Error('Aucune position connue.');
      var p = l[l.length - 1];
      return { lat: p.lat, lon: p.lon, source: 'Dernière position connue' };
    });
  }
  function position() { return positionGps().catch(dernierePosition); }

  // 3. Centre le plus proche pour la situation choisie
  function afficherCentre(situation, pos, r) {
    var c = r.centre || {};
    var tel = numero(c.telephone);
    var km = Number(r.distance_km).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    resultat.innerHTML =
      '<div class="carte">' +
        '<p class="aide">' + N2I.esc(NOMS[situation]) + ' · ' + N2I.esc(pos.source) + '</p>' +
        '<h3>' + N2I.esc(c.nom) + '</h3>' +
        '<p>À ' + N2I.esc(km) + ' km. ' + N2I.esc(r.raison) + '</p>' +
        (tel
          ? '<a class="bouton" href="tel:' + N2I.esc(tel) + '">' + icone('tel') + 'Appeler</a>'
          : '<p><strong>Numéro absent.</strong> Appelez le 112.</p>') +
      '</div>';
  }

  function choisir(situation, bouton) {
    var moi = ++dernier;
    boutons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === bouton)); });
    resultat.innerHTML = '<p class="aide">Recherche du centre le plus proche…</p>';
    position().then(function (pos) {
      var q = '/api/urgences/proche?lat=' + encodeURIComponent(pos.lat) + '&lon=' + encodeURIComponent(pos.lon) +
        '&situation=' + encodeURIComponent(situation);
      return N2I.api(q).then(function (r) { if (moi === dernier) afficherCentre(situation, pos, r); });
    }).catch(function (e) {
      if (moi !== dernier) return;
      alerte(resultat, 'Centre introuvable. Appelez le 112. ' + (e && e.message ? e.message : ''));
    });
  }

  boutons.forEach(function (b) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-situation'), b); });
  });

  // 4. État du suivi : icône + mot, jamais la couleur seule
  var ETATS = { ok: ['ok', 'OK'], attention: ['attention', 'Attention'], alerte: ['alerte', 'Alerte'] };
  N2I.api('/api/suivi/statut').then(function (s) {
    var e = ETATS[s.etat] || ETATS.attention;
    suivi.innerHTML = '<div class="carte"><p><span class="pastille">' + icone(e[0]) + N2I.esc(e[1]) + '</span></p>' +
      '<p>' + N2I.esc(s.message) + '</p></div>';
  }).catch(function (e) {
    alerte(suivi, 'Suivi indisponible. ' + (e && e.message ? e.message : ''));
  });
})();
