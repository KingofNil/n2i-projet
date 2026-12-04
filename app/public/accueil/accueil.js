// Écran « Accueil » (cockpit v2). propriétaire : Arthur C. (R3), tâches R3-01, R3-06, R3-09
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  function appelIci(chemin) {
    return typeof N2I.apiIci === 'function' ? N2I.apiIci(chemin) : N2I.api(chemin);
  }

  function lirePosition() {
    return typeof N2I.position === 'function'
      ? N2I.position()
      : Promise.resolve({ source: 'defaut' });
  }

  var ICONE_LIEU = '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
  var ICONE_EXEMPLE = '<circle cx="12" cy="12" r="9"/><path d="M12 8v.5M12 11v5"/>';

  function phraseFenetres(fenetres) {
    var liste = Array.isArray(fenetres) ? fenetres.filter(function (f) { return f && f.debut && f.fin; }) : [];
    if (!liste.length) return '';
    var segments = liste.map(function (f) {
      return 'de ' + f.debut + ' à ' + f.fin;
    });
    if (segments.length === 1) return 'Marchez ' + segments[0] + '.';
    return 'Marchez ' + segments.slice(0, -1).join(', ') + ', puis ' + segments[segments.length - 1] + '.';
  }

  function jourCourantPlan(plan, jourMission) {
    var jours = (plan && Array.isArray(plan.jours)) ? plan.jours : [];
    if (!jours.length) return null;
    for (var i = 0; i < jours.length; i++) {
      if (jours[i] && Number(jours[i].jour) === Number(jourMission)) return jours[i];
    }
    return jours[0];
  }

  // En-tête : jour de mission, pastilles démo/mock, ressenti en gros + réel à côté, et bulletin du matin.
  function afficherEntete(profil, meteo, plan, pos) {
    var m = (profil && profil.mission) || {};
    var jourNum = m.jour != null ? m.jour : 1;
    var duree = m.duree_jours != null ? m.duree_jours : ((plan && plan.nb_jours) || '—');
    $('jour').textContent = 'Jour ' + jourNum + ' sur ' + duree;

    // Pastilles d'état : position simulée et/ou données d'exemple.
    var badges = [];
    if (pos && pos.source === 'demo') {
      badges.push('<span class="pastille"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE_LIEU + '</svg>' +
        '<span>Position simulée : ' + N2I.esc(pos.nom || 'Démo') + '</span></span>');
    }
    if (meteo && meteo.source === 'mock') {
      badges.push('<span class="pastille"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE_EXEMPLE + '</svg>' +
        '<span>Données d\'exemple</span></span>');
    }
    var zoneBadges = $('pastilles-entete');
    if (badges.length) {
      zoneBadges.innerHTML = badges.join('');
      zoneBadges.hidden = false;
    } else {
      zoneBadges.innerHTML = '';
      zoneBadges.hidden = true;
    }

    var act = (meteo && meteo.actuel) || {};
    var ressenti = act.ressenti_c != null ? act.ressenti_c : act.temperature_c;
    $('chiffre').textContent = (ressenti != null ? ressenti : '—') + ' °C';
    $('mot-ressenti').textContent = 'ressenti';
    $('temp-reelle').textContent = act.temperature_c != null ? (act.temperature_c + ' °C réel') : '';

    // Bulletin du matin : phrase 1 (météo du jour), phrase 2 (fenêtres de marche du jour).
    var j0 = (meteo && Array.isArray(meteo.jours) && meteo.jours[0]) ? meteo.jours[0] : null;
    var maxC = (j0 && j0.max_c != null) ? j0.max_c : act.temperature_c;
    var uvMax = (j0 && j0.uv_max != null) ? j0.uv_max : act.uv;
    var phrase1 = maxC != null
      ? ('Aujourd\'hui : ' + maxC + ' °C au plus' + (uvMax != null ? ', UV ' + uvMax : '') + '.')
      : (act.resume || '');
    $('resume').textContent = phrase1;

    var jp = jourCourantPlan(plan, jourNum);
    var phrase2 = jp ? phraseFenetres(jp.fenetres) : '';
    var pFen = $('fenetres-matin');
    if (phrase2) {
      pFen.textContent = phrase2;
      pFen.hidden = false;
    } else {
      pFen.textContent = '';
      pFen.hidden = true;
    }

    var mention = $('mention-meteo');
    if (mention) mention.hidden = !(meteo && meteo.source === 'open-meteo');
  }

  function afficherErreur(e) {
    $('entete').classList.add('erreur');
    $('jour').textContent = 'Données indisponibles';
    $('chiffre').textContent = '⚠ Erreur';
    $('mot-ressenti').textContent = '';
    $('temp-reelle').textContent = '';
    $('resume').textContent = ((e && e.message) || 'Erreur inconnue.') + ' Réessayez.';
    $('fenetres-matin').hidden = true;
  }

  // Bouton « Appeler le QG » : lien tel: vers urgences.qg.telephone.
  function afficherQG(urgences) {
    var tel = String((urgences && urgences.qg && urgences.qg.telephone) || '').replace(/[^+\d]/g, '');
    if (!tel) throw new Error('Pas de numéro.');
    var b = $('appel-qg');
    b.setAttribute('href', 'tel:' + tel);
    b.removeAttribute('aria-disabled');
  }

  function afficherIndisponible() {
    var m = $('message');
    m.innerHTML = '⚠ Données indisponibles. Réessayez plus tard.';
    m.hidden = false;
  }

  // Chargement en parallèle de l'en-tête et du bulletin du matin.
  Promise.all([
    N2I.api('/api/profil').catch(function () { return {}; }),
    appelIci('/api/meteo'),
    N2I.api('/api/plan').catch(function () { return null; }),
    lirePosition()
  ]).then(function (r) {
    afficherEntete(r[0], r[1], r[2], r[3]);
  }).catch(afficherErreur);

  // Le numéro du QG est indépendant : une panne météo ne le bloque pas.
  N2I.api('/api/urgences').then(afficherQG).catch(afficherIndisponible);

  // Alerte la plus grave et vibration uniquement après un geste de l'utilisateur (premier pointerdown).
  var CLE_ALERTES_VUES = 'n2i.alertes_vues';
  var DELAI_ALERTES_MS = 60000;
  var MAX_ALERTES_VUES = 200;
  var timerAlertes = null;
  var gesteUtilisateur = false;

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('pointerdown', function activerVibration() {
      gesteUtilisateur = true;
      if (typeof document.removeEventListener === 'function') {
        document.removeEventListener('pointerdown', activerVibration);
      }
    });
  }

  var NIVEAUX = {
    danger: { rang: 3, mot: 'Danger', icone: '⚠' },
    attention: { rang: 2, mot: 'Attention', icone: '!' },
    info: { rang: 1, mot: 'Info', icone: 'ℹ' }
  };
  var INDISPO = '<p>⚠ Données indisponibles. Réessayez plus tard.</p>';

  function lireAlertesVues() {
    try {
      var v = JSON.parse(localStorage.getItem(CLE_ALERTES_VUES));
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function ecrireAlertesVues(ids) {
    try {
      localStorage.setItem(CLE_ALERTES_VUES, JSON.stringify(ids.slice(-MAX_ALERTES_VUES)));
    } catch (e) { /* stockage indisponible */ }
  }

  function vibrerAlerteGrave() {
    if (!gesteUtilisateur) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([200, 100, 200]); } catch (e) { /* vibration non autorisée */ }
    }
  }

  function afficherAlerte(data) {
    var liste = (data && data.alertes) || [];
    var vues = lireAlertesVues();
    var modifie = false;
    var nouvelleDanger = null;

    liste.forEach(function (a) {
      if (!a || !a.id) return;
      if (vues.indexOf(a.id) < 0) {
        if (a.niveau === 'danger') nouvelleDanger = a;
        vues.push(a.id);
        modifie = true;
      }
    });

    if (modifie) ecrireAlertesVues(vues);
    if (nouvelleDanger) vibrerAlerteGrave();

    var pire = null;
    if (nouvelleDanger) {
      pire = { rang: 3, alerte: nouvelleDanger };
    } else {
      liste.forEach(function (a) {
        var r = (NIVEAUX[a.niveau] || { rang: 0 }).rang;
        if (!pire || r >= pire.rang) pire = { rang: r, alerte: a };
      });
    }

    var zone = $('alerte');
    if (!pire) { zone.innerHTML = '<p class="carte">✔ Aucune alerte. Continuez prudemment.</p>'; return; }
    var a = pire.alerte, n = NIVEAUX[a.niveau] || { mot: 'Alerte', icone: '!' };
    zone.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">' + n.icone + '</span>' +
      '<div class="alerte-corps"><strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.consigne) + '</p></div></div>';
  }

  // Prochaine étape : première étape du parcours.
  function afficherEtape(data) {
    var e = ((data && data.etapes) || [])[0];
    if (!e) throw new Error('Pas d\'étape.');
    $('etape').innerHTML = '<h2 id="t-etape">Prochaine étape</h2>' +
      '<p class="grand">' + N2I.esc(e.nom) + '</p>' +
      '<p>Jour ' + N2I.esc(e.jour) + '. ' + N2I.esc(e.consigne) + '</p>';
  }

  // Eau : article « eau » des stocks.
  function afficherEau(data) {
    var a = ((data && data.articles) || []).filter(function (x) { return x.id === 'eau'; })[0];
    if (!a) throw new Error('Pas d\'eau.');
    $('eau').innerHTML = '<h2 id="t-eau">Eau</h2>' +
      '<p class="grand">' + N2I.esc(a.quantite) + ' ' + N2I.esc(a.unite) + '</p>' +
      '<p>En stock.</p>';
  }

  function enPanne(id, titre) {
    return function () { $(id).innerHTML = '<h2>' + titre + '</h2>' + INDISPO; };
  }

  function chargerAlertes() {
    return appelIci('/api/alertes').then(afficherAlerte).catch(function () {
      if (!$('alerte').innerHTML) {
        $('alerte').innerHTML = '<p class="alerte" role="alert">⚠ Alertes indisponibles. Réessayez plus tard.</p>';
      }
    });
  }

  function arreterSuiviAlertes() {
    if (timerAlertes !== null) {
      clearInterval(timerAlertes);
      timerAlertes = null;
    }
  }

  function demarrerSuiviAlertes() {
    if (document.visibilityState === 'hidden') return;
    if (timerAlertes === null) {
      timerAlertes = setInterval(function () {
        if (document.visibilityState === 'hidden') {
          arreterSuiviAlertes();
          return;
        }
        chargerAlertes();
      }, DELAI_ALERTES_MS);
    }
  }

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        arreterSuiviAlertes();
      } else {
        chargerAlertes();
        demarrerSuiviAlertes();
      }
    });
  }

  chargerAlertes();
  demarrerSuiviAlertes();
  N2I.api('/api/parcours').then(afficherEtape).catch(enPanne('etape', 'Prochaine étape'));
  N2I.api('/api/stocks').then(afficherEau).catch(enPanne('eau', 'Eau'));
})();
