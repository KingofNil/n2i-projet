// Écran « QG ». propriétaire : Arthur P., tâche B-01
// Données : GET /api/profil, /api/suivi/statut, /api/centre/notifications (actualisé toutes les 15 s).
'use strict';

(function () {
  var DELAI_MS = 15000;
  var appelBtn = document.getElementById('appel-explorateur');
  var nomExplorateur = document.getElementById('nom-explorateur');
  var message = document.getElementById('message');
  var blocSuivi = document.getElementById('bloc-suivi');
  var listeNotifs = document.getElementById('liste-notifs');
  var maj = document.getElementById('maj');

  var ICONES = {
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    attention: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
    alerte: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
    envoyee: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    vue: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>'
  };

  var ETATS = { ok: ['ok', 'OK'], attention: ['attention', 'Attention'], alerte: ['alerte', 'Alerte'] };
  var TYPES = { immobilite: 'Immobilité', vigilance: 'Vigilance', manuelle: 'Manuelle', sos: 'SOS' };
  var STATUTS = { envoyee: ['envoyee', 'Envoyée'], vue: ['vue', 'Vue'], traitee: ['ok', 'Traitée'] };

  function icone(nom, cls) {
    return '<svg class="' + (cls || 'icone-petite') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONES[nom] || ICONES.attention) + '</svg>';
  }
  function numero(tel) { return String(tel == null ? '' : tel).replace(/[^+\d]/g, ''); }
  function heure(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function afficherErreur(zone, texte) {
    zone.innerHTML = '<div class="alerte"><span aria-hidden="true">⚠</span><p><strong>Attention.</strong> ' + N2I.esc(texte) + '</p></div>';
  }

  // 1. Profil : nom et téléphone de l'explorateur
  N2I.api('/api/profil').then(function (p) {
    if (p && (p.prenom || p.nom)) {
      nomExplorateur.textContent = [p.prenom, p.nom].filter(Boolean).join(' ');
    }
    var tel = numero(p && p.telephone);
    if (tel) {
      appelBtn.href = 'tel:' + tel;
      appelBtn.removeAttribute('aria-disabled');
    }
  }).catch(function (e) {
    afficherErreur(message, 'Numéro indisponible. ' + (e && e.message ? e.message : ''));
  });

  function afficherSuivi(s) {
    var e = ETATS[s.etat] || ETATS.attention;
    var pos = s.derniere_position;
    var coords = pos && typeof pos.lat === 'number' && typeof pos.lon === 'number'
      ? pos.lat.toFixed(4) + ', ' + pos.lon.toFixed(4)
      : 'Position inconnue';
    blocSuivi.innerHTML =
      '<p><span class="pastille">' + icone(e[0]) + N2I.esc(e[1]) + '</span></p>' +
      '<p class="coords-qg">' + N2I.esc(coords) + '</p>' +
      '<p>' + N2I.esc(s.message) + '</p>' +
      (pos && pos.date ? '<p class="aide">Dernier point à ' + N2I.esc(heure(pos.date)) + '.</p>' : '');
  }

  function afficherNotifications(d) {
    var liste = (d && d.notifications) ? d.notifications.slice() : [];
    liste.sort(function (a, b) { return Date.parse(b.date || 0) - Date.parse(a.date || 0); });
    if (!liste.length) {
      listeNotifs.innerHTML = '<li class="aide">Aucune notification pour le moment.</li>';
      return;
    }
    listeNotifs.innerHTML = liste.map(function (n) {
      var st = STATUTS[n.statut] || ['attention', n.statut || 'Envoyée'];
      var typeTxt = TYPES[n.type] || n.type || 'Alerte';
      return '<li class="notif-item">' +
        '<div class="notif-haut">' +
          '<span class="pastille">' + icone(st[0]) + N2I.esc(st[1]) + '</span>' +
          '<span class="aide">' + N2I.esc(typeTxt) + ' · ' + N2I.esc(heure(n.date)) + '</span>' +
        '</div>' +
        '<p style="margin:0">' + N2I.esc(n.message) + '</p>' +
        (n.action ? '<p class="aide" style="margin:0">' + N2I.esc(n.action) + '</p>' : '') +
      '</li>';
    }).join('');
  }

  function actualiser() {
    Promise.all([
      N2I.api('/api/suivi/statut').then(afficherSuivi),
      N2I.api('/api/centre/notifications').then(afficherNotifications)
    ]).then(function () {
      message.innerHTML = '';
      maj.textContent = 'Mis à jour à ' + heure(new Date().toISOString());
    }).catch(function (e) {
      afficherErreur(message, 'Actualisation impossible. ' + (e && e.message ? e.message : ''));
    });
  }

  actualiser();
  setInterval(actualiser, DELAI_MS);
})();
