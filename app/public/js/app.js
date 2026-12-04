// Socle commun à toutes les pages : biome, position, navigation, bouton SOS, appels API, échappement.
// propriétaire : R0 — FICHIER GELÉ (personne ne le modifie : demandez à Jules, qui pilote R0).
//
// Chaque page l'inclut dans <head> :  <script src="/js/app.js"></script>
// Puis utilise l'objet global N2I :
//   await N2I.api('/api/plan')                   -> données JSON (lève une erreur lisible sinon)
//   await N2I.api('/api/tests', { body: {...} }) -> POST JSON
//   N2I.esc(texte)                               -> texte échappé pour innerHTML
//   N2I.biome() / N2I.setBiome('montagne')       -> lire / changer le biome (mémorisé)
//   N2I.profil() / N2I.setProfil(p)              -> profil local (localStorage) ou null
//
// V2 — la position, la même pour toute l'appli :
//   await N2I.position()        -> { lat, lon, source, nom?, precision_m? } — ne lève JAMAIS d'erreur.
//                                  source : 'demo' (lieu simulé), 'gps', 'memoire' (dernière connue), 'defaut' (Sossusvlei)
//   await N2I.apiIci('/api/meteo') -> comme N2I.api, en ajoutant ?lat=…&lon=… de N2I.position()
//   N2I.lieuxDemo               -> les 6 lieux du mode démo [{ id, nom, pays, lat, lon, biome }]
//   N2I.demo()                  -> le lieu simulé en cours, ou null
//   N2I.setDemo('mont-blanc')   -> « Me placer à… » : simule la position ET pose le biome du lieu ; N2I.setDemo(null) arrête
//
// Ce fichier pose aussi la barre du bas (Accueil · Trajet · Météo · Sac · Routine), le bouton SOS flottant
// (appui de 2 s -> /urgence/?sos=1), charge /js/ondes.js (R1) et /js/suivi.js (R5), et enregistre /sw.js (R3).

