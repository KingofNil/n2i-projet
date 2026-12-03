// Test de logique (3 questions tirées de /api/tests). propriétaire : Sasha, tâche R4-03
// Stocke le résultat dans window.vigilance.logique = { score, detail: { bonnes, total: 3 } }.
'use strict';

(function () {
  var NB_QUESTIONS = 3;

  var section = document.getElementById('section-logique');
  var progressionEl = document.getElementById('logique-progression');
  var alerteEl = document.getElementById('logique-alerte');
  var alerteMsgEl = document.getElementById('logique-alerte-msg');
  var reessayerBtn = document.getElementById('logique-reessayer');
  var carteQuestionEl = document.getElementById('logique-carte-question');
  var questionEl = document.getElementById('logique-question');
  var choixEl = document.getElementById('logique-choix');
  var feedbackEl = document.getElementById('logique-feedback');
  var feedbackMsgEl = document.getElementById('logique-feedback-msg');
  var suivantBtn = document.getElementById('logique-suivant');
  var resultatEl = document.getElementById('logique-resultat');
  var resultatMsgEl = document.getElementById('logique-resultat-msg');
  var refaireBtn = document.getElementById('logique-refaire');

  if (!section || !choixEl || !suivantBtn) return;

  window.vigilance = window.vigilance || {};

  var sessionId = 0;
  var questions = [];
  var indexCourant = 0;
  var bonnes = 0;
  var repondu = false;

  function melanger(liste) {
    var copie = liste.slice();
    for (var i = copie.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copie[i];
      copie[i] = copie[j];
      copie[j] = tmp;
    }
    return copie;
  }

  function afficherErreur(message) {
    carteQuestionEl.hidden = true;
    choixEl.innerHTML = '';
    feedbackEl.hidden = true;
    suivantBtn.hidden = true;
    resultatEl.hidden = true;
    refaireBtn.hidden = true;
    progressionEl.textContent = 'Chargement impossible.';
    alerteMsgEl.textContent = message || 'Erreur réseau. Réessayez.';
    alerteEl.hidden = false;
    reessayerBtn.hidden = false;
  }

  function afficherQuestion() {
    var q = questions[indexCourant];
    repondu = false;

    alerteEl.hidden = true;
    reessayerBtn.hidden = true;
    feedbackEl.hidden = true;
    suivantBtn.hidden = true;
    resultatEl.hidden = true;
    refaireBtn.hidden = true;

    progressionEl.textContent = 'Question ' + (indexCourant + 1) + ' sur ' + questions.length + '.';
    questionEl.textContent = q.question;
    carteQuestionEl.hidden = false;

    var listeChoix = Array.isArray(q.choix) ? q.choix : [];
    choixEl.innerHTML = listeChoix.map(function (texte, idx) {
      return '<button type="button" class="bouton-2 logique-option" data-index="' + idx + '">' +
        N2I.esc(texte) +
        '</button>';
    }).join('');
  }

  function choisirReponse(idx, bouton) {
    if (repondu) return;
    repondu = true;

    var q = questions[indexCourant];
    var estJuste = idx === Number(q.reponse);
    if (estJuste) bonnes += 1;

    var options = choixEl.querySelectorAll('.logique-option');
    options.forEach(function (btn) {
      btn.disabled = true;
      if (btn === bouton) {
        btn.classList.add('choisie');
        btn.setAttribute('aria-pressed', 'true');
      }
    });

    feedbackEl.className = estJuste ? 'carte feedback-juste' : 'alerte';
    feedbackMsgEl.textContent = estJuste ? '✓ Juste' : '✗ Faux';
    feedbackEl.hidden = false;
    suivantBtn.hidden = false;
    suivantBtn.focus();
  }

  function terminerTest() {
    var total = questions.length;
    var score = Math.round((bonnes * 100) / total);

    carteQuestionEl.hidden = true;
    choixEl.innerHTML = '';
    feedbackEl.hidden = true;
    suivantBtn.hidden = true;

    window.vigilance.logique = {
      score: score,
      detail: { bonnes: bonnes, total: total }
    };

    progressionEl.textContent = '3 questions terminées.';
    resultatMsgEl.textContent = 'Logique : ' + bonnes + ' sur ' + total + '. Score ' + score + ' sur 100.';
    resultatEl.hidden = false;
    refaireBtn.hidden = false;

    document.dispatchEvent(new CustomEvent('vigilance:resultat', {
      detail: { type: 'logique', resultat: window.vigilance.logique }
    }));
  }

  function demarrerTest() {
    sessionId += 1;
    var idAppel = sessionId;

    questions = [];
    indexCourant = 0;
    bonnes = 0;
    repondu = false;

    alerteEl.hidden = true;
    reessayerBtn.hidden = true;
    carteQuestionEl.hidden = true;
    choixEl.innerHTML = '';
    feedbackEl.hidden = true;
    suivantBtn.hidden = true;
    resultatEl.hidden = true;
    refaireBtn.hidden = true;
    progressionEl.textContent = 'Chargement des questions…';

    N2I.api('/api/tests').then(function (data) {
      if (idAppel !== sessionId) return;
      var toutes = data && Array.isArray(data.questions_logique) ? data.questions_logique : [];
      if (toutes.length === 0) {
        afficherErreur('Aucune question disponible.');
        return;
      }
      questions = melanger(toutes).slice(0, NB_QUESTIONS);
      afficherQuestion();
    }).catch(function (err) {
      if (idAppel !== sessionId) return;
      afficherErreur(err && err.message ? err.message : 'Erreur réseau. Réessayez.');
    });
  }

  choixEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.logique-option');
    if (!btn || btn.disabled) return;
    choisirReponse(Number(btn.getAttribute('data-index')), btn);
  });

  suivantBtn.addEventListener('click', function () {
    if (!repondu) return;
    indexCourant += 1;
    if (indexCourant >= questions.length) {
      terminerTest();
    } else {
      afficherQuestion();
    }
  });

  reessayerBtn.addEventListener('click', demarrerTest);
  refaireBtn.addEventListener('click', demarrerTest);

  document.addEventListener('vigilance:ouvrir', function (e) {
    if (e.detail && e.detail.test === 'logique') {
      demarrerTest();
    } else {
      sessionId += 1;
    }
  });

  document.addEventListener('vigilance:fermer', function () {
    sessionId += 1;
  });
})();
