// Écran « Météo et alertes ». propriétaire : Timothé (R1), tâche R1-10 (avant : Arthur C., R3-02)
// Données : voir contracts/api.md (partie v2). Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
// V2 : N2I.apiIci() ajoute la position (démo, GPS, sinon Sossusvlei). Un champ v2 absent n'affiche rien.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Icône selon le type d'alerte (toujours accompagnée du mot du niveau).
  var ICONES = {
    chaleur: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    orage: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    serpent: '<path d="M7 20a3 3 0 0 1 0-6h8a3 3 0 0 0 0-6H9a2 2 0 0 1 0-4h8"/><circle cx="18" cy="4" r="1"/>',
    vent: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
    froid: '<path d="M12 2v20M4 7l16 10M20 7L4 17M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    autre: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'
  };
  var NIVEAUX = { danger: { rang: 3, mot: 'Danger' }, attention: { rang: 2, mot: 'Attention' }, info: { rang: 1, mot: 'Info' } };

  function rang(a) { return (NIVEAUX[a.niveau] || { rang: 0 }).rang; }

  // Une même alerte sur plusieurs jours : une seule carte (le jour le plus proche), puis les autres jours.
  function regrouper(liste) {
    var groupes = [], parCle = {};
    liste.forEach(function (a) {
      var cle = [a.niveau, a.type, a.titre, a.consigne].join('|');
      if (parCle[cle]) parCle[cle].autres.push(a);
      else groupes.push(parCle[cle] = { a: a, autres: [] });
    });
    return groupes;
  }

  function jourDe(a) {
    var d = new Date(a && a.debut);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { weekday: 'long', timeZone: 'UTC' });
  }

  // « Aussi : samedi, dimanche. » Sans date lisible : « Même alerte 2 autres jours. »
  function autresJours(autres) {
    if (!autres.length) return '';
    var jours = autres.map(jourDe).filter(Boolean);
    var texte = jours.length === autres.length ? 'Aussi : ' + jours.join(', ') + '.'
      : autres.length > 1 ? 'Même alerte ' + autres.length + ' autres jours.' : 'Même alerte un autre jour.';
    return '<p>' + N2I.esc(texte) + '</p>';
  }

  function unAlerte(g) {
    var a = g.a;
    var n = NIVEAUX[a.niveau] || { mot: 'Alerte' };
    var icone = ICONES[a.type] || ICONES.autre;
    return '<div class="alerte">' +
      '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
      '<div class="alerte-corps">' +
      '<strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.message) + '</p>' +
      autresJours(g.autres) +
      '<p><strong>' + N2I.esc(a.consigne) + '</strong></p>' +
      '</div></div>';
  }

  function afficherAlertes(data) {
    // Tri stable : du plus grave au moins grave.
    var liste = ((data && data.alertes) || []).map(function (a, i) { return { a: a, i: i }; })
      .sort(function (x, y) { return rang(y.a) - rang(x.a) || x.i - y.i; })
      .map(function (x) { return x.a; });
    var html = '<h2 id="t-alertes">Alertes</h2>';
    html += liste.length ? regrouper(liste).map(unAlerte).join('') : '<p class="carte">✔ Aucune alerte. Bonne route.</p>';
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

  // Réseau d'abord, à la position actuelle ; si erreur, dernières données gardées ; sinon l'erreur remonte.
  function charger(chemin, cle) {
    return N2I.apiIci(chemin).then(function (data) {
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
    $('bandeau').hidden = true;
    if (!iso) return;
    var quand = heureClaire(iso);
    var b = $('bandeau');
    b.innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Météo indisponible. Dernières données affichées.</strong>' +
      (quand ? '<br>Mise à jour : ' + N2I.esc(quand) + '.' : '') + '</span>';
    b.hidden = false;
  }


  // Prévisions : actuel, heures du jour, puis 5 jours.
  function motOrage(pct) { return pct < 30 ? 'faible' : pct < 60 ? 'possible' : 'fort'; }

  // Un champ absent (ancien cache, repli) : on n'affiche rien, sans erreur.
  function present(v) { return v !== undefined && v !== null && v !== ''; }

  var PICTOS = {
    uv: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    vent: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
    goutte: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    soleil: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5.6 10.6l1.4 1.4M18.4 10.6L17 12"/>',
    orage: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    repere: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
  };
  function pastille(picto, texte) {
    return '<span class="pastille"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true">' + PICTOS[picto] + '</svg>' + texte + '</span>';
  }

  // En haut : le lieu, le ressenti en gros, la température réelle et le résumé.
  function afficherActuel(meteo) {
    var a = (meteo && meteo.actuel) || {}, soleil = (meteo && meteo.soleil) || {};
    $('lieu').textContent = present(meteo && meteo.lieu) ? meteo.lieu : '';
    $('chiffre').textContent = present(a.ressenti_c) ? a.ressenti_c + ' °C' : '';
    $('ressenti').hidden = !present(a.ressenti_c);
    var reel = [];
    if (present(a.temperature_c)) reel.push('Température réelle : ' + N2I.esc(a.temperature_c) + ' °C');
    if (present(a.resume)) reel.push(N2I.esc(a.resume));
    $('reel').innerHTML = reel.join(' · ');

    var p = [];
    if (present(a.uv)) p.push(pastille('uv', 'UV ' + N2I.esc(a.uv)));
    if (present(a.rafales_kmh)) p.push(pastille('vent', 'Rafales ' + N2I.esc(a.rafales_kmh) + ' km/h'));
    if (present(a.humidite_pct)) p.push(pastille('goutte', 'Humidité ' + N2I.esc(a.humidite_pct) + ' %'));
    if (present(soleil.lever) && present(soleil.coucher)) p.push(pastille('soleil', 'Soleil ' + N2I.esc(soleil.lever) + ' – ' + N2I.esc(soleil.coucher)));
    $('mesures').innerHTML = p.join('');
    $('mesures').hidden = !p.length;
  }

  function jourSemaine(iso) {
    var d = new Date(String(iso) + 'T12:00:00');
    if (isNaN(d.getTime())) return String(iso);
    var t = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function afficherPrevisions(meteo) {
    afficherActuel(meteo);
    var heures = (meteo && meteo.heures) || [];
    $('aujourdhui').innerHTML = '<h2 id="t-auj">Aujourd\'hui</h2>' + (heures.length
      ? '<ul class="heures" tabindex="0" aria-label="Températures heure par heure">' + heures.map(function (h) {
        return '<li><span class="h">' + N2I.esc(h.heure) + '</span><span class="t">' + N2I.esc(h.temperature_c) + ' °C</span><span>' + N2I.esc(h.resume) + '</span></li>';
      }).join('') + '</ul>'
      : '<p>Aucune prévision pour aujourd\'hui.</p>');

    var jours = (meteo && meteo.jours) || [];
    $('jours').innerHTML = '<h2 id="t-jours">5 jours</h2>' + (jours.length
      ? '<ul class="liste jours">' + jours.map(function (j) {
        var temp = [];
        if (present(j.min_c)) temp.push('Min ' + N2I.esc(j.min_c) + ' °C');
        if (present(j.max_c)) temp.push('Max ' + N2I.esc(j.max_c) + ' °C');
        var p = [];
        if (present(j.ressenti_max_c)) p.push('<span class="pastille">Ressenti max ' + N2I.esc(j.ressenti_max_c) + ' °C</span>');
        if (present(j.uv_max)) p.push(pastille('uv', 'UV max ' + N2I.esc(j.uv_max)));
        if (present(j.rafales_max_kmh)) p.push(pastille('vent', 'Rafales ' + N2I.esc(j.rafales_max_kmh) + ' km/h'));
        if (present(j.risque_orage_pct)) {
          var pct = Number(j.risque_orage_pct) || 0;
          p.push(pastille('orage', 'Orage ' + N2I.esc(motOrage(pct)) + ' : ' + N2I.esc(pct) + ' %'));
        }
        return '<li><span class="date">' + N2I.esc(jourSemaine(j.date)) + '</span>' +
          (temp.length ? '<span class="t-jour">' + temp.join(' · ') + '</span>' : '') +
          (present(j.resume) ? '<span>' + N2I.esc(j.resume) + '</span>' : '') +
          (p.length ? '<span class="ligne">' + p.join('') + '</span>' : '') + '</li>';
      }).join('') + '</ul>'
      : '<p>Aucune prévision sur 5 jours.</p>');
  }

  function erreurPrevisions() {
    var msg = '<p class="alerte">⚠ Données indisponibles. Réessayez plus tard.</p>';
    $('lieu').textContent = 'Météo indisponible. Réessayez plus tard.';
    $('aujourdhui').innerHTML = '<h2 id="t-auj">Aujourd\'hui</h2>' + msg;
    $('jours').innerHTML = '<h2 id="t-jours">5 jours</h2>' + msg;
  }

  // Près du lieu : « Données d'exemple » (repli sur le mock) et « Position simulée : … » (mode démo).
  function etiquettes(meteo, pos) {
    var e = [];
    if (meteo && meteo.source === 'mock') e.push(pastille('info', 'Données d\'exemple'));
    if (pos && pos.source === 'demo') e.push(pastille('repere', 'Position simulée : ' + N2I.esc(pos.nom || 'lieu de démo')));
    $('etiquettes').innerHTML = e.join('');
    $('etiquettes').hidden = !e.length;
  }

  function heureMaj(meteo) {
    var d = new Date((meteo && meteo.mis_a_jour) || Date.now());
    if (isNaN(d.getTime())) d = new Date();
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // Charge (ou recharge) alertes et météo. Appelé au démarrage et par « Actualiser ».
  var bouton = $('actualiser'), enCours = false;
  function toutCharger() {
    if (enCours) return;
    enCours = true;
    depuisCache = {};
    bouton.disabled = true;
    $('maj').textContent = 'Mise à jour en cours…';
    var meteoLue = null;
    var pAlertes = charger('/api/alertes', CLE_ALERTES).then(afficherAlertes, erreurAlertes);
    var pMeteo = charger('/api/meteo', CLE_METEO).then(function (m) { meteoLue = m; afficherPrevisions(m); }, erreurPrevisions);
    var pPos = N2I.position();
    Promise.all([pAlertes, pMeteo, pPos]).then(function (r) {
      etiquettes(meteoLue, r[2]);
      bandeau();
      $('maj').textContent = meteoLue && !depuisCache[CLE_METEO]
        ? 'Mis à jour à ' + heureMaj(meteoLue) + '.'
        : 'Pas de nouvelles données. Réessayez plus tard.';
    }).catch(function () {
      $('maj').textContent = 'Pas de nouvelles données. Réessayez plus tard.';
    }).then(function () { enCours = false; bouton.disabled = false; });
  }

  bouton.addEventListener('click', toutCharger);
  toutCharger();
})();
