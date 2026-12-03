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

  N2I.api('/api/alertes').then(afficherAlertes).catch(erreurAlertes);
})();
