// Écran « Mes tâches » : les tâches du jour, triées par heure. propriétaire : Jules, rôle R2
// Données : GET /api/taches (contracts/api.md). Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var liste = document.getElementById('taches');
  var resume = document.getElementById('resume');
  var taches = [];

  function resumer() {
    var faites = taches.filter(function (t) { return t.faite; }).length;
    var s = faites > 1 ? 's' : '';
    resume.textContent = faites + ' tâche' + s + ' sur ' + taches.length + ' faite' + s + '.';
  }

  function ligne(t) {
    var etat = t.faite ? 'Faite' : 'À faire';
    return '<li class="' + (t.faite ? 'fait' : '') + '" data-id="' + N2I.esc(t.id) + '">' +
      '<button type="button" class="case-zone" role="checkbox" aria-checked="' + !!t.faite + '" aria-label="' + N2I.esc(t.titre) + '">' +
        '<span class="case" aria-hidden="true">' + (t.faite ? '✓' : '') + '</span>' +
      '</button>' +
      '<span class="tache-texte">' +
        '<span class="tache-titre">' + N2I.esc(t.titre) + '</span>' +
        '<span class="tache-etat">' + (t.faite ? '✓ ' : '○ ') + etat + '</span>' +
      '</span>' +
      '<span class="pastille"><span class="visuellement-cache">Heure : </span>' + N2I.esc(t.moment) + '</span>' +
    '</li>';
  }

  function dessiner() {
    liste.innerHTML = taches.map(ligne).join('');
    resumer();
  }

  N2I.api('/api/taches').then(function (data) {
    taches = ((data && data.taches) || []).slice().sort(function (a, b) {
      return String(a.moment).localeCompare(String(b.moment));
    });
    if (!taches.length) { resume.textContent = 'Aucune tâche aujourd’hui. Reposez-vous.'; return; }
    dessiner();
  }).catch(function (e) {
    resume.textContent = 'Tâches indisponibles.';
    liste.outerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span>' +
      '<p><strong>Erreur :</strong> ' + N2I.esc(e.message) + '</p></div>';
  });
})();
