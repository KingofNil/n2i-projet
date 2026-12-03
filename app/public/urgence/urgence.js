// Écran « Urgence ». propriétaire : Arthur P., tâche R5-05
// Données : voir contracts/api.md (GET /api/urgences).
// Le 112 et les 5 situations sont dans le HTML : ils marchent même sans réseau.
'use strict';

(function () {
  var qg = document.getElementById('appel-qg');
  var message = document.getElementById('message');

  // Garde seulement les chiffres et le « + » : le numéro vient des données.
  function numero(tel) { return String(tel == null ? '' : tel).replace(/[^+\d]/g, ''); }

  function alerte(texte) {
    message.innerHTML = '<div class="alerte"><span aria-hidden="true">⚠</span><p><strong>Attention.</strong> ' +
      N2I.esc(texte) + '</p></div>';
  }

  N2I.api('/api/urgences').then(function (u) {
    var tel = numero(u && u.qg && u.qg.telephone);
    if (!tel) throw new Error('Numéro du QG absent.');
    qg.href = 'tel:' + tel;
    qg.removeAttribute('aria-disabled');
  }).catch(function (e) {
    alerte('Numéro du QG indisponible. Appelez le 112. ' + (e && e.message ? e.message : ''));
  });
})();
