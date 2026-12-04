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
    estime: '<path d="M3 12h3M10 12h4M18 12h3"/><circle cx="12" cy="12" r="9"/>',
    goutte: '<path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5z"/>',
    obligatoire: '<path d="M12 3l8 4v5c0 5-3.4 8.4-8 9.8C7.4 20.4 4 17 4 12V7z"/><path d="M9 12l2 2 4-4"/>'
  };

  var ICONES_DANGER = {
    chaleur: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    orage: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    sans_eau: '<path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5z"/><path d="M4 4l16 16"/>',
    pente: '<path d="M3 20l7-12 5 8 3-5 3 9z"/>',
    vent: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>',
    froid: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1L19.1 4.9"/>',
    autre: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'
  };

  var NIVEAUX_DANGER = {
    danger: { rang: 3, mot: 'Danger' },
    attention: { rang: 2, mot: 'Attention' },
    info: { rang: 1, mot: 'Info' }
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

  function afficherProfil(plan) {
    var profil = Array.isArray(plan.profil) ? plan.profil.filter(function (p) {
      return p && isFinite(Number(p.km)) && isFinite(Number(p.altitude_m));
    }) : [];
    var sec = $('section-profil');
    if (profil.length < 2) {
      sec.hidden = true;
      return;
    }

    var W = 360, Y_HAUT = 12, Y_BAS = 110, Y_SOCLE = 118;
    var dernierKm = Number(profil[profil.length - 1].km) || 0;
    var kmTotal = Number(plan.distance_km) || dernierKm || 1;
    var kmMax = Math.max(kmTotal, dernierKm, 0.1);

    var alts = profil.map(function (p) { return Number(p.altitude_m); });
    var altMin = plan.altitude_min_m != null ? Number(plan.altitude_min_m) : Math.min.apply(null, alts);
    var altMax = plan.altitude_max_m != null ? Number(plan.altitude_max_m) : Math.max.apply(null, alts);
    var ecartAlt = (altMax - altMin) || 10;

    var coords = profil.map(function (p) {
      var x = Math.round(((Number(p.km) / kmMax) * W) * 10) / 10;
      var y = Math.round((Y_BAS - ((Number(p.altitude_m) - altMin) / ecartAlt) * (Y_BAS - Y_HAUT)) * 10) / 10;
      return { x: x, y: y };
    });

    var lignePts = coords.map(function (c) { return c.x + ',' + c.y; }).join(' ');
    var aireD = 'M ' + coords[0].x + ',' + Y_SOCLE + ' L ' +
      coords.map(function (c) { return c.x + ',' + c.y; }).join(' L ') +
      ' L ' + coords[coords.length - 1].x + ',' + Y_SOCLE + ' Z';

    var svg = $('svg-profil');
    svg.setAttribute('aria-label',
      'Profil d\'altitude : de ' + fr(altMin, 0) + ' m à ' + fr(altMax, 0) + ' m sur ' + fr(kmTotal, 1) + ' km.');
    svg.innerHTML =
      '<path d="' + aireD + '" fill="var(--surface)"/>' +
      '<polyline points="' + lignePts + '" fill="none" stroke="var(--encre)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<line x1="0" y1="' + Y_SOCLE + '" x2="' + W + '" y2="' + Y_SOCLE + '" stroke="var(--encre)" stroke-width="1.5"/>';

    $('bornes-altitude').textContent = 'De ' + fr(altMin, 0) + ' m à ' + fr(altMax, 0) + ' m';
    $('km-total-profil').textContent = fr(kmTotal, 1) + ' km';
    sec.hidden = false;
  }

  function afficherDangers(plan) {
    var bruts = Array.isArray(plan.dangers) ? plan.dangers : [];
    var tries = bruts.map(function (d, i) { return { d: d, i: i }; })
      .sort(function (a, b) {
        var ra = (NIVEAUX_DANGER[a.d && a.d.niveau] || { rang: 0 }).rang;
        var rb = (NIVEAUX_DANGER[b.d && b.d.niveau] || { rang: 0 }).rang;
        return rb - ra || a.i - b.i;
      })
      .map(function (x) { return x.d; });

    $('section-dangers').hidden = false;
    if (!tries.length) {
      $('liste-dangers').innerHTML = '<p class="carte">✔ Aucun danger repéré. Restez prudent.</p>';
      return;
    }

    $('liste-dangers').innerHTML = tries.map(function (d) {
      var niv = NIVEAUX_DANGER[d && d.niveau] || { mot: 'Attention' };
      var icone = ICONES_DANGER[d && d.type] || ICONES_DANGER.autre;
      var reperes = [];
      if (d && d.jour != null) reperes.push('Jour ' + N2I.esc(d.jour));
      if (d && d.km != null) reperes.push('km ' + N2I.esc(fr(d.km, 1)));
      var repHtml = reperes.length ? '<p class="repere-danger">' + reperes.join(' · ') + '</p>' : '';

      return '<div class="alerte">' +
        '<svg class="icone-danger" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
        '<div class="corps-danger">' +
        '<strong>' + N2I.esc(niv.mot) + ' : ' + N2I.esc((d && d.titre) || '') + '</strong>' +
        repHtml +
        (d && d.message ? '<p>' + N2I.esc(d.message) + '</p>' : '') +
        (d && d.consigne ? '<p><strong>' + N2I.esc(d.consigne) + '</strong></p>' : '') +
        '</div></div>';
    }).join('');
  }

  function afficherEau(plan) {
    var eau = plan.eau;
    var sec = $('carte-eau');
    if (!eau || typeof eau !== 'object') {
      sec.hidden = true;
      return;
    }

    var points = Array.isArray(eau.points) ? eau.points : [];
    var listeHtml = points.length
      ? '<ul class="liste points-eau">' + points.map(function (pt) {
          return '<li>' +
            '<span class="point-eau-nom"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES.goutte + '</svg>' +
            '<span>' + N2I.esc(pt.nom || 'Point d\'eau') + '</span></span>' +
            '<span class="point-eau-km">km ' + N2I.esc(fr(pt.km, 1)) + '</span>' +
            '</li>';
        }).join('') + '</ul>'
      : '<p><strong>Aucun point d\'eau. Portez tout.</strong></p>';

    sec.innerHTML =
      '<h2 id="t-eau">Eau</h2>' +
      '<p class="grand">Portez ' + N2I.esc(fr(eau.portage_max_l, 1)) + ' L au plus.</p>' +
      '<p>' + N2I.esc(fr(eau.par_jour_l, 1)) + ' L par jour · ' + N2I.esc(fr(eau.total_l, 1)) + ' L au total</p>' +
      listeHtml;
    sec.hidden = false;
  }

  function afficherNourriture(plan, nbJours) {
    var nour = plan.nourriture;
    var sec = $('carte-nourriture');
    if (!nour || typeof nour !== 'object') {
      sec.hidden = true;
      return;
    }

    var motJours = nbJours === 1 ? 'jour' : 'jours';
    sec.innerHTML =
      '<h2 id="t-nourriture">Nourriture</h2>' +
      '<p class="grand">' + N2I.esc(fr(nour.poids_total_kg, 1)) + ' kg pour ' + N2I.esc(nbJours) + ' ' + motJours + '</p>' +
      '<p>' + N2I.esc(fr(nour.kcal_par_jour, 0)) + ' kcal par jour · ' + N2I.esc(fr(nour.poids_par_jour_g, 0)) + ' g par jour</p>';
    sec.hidden = false;
  }

  function afficherSac(plan) {
    var sac = Array.isArray(plan.sac) ? plan.sac : [];
    var sec = $('section-sac');
    if (!sac.length) {
      sec.hidden = true;
      return;
    }

    $('liste-sac').innerHTML = sac.map(function (el) {
      var nom = N2I.esc((el && el.nom) || '');
      var qte = (el && el.quantite != null && String(el.quantite) !== '')
        ? ' · ' + N2I.esc(el.quantite)
        : '';
      var badge = (el && el.obligatoire)
        ? pastilleSvg(ICONES.obligatoire, 'Obligatoire', 'pastille-obligatoire')
        : '';
      var pourquoi = (el && el.pourquoi)
        ? '<p class="pourquoi-sac">' + N2I.esc(el.pourquoi) + '</p>'
        : '';

      return '<li>' +
        '<div class="entete-sac"><span class="nom-sac">' + nom + qte + '</span>' + badge + '</div>' +
        pourquoi +
        '</li>';
    }).join('');
    sec.hidden = false;
  }

  // Un plan très long (455 jours) ne s'affiche pas d'un bloc : 14 jours, puis un bouton pour la suite.
  var JOURS_AFFICHES = 14;
  function afficherJours(jours, limite) {
    var visibles = jours.slice(0, limite);
    var reste = jours.length - visibles.length;
    var suite = '';
    if (reste > 0) {
      var n = Math.min(reste, JOURS_AFFICHES);
      suite = '<p class="aide">Jours 1 à ' + visibles.length + ' sur ' + jours.length + '.</p>' +
        '<button type="button" class="bouton-2" id="jours-suite">Afficher ' + n + (n > 1 ? ' jours' : ' jour') + ' de plus</button>';
    }
    var liste = $('liste-jours');
    liste.innerHTML = visibles.map(carteJour).join('') + suite;
    var bouton = $('jours-suite');
    if (!bouton) return;
    bouton.addEventListener('click', function () {
      afficherJours(jours, limite + JOURS_AFFICHES);
      // Le premier jour ajouté prend le focus, sans faire sauter la page.
      var premier = liste.children[limite];
      var titre = premier && premier.querySelector('h3');
      if (titre) { titre.setAttribute('tabindex', '-1'); titre.focus({ preventScroll: true }); }
    });
  }

  function afficherPlan(plan) {
    plan = plan || {};
    $('synthese').hidden = false;
    $('section-jours').hidden = false;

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

    afficherProfil(plan);
    afficherDangers(plan);

    if (jours.length) {
      afficherJours(jours, JOURS_AFFICHES);
    } else {
      $('liste-jours').innerHTML = '<p class="carte">Aucun jour planifié pour le moment.</p>';
    }

    afficherEau(plan);
    afficherNourriture(plan, nbJours);
    afficherSac(plan);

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
    $('zone-erreur').hidden = false;
    $('btn-reessayer').hidden = true;
    $('bandeau-plan').innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Hors connexion.</strong> Dernier plan affiché.</span>';
  }

  function afficherErreur() {
    $('trajet-noms').textContent = 'Plan indisponible.';
    $('trajet-type').textContent = '';
    $('synthese').hidden = true;
    $('section-profil').hidden = true;
    $('section-dangers').hidden = true;
    $('section-jours').hidden = true;
    $('carte-eau').hidden = true;
    $('carte-nourriture').hidden = true;
    $('section-sac').hidden = true;
    $('zone-erreur').hidden = false;
    $('btn-reessayer').hidden = false;
    $('bandeau-plan').innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Plan indisponible. Réessayez.</strong></span>';
  }

  function chargerPlan() {
    $('zone-erreur').hidden = true;
    $('btn-reessayer').hidden = true;
    return N2I.api('/api/plan').then(function (plan) {
      ecrireCache(plan);
      afficherPlan(plan);
    }).catch(function () {
      var copie = lireCache();
      if (copie) {
        afficherHorsLigne();
        afficherPlan(copie);
        return;
      }
      afficherErreur();
    });
  }

  $('btn-reessayer').addEventListener('click', chargerPlan);
  chargerPlan();
})();
