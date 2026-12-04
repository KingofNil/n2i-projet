// Écran « Tout va bien ? ». propriétaire : Sasha, tâche R4-01 / R4-04
// Données : voir contracts/api.md. Exemple :
//   N2I.api('/api/meteo').then(function (meteo) { ... }).catch(function (e) { ... e.message ... });
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var NB_DERNIERS = 5;

  var LIBELLES = {
    reflexe: 'Réflexe',
    memoire: 'Mémoire',
    logique: 'Logique'
  };

  var ICONES = {
    reflexe: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    memoire: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    logique: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5"/><path d="M12 17h.01"/>'
  };

  var menu = document.getElementById('menu-tests');
  var sections = document.querySelectorAll('[data-section-test]');
  var boutonsTest = document.querySelectorAll('.carte-bouton[data-test]');
  var boutonsRetour = document.querySelectorAll('[data-retour]');
  var envoiAlerteEl = document.getElementById('envoi-alerte');
  var envoiAlerteMsgEl = document.getElementById('envoi-alerte-msg');
  var histoListeEl = document.getElementById('historique-liste');
  var histoVideEl = document.getElementById('historique-vide');
  var histoAlerteEl = document.getElementById('historique-alerte');
  var histoAlerteMsgEl = document.getElementById('historique-alerte-msg');
  var bilanEl = document.getElementById('section-bilan');
  var bilanChiffreEl = document.getElementById('bilan-chiffre');
  var bilanFatigueEl = document.getElementById('bilan-fatigue');
  var bilanOkEl = document.getElementById('bilan-ok');
  var bilanPrevenirEl = document.getElementById('bilan-prevenir');
  var bilanQgOkEl = document.getElementById('bilan-qg-ok');
  var bilanQgErreurEl = document.getElementById('bilan-qg-erreur');
  var bilanQgErreurMsgEl = document.getElementById('bilan-qg-erreur-msg');
  var dernierBouton = null;
  var seuilVigilance = 60;
  var moyenneCourante = null;
  var bilanCle = '';

  if (!menu) return;

  // Score moyen des 3 tests, arrondi ; null tant qu'un test manque.
  function calculerMoyenne() {
    var v = window.vigilance || {};
    var types = ['reflexe', 'memoire', 'logique'];
    var total = 0;
    for (var i = 0; i < types.length; i++) {
      var r = v[types[i]];
      if (!r || typeof r.score !== 'number' || isNaN(r.score)) return null;
      total += r.score;
    }
    return Math.round(total / types.length);
  }

  function majBilan() {
    if (!bilanEl) return;
    var moyenne = calculerMoyenne();
    if (moyenne === null) {
      bilanCle = '';
      bilanEl.hidden = true;
      return;
    }
    var cle = moyenne + '/' + seuilVigilance;
    if (cle === bilanCle) return; // rien n'a changé : on garde l'état du bouton QG
    bilanCle = cle;
    moyenneCourante = moyenne;
    var fatigue = moyenne < seuilVigilance;
    bilanChiffreEl.textContent = String(moyenne);
    bilanFatigueEl.hidden = !fatigue;
    bilanOkEl.hidden = fatigue;
    bilanPrevenirEl.hidden = !fatigue;
    bilanPrevenirEl.disabled = false;
    bilanPrevenirEl.textContent = 'Prévenir le QG';
    bilanQgOkEl.hidden = true;
    bilanQgErreurEl.hidden = true;
    bilanEl.hidden = false;
  }

  function prevenirQg() {
    if (moyenneCourante === null || bilanPrevenirEl.disabled) return;
    bilanPrevenirEl.disabled = true;
    bilanPrevenirEl.textContent = 'Envoi en cours…';
    bilanQgErreurEl.hidden = true;

    N2I.api('/api/centre/alerte', {
      body: {
        type: 'vigilance',
        message: 'Vigilance basse : score moyen ' + moyenneCourante + '/100.'
      }
    }).then(function () {
      bilanPrevenirEl.hidden = true;
      bilanQgOkEl.hidden = false;
    }).catch(function (err) {
      bilanPrevenirEl.disabled = false;
      bilanPrevenirEl.textContent = 'Prévenir le QG';
      bilanQgErreurMsgEl.textContent = (err && err.message ? err.message + ' ' : '') + 'QG non prévenu. Réessayez.';
      bilanQgErreurEl.hidden = false;
    });
  }

  if (bilanPrevenirEl) bilanPrevenirEl.addEventListener('click', prevenirQg);

  function formaterHeure(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function afficherHistorique(resultats) {
    if (!histoListeEl) return;
    if (histoAlerteEl) histoAlerteEl.hidden = true;

    var liste = Array.isArray(resultats) ? resultats.slice(-NB_DERNIERS).reverse() : [];
    if (liste.length === 0) {
      histoListeEl.innerHTML = '';
      if (histoVideEl) histoVideEl.hidden = false;
      return;
    }

    if (histoVideEl) histoVideEl.hidden = true;
    histoListeEl.innerHTML = liste.map(function (r) {
      var nom = LIBELLES[r.type] || r.type || 'Test';
      var icone = ICONES[r.type] || ICONES.logique;
      var heure = formaterHeure(r.date);
      var score = Math.round(Number(r.score) || 0);
      return '<li class="historique-ligne">' +
        '<span class="historique-info">' +
          '<svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
          '<strong>' + N2I.esc(nom) + '</strong>' +
        '</span>' +
        '<span class="historique-meta">' +
          '<span class="aide">' + N2I.esc(heure) + '</span>' +
          '<span class="pastille">' + N2I.esc(score + ' / 100') + '</span>' +
        '</span>' +
      '</li>';
    }).join('');
  }

  function chargerResultats() {
    if (!histoListeEl) return;
    N2I.api('/api/tests').then(function (data) {
      if (data && typeof data.seuil_vigilance === 'number') {
        seuilVigilance = data.seuil_vigilance;
        majBilan();
      }
      afficherHistorique(data && data.resultats);
    }).catch(function (err) {
      if (histoVideEl) histoVideEl.hidden = true;
      histoListeEl.innerHTML = '';
      if (histoAlerteEl && histoAlerteMsgEl) {
        histoAlerteMsgEl.textContent = err && err.message ? err.message : 'Chargement impossible.';
        histoAlerteEl.hidden = false;
      }
    });
  }

  function envoyerResultat(type, resultat) {
    if (!resultat || typeof resultat.score !== 'number') return;
    if (envoiAlerteEl) envoiAlerteEl.hidden = true;

    N2I.api('/api/tests', {
      body: {
        type: type,
        score: resultat.score,
        detail: resultat.detail || {}
      }
    }).then(function () {
      chargerResultats();
    }).catch(function (err) {
      if (envoiAlerteEl && envoiAlerteMsgEl) {
        envoiAlerteMsgEl.textContent = 'Résultat non enregistré. ' + (err && err.message ? err.message + ' ' : '') + 'Refaites le test.';
        envoiAlerteEl.hidden = false;
      }
    });
  }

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
    if (envoiAlerteEl) envoiAlerteEl.hidden = true;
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

  document.addEventListener('vigilance:resultat', function (e) {
    if (!e.detail || !e.detail.type) return;
    envoyerResultat(e.detail.type, e.detail.resultat);
    majBilan();
  });

  chargerResultats();
})();
