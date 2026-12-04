// Écran « Carte » hors connexion (v2). propriétaire : Arthur C. (R3), tâches R3-04, R3-10
// Fond OpenStreetMap (tuiles via /api/tuile) ajouté par Maixent (R6) en l'absence de R3, issue #79.
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LARGEUR = 340;
  var HAUTEUR = 420;
  var RAYON_TERRE_KM = 6371;
  var SEUIL_LOIN_KM = 100;
  var CLE_PLAN = 'n2i.plan';
  var CLE_PARCOURS = 'n2i.parcours';
  var PALIERS_ZOOM = [1, 1.5, 2.25, 3.5, 5];

  var indexZoom = 0;
  var centreZoom = { x: LARGEUR / 2, y: HAUTEUR / 2 };

  var ICONE_SIMULE = '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';

  function rad(deg) { return (Number(deg) * Math.PI) / 180; }

  // Formule de haversine en kilomètres.
  function haversineKm(a, b) {
    var dLat = rad(b.lat - a.lat);
    var dLon = rad(b.lon - a.lon);
    var lat1 = rad(a.lat);
    var lat2 = rad(b.lat);
    var sinLat = Math.sin(dLat / 2);
    var sinLon = Math.sin(dLon / 2);
    var h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
    return 2 * RAYON_TERRE_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function formaterKm(km) {
    return km.toFixed(1).replace('.', ',');
  }

  function formaterGrandeDistance(km) {
    var arrondi = km >= 1000 ? Math.round(km / 100) * 100 : Math.round(km);
    return String(arrondi).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function borner(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function tronquer(texte, max) {
    var s = String(texte || '').trim();
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }

  function lireStockage(cle) {
    try {
      var brut = localStorage.getItem(cle);
      if (!brut) return null;
      var parsed = JSON.parse(brut);
      return (parsed && parsed.data) ? parsed.data : parsed;
    } catch (e) { return null; }
  }

  function ecrireStockage(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage plein ou refusé */ }
  }

  function lirePosition() {
    if (typeof N2I.position === 'function') return N2I.position();
    return Promise.resolve({ lat: -24.7275, lon: 15.342, source: 'defaut' });
  }

  // Convertit plan.trace [[lat, lon], ...] en objets { lat, lon }, avec repli sur les étapes.
  function extrairePointsTrace(plan, etapes) {
    var brut = (plan && Array.isArray(plan.trace)) ? plan.trace : [];
    var pts = [];
    for (var i = 0; i < brut.length; i++) {
      var c = brut[i];
      if (Array.isArray(c) && c.length >= 2 && isFinite(Number(c[0])) && isFinite(Number(c[1]))) {
        pts.push({ lat: Number(c[0]), lon: Number(c[1]) });
      } else if (c && isFinite(Number(c.lat)) && isFinite(Number(c.lon))) {
        pts.push({ lat: Number(c.lat), lon: Number(c.lon) });
      }
    }
    if (pts.length >= 2) return pts;
    return etapes.map(function (e) { return { lat: Number(e.lat), lon: Number(e.lon) }; });
  }

  // ---- Fond de carte OpenStreetMap (tuiles via /api/tuile : le navigateur n'appelle jamais OSM) ----
  // Projection Web Mercator, celle des tuiles : 1 unité du SVG = 1 pixel de tuile au zoom de base.
  // Ajouté par Maixent (R6) en l'absence de R3 (issue #79).
  var TUILE = 256;
  var ZOOM_MAX_TUILES = 19;
  var projection = null; // dernière projection : sert à recharger les tuiles quand on zoome

  function mercator(lat, lon, z) {
    var n = TUILE * Math.pow(2, z);
    var s = Math.sin(rad(Math.max(-85, Math.min(85, Number(lat)))));
    return { x: ((Number(lon) + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
  }

  function boite(points, z) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    points.forEach(function (p) {
      var m = mercator(p.lat, p.lon, z);
      if (m.x < minX) minX = m.x; if (m.x > maxX) maxX = m.x;
      if (m.y < minY) minY = m.y; if (m.y > maxY) maxY = m.y;
    });
    return { w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }

  // Choisit le zoom le plus fort où tout le trajet tient (avec une marge), centré dans le cadre 340 × 420.
  function creerProjection(points) {
    var z = 17;
    while (z > 1) {
      var b = boite(points, z);
      if (b.w <= LARGEUR * 0.82 && b.h <= HAUTEUR * 0.82) break;
      z--;
    }
    var c = boite(points, z);
    var x0 = c.cx - LARGEUR / 2;
    var y0 = c.cy - HAUTEUR / 2;
    var projeter = function (lat, lon) {
      var m = mercator(lat, lon, z);
      return { x: Math.round((m.x - x0) * 10) / 10, y: Math.round((m.y - y0) * 10) / 10 };
    };
    projection = { zoom: z, x0: x0, y0: y0 };
    return projeter;
  }

  // Tuiles qui couvrent la partie visible (vx, vy, vw, vh) du SVG, au zoom de base + le zoom de l'écran.
  // Une tuile absente (hors connexion, service en panne) ne s'affiche pas : le fond uni reste.
  function tuilesSvg(vx, vy, vw, vh, facteur) {
    if (!projection) return '';
    var dz = Math.max(0, Math.round(Math.log(facteur) / Math.LN2));
    var z = Math.min(ZOOM_MAX_TUILES, projection.zoom + dz);
    var k = Math.pow(2, z - projection.zoom);  // tuiles de ce zoom par tuile du zoom de base
    var taille = TUILE / k;                     // taille d'une tuile dans le SVG
    var max = Math.pow(2, z);
    var tx0 = Math.floor((vx + projection.x0) / taille), tx1 = Math.floor((vx + vw + projection.x0) / taille);
    var ty0 = Math.max(0, Math.floor((vy + projection.y0) / taille)), ty1 = Math.min(max - 1, Math.floor((vy + vh + projection.y0) / taille));
    var out = '';
    for (var ty = ty0; ty <= ty1; ty++) {
      for (var tx = tx0; tx <= tx1; tx++) {
        var x = ((tx % max) + max) % max;
        out += '<image href="/api/tuile?z=' + z + '&amp;x=' + x + '&amp;y=' + ty + '" x="' + (tx * taille - projection.x0) +
          '" y="' + (ty * taille - projection.y0) + '" width="' + taille + '" height="' + taille + '" preserveAspectRatio="none"/>';
      }
    }
    return out;
  }

  function majTuiles(vx, vy, vw, vh, facteur) {
    var fond = $('fond-carte');
    if (fond) fond.innerHTML = tuilesSvg(vx, vy, vw, vh, facteur);
  }

  function distanceAuTrajetKm(pos, pointsTrace) {
    var min = Infinity;
    for (var i = 0; i < pointsTrace.length; i++) {
      var d = haversineKm(pos, pointsTrace[i]);
      if (d < min) min = d;
    }
    return min;
  }

  function appliquerZoom() {
    var facteur = PALIERS_ZOOM[indexZoom];
    var vw = Math.round((LARGEUR / facteur) * 10) / 10;
    var vh = Math.round((HAUTEUR / facteur) * 10) / 10;
    var vx = Math.round(borner(centreZoom.x - vw / 2, 0, LARGEUR - vw) * 10) / 10;
    var vy = Math.round(borner(centreZoom.y - vh / 2, 0, HAUTEUR - vh) * 10) / 10;

    $('svg-carte').setAttribute('viewBox', vx + ' ' + vy + ' ' + vw + ' ' + vh);
    majTuiles(vx, vy, vw, vh, facteur);
    $('zoom-niveau').textContent = 'Zoom ×' + String(facteur).replace('.', ',');
    $('zoom-moins').disabled = indexZoom <= 0;
    $('zoom-plus').disabled = indexZoom >= PALIERS_ZOOM.length - 1;
  }

  function etiquetteBorne(p, libelle, versHaut) {
    var court = N2I.esc(tronquer(libelle, 22));
    var ancre = p.x < 100 ? 'start' : (p.x > LARGEUR - 100 ? 'end' : 'middle');
    var tx = ancre === 'start' ? Math.max(10, p.x - 6) : (ancre === 'end' ? Math.min(LARGEUR - 10, p.x + 6) : p.x);
    var ty = versHaut ? Math.max(20, p.y - 22) : Math.min(HAUTEUR - 14, p.y + 26);
    return '<text x="' + tx + '" y="' + ty + '" text-anchor="' + ancre + '" fill="var(--encre)" stroke="var(--surface)" stroke-width="4" paint-order="stroke" font-size="16" font-weight="800">' + court + '</text>';
  }

  function marqueurDepart(dep, p) {
    var nom = (dep && dep.nom) ? dep.nom : 'Départ';
    var versHaut = p.y > HAUTEUR / 2 ? false : true;
    return '<g class="marqueur-depart">' +
      '<title>Départ : ' + N2I.esc(nom) + '</title>' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="11" fill="var(--fond)" stroke="var(--encre)" stroke-width="2.5"/>' +
      '<polygon points="' + (p.x - 3) + ',' + (p.y - 5) + ' ' + (p.x + 6) + ',' + p.y + ' ' + (p.x - 3) + ',' + (p.y + 5) + '" fill="var(--encre)"/>' +
      etiquetteBorne(p, nom, versHaut) +
      '</g>';
  }

  function marqueurArrivee(arr, p) {
    var nom = (arr && arr.nom) ? arr.nom : 'Arrivée';
    var versHaut = p.y > 48;
    return '<g class="marqueur-arrivee">' +
      '<title>Arrivée : ' + N2I.esc(nom) + '</title>' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="11" fill="var(--encre)" stroke="var(--fond)" stroke-width="2"/>' +
      '<path d="M' + (p.x - 4) + ' ' + (p.y + 6) + 'V' + (p.y - 6) + 'h9l-2 3 2 3h-9" fill="var(--surface)" stroke="var(--surface)" stroke-width="1.2" stroke-linejoin="round"/>' +
      etiquetteBorne(p, nom, versHaut) +
      '</g>';
  }

  function marqueurJour(code, nom, p) {
    var w = code.length > 2 ? 44 : 36;
    return '<g class="marqueur-jour">' +
      '<title>' + N2I.esc(code + (nom ? ' : ' + nom : '')) + '</title>' +
      '<rect x="' + (p.x - w / 2) + '" y="' + (p.y - 13) + '" width="' + w + '" height="26" rx="13" fill="var(--fond)" stroke="var(--encre)" stroke-width="2"/>' +
      '<text x="' + p.x + '" y="' + p.y + '" text-anchor="middle" dominant-baseline="central" fill="var(--encre)" font-size="16" font-weight="800">' + N2I.esc(code) + '</text>' +
      '</g>';
  }

  function marqueurDanger(e, p) {
    var pts = [
      p.x + ',' + (p.y - 17),
      (p.x + 16) + ',' + (p.y + 12),
      (p.x - 16) + ',' + (p.y + 12)
    ].join(' ');
    return '<g class="etape-svg dangereuse" data-id="' + N2I.esc(e.id || '') + '">' +
      '<title>' + N2I.esc('Danger : ' + (e.nom || '') + (e.consigne ? ' — ' + e.consigne : '')) + '</title>' +
      '<polygon points="' + pts + '" fill="var(--alerte)" stroke="var(--encre)" stroke-width="2" stroke-linejoin="round"/>' +
      '<text x="' + p.x + '" y="' + (p.y + 3) + '" text-anchor="middle" dominant-baseline="central" fill="var(--fond)" font-size="16" font-weight="800">!</text>' +
      '</g>';
  }

  function marqueurVous(p) {
    var cx = borner(p.x, 26, LARGEUR - 26);
    var cy = borner(p.y, 30, HAUTEUR - 26);
    var etiqY = cy > 58 ? cy - 28 : cy + 28;
    var etiqX = borner(cx, 36, LARGEUR - 36);
    return '<g class="position-vous">' +
      '<title>Votre position actuelle</title>' +
      '<circle class="pulse" cx="' + cx + '" cy="' + cy + '" r="14" fill="none" stroke="var(--encre)" stroke-width="2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="var(--encre)" stroke="var(--fond)" stroke-width="2.5"/>' +
      '<rect x="' + (etiqX - 28) + '" y="' + (etiqY - 13) + '" width="56" height="26" rx="8" fill="var(--encre)"/>' +
      '<text x="' + etiqX + '" y="' + etiqY + '" text-anchor="middle" dominant-baseline="central" fill="var(--surface)" font-size="16" font-weight="800">Vous</text>' +
      '</g>';
  }

  function trouverCibleProche(pos, plan, etapes) {
    var candidats = [];
    var jours = (plan && Array.isArray(plan.jours)) ? plan.jours : [];
    for (var i = 0; i < jours.length; i++) {
      var a = jours[i] && jours[i].arrivee;
      if (a && isFinite(Number(a.lat)) && isFinite(Number(a.lon))) {
        candidats.push({ nom: a.nom || ('Jour ' + (jours[i].jour || (i + 1))), lat: Number(a.lat), lon: Number(a.lon) });
      }
    }
    // La fin de l'étape du jour d'abord ; avant le départ, celle du jour 1.
    var dj = new Date();
    var auj = dj.getFullYear() + '-' + ('0' + (dj.getMonth() + 1)).slice(-2) + '-' + ('0' + dj.getDate()).slice(-2);
    for (var k = 0; k < jours.length; k++) {
      var f = jours[k] && jours[k].arrivee;
      var date = jours[k] && typeof jours[k].date === 'string' ? jours[k].date : '';
      if (f && isFinite(Number(f.lat)) && isFinite(Number(f.lon)) && (date === auj || (k === 0 && date > auj))) {
        var duJour = { nom: f.nom || ('Jour ' + (jours[k].jour || (k + 1))), lat: Number(f.lat), lon: Number(f.lon) };
        duJour.km = haversineKm(pos, duJour);
        return duJour;
      }
    }
    if (!candidats.length) candidats = etapes;
    if (!candidats.length) return null;

    var meilleur = candidats[0];
    var min = haversineKm(pos, meilleur);
    for (var j = 1; j < candidats.length; j++) {
      var d = haversineKm(pos, candidats[j]);
      if (d < min && d > 0.2) {
        min = d;
        meilleur = candidats[j];
      }
    }
    return { nom: meilleur.nom, lat: meilleur.lat, lon: meilleur.lon, km: haversineKm(pos, meilleur) };
  }

  // ---- Points d'eau, cap et boussole (R3-10.2) ----
  var ICONE_GOUTTE = '<path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5z"/>';
  var CLE_LIEUX_EAU = 'n2i.lieux_eau';
  var NOMS_CAP = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  var capCible = null;      // azimut en degrés vers la prochaine fin de journée
  var boussoleActive = false;

  // Azimut initial de a vers b, en degrés (0 = nord, sens horaire).
  function azimut(a, b) {
    var p1 = rad(a.lat), p2 = rad(b.lat), dl = rad(b.lon - a.lon);
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function nomCardinal(deg) {
    return NOMS_CAP[Math.round(deg / 45) % 8];
  }

  function trois(n) {
    var s = String(Math.round(n) % 360);
    while (s.length < 3) s = '0' + s;
    return s;
  }

  function distanceTexte(km) {
    return km >= 100 ? formaterGrandeDistance(km) : formaterKm(km);
  }

  // Points d'eau du plan + ceux autour de moi, sans doublon (même nom ou moins de 200 m).
  function fusionnerEau(plan, lieux) {
    var sources = [];
    var pts = (plan && plan.eau && Array.isArray(plan.eau.points)) ? plan.eau.points : [];
    pts.forEach(function (p) { sources.push(p); });
    var proches = (lieux && Array.isArray(lieux.lieux)) ? lieux.lieux : [];
    proches.forEach(function (p) { sources.push(p); });

    var garde = [];
    sources.forEach(function (p) {
      if (!p || !isFinite(Number(p.lat)) || !isFinite(Number(p.lon))) return;
      var nom = String(p.nom || 'Point d\'eau').trim();
      var cle = nom.toLowerCase();
      var doublon = garde.some(function (g) {
        return g.cle === cle || haversineKm(g, { lat: Number(p.lat), lon: Number(p.lon) }) < 0.2;
      });
      if (!doublon) garde.push({ nom: nom, cle: cle, lat: Number(p.lat), lon: Number(p.lon) });
    });
    return garde;
  }

  function marqueurEau(e, p) {
    return '<g class="point-eau-svg">' +
      '<title>' + N2I.esc('Eau : ' + e.nom) + '</title>' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="11" fill="var(--fond)" stroke="var(--encre)" stroke-width="1.5"/>' +
      '<g transform="translate(' + (p.x - 8.4) + ' ' + (p.y - 8.4) + ') scale(0.7)" fill="none" stroke="var(--encre)" stroke-width="2.4" stroke-linejoin="round">' + ICONE_GOUTTE + '</g>' +
      '</g>';
  }

  function afficherListeEau(eau, pos) {
    var liste = eau.map(function (e) {
      return { nom: e.nom, km: pos ? haversineKm(pos, e) : null };
    });
    liste.sort(function (a, b) { return (a.km == null ? 0 : a.km) - (b.km == null ? 0 : b.km); });
    liste = liste.slice(0, 10);

    var html = '<h2 id="t-eau">Points d\'eau</h2>';
    if (!liste.length) {
      html += '<p><strong>Aucun point d\'eau connu. Portez tout.</strong></p>';
    } else {
      html += '<ul class="liste points-eau">' + liste.map(function (e) {
        return '<li><span class="point-eau-nom"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE_GOUTTE + '</svg>' +
          '<span>' + N2I.esc(e.nom) + '</span></span>' +
          (e.km != null ? '<span class="point-eau-km">' + N2I.esc(distanceTexte(e.km)) + ' km</span>' : '') +
          '</li>';
      }).join('') + '</ul>';
    }
    $('section-eau').innerHTML = html;
  }

  function afficherCap(pos, cible) {
    var zone = $('texte-cap');
    if (!pos || !cible) {
      capCible = null;
      zone.textContent = 'Cap indisponible.';
      $('btn-boussole').hidden = true;
      return;
    }
    capCible = azimut(pos, cible);
    zone.textContent = 'Cap : ' + trois(capCible) + '° ' + nomCardinal(capCible) + ' · ' + distanceTexte(cible.km) + ' km';
    // Le bouton n'existe que si le téléphone sait donner une orientation.
    $('btn-boussole').hidden = boussoleActive || typeof window === 'undefined' || !('DeviceOrientationEvent' in window);
  }

  function tournerFleche(cap) {
    var fleche = $('fleche-cap');
    var angle = Math.round(capCible - cap);
    fleche.setAttribute('style', 'transform: rotate(' + angle + 'deg)');
    $('boussole').hidden = false;
  }

  function surOrientation(ev) {
    if (capCible == null) return;
    var cap = null;
    if (typeof ev.webkitCompassHeading === 'number') cap = ev.webkitCompassHeading;
    else if (ev.absolute && typeof ev.alpha === 'number') cap = (360 - ev.alpha) % 360;
    if (cap == null || !isFinite(cap)) return;
    tournerFleche(cap);
  }

  function activerBoussole() {
    var DOE = window.DeviceOrientationEvent;
    function brancher() {
      boussoleActive = true;
      $('btn-boussole').hidden = true;
      window.addEventListener('deviceorientationabsolute', surOrientation, true);
      window.addEventListener('deviceorientation', surOrientation, true);
    }
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().then(function (etat) {
        if (etat === 'granted') brancher();
      }).catch(function () { /* refus : le texte du cap suffit */ });
    } else {
      brancher();
    }
  }

  function dessiner(plan, parcoursData, pos, lieuxEau) {
    var etapes = ((parcoursData && parcoursData.etapes) || []).slice().sort(function (a, b) {
      return (a.ordre || 0) - (b.ordre || 0);
    });
    var pointsTrace = extrairePointsTrace(plan, etapes);
    if (!pointsTrace.length) {
      $('t-carte').textContent = 'Aucun trajet à afficher.';
      $('svg-carte').innerHTML = '';
      $('prochaine-etape').textContent = 'Créez un plan pour afficher le tracé.';
      afficherCap(null, null);
      afficherListeEau([], null);
      return;
    }

    var badgeDemo = $('badge-demo');
    if (pos && pos.source === 'demo') {
      badgeDemo.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE_SIMULE + '</svg>' +
        '<span>Position simulée' + (pos.nom ? ' : ' + N2I.esc(pos.nom) : '') + '</span>';
      badgeDemo.hidden = false;
    } else {
      badgeDemo.innerHTML = '';
      badgeDemo.hidden = true;
    }

    var distTrajet = pos ? distanceAuTrajetKm(pos, pointsTrace) : Infinity;
    var posProche = pos && distTrajet <= SEUIL_LOIN_KM;

    var pointsBoite = pointsTrace.slice();
    if (posProche) pointsBoite.push({ lat: Number(pos.lat), lon: Number(pos.lon) });

    var projeter = creerProjection(pointsBoite);
    var coordsTrace = pointsTrace.map(function (pt) { return projeter(pt.lat, pt.lon); });
    var attrPoints = coordsTrace.map(function (c) { return c.x + ',' + c.y; }).join(' ');

    var depart = (plan && plan.depart) || (parcoursData && parcoursData.depart) || pointsTrace[0];
    var arrivee = (plan && plan.arrivee) || (parcoursData && parcoursData.arrivee) || pointsTrace[pointsTrace.length - 1];

    // Étapes dangereuses issues de /api/parcours qui se trouvent dans l'emprise de la carte.
    var dangersSvg = etapes.filter(function (e) { return e && e.type === 'dangereuse'; }).map(function (e) {
      var p = projeter(e.lat, e.lon);
      if (p.x < -10 || p.x > LARGEUR + 10 || p.y < -10 || p.y > HAUTEUR + 10) return '';
      return marqueurDanger(e, p);
    }).join('');

    // Fins de journée J1, J2… (hors arrivée finale déjà marquée).
    var jours = (plan && Array.isArray(plan.jours)) ? plan.jours : [];
    var joursSvg = jours.map(function (j, idx) {
      var fin = j && j.arrivee;
      if (!fin || !isFinite(Number(fin.lat)) || !isFinite(Number(fin.lon))) return '';
      if (idx === jours.length - 1 && arrivee && haversineKm(fin, arrivee) < 0.3) return '';
      var num = j.jour != null ? j.jour : (idx + 1);
      return marqueurJour('J' + num, fin.nom, projeter(fin.lat, fin.lon));
    }).join('');

    var depSvg = marqueurDepart(depart, projeter(depart.lat, depart.lon));
    var arrSvg = marqueurArrivee(arrivee, projeter(arrivee.lat, arrivee.lon));

    var vousSvg = '';
    if (posProche) {
      var posProj = projeter(pos.lat, pos.lon);
      centreZoom = { x: borner(posProj.x, 26, LARGEUR - 26), y: borner(posProj.y, 30, HAUTEUR - 26) };
      vousSvg = marqueurVous(posProj);
    } else {
      centreZoom = { x: LARGEUR / 2, y: HAUTEUR / 2 };
    }

    var nord = '<text x="' + (LARGEUR - 12) + '" y="24" text-anchor="end" fill="var(--encre)" font-size="16" font-weight="800">N ↑</text>';
    // Tracé épais avec un liseré clair : il reste lisible sur le fond de carte.
    var traceSvg = '<polyline points="' + attrPoints + '" fill="none" stroke="var(--surface)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<polyline points="' + attrPoints + '" fill="none" stroke="var(--encre)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';

    // Points d'eau (plan + autour de moi), dessinés seulement s'ils tiennent dans la carte.
    var eau = fusionnerEau(plan, lieuxEau);
    var eauSvg = eau.map(function (e) {
      var p = projeter(e.lat, e.lon);
      if (p.x < 6 || p.x > LARGEUR - 6 || p.y < 6 || p.y > HAUTEUR - 6) return '';
      return marqueurEau(e, p);
    }).join('');

    $('svg-carte').innerHTML = '<g id="fond-carte" aria-hidden="true"></g>' + traceSvg + eauSvg + dangersSvg + joursSvg + depSvg + arrSvg + vousSvg + nord;
    appliquerZoom();

    var nomDep = (depart && depart.nom) ? depart.nom : 'Départ';
    var nomArr = (arrivee && arrivee.nom) ? arrivee.nom : 'Arrivée';
    $('t-carte').textContent = nomDep + ' → ' + nomArr;

    var cible = pos ? trouverCibleProche(pos, plan, etapes) : null;
    afficherCap(pos, cible);
    afficherListeEau(eau, pos);

    if (pos && !posProche) {
      $('prochaine-etape').textContent = 'Vous êtes à ' + formaterGrandeDistance(distTrajet) + ' km du trajet.';
    } else if (posProche) {
      if (cible) {
        $('prochaine-etape').innerHTML = 'Prochaine étape : ' + N2I.esc(cible.nom) + ', à ' + N2I.esc(formaterKm(cible.km)) + ' km.';
      } else {
        $('prochaine-etape').textContent = 'Vous êtes sur le trajet.';
      }
    } else {
      $('prochaine-etape').textContent = 'Position indisponible.';
    }
  }

  function afficherBandeauHorsLigne() {
    var err = $('erreur-carte');
    err.innerHTML = '<span aria-hidden="true">⚠</span><span><strong>Hors connexion.</strong> Dernier tracé affiché.</span>';
    err.hidden = false;
  }

  function afficherErreur(e) {
    $('t-carte').textContent = 'Carte indisponible.';
    $('prochaine-etape').textContent = 'Position indisponible. Réessayez plus tard.';
    afficherCap(null, null);
    $('section-eau').innerHTML = "<h2 id='t-eau'>Points d'eau</h2><p>Points d'eau indisponibles.</p>";
    var err = $('erreur-carte');
    err.innerHTML = '⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.');
    err.hidden = false;
  }

  $('zoom-plus').addEventListener('click', function () {
    if (indexZoom < PALIERS_ZOOM.length - 1) {
      indexZoom++;
      appliquerZoom();
    }
  });

  $('zoom-moins').addEventListener('click', function () {
    if (indexZoom > 0) {
      indexZoom--;
      appliquerZoom();
    }
  });

  var horsLigne = false;
  var pPlan = N2I.api('/api/plan').then(function (data) {
    ecrireStockage(CLE_PLAN, data);
    return data;
  }, function (e) {
    var cache = lireStockage(CLE_PLAN);
    if (cache) { horsLigne = true; return cache; }
    throw e;
  });

  var pParcours = N2I.api('/api/parcours').then(function (data) {
    ecrireStockage(CLE_PARCOURS, data);
    return data;
  }, function () {
    return lireStockage(CLE_PARCOURS) || { etapes: [] };
  });

  // Points d'eau autour de moi : la panne de ce service ne bloque jamais la carte.
  var pLieux = (typeof N2I.apiIci === 'function' ? N2I.apiIci('/api/lieux?type=eau') : Promise.reject(new Error('indisponible')))
    .then(function (data) {
      ecrireStockage(CLE_LIEUX_EAU, data);
      return data;
    }, function () {
      return lireStockage(CLE_LIEUX_EAU) || { lieux: [] };
    });

  $('btn-boussole').addEventListener('click', activerBoussole);

  Promise.all([
    pPlan.catch(function (e) {
      var parc = lireStockage(CLE_PARCOURS);
      if (parc) { horsLigne = true; return null; }
      throw e;
    }),
    pParcours,
    lirePosition()
  ]).then(function (r) {
    if (horsLigne) afficherBandeauHorsLigne();
    // Sans GPS ni mode démo, la position d'exemple (Sossusvlei) n'est pas la vôtre : pas de marqueur ni de cap.
    var pos = (r[2] && r[2].source === 'defaut') ? null : r[2];
    // Le tracé s'affiche tout de suite ; les points d'eau autour de vous arrivent ensuite (jusqu'à 8 s).
    dessiner(r[0], r[1], pos, lireStockage(CLE_LIEUX_EAU) || { lieux: [] });
    pLieux.then(function (lieux) { dessiner(r[0], r[1], pos, lieux); });
  }).catch(afficherErreur);
})();
