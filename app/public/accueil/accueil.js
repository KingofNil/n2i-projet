// Écran « Accueil » (cockpit v2). propriétaire : Arthur C. (R3), tâches R3-01, R3-06, R3-09
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CLE_CHECK = 'n2i.check';
  var INDISPO = '<p>⚠ Données indisponibles. Réessayez plus tard.</p>';

  function fr(valeur, decimales) {
    var n = Number(valeur);
    if (!isFinite(n)) return '0';
    var d = typeof decimales === 'number' ? decimales : 1;
    var f = Math.pow(10, d);
    var arrondi = Math.round(n * f) / f;
    return String(arrondi).replace('.', ',');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function dateLocaleIso(dateObj) {
    var d = dateObj || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function versDateMidi(iso) {
    var m = String(iso || '').slice(0, 10).split('-');
    if (m.length !== 3) return null;
    var d = new Date(Number(m[0]), Number(m[1]) - 1, Number(m[2]), 12, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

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
  var ICONE_COCHE = '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>';

  function phraseFenetres(fenetres) {
    var liste = Array.isArray(fenetres) ? fenetres.filter(function (f) { return f && f.debut && f.fin; }) : [];
    if (!liste.length) return '';
    var segments = liste.map(function (f) {
      return 'de ' + f.debut + ' à ' + f.fin;
    });
    if (segments.length === 1) return 'Marchez ' + segments[0] + '.';
    return 'Marchez ' + segments.slice(0, -1).join(', ') + ', puis ' + segments[segments.length - 1] + '.';
  }

  // Calcule l'état d'avancement du plan par rapport à la date du jour.
  function calculerEtatPlan(plan, profil) {
    var jours = (plan && Array.isArray(plan.jours)) ? plan.jours : [];
    var nbJours = (plan && plan.nb_jours != null) ? Number(plan.nb_jours) : jours.length;
    var dep = plan && plan.date_depart ? versDateMidi(plan.date_depart) : null;

    if (dep && nbJours > 0) {
      var maintenant = new Date();
      var auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), 12, 0, 0);
      var ecart = Math.round((auj.getTime() - dep.getTime()) / 86400000);
      if (ecart < 0) {
        var dans = -ecart;
        return {
          libelle: 'Départ dans ' + dans + (dans === 1 ? ' jour' : ' jours'),
          jourActif: jours[0] || null
        };
      }
      if (ecart >= nbJours) {
        return {
          libelle: 'Trajet terminé',
          jourActif: jours[jours.length - 1] || null
        };
      }
      var num = ecart + 1;
      var jTrouve = null;
      for (var i = 0; i < jours.length; i++) {
        if (jours[i] && Number(jours[i].jour) === num) { jTrouve = jours[i]; break; }
      }
      return {
        libelle: 'Jour ' + num + ' sur ' + nbJours,
        jourActif: jTrouve || jours[ecart] || jours[0] || null
      };
    }

    var m = (profil && profil.mission) || {};
    return {
      libelle: 'Jour ' + (m.jour != null ? m.jour : 1) + ' sur ' + (m.duree_jours != null ? m.duree_jours : '—'),
      jourActif: jours[0] || null
    };
  }

  // Rappel ou confirmation du check du matin (localStorage n2i.check).
  function afficherCheckMatin() {
    var zone = $('check-matin');
    var check = null;
    try { check = JSON.parse(localStorage.getItem(CLE_CHECK)); } catch (e) { check = null; }

    var aujIso = dateLocaleIso();
    var dateCheck = (check && check.date) ? String(check.date).slice(0, 10) : '';

    if (check && dateCheck === aujIso) {
      var heure = check.heure ? (' à ' + N2I.esc(check.heure)) : '';
      zone.innerHTML = '<p class="carte check-fait">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE_COCHE + '</svg>' +
        '<span>Check fait' + heure + '.</span></p>';
      return;
    }

    zone.innerHTML = '<div class="bloc-check-afaire">' +
      '<div class="alerte" role="status"><span aria-hidden="true">!</span>' +
      '<div class="alerte-corps"><strong>Check du matin à faire.</strong>' +
      '<p>Vérifiez votre eau et votre sac avant de partir.</p></div></div>' +
      '<a class="bouton-2" href="/sac/">Faire le check du matin</a>' +
      '</div>';
  }

  // En-tête : jour du plan, pastilles démo/mock, ressenti + réel, et bulletin du matin.
  function afficherEntete(etatPlan, meteo, pos) {
    $('jour').textContent = etatPlan.libelle;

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

    var j0 = (meteo && Array.isArray(meteo.jours) && meteo.jours[0]) ? meteo.jours[0] : null;
    var maxC = (j0 && j0.max_c != null) ? j0.max_c : act.temperature_c;
    var uvMax = (j0 && j0.uv_max != null) ? j0.uv_max : act.uv;
    var phrase1 = maxC != null
      ? ('Aujourd\'hui : ' + maxC + ' °C au plus' + (uvMax != null ? ', UV ' + uvMax : '') + '.')
      : (act.resume || '');
    $('resume').textContent = phrase1;

    var jp = etatPlan.jourActif;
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
    var phrase = (e && e.message) || 'Erreur inconnue.';
    $('resume').textContent = /essayez/i.test(phrase) ? phrase : phrase + ' Réessayez.';
    $('fenetres-matin').hidden = true;
  }

  // Eau : stock restant comparé au besoin du jour du plan.
  function afficherEau(stocksData, plan, jourActif) {
    var sec = $('eau');
    var article = ((stocksData && stocksData.articles) || []).filter(function (x) { return x && x.id === 'eau'; })[0];
    if (!article) {
      sec.className = 'carte';
      sec.innerHTML = '<h2 id="t-eau">Eau</h2>' + INDISPO;
      return;
    }

    var reste = Number(article.quantite);
    var unite = article.unite || 'L';
    var besoin = (jourActif && jourActif.eau_l != null)
      ? Number(jourActif.eau_l)
      : (plan && plan.eau && plan.eau.par_jour_l != null ? Number(plan.eau.par_jour_l) : null);

    var phraseReste = 'Il vous reste ' + N2I.esc(fr(reste, 1)) + ' ' + N2I.esc(unite) + '.';
    var phraseBesoin = (besoin != null && isFinite(besoin))
      ? ('Besoin du jour : ' + N2I.esc(fr(besoin, 1)) + ' L.')
      : '';

    if (besoin != null && isFinite(besoin) && reste < besoin) {
      sec.className = 'alerte';
      sec.setAttribute('role', 'alert');
      sec.innerHTML = '<span aria-hidden="true">⚠</span>' +
        '<div class="alerte-corps"><strong id="t-eau">Danger : Eau insuffisante</strong>' +
        '<p>' + phraseReste + (phraseBesoin ? ' ' + phraseBesoin : '') + '</p></div>';
      return;
    }

    sec.className = 'carte';
    sec.removeAttribute('role');
    sec.innerHTML = '<h2 id="t-eau">Eau</h2>' +
      '<p class="grand">' + phraseReste + '</p>' +
      (phraseBesoin ? '<p>' + phraseBesoin + '</p>' : '<p>En stock.</p>');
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

  afficherCheckMatin();

  var promesseProfil = N2I.api('/api/profil').catch(function () { return {}; });
  var promessePlan = N2I.api('/api/plan').catch(function () { return null; });

  Promise.all([
    promesseProfil,
    appelIci('/api/meteo'),
    promessePlan,
    lirePosition()
  ]).then(function (r) {
    var etatPlan = calculerEtatPlan(r[2], r[0]);
    afficherEntete(etatPlan, r[1], r[3]);
  }).catch(afficherErreur);

  Promise.all([
    N2I.api('/api/stocks'),
    promessePlan,
    promesseProfil
  ]).then(function (r) {
    var etatPlan = calculerEtatPlan(r[1], r[2]);
    afficherEau(r[0], r[1], etatPlan.jourActif);
  }).catch(function () {
    $('eau').className = 'carte';
    $('eau').innerHTML = '<h2 id="t-eau">Eau</h2>' + INDISPO;
  });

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
        if (!pire || r > pire.rang) pire = { rang: r, alerte: a }; // à niveau égal : la plus proche dans le temps
      });
    }

    var zone = $('alerte');
    if (!pire) { zone.innerHTML = '<p class="carte">✔ Aucune alerte. Continuez prudemment.</p>'; return; }
    var a = pire.alerte, n = NIVEAUX[a.niveau] || { mot: 'Alerte', icone: '!' };
    zone.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">' + n.icone + '</span>' +
      '<div class="alerte-corps"><strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.consigne) + '</p></div></div>';
  }

  // Prochaine étape : la première étape du jour en cours (ou des jours suivants), sinon la dernière.
  function afficherEtape(data, jourCourant) {
    var liste = (data && data.etapes) || [];
    var e = liste.filter(function (x) { return x && (jourCourant == null || Number(x.jour) >= Number(jourCourant)); })[0] || liste[liste.length - 1];
    if (!e) throw new Error('Pas d\'étape.');
    $('etape').innerHTML = '<h2 id="t-etape">Prochaine étape</h2>' +
      '<p class="grand">' + N2I.esc(e.nom) + '</p>' +
      '<p>Jour ' + N2I.esc(e.jour) + '. ' + N2I.esc(e.consigne) + '</p>';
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
  Promise.all([N2I.api('/api/parcours'), promessePlan, promesseProfil]).then(function (r) {
    var jourActif = calculerEtatPlan(r[1], r[2]).jourActif;
    afficherEtape(r[0], jourActif && jourActif.jour);
  }).catch(enPanne('etape', 'Prochaine étape'));
})();
