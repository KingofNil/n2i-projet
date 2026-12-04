// Check du matin, en haut de « Mon sac ». propriétaire : Timothé, rôle R1 (tâche R1-11).
// 3 cases + eau restante + nourriture restante. « Valider le check » reste inactif
// tant que tout n'est pas rempli ; un texte dit ce qui manque.
// Aucun appel réseau ici. Fichier séparé : sac.js (R2) n'est pas modifié.
'use strict';

(function () {
  var carte = document.getElementById('check');
  if (!carte) return;
  var cases = carte.querySelectorAll('[role="checkbox"]');
  var eau = document.getElementById('eau');
  var nourriture = document.getElementById('nourriture');
  var manque = document.getElementById('check-manque');
  var valider = document.getElementById('valider-check');

  function cocher(btn, oui) {
    btn.setAttribute('aria-checked', String(oui));
    btn.querySelector('.case').textContent = oui ? '✓' : '';
    btn.closest('li').classList.toggle('fait', oui);
  }

  // Un champ est bon s'il est rempli et respecte min, max et pas.
  function champOk(input) { return input.value.trim() !== '' && input.checkValidity(); }

  function verifier() {
    var cochees = 0;
    for (var i = 0; i < cases.length; i++) if (cases[i].getAttribute('aria-checked') === 'true') cochees++;
    var reste = cases.length - cochees;
    var m = [];
    if (reste === cases.length) m.push('Cochez les 3 cases.');
    else if (reste === 1) m.push('Cochez la dernière case.');
    else if (reste > 1) m.push('Cochez encore ' + reste + ' cases.');
    if (eau.value.trim() === '') m.push('Indiquez l\'eau restante.');
    else if (!eau.checkValidity()) m.push('Eau : de 0 à 200 L, par 0,5.');
    if (nourriture.value.trim() === '') m.push('Indiquez la nourriture restante.');
    else if (!nourriture.checkValidity()) m.push('Nourriture : nombre entier de 0 à 200.');
    manque.textContent = m.length ? '⚠ ' + m.join(' ') : '';
    valider.disabled = m.length > 0;
    return m.length === 0;
  }

  carte.addEventListener('click', function (e) {
    var btn = e.target.closest('[role="checkbox"]');
    if (!btn) return;
    cocher(btn, btn.getAttribute('aria-checked') !== 'true');
    verifier();
  });
  eau.addEventListener('input', verifier);
  nourriture.addEventListener('input', verifier);

  verifier();
})();
