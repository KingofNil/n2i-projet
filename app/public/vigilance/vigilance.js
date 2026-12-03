// Écran « Tout va bien ? ». propriétaire : Sasha, tâche R4-01
// Données : voir contracts/api.md. Exemple :
//   N2I.api('/api/meteo').then(function (meteo) { ... }).catch(function (e) { ... e.message ... });
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var menu = document.getElementById('menu-tests');
  var sections = document.querySelectorAll('[data-section-test]');
  var boutonsTest = document.querySelectorAll('.carte-bouton[data-test]');
  var boutonsRetour = document.querySelectorAll('[data-retour]');
  var dernierBouton = null;

  if (!menu) return;

  function afficherMenu() {
    sections.forEach(function (sec) {
      sec.hidden = true;
    });
    menu.hidden = false;
    document.dispatchEvent(new CustomEvent('vigilance:fermer'));
    if (dernierBouton) dernierBouton.focus();
  }

  function ouvrirTest(nom, bouton) {
    dernierBouton = bouton || null;
    menu.hidden = true;
    sections.forEach(function (sec) {
      var actif = sec.getAttribute('data-section-test') === nom;
      sec.hidden = !actif;
      if (actif) {
        var titre = sec.querySelector('h2');
        if (titre) titre.focus();
      }
    });
    document.dispatchEvent(new CustomEvent('vigilance:ouvrir', {
      detail: { test: nom }
    }));
  }

  boutonsTest.forEach(function (btn) {
    btn.addEventListener('click', function () {
      ouvrirTest(btn.getAttribute('data-test'), btn);
    });
  });

  boutonsRetour.forEach(function (btn) {
    btn.addEventListener('click', afficherMenu);
  });
})();
