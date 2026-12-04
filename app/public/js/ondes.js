// Ondes : les courbes de niveau dessinées dans chaque en-tête (v2).
// propriétaire : Timothé, rôle R1 (tâche R1-09) — seul R1 modifie ce fichier.
// Chargé sur toutes les pages par js/app.js, après le chargement du DOM.
// Générateur repris de topo() dans docs/design/charte-graphique.html :
// chaque contour est la même forme agrandie, donc les courbes ne se croisent jamais.
// Aucune couleur ici : stroke="currentColor", la couleur vient de .ondes dans charte.css.
(function () {
  'use strict';
  var W = 390, H = 240, PTS = 72, NS = 'http://www.w3.org/2000/svg';

  // Petit générateur pseudo-aléatoire : même page = mêmes ondes à chaque visite.
  function alea(graine) {
    var s = graine % 233280;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function hacher(texte) {
    var h = 7;
    for (var i = 0; i < texte.length; i++) h = (h * 31 + texte.charCodeAt(i)) % 233280;
    return h;
  }
  function n1(x) { return x.toFixed(1); }

  // Un foyer : n contours imbriqués autour de (cx, cy), lissés (Catmull-Rom -> Bézier).
  function foyer(cx, cy, n, pas, graine, aplat) {
    var ph = [graine * 1.7, graine * 2.9, graine * 4.3, graine * 0.8], s = '';
    function f(a) { return 1 + 0.13 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1]) + 0.04 * Math.sin(5 * a + ph[2]); }
    for (var i = 1; i <= n; i++) {
      var p = [];
      for (var k = 0; k < PTS; k++) {
        var a = k / PTS * Math.PI * 2, r = i * pas * f(a) + i * pas * 0.08 * Math.sin(a + ph[3]);
        p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * aplat]);
      }
      var d = 'M' + n1(p[0][0]) + ',' + n1(p[0][1]);
      for (k = 0; k < PTS; k++) {
        var p0 = p[(k - 1 + PTS) % PTS], p1 = p[k], p2 = p[(k + 1) % PTS], p3 = p[(k + 2) % PTS];
        d += 'C' + n1(p1[0] + (p2[0] - p0[0]) / 6) + ',' + n1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
          n1(p2[0] - (p3[0] - p1[0]) / 6) + ',' + n1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + n1(p2[0]) + ',' + n1(p2[1]);
      }
      s += '<path vector-effect="non-scaling-stroke" d="' + d + 'Z"/>';
    }
    return s;
  }

  // 2 ou 3 foyers de 6 à 8 courbes, répartis sur la largeur de l'en-tête.
  function dessiner(entete, index) {
    if (entete.querySelector(':scope > .ondes')) return;
    var r = alea(hacher(location.pathname + '#' + index));
    var nb = 2 + (r() < 0.5 ? 1 : 0), s = '';
    for (var i = 0; i < nb; i++) {
      var cx = (i + 0.2 + r() * 0.6) / nb * W, cy = H * (0.15 + r() * 0.7);
      s += foyer(cx, cy, 6 + Math.floor(r() * 3), 14 + r() * 8, 1 + r() * 3, 0.55 + r() * 0.15);
    }
    var svg = document.createElementNS(NS, 'svg');
    var attrs = { 'class': 'ondes', 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 ' + W + ' ' + H,
      preserveAspectRatio: 'xMidYMid slice', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' };
    for (var cle in attrs) svg.setAttribute(cle, attrs[cle]);
    svg.innerHTML = s;
    entete.insertBefore(svg, entete.firstChild);
  }

  function tout() { Array.prototype.forEach.call(document.querySelectorAll('.entete'), dessiner); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tout); else tout();
})();
