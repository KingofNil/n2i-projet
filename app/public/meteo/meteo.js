// Écran « Météo et alertes ». propriétaire : Arthur C. (R3), tâche R3-02
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Icône selon le type d'alerte (toujours accompagnée du mot du niveau).
  var ICONES = {
    chaleur: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    orage: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    serpent: '<path d="M7 20a3 3 0 0 1 0-6h8a3 3 0 0 0 0-6H9a2 2 0 0 1 0-4h8"/><circle cx="18" cy="4" r="1"/>',
    autre: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'
  };
  var NIVEAUX = { danger: { rang: 3, mot: 'Danger' }, attention: { rang: 2, mot: 'Attention' }, info: { rang: 1, mot: 'Info' } };

  function rang(a) { return (NIVEAUX[a.niveau] || { rang: 0 }).rang; }

  function unAlerte(a) {
    var n = NIVEAUX[a.niveau] || { mot: 'Alerte' };
    var icone = ICONES[a.type] || ICONES.autre;
    return '<div class="alerte">' +
      '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
      '<div class="alerte-corps">' +
      '<strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.message) + '</p>' +
      '<p><strong>' + N2I.esc(a.consigne) + '</strong></p>' +
      '</div></div>';
  }

  function afficherAlertes(data) {
    // Tri stable : du plus grave au moins grave.
    var liste = ((data && data.alertes) || []).map(function (a, i) { return { a: a, i: i }; })
      .sort(function (x, y) { return rang(y.a) - rang(x.a) || x.i - y.i; })
      .map(function (x) { return x.a; });
    var html = '<h2 id="t-alertes">Alertes</h2>';
    html += liste.length ? liste.map(unAlerte).join('') : '<p class="carte">✔ Aucune alerte. Continuez prudemment.</p>';
    $('alertes').innerHTML = html;
  }

  function erreurAlertes(e) {
    $('alertes').innerHTML = '<h2 id="t-alertes">Alertes</h2>' +
      '<p class="alerte">⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.') + '</p>';
  }

  // Hors connexion : on garde la dernière réponse (localStorage) et on la réaffiche.
  var CLE_METEO = 'n2i.meteo', CLE_ALERTES = 'n2i.alertes';
  var depuisCache = {}; // quelle source vient du cache, avec son heure

  function lireCache(cle) {
    try { var c = JSON.parse(localStorage.getItem(cle)); return c && c.data ? c : null; } catch (e) { return null; }
  }
  function ecrireCache(cle, data) {
    try { localStorage.setItem(cle, JSON.stringify({ date: new Date().toISOString(), data: data })); } catch (e) { /* stockage plein ou refusé : on continue */ }
  }

  // Réseau d'abord ; si erreur, dernières données gardées ; sinon l'erreur remonte.
  function charger(chemin, cle) {
    return N2I.api(chemin).then(function (data) {
      ecrireCache(cle, data);
      return data;
    }, function (e) {
      var c = lireCache(cle);
      if (!c) throw e;
      depuisCache[cle] = (c.data && c.data.mis_a_jour) || c.date;
      return c.data;
    });
  }

  function heureClaire(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  }

  function bandeau() {
    var iso = depuisCache[CLE_METEO] || depuisCache[CLE_ALERTES];
    if (!iso) return;
    var quand = heureClaire(iso);
    var b = $('bandeau');
    b.innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Météo indisponible. Dernières données affichées.</strong>' +
      (quand ? '<br>Mise à jour : ' + N2I.esc(quand) + '.' : '') + '</span>';
    b.hidden = false;
  }

  var pAlertes = charger('/api/alertes', CLE_ALERTES).then(afficherAlertes, erreurAlertes);

  // Prévisions : heures du jour, puis 5 jours.
  function dateClaire(iso) {
    var d = new Date(String(iso) + 'T12:00:00');
    if (isNaN(d.getTime())) return String(iso);
    var t = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function motOrage(pct) { return pct < 30 ? 'faible' : pct < 60 ? 'possible' : 'fort'; }

  function afficherPrevisions(meteo) {
    var heures = (meteo && meteo.heures) || [];
    $('aujourdhui').innerHTML = '<h2 id="t-auj">Aujourd\'hui</h2>' + (heures.length
      ? '<ul class="heures" tabindex="0" aria-label="Températures heure par heure">' + heures.map(function (h) {
        return '<li><span class="h">' + N2I.esc(h.heure) + '</span><span class="t">' + N2I.esc(h.temperature_c) + ' °C</span><span>' + N2I.esc(h.resume) + '</span></li>';
      }).join('') + '</ul>'
      : '<p>Aucune prévision pour aujourd\'hui.</p>');

    var jours = (meteo && meteo.jours) || [];
    $('jours').innerHTML = '<h2 id="t-jours">5 jours</h2>' + (jours.length
      ? '<ul class="liste jours">' + jours.map(function (j) {
        var pct = Number(j.risque_orage_pct) || 0;
        return '<li><span class="date">' + N2I.esc(dateClaire(j.date)) + '</span>' +
          '<span class="ligne"><span>Min ' + N2I.esc(j.min_c) + ' °C · Max ' + N2I.esc(j.max_c) + ' °C</span></span>' +
          '<span>' + N2I.esc(j.resume) + '</span>' +
          '<span class="ligne"><span class="pastille"><span aria-hidden="true">⚡</span> Orage ' + N2I.esc(motOrage(pct)) + ' : ' + N2I.esc(pct) + ' %</span></span></li>';
      }).join('') + '</ul>'
      : '<p>Aucune prévision sur 5 jours.</p>');
  }

  function erreurPrevisions() {
    var msg = '<p class="alerte">⚠ Données indisponibles. Réessayez plus tard.</p>';
    $('aujourdhui').innerHTML = '<h2 id="t-auj">Aujourd\'hui</h2>' + msg;
    $('jours').innerHTML = '<h2 id="t-jours">5 jours</h2>' + msg;
  }

  var pMeteo = charger('/api/meteo', CLE_METEO).then(afficherPrevisions, erreurPrevisions);
  Promise.all([pAlertes, pMeteo]).then(bandeau);
})();