(function () {
  'use strict';
  var CLE_BIOME = 'n2i.biome';
  var CLE_PROFIL = 'n2i.profil';
  var CLE_DEMO = 'n2i.demo';
  var CLE_POSITION = 'n2i.position';
  var BIOMES = ['desert', 'montagne', 'jungle', 'banquise', 'ocean', 'savane'];
  var LIEUX_DEMO = [
    { id: 'sossusvlei', nom: 'Sossusvlei', pays: 'Namibie', lat: -24.7275, lon: 15.342, biome: 'desert' },
    { id: 'mont-blanc', nom: 'Mont-Blanc', pays: 'France', lat: 45.855, lon: 6.83, biome: 'montagne' },
    { id: 'amazonie', nom: 'Amazonie', pays: 'Brésil', lat: -3.4653, lon: -62.2159, biome: 'jungle' },
    { id: 'svalbard', nom: 'Svalbard', pays: 'Norvège', lat: 78.2232, lon: 15.6267, biome: 'banquise' },
    { id: 'atlantique', nom: 'Atlantique', pays: null, lat: 30, lon: -40, biome: 'ocean' },
    { id: 'serengeti', nom: 'Serengeti', pays: 'Tanzanie', lat: -2.3333, lon: 34.8333, biome: 'savane' }
  ];

  function lire(cle) { try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; } }
  function ecrire(cle, valeur) { try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage plein ou interdit */ } }

  // 1. Biome : appliqué tout de suite, avant l'affichage (pas de flash de couleur).
  var biome = lire(CLE_BIOME);
  if (BIOMES.indexOf(biome) < 0) biome = 'desert';
  document.documentElement.setAttribute('data-biome', biome);

  function setBiome(b) {
    if (BIOMES.indexOf(b) < 0) return;
    ecrire(CLE_BIOME, b);
    document.documentElement.setAttribute('data-biome', b);
  }

  var ICONES = {
    accueil: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    trajet: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H14a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h5.5"/>',
    meteo: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    sac: '<path d="M6 8h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM9 8V6a3 3 0 0 1 6 0v2M8 14h8"/>',
    routine: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'
  };
  // [icône, mot, lien, pages où l'onglet est allumé]
  var ONGLETS = [
    ['accueil', 'Accueil', '/accueil/', ['/accueil/']],
    ['trajet', 'Trajet', '/plan/', ['/plan/', '/carte/', '/parcours/']],
    ['meteo', 'Météo', '/meteo/', ['/meteo/']],
    ['sac', 'Sac', '/sac/', ['/sac/', '/stocks/', '/rations/']],
    ['routine', 'Routine', '/taches/', ['/taches/', '/vigilance/']]
  ];

  // Table créée une seule fois (GreenSkill, issue #26) : avant, un objet par caractère échappé.
  var ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ENTITES[c]; });
  }

  function nav(app) {
    var ici = location.pathname;
    var html = '<nav class="nav" aria-label="Navigation principale"><ul>' + ONGLETS.map(function (o) {
      var actif = o[3].some(function (p) { return ici.indexOf(p) === 0; }) ? ' aria-current="page"' : '';
      return '<li><a href="' + o[2] + '"' + actif + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[o[0]] + '</svg>' + o[1] + '</a></li>';
    }).join('') + '</ul></nav>';
    app.insertAdjacentHTML('afterend', html);
  }

  // 2. Bouton SOS flottant, sur toutes les pages sauf l'écran Urgence et l'inscription.
  //    Appui bref : ouvre /urgence/ (rien n'est envoyé). Appui de 2 s : /urgence/?sos=1 (l'écran Urgence alerte le QG).
  function sos(app) {
    var ici = location.pathname;
    if (ici.indexOf('/urgence/') === 0 || ici.indexOf('/inscription/') === 0) return;
    app.insertAdjacentHTML('afterend', '<a class="sos" href="/urgence/" aria-label="SOS. Maintenez 2 secondes pour alerter le QG."><span aria-hidden="true">SOS</span></a>');
    var b = document.querySelector('.sos');
    var minuteur = null;
    function annuler() { if (minuteur) clearTimeout(minuteur); minuteur = null; b.classList.remove('appui'); }
    b.addEventListener('pointerdown', function () {
      annuler();
      b.classList.add('appui');
      // Le lien lui-même passe en ?sos=1 : le clic du relâchement ne remplace plus l'alerte par /urgence/ (réseau lent).
      minuteur = setTimeout(function () { b.setAttribute('href', '/urgence/?sos=1'); location.href = '/urgence/?sos=1'; }, 2000);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { b.addEventListener(e, annuler); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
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

  // 3. Position : mode démo d'abord, puis GPS, puis dernière position connue, puis Sossusvlei.
  function demo() {
    var id = lire(CLE_DEMO);
    for (var i = 0; i < LIEUX_DEMO.length; i++) if (LIEUX_DEMO[i].id === id) return LIEUX_DEMO[i];
    return null;
  }

  function setDemo(id) {
    memo = null;
    if (!id) { try { localStorage.removeItem(CLE_DEMO); } catch (e) { /* rien */ } return null; }
    for (var i = 0; i < LIEUX_DEMO.length; i++) {
      if (LIEUX_DEMO[i].id === id) { ecrire(CLE_DEMO, id); setBiome(LIEUX_DEMO[i].biome); return LIEUX_DEMO[i]; }
    }
    return null;
  }

  var memo = null;   // dernière position GPS : { t, p }, gardée 60 s
  function position() {
    var d = demo();
    if (d) return Promise.resolve({ lat: d.lat, lon: d.lon, source: 'demo', nom: d.nom });
    if (memo && Date.now() - memo.t < 60000) return Promise.resolve(memo.p);
    return new Promise(function (ok) {
      var fini = false;
      function repli() {
        if (fini) return;
        fini = true;
        var m = lire(CLE_POSITION);
        if (m && typeof m.lat === 'number' && typeof m.lon === 'number') ok({ lat: m.lat, lon: m.lon, source: 'memoire', date: m.date });
        else ok({ lat: LIEUX_DEMO[0].lat, lon: LIEUX_DEMO[0].lon, source: 'defaut', nom: LIEUX_DEMO[0].nom });
      }
      // La géolocalisation n'existe qu'en HTTPS (ou sur localhost).
      if (!navigator.geolocation || !window.isSecureContext) return repli();
      setTimeout(repli, 6000);   // si la demande d'autorisation reste sans réponse
      navigator.geolocation.getCurrentPosition(function (g) {
        if (fini) return;
        fini = true;
        var p = { lat: g.coords.latitude, lon: g.coords.longitude, precision_m: Math.round(g.coords.accuracy || 0), source: 'gps' };
        memo = { t: Date.now(), p: p };
        ecrire(CLE_POSITION, { lat: p.lat, lon: p.lon, date: new Date().toISOString() });
        ok(p);
      }, repli, { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 });
    });
  }

  function apiIci(chemin, options) {
    return position().then(function (p) {
      var lien = chemin + (chemin.indexOf('?') < 0 ? '?' : '&') + 'lat=' + p.lat.toFixed(4) + '&lon=' + p.lon.toFixed(4);
      return api(lien, options);
    });
  }

  window.N2I = {
    api: api,
    apiIci: apiIci,
    esc: esc,
    biomes: BIOMES,
    biome: function () { return document.documentElement.getAttribute('data-biome'); },
    setBiome: setBiome,
    profil: function () { return lire(CLE_PROFIL); },
    setProfil: function (p) { ecrire(CLE_PROFIL, p); },
    lieuxDemo: LIEUX_DEMO,
    demo: demo,
    setDemo: setDemo,
    position: position
  };

  function charger(src) { var s = document.createElement('script'); s.src = src; s.defer = true; document.head.appendChild(s); }

  document.addEventListener('DOMContentLoaded', function () {
    var app = document.querySelector('.app');
    if (app) {
      if (!app.classList.contains('sans-nav')) nav(app);
      sos(app);
    }
    charger('/js/ondes.js');
    charger('/js/suivi.js');
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
})();
