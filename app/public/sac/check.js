// Check du matin, en haut de « Mon sac ». propriétaire : Timothé, rôle R1 (tâche R1-11).
// 3 cases + eau restante + nourriture restante. « Valider le check » reste inactif
// tant que tout n'est pas rempli ; un texte dit ce qui manque.
// À la validation : enregistré sur le téléphone (n2i.check, contracts/api.md), écart d'eau
// déclaré en perte (POST /api/stocks/pertes), signal « je vais bien » au QG (POST /api/centre/alerte).
// Sans réseau : le check reste enregistré, le QG est prévenu au prochain passage sur la page.
// Fichier séparé : sac.js (R2) n'est pas modifié.
'use strict';

(function () {
  var CLE = 'n2i.check';
  var carte = document.getElementById('check');
  if (!carte) return;
  var cases = carte.querySelectorAll('[role="checkbox"]');
  var eau = document.getElementById('eau');
  var nourriture = document.getElementById('nourriture');
  var manque = document.getElementById('check-manque');
  var valider = document.getElementById('valider-check');
  var form = document.getElementById('check-form');
  var fait = document.getElementById('check-fait');
  var texte = document.getElementById('check-texte');
  var reseau = document.getElementById('check-reseau');

  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function maintenant() { var d = new Date(); return deux(d.getHours()) + ':' + deux(d.getMinutes()); }
  function nombre(n) { return String(n).replace('.', ','); }

  function lire() { try { return JSON.parse(localStorage.getItem(CLE)); } catch (e) { return null; } }
  function ecrire(c) { try { localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) { /* stockage plein */ } }

  function cocher(btn, oui) {
    btn.setAttribute('aria-checked', String(oui));
    btn.querySelector('.case').textContent = oui ? '✓' : '';
    btn.closest('li').classList.toggle('fait', oui);
  }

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

  // Carte « check fait » (après validation, ou check déjà fait aujourd'hui).
  function montrerFait(c) {
    texte.textContent = c.qg_prevenu === false
      ? 'Check fait à ' + c.heure + '.'
      : 'Check fait à ' + c.heure + '. Le QG est prévenu.';
    reseau.hidden = c.qg_prevenu !== false;
    form.hidden = true;
    fait.hidden = false;
  }

  function montrerForm() {
    for (var i = 0; i < cases.length; i++) cocher(cases[i], false);
    eau.value = '';
    nourriture.value = '';
    fait.hidden = true;
    form.hidden = false;
    verifier();
    cases[0].focus();
  }

  // Écart d'eau (stock du serveur - eau saisie) déclaré en perte, puis signal au QG.
  function prevenirQG(c) {
    return N2I.api('/api/stocks').then(function (stocks) {
      var article = ((stocks && stocks.articles) || []).filter(function (a) { return a.id === 'eau'; })[0];
      var ecart = article ? Math.round((Number(article.quantite) - c.eau_l) * 10) / 10 : 0;
      if (ecart > 0) {
        return N2I.api('/api/stocks/pertes', { body: { article_id: 'eau', quantite: ecart, raison: 'Écart au check du matin' } });
      }
    }).then(function () {
      return N2I.api('/api/centre/alerte', { body: { type: 'manuelle',
        message: 'Check du matin fait. Tout va bien. Eau : ' + nombre(c.eau_l) + ' L. Nourriture : ' +
          c.nourriture_j + (c.nourriture_j > 1 ? ' jours.' : ' jour.') } });
    });
  }

  function envoyer(c) {
    return prevenirQG(c).then(function () {
      c.qg_prevenu = true;
    }, function () {
      c.qg_prevenu = false; // réessayé au prochain passage sur la page
    }).then(function () {
      var actuel = lire();
      if (actuel && actuel.date === c.date && actuel.heure === c.heure) ecrire(c);
      montrerFait(c);
    });
  }

  carte.addEventListener('click', function (e) {
    var btn = e.target.closest('[role="checkbox"]');
    if (!btn) return;
    cocher(btn, btn.getAttribute('aria-checked') !== 'true');
    verifier();
  });
  eau.addEventListener('input', verifier);
  nourriture.addEventListener('input', verifier);

  valider.addEventListener('click', function () {
    if (!verifier()) return;
    var c = { date: aujourdhui(), eau_l: Number(eau.value), nourriture_j: Number(nourriture.value), ok: true, heure: maintenant() };
    ecrire(c); // d'abord sur le téléphone : rien n'est perdu sans réseau
    valider.disabled = true;
    valider.textContent = 'Envoi au QG…';
    envoyer(c).then(function () {
      valider.textContent = 'Valider le check';
      document.getElementById('refaire-check').focus();
    });
  });

  document.getElementById('refaire-check').addEventListener('click', montrerForm);

  var deja = lire();
  if (deja && deja.date === aujourdhui() && deja.ok) {
    montrerFait(deja);
    if (deja.qg_prevenu === false) envoyer(deja); // le QG n'avait pas été prévenu : on réessaie
  } else {
    verifier();
  }
})();
