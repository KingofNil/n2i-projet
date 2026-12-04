// Écran « Carte » hors connexion. propriétaire : Arthur C. (R3), tâche R3-04
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LARGEUR = 360;
  var HAUTEUR = 440;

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

  function dessinerParcours(data) {
    var etapes = ((data && data.etapes) || []).slice().sort(function (a, b) {
      return (a.ordre || 0) - (b.ordre || 0);
    });
    if (!etapes.length) {
      $('t-carte').textContent = 'Aucune étape à afficher.';
      $('svg-carte').innerHTML = '';
      return;
    }

    var projeter = creerProjection(etapes);
    var coords = etapes.map(function (e) { return projeter(e.lat, e.lon); });
    var pointsTrace = coords.map(function (p) { return p.x + ',' + p.y; }).join(' ');

    var nord = '<text x="' + (LARGEUR - 16) + '" y="24" text-anchor="end" fill="var(--encre)" font-size="16" font-weight="800">N ↑</text>';
    var trace = '<polyline points="' + pointsTrace + '" fill="none" stroke="var(--encre)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    var marqueurs = etapes.map(function (e, i) {
      return marqueurEtape(e, coords[i], e.ordre || (i + 1));
    }).join('');

    var svg = $('svg-carte');
    svg.setAttribute('viewBox', '0 0 ' + LARGEUR + ' ' + HAUTEUR);
    svg.innerHTML = nord + trace + marqueurs;

    var dep = data.depart && data.depart.nom ? data.depart.nom : etapes[0].nom;
    var arr = data.arrivee && data.arrivee.nom ? data.arrivee.nom : etapes[etapes.length - 1].nom;
    $('t-carte').textContent = dep + ' → ' + arr;
  }

  function afficherErreur(e) {
    $('t-carte').textContent = 'Carte indisponible.';
    var err = $('erreur-carte');
    err.innerHTML = '⚠ Données indisponibles. ' + N2I.esc((e && e.message) || 'Réessayez plus tard.');
    err.hidden = false;
  }

  N2I.api('/api/parcours').then(dessinerParcours).catch(afficherErreur);
})();
