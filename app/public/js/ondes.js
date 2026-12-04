// Ondes : les courbes de niveau dessinées dans chaque en-tête (v2).
// propriétaire : Timothé, rôle R1 (tâche R1-09) — seul R1 modifie ce fichier.
// Chargé sur toutes les pages par js/app.js, après le chargement du DOM.
// Générateur repris de topo() dans docs/design/charte-graphique.html :
// chaque contour est la même forme agrandie, donc les courbes ne se croisent jamais.
// Un motif par biome (graine fixe : même dessin à chaque visite). Fondu quand le biome change.
// Aucune couleur ici : stroke="currentColor", la couleur et la dérive viennent de .ondes dans charte.css.
(function () {
  'use strict';
  var W = 390, H = 240, PTS = 72, NS = 'http://www.w3.org/2000/svg', html = document.documentElement;

  // nb : foyers, n : courbes par foyer, pas : écart, aplat : écrasement vertical, rel : relief (irrégularité).
  var MOTIFS = {
    desert:   { nb: 2, n: 7, pas: 22, aplat: 0.35, rel: 1 },   // grandes dunes aplaties
    montagne: { nb: 3, n: 8, pas: 9,  aplat: 0.85, rel: 1.8 }, // sommets serrés
    jungle:   { nb: 7, n: 4, pas: 8,  aplat: 0.75, rel: 1.2 }, // beaucoup de petites collines
    banquise: { nb: 2, n: 5, pas: 32, aplat: 0.6,  rel: 0.5 }, // grandes plaques
    savane:   { nb: 3, n: 5, pas: 15, aplat: 0.5,  rel: 0.6 }, // collines douces et espacées
    ocean:    { houle: true }                                  // lignes presque horizontales
  };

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
  function trait(d) { return '<path vector-effect="non-scaling-stroke" d="' + d + '"/>'; }

  // Un foyer : n contours imbriqués autour de (cx, cy), lissés (Catmull-Rom -> Bézier).
  function foyer(cx, cy, n, pas, graine, aplat, rel) {
    var ph = [graine * 1.7, graine * 2.9, graine * 4.3, graine * 0.8], s = '';
    function f(a) { return 1 + rel * (0.13 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1]) + 0.04 * Math.sin(5 * a + ph[2])); }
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
      s += trait(d + 'Z');
    }
    return s;
  }

  // Houle : la même vague décalée vers le bas à chaque ligne, donc les lignes ne se croisent jamais.
  function houle(r) {
    var ph = r() * 6, s = '';
    for (var y = 12; y < H; y += 22) {
      var d = '';
      for (var x = -10; x <= W + 10; x += 10) {
        var v = y + 5 * Math.sin(x / 47 + ph) + 3 * Math.sin(x / 19 + ph * 2);
        d += (d ? 'L' : 'M') + x + ',' + n1(v);
      }
      s += trait(d);
    }
    return s;
  }

  function motif(index) {
    var biome = html.getAttribute('data-biome'), m = MOTIFS[biome] || MOTIFS.desert;
    var r = alea(hacher((MOTIFS[biome] ? biome : 'desert') + '#' + index));
    if (m.houle) return houle(r);
    var s = '';
    for (var i = 0; i < m.nb; i++) {
      var cx = (i + 0.2 + r() * 0.6) / m.nb * W, cy = H * (0.15 + r() * 0.7);
      s += foyer(cx, cy, m.n, m.pas * (0.85 + r() * 0.3), 1 + r() * 3, m.aplat, m.rel);
    }
    return s;
  }

  function dessiner(entete, index) {
    if (entete.querySelector(':scope > .ondes')) return;
    var svg = document.createElementNS(NS, 'svg');
    var attrs = { 'class': 'ondes', 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 ' + W + ' ' + H,
      preserveAspectRatio: 'xMidYMid slice', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' };
    for (var cle in attrs) svg.setAttribute(cle, attrs[cle]);
    svg.innerHTML = motif(index);
    entete.insertBefore(svg, entete.firstChild);
  }

  function toutes() { return Array.prototype.slice.call(document.querySelectorAll('.entete > .ondes')); }

  // Biome changé : fondu sortant (300 ms), on redessine, fondu entrant (300 ms). Sans animation si demandé.
  var minuteur = null;
  function changerBiome() {
    var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    toutes().forEach(function (svg) { svg.style.opacity = '0'; });
    clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      toutes().forEach(function (svg, i) { svg.innerHTML = motif(i); svg.style.opacity = ''; });
    }, calme ? 0 : 300);
  }

  function demarrer() {
    Array.prototype.forEach.call(document.querySelectorAll('.entete'), dessiner);
    if (window.MutationObserver) new MutationObserver(changerBiome).observe(html, { attributes: true, attributeFilter: ['data-biome'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
