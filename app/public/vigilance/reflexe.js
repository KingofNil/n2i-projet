// Test de réflexe (3 essais). propriétaire : Sasha, tâche R4-01
// Stocke le résultat dans window.vigilance.reflexe = { score, detail: { temps_ms } }.
'use strict';

(function () {
  var NB_ESSAIS = 3;
  var MIN_DELAI_MS = 1000;
  var MAX_DELAI_MS = 4000;

  var section = document.getElementById('section-reflexe');
  var progressionEl = document.getElementById('reflexe-progression');
  var alerteEl = document.getElementById('reflexe-alerte');
  var alerteMsgEl = document.getElementById('reflexe-alerte-msg');
  var zoneBtn = document.getElementById('reflexe-zone');
  var zoneIconeEl = document.getElementById('reflexe-zone-icone');
  var zoneTexteEl = document.getElementById('reflexe-zone-texte');
  var resultatEl = document.getElementById('reflexe-resultat');
  var resultatMsgEl = document.getElementById('reflexe-resultat-msg');
  var refaireBtn = document.getElementById('reflexe-refaire');

  if (!section || !zoneBtn) return;

  window.vigilance = window.vigilance || {};

  var ICONE_ATTENTE = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
  var ICONE_PRET = '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>';

  var etat = 'inactif'; // 'inactif' | 'attente' | 'pret' | 'fini'
  var essais = [];
  var debutSignal = 0;
  var timerId = null;

  function calculerScore(tempsMs) {
    if (tempsMs <= 250) return 100;
    if (tempsMs >= 1000) return 0;
    return Math.round(((1000 - tempsMs) / (1000 - 250)) * 100);
  }

  function arreterTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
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

  function majZone(estPret) {
    zoneBtn.classList.toggle('pret', estPret);
    zoneIconeEl.innerHTML = estPret ? ICONE_PRET : ICONE_ATTENTE;
    zoneTexteEl.textContent = estPret ? 'Touchez !' : 'Attendez…';
  }

  function majProgression(dernierMs) {
    var numero = Math.min(essais.length + 1, NB_ESSAIS);
    var texte = 'Essai ' + numero + ' sur ' + NB_ESSAIS + '.';
    if (typeof dernierMs === 'number') {
      texte += ' Dernier : ' + dernierMs + ' ms.';
    }
    progressionEl.textContent = texte;
  }

  function lancerEssai(dernierMs) {
    arreterTimer();
    etat = 'attente';
    zoneBtn.hidden = false;
    resultatEl.hidden = true;
    refaireBtn.hidden = true;
    majZone(false);
    majProgression(dernierMs);

    var delai = MIN_DELAI_MS + Math.random() * (MAX_DELAI_MS - MIN_DELAI_MS);
    timerId = setTimeout(function () {
      timerId = null;
      if (etat !== 'attente') return;
      etat = 'pret';
      afficherAlerte('');
      majZone(true);
      debutSignal = performance.now();
    }, delai);
  }

  function terminerTest() {
    arreterTimer();
    etat = 'fini';
    var somme = essais.reduce(function (acc, val) { return acc + val; }, 0);
    var moyenne = Math.round(somme / essais.length);
    var score = calculerScore(moyenne);

    window.vigilance.reflexe = {
      score: score,
      detail: { temps_ms: moyenne }
    };

    zoneBtn.hidden = true;
    afficherAlerte('');
    progressionEl.textContent = '3 essais terminés.';
    resultatMsgEl.textContent = 'Réflexe : ' + moyenne + ' ms. Score ' + score + ' sur 100.';
    resultatEl.hidden = false;
    refaireBtn.hidden = false;

    document.dispatchEvent(new CustomEvent('vigilance:resultat', {
      detail: { type: 'reflexe', resultat: window.vigilance.reflexe }
    }));
  }

  function demarrerTest() {
    essais = [];
    afficherAlerte('');
    lancerEssai();
  }

  zoneBtn.addEventListener('click', function () {
    if (etat === 'attente') {
      arreterTimer();
      afficherAlerte('Trop tôt. Attendez le signal.');
      lancerEssai();
      return;
    }

    if (etat === 'pret') {
      var temps = Math.max(1, Math.round(performance.now() - debutSignal));
      essais.push(temps);
      if (essais.length >= NB_ESSAIS) {
        terminerTest();
      } else {
        lancerEssai(temps);
      }
    }
  });

  refaireBtn.addEventListener('click', demarrerTest);

  document.addEventListener('vigilance:ouvrir', function (e) {
    if (e.detail && e.detail.test === 'reflexe') {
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
