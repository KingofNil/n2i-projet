// Socle commun à toutes les pages : biome, navigation, appels API, échappement.
// propriétaire : Maixent, rôle R1 — FICHIER GELÉ (demander à R1 pour toute modification).
//
// Chaque page l'inclut dans <head> :  <script src="/js/app.js"></script>
// Puis utilise l'objet global N2I :
//   await N2I.api('/api/meteo')                 -> données JSON (lève une erreur lisible sinon)
//   await N2I.api('/api/tests', { body: {...} }) -> POST JSON
//   N2I.esc(texte)                              -> texte échappé pour innerHTML
//   N2I.biome() / N2I.setBiome('montagne')      -> lire / changer le biome (mémorisé)
//   N2I.profil()                                -> profil local (localStorage) ou null
//
// Ce fichier charge aussi /js/suivi.js (R5 : position, immobilité) et enregistre /sw.js (R3 : hors connexion).

(function () {
  'use strict';
  var CLE_BIOME = 'n2i.biome';
  var CLE_PROFIL = 'n2i.profil';
  var BIOMES = ['desert', 'montagne', 'jungle', 'banquise', 'ocean', 'savane'];

  function lire(cle) { try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; } }

  // 1. Biome : appliqué tout de suite, avant l'affichage (pas de flash de couleur).
  var biome = lire(CLE_BIOME);
  if (BIOMES.indexOf(biome) < 0) biome = 'desert';
  document.documentElement.setAttribute('data-biome', biome);

  var ICONES = {
    accueil: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    meteo: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    carte: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    sac: '<path d="M6 8h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM9 8V6a3 3 0 0 1 6 0v2M8 14h8"/>',
    taches: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'
  };
  var ONGLETS = [
    ['accueil', 'Accueil', '/accueil/'], ['meteo', 'Météo', '/meteo/'], ['carte', 'Carte', '/carte/'],
    ['sac', 'Sac', '/sac/'], ['taches', 'Tâches', '/taches/']
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function nav() {
    var app = document.querySelector('.app');
    if (!app || app.classList.contains('sans-nav')) return;
    var ici = location.pathname;
    var html = '<nav class="nav" aria-label="Navigation principale"><ul>' + ONGLETS.map(function (o) {
      var actif = ici.indexOf(o[2]) === 0 ? ' aria-current="page"' : '';
      return '<li><a href="' + o[2] + '"' + actif + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[o[0]] + '</svg>' + o[1] + '</a></li>';
    }).join('') + '</ul></nav>';
    app.insertAdjacentHTML('afterend', html);
  }

  function api(chemin, options) {
    options = options || {};
    var init = { method: options.method || (options.body ? 'POST' : 'GET'), headers: { Accept: 'application/json' } };
    if (options.body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.body); }
    return fetch(chemin, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error(data.erreur || ('Erreur ' + r.status + '.'));
        return data;
      });
    }, function () { throw new Error('Pas de réseau. Réessayez plus tard.'); });
  }

  window.N2I = {
    api: api,
    esc: esc,
    biomes: BIOMES,
    biome: function () { return document.documentElement.getAttribute('data-biome'); },
    setBiome: function (b) {
      if (BIOMES.indexOf(b) < 0) return;
      localStorage.setItem(CLE_BIOME, JSON.stringify(b));
      document.documentElement.setAttribute('data-biome', b);
    },
    profil: function () { return lire(CLE_PROFIL); },
    setProfil: function (p) { localStorage.setItem(CLE_PROFIL, JSON.stringify(p)); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    nav();
    var s = document.createElement('script'); s.src = '/js/suivi.js'; s.defer = true; document.head.appendChild(s);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
})();
