// Écran « Carte » hors connexion. propriétaire : Arthur C. (R3), tâche R3-04
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LARGEUR = 360;
  var HAUTEUR = 440;
  var RAYON_TERRE_KM = 6371;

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

  // Boîte englobante en projection simple (x = lon, y = -lat) avec 10 % de marge.
  function creerProjection(points) {
    var xs = points.map(function (p) { return Number(p.lon); });
    var ys = points.map(function (p) { return -Number(p.lat); });
    var minX = Math.min.apply(null, xs);
    var maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys);
    var maxY = Math.max.apply(null, ys);
    var spanX = (maxX - minX) || 0.02;
    var spanY = (maxY - minY) || 0.02;
    var margeX = spanX * 0.10;
    var margeY = spanY * 0.10;
    var x0 = minX - margeX;
    var y0 = minY - margeY;
    var w = spanX + 2 * margeX;
    var h = spanY + 2 * margeY;

    return function projeter(lat, lon) {
      return {
        x: Math.round((((Number(lon) - x0) / w) * LARGEUR) * 10) / 10,
        y: Math.round((((-Number(lat) - y0) / h) * HAUTEUR) * 10) / 10
      };
    };
  }

  function borner(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Détermine la prochaine étape à rejoindre d'après l'historique des positions.
  function trouverProchaineEtape(etapes, positions) {
    if (!etapes.length) return null;
    if (!positions.length) return etapes[0];

    var derniereAtteinte = -1;
    for (var i = 0; i < etapes.length; i++) {
      for (var j = 0; j < positions.length; j++) {
        if (haversineKm(positions[j], etapes[i]) <= 0.5) {
          derniereAtteinte = i;
          break;
        }
      }
    }
    if (derniereAtteinte >= 0) {
      return etapes[Math.min(derniereAtteinte + 1, etapes.length - 1)];
    }

    // Sinon, cherche le segment du parcours le plus proche de la position actuelle.
    var pos = positions[positions.length - 1];
    var meilleurIdx = 0;
    var meilleureDist = Infinity;
    for (var k = 0; k < etapes.length - 1; k++) {
      var a = etapes[k], b = etapes[k + 1];
      var dx = b.lon - a.lon, dy = b.lat - a.lat;
      var l2 = dx * dx + dy * dy;
      var t = l2 > 0 ? ((pos.lon - a.lon) * dx + (pos.lat - a.lat) * dy) / l2 : 0;
      t = borner(t, 0, 1);
      var proj = { lat: a.lat + t * dy, lon: a.lon + t * dx };
      var d = haversineKm(pos, proj);
      if (d < meilleureDist) {
        meilleureDist = d;
        meilleurIdx = (k === 0 && t <= 0 && haversineKm(pos, a) > 0.5) ? 0 : k + 1;
      }
    }
    return etapes[meilleurIdx];
  }

  function marqueurEtape(e, p, numero) {
    var titre = N2I.esc('Étape ' + numero + ' : ' + e.nom + ' (' + (e.type === 'dangereuse' ? 'dangereuse' : 'importante') + ')');
    if (e.type === 'dangereuse') {
      var pts = [
        p.x + ',' + (p.y - 16),
        (p.x + 15) + ',' + (p.y + 11),
        (p.x - 15) + ',' + (p.y + 11)
      ].join(' ');
      return '<g class="etape-svg dangereuse" data-id="' + N2I.esc(e.id) + '">' +
        '<title>' + titre + '</title>' +
        '<polygon points="' + pts + '" fill="var(--alerte)" stroke="var(--encre)" stroke-width="2" stroke-linejoin="round"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 3) + '" text-anchor="middle" dominant-baseline="central" fill="var(--fond)" font-size="13" font-weight="800">' + N2I.esc(numero) + '</text>' +
        '</g>';
    }
    return '<g class="etape-svg importante" data-id="' + N2I.esc(e.id) + '">' +
      '<title>' + titre + '</title>' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="10" fill="var(--fond)" stroke="var(--encre)" stroke-width="2"/>' +
      '<text x="' + p.x + '" y="' + p.y + '" text-anchor="middle" dominant-baseline="central" fill="var(--encre)" font-size="12" font-weight="800">' + N2I.esc(numero) + '</text>' +
      '</g>';
  }

  function marqueurVous(p) {
    var cx = borner(p.x, 24, LARGEUR - 24);
    var cy = borner(p.y, 28, HAUTEUR - 24);
    var etiqY = cy > 52 ? cy - 26 : cy + 26;
    var etiqX = borner(cx, 32, LARGEUR - 32);
    return '<g class="position-vous">' +
      '<title>Votre position actuelle</title>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="none" stroke="var(--encre)" stroke-width="1.5"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="var(--encre)" stroke="var(--fond)" stroke-width="2"/>' +
      '<rect x="' + (etiqX - 24) + '" y="' + (etiqY - 11) + '" width="48" height="22" rx="6" fill="var(--encre)"/>' +
      '<text x="' + etiqX + '" y="' + etiqY + '" text-anchor="middle" dominant-baseline="central" fill="var(--surface)" font-size="13" font-weight="800">Vous</text>' +
      '</g>';
  }

  function dessiner(parcoursData, positionsData) {
    var etapes = ((parcoursData && parcoursData.etapes) || []).slice().sort(function (a, b) {
      return (a.ordre || 0) - (b.ordre || 0);
    });
    if (!etapes.length) {
      $('t-carte').textContent = 'Aucune étape à afficher.';
      $('svg-carte').innerHTML = '';
      $('prochaine-etape').textContent = 'Aucune étape programmée.';
      return;
    }

    var positions = (positionsData && positionsData.positions) || [];
    var posActuelle = positions.length ? positions[positions.length - 1] : null;

    var pointsBoite = etapes.slice();
    if (posActuelle && haversineKm(posActuelle, etapes[0]) < 500) {
      pointsBoite.push(posActuelle);
    }

    var projeter = creerProjection(pointsBoite);
    var coords = etapes.map(function (e) { return projeter(e.lat, e.lon); });
    var pointsTrace = coords.map(function (p) { return p.x + ',' + p.y; }).join(' ');

    var nord = '<text x="' + (LARGEUR - 16) + '" y="24" text-anchor="end" fill="var(--encre)" font-size="16" font-weight="800">N ↑</text>';
    var trace = '<polyline points="' + pointsTrace + '" fill="none" stroke="var(--encre)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    var marqueurs = etapes.map(function (e, i) {
      return marqueurEtape(e, coords[i], e.ordre || (i + 1));
    }).join('');
    var vous = posActuelle ? marqueurVous(projeter(posActuelle.lat, posActuelle.lon)) : '';

    var svg = $('svg-carte');
    svg.setAttribute('viewBox', '0 0 ' + LARGEUR + ' ' + HAUTEUR);
    svg.innerHTML = nord + trace + marqueurs + vous;

    var dep = parcoursData.depart && parcoursData.depart.nom ? parcoursData.depart.nom : etapes[0].nom;
    var arr = parcoursData.arrivee && parcoursData.arrivee.nom ? parcoursData.arrivee.nom : etapes[etapes.length - 1].nom;
    $('t-carte').textContent = dep + ' → ' + arr;

    if (posActuelle) {
      var cible = trouverProchaineEtape(etapes, positions);
      var distKm = formaterKm(haversineKm(posActuelle, cible));
      $('prochaine-etape').innerHTML = 'Prochaine étape : ' + N2I.esc(cible.nom) + ', à ' + N2I.esc(distKm) + ' km.';
    } else {
      $('prochaine-etape').textContent = 'Position indisponible. Activez le suivi GPS.';
    }
  }

  function afficherErreur(e) {
    $('t-carte').textContent = 'Carte indisponible.';
    $('prochaine-etape').textContent = 'Position indisponible. Réessayez plus tard.';
    var err = $('erreur-carte');
    err.innerHTML = '⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.');
    err.hidden = false;
  }

  Promise.all([
    N2I.api('/api/parcours'),
    N2I.api('/api/positions').catch(function () { return { positions: [] }; })
  ]).then(function (r) {
    dessiner(r[0], r[1]);
  }).catch(afficherErreur);
})();
