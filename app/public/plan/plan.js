// Écran « Votre plan » (v2). propriétaire : Arthur C. (R3), tâche R3-08
// Données : voir contracts/api.md (section Plan). Toujours N2I.esc() avant innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CLE_PLAN = 'n2i.plan';

  var TYPES_TRAJET = {
    aller_simple: 'Aller simple',
    boucle: 'Boucle',
    aller_retour: 'Aller-retour'
  };

  var JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  var MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  var ICONES = {
    distance: '<path d="M4 19l16-14"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/>',
    montee: '<path d="M3 18l7-8 4 4 7-9"/><path d="M16 5h5v5"/>',
    marche: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    estime: '<path d="M3 12h3M10 12h4M18 12h3"/><circle cx="12" cy="12" r="9"/>'
  };

  function fr(valeur, decimales) {
    var n = Number(valeur);
    if (!isFinite(n)) return '0';
    var d = typeof decimales === 'number' ? decimales : 1;
    var f = Math.pow(10, d);
    var arrondi = Math.round(n * f) / f;
    return String(arrondi).replace('.', ',');
  }

  function dateCourte(iso) {
    if (!iso) return '';
    var morceaux = String(iso).split('-');
    if (morceaux.length === 3) {
      var d = new Date(Number(morceaux[0]), Number(morceaux[1]) - 1, Number(morceaux[2]), 12, 0, 0);
      if (!isNaN(d.getTime())) {
        return JOURS_COURTS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS_COURTS[d.getMonth()];
      }
    }
    return String(iso);
  }

  function phraseFenetres(fenetres) {
    var liste = Array.isArray(fenetres) ? fenetres.filter(function (f) { return f && f.debut && f.fin; }) : [];
    if (!liste.length) return '';
    var segments = liste.map(function (f) {
      return 'de ' + N2I.esc(f.debut) + ' à ' + N2I.esc(f.fin);
    });
    if (segments.length === 1) return 'Marchez ' + segments[0] + '.';
    var debut = segments.slice(0, -1).join(', ');
    return 'Marchez ' + debut + ', puis ' + segments[segments.length - 1] + '.';
  }

  function pastilleSvg(icone, texte, classeSupp) {
    return '<span class="pastille' + (classeSupp ? ' ' + classeSupp : '') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
      '<span>' + texte + '</span></span>';
  }

  function carteJour(j, index) {
    var num = j && j.jour != null ? j.jour : (index + 1);
    var dateTxt = dateCourte(j && j.date);
    var titre = 'Jour ' + N2I.esc(num) + (dateTxt ? ' · ' + N2I.esc(dateTxt) : '');

    var depNom = j && j.depart && j.depart.nom ? j.depart.nom : '';
    var arrNom = j && j.arrivee && j.arrivee.nom ? j.arrivee.nom : '';
    var etapeHtml = (depNom && arrNom)
      ? '<p class="etape-jour">' + N2I.esc(depNom) + ' → ' + N2I.esc(arrNom) + '</p>'
      : '';

    var mesures = '<div class="mesures-jour">' +
      '<span class="pastille">' + N2I.esc(fr(j && j.km, 1)) + ' km</span>' +
      '<span class="pastille">' + N2I.esc(fr(j && j.duree_h, 1)) + ' h</span>' +
      '<span class="pastille">Eau : ' + N2I.esc(fr(j && j.eau_l, 1)) + ' L</span>' +
      '</div>';

    var fen = phraseFenetres(j && j.fenetres);
    var fenHtml = fen ? '<p class="fenetres-jour">' + fen + '</p>' : '';
    var resHtml = (j && j.resume) ? '<p>' + N2I.esc(j.resume) + '</p>' : '';

    return '<article class="carte carte-jour">' +
      '<h3>' + titre + '</h3>' +
      etapeHtml +
      mesures +
      fenHtml +
      resHtml +
      '</article>';
  }

  function afficherPlan(plan) {
    plan = plan || {};
    var dep = (plan.depart && plan.depart.nom) ? plan.depart.nom : 'Départ';
    var arr = (plan.arrivee && plan.arrivee.nom) ? plan.arrivee.nom : 'Arrivée';
    $('trajet-noms').textContent = dep + ' → ' + arr;
    $('trajet-type').textContent = TYPES_TRAJET[plan.type] || 'Aller simple';

    var jours = Array.isArray(plan.jours) ? plan.jours : [];
    var nbJours = plan.nb_jours != null ? Number(plan.nb_jours) : jours.length;
    if (!isFinite(nbJours)) nbJours = 0;

    $('nb-jours').textContent = String(nbJours);
    $('mot-jours').textContent = nbJours === 1 ? 'jour' : 'jours';

    var pastilles = [
      pastilleSvg(ICONES.distance, N2I.esc(fr(plan.distance_km, 1)) + ' km'),
      pastilleSvg(ICONES.montee, 'Montée ' + N2I.esc(fr(plan.denivele_plus_m, 0)) + ' m'),
      pastilleSvg(ICONES.marche, 'Marche ' + N2I.esc(fr(plan.duree_marche_h, 1)) + ' h')
    ];
    if (plan.source === 'ligne_droite' || plan.source === 'mock') {
      pastilles.push(pastilleSvg(ICONES.estime, 'Tracé estimé', 'pastille-estime'));
    }
    $('pastilles-plan').innerHTML = pastilles.join('');

    var noteMeteo = $('note-meteo');
    if (plan.meteo === 'habituelle') {
      noteMeteo.textContent = 'Météo : conditions habituelles de la saison.';
      noteMeteo.hidden = false;
    } else {
      noteMeteo.textContent = '';
      noteMeteo.hidden = true;
    }

    if (jours.length) {
      $('liste-jours').innerHTML = jours.map(carteJour).join('');
    } else {
      $('liste-jours').innerHTML = '<p class="carte">Aucun jour planifié pour le moment.</p>';
    }

    var attr = $('attribution-plan');
    if (plan.attribution) {
      attr.textContent = plan.attribution;
      attr.hidden = false;
    } else {
      attr.hidden = true;
    }
  }

  function lireCache() {
    try {
      var brut = localStorage.getItem(CLE_PLAN);
      return brut ? JSON.parse(brut) : null;
    } catch (e) { return null; }
  }

  function ecrireCache(data) {
    try { localStorage.setItem(CLE_PLAN, JSON.stringify(data)); } catch (e) { /* stockage plein ou refusé */ }
  }

  function afficherHorsLigne() {
    var b = $('bandeau-plan');
    b.innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Hors connexion.</strong> Dernier plan affiché.</span>';
    b.hidden = false;
  }

  function afficherErreur(e) {
    $('trajet-noms').textContent = 'Plan indisponible.';
    $('trajet-type').textContent = '';
    $('nb-jours').textContent = '—';
    $('liste-jours').innerHTML = '';
    var b = $('bandeau-plan');
    b.innerHTML = '<span aria-hidden="true">⚠</span><span>Plan indisponible. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.') + '</span>';
    b.hidden = false;
  }

  N2I.api('/api/plan').then(function (plan) {
    ecrireCache(plan);
    afficherPlan(plan);
  }).catch(function (e) {
    var copie = lireCache();
    if (copie) {
      afficherHorsLigne();
      afficherPlan(copie);
      return;
    }
    afficherErreur(e);
  });
})();
