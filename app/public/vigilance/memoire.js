// Test de mémoire (suites de 4 à 9 chiffres). propriétaire : Sasha, tâche R4-02
// Stocke le résultat dans window.vigilance.memoire = { score, detail: { longueur } }.
'use strict';

(function () {
  var LONGUEUR_MIN = 4;
  var LONGUEUR_MAX = 9;
  var DUREE_AFFICHAGE_MS = 3000;

  var section = document.getElementById('section-memoire');
  var progressionEl = document.getElementById('memoire-progression');
  var alerteEl = document.getElementById('memoire-alerte');
  var alerteMsgEl = document.getElementById('memoire-alerte-msg');
  var affichageEl = document.getElementById('memoire-affichage');
  var suiteEl = document.getElementById('memoire-suite');
  var formEl = document.getElementById('memoire-form');
  var champEl = document.getElementById('memoire-saisie');
  var correctionEl = document.getElementById('memoire-correction');
  var correctionMsgEl = document.getElementById('memoire-correction-msg');
  var resultatEl = document.getElementById('memoire-resultat');
  var resultatMsgEl = document.getElementById('memoire-resultat-msg');
  var refaireBtn = document.getElementById('memoire-refaire');

  if (!section || !formEl || !champEl) return;

  window.vigilance = window.vigilance || {};

  var etat = 'inactif'; // 'inactif' | 'affiche' | 'saisie' | 'fini'
  var longueurCourante = LONGUEUR_MIN;
  var longueurReussie = 0;
  var suiteCourante = '';
  var timerId = null;

  function arreterTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function genererSuite(longueur) {
    var s = '';
    for (var i = 0; i < longueur; i += 1) {
      s += String(Math.floor(Math.random() * 10));
    }
    return s;
  }

  function calculerScore(longueur) {
    var brut = Math.round(((longueur - 3) * 100) / 6);
    return Math.max(0, Math.min(100, brut));
  }

  function afficherAlerte(message) {
    if (!alerteEl || !alerteMsgEl) return;
    if (!message) {
      alerteEl.hidden = true;
      alerteMsgEl.textContent = '';
      return;
    }
    alerteMsgEl.textContent = message;
    alerteEl.hidden = false;
  }

  function afficherEtape() {
    arreterTimer();
    etat = 'affiche';
    suiteCourante = genererSuite(longueurCourante);

    afficherAlerte('');
    correctionEl.hidden = true;
    resultatEl.hidden = true;
    refaireBtn.hidden = true;
    formEl.hidden = true;
    champEl.value = '';

    progressionEl.textContent = 'Suite à ' + longueurCourante + ' chiffres. Mémorisez-la.';
    suiteEl.textContent = suiteCourante;
    affichageEl.hidden = false;

    timerId = setTimeout(function () {
      timerId = null;
      if (etat !== 'affiche') return;
      etat = 'saisie';
      suiteEl.textContent = '';
      affichageEl.hidden = true;
      progressionEl.textContent = 'Retapez les ' + longueurCourante + ' chiffres.';
      formEl.hidden = false;
      champEl.focus();
    }, DUREE_AFFICHAGE_MS);
  }

  function terminerTest(estFaux) {
    arreterTimer();
    etat = 'fini';
    affichageEl.hidden = true;
    suiteEl.textContent = '';
    formEl.hidden = true;
    afficherAlerte('');

    var score = calculerScore(longueurReussie);
    window.vigilance.memoire = {
      score: score,
      detail: { longueur: longueurReussie }
    };

    if (estFaux) {
      progressionEl.textContent = 'Mauvaise suite.';
      correctionMsgEl.textContent = 'Bonne suite : ' + suiteCourante + '.';
      correctionEl.hidden = false;
    } else {
      progressionEl.textContent = 'Bravo, maximum atteint.';
      correctionEl.hidden = true;
    }

    var unite = longueurReussie <= 1 ? 'chiffre' : 'chiffres';
    resultatMsgEl.textContent = 'Mémoire : ' + longueurReussie + ' ' + unite + '. Score ' + score + ' sur 100.';
    resultatEl.hidden = false;
    refaireBtn.hidden = false;

    document.dispatchEvent(new CustomEvent('vigilance:resultat', {
      detail: { type: 'memoire', resultat: window.vigilance.memoire }
    }));
  }

  function demarrerTest() {
    longueurCourante = LONGUEUR_MIN;
    longueurReussie = 0;
    afficherEtape();
  }

  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    if (etat !== 'saisie') return;

    var saisie = champEl.value.replace(/\s+/g, '');
    if (!saisie) {
      afficherAlerte('Saisissez les chiffres mémorisés.');
      champEl.focus();
      return;
    }

    if (saisie === suiteCourante) {
      longueurReussie = longueurCourante;
      if (longueurCourante >= LONGUEUR_MAX) {
        terminerTest(false);
      } else {
        longueurCourante += 1;
        afficherEtape();
      }
    } else {
      terminerTest(true);
    }
  });

  refaireBtn.addEventListener('click', demarrerTest);

  document.addEventListener('vigilance:ouvrir', function (e) {
    if (e.detail && e.detail.test === 'memoire') {
      demarrerTest();
    } else {
      arreterTimer();
      etat = 'inactif';
    }
  });

  document.addEventListener('vigilance:fermer', function () {
    arreterTimer();
    etat = 'inactif';
  });
})();
