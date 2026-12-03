// Écran « Inscription » : stepper en 5 étapes. propriétaire : Jules, rôle R2
// Étapes : 1 Vous joindre, 2 Qui êtes-vous ?, 3 Votre corps, 4 Mot de passe, 5 Biome.
// Les valeurs saisies restent dans l'objet profil (l'envoi à POST /api/profil viendra en R2-02).
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var TOTAL = 5;
  var profil = {};
  var etape = 1;

  var form = document.getElementById('stepper');
  var sections = form.querySelectorAll('.etape');
  var progression = document.getElementById('progression');
  var continuer = document.getElementById('continuer');
  var retour = document.getElementById('retour');

  // Garde dans profil les champs nommés de l'étape affichée.
  function memoriser() {
    var champs = sections[etape - 1].querySelectorAll('[name]');
    for (var i = 0; i < champs.length; i++) profil[champs[i].name] = champs[i].value.trim();
  }

  function afficher(n, focus) {
    etape = n;
    for (var i = 0; i < sections.length; i++) sections[i].hidden = (i !== n - 1);
    progression.textContent = 'Étape ' + n + ' sur ' + TOTAL;
    retour.hidden = (n === 1);
    continuer.textContent = n === TOTAL ? 'Terminer' : 'Continuer';
    continuer.disabled = (n === TOTAL); // l'envoi arrive en R2-02
    if (focus) sections[n - 1].querySelector('h2').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    memoriser();
    if (etape < TOTAL) afficher(etape + 1, true);
  });

  retour.addEventListener('click', function () {
    memoriser(); // Retour n'efface rien
    if (etape > 1) afficher(etape - 1, true);
  });

  afficher(1, false);
})();
