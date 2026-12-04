// Écran « Réglages » : mode démo « Me placer à… », puis choix du biome. propriétaire : Jules, rôle R2
// Mode démo : N2I.setDemo(id) simule la position dans toute l'appli et pose le biome du lieu ; N2I.setDemo(null) l'arrête.
// Le sélecteur de biome vient de biomes.js.
// Position : navigator.geolocation, puis la zone de GET /api/biomes qui contient le point.
// Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var conteneurBiomes = document.getElementById('biomes');

  // ---------- Me placer à… (mode démo) ----------
  var NOMS_BIOMES = { desert: 'Désert', montagne: 'Montagne', jungle: 'Jungle', banquise: 'Banquise', ocean: 'Océan', savane: 'Savane' };
  var listeDemo = document.getElementById('lieux-demo');
  var arretDemo = document.getElementById('demo-arret');
  var etatDemo = document.getElementById('demo-etat');
  var lieuxDemo = Array.isArray(N2I.lieuxDemo) ? N2I.lieuxDemo : [];
  var demoDispo = lieuxDemo.length > 0 && typeof N2I.setDemo === 'function' && typeof N2I.demo === 'function';

  // Le lieu actif : aria-pressed + coche « Actif » ; la phrase sous la liste ; la coche du biome choisi.
  function marquerDemo() {
    var cartes = conteneurBiomes.querySelectorAll('.biome-carte');
    for (var j = 0; j < cartes.length; j++) cartes[j].setAttribute('aria-pressed', String(cartes[j].getAttribute('data-biome-id') === N2I.biome()));
    if (!demoDispo) return;
    var actif = N2I.demo();
    var boutons = listeDemo.querySelectorAll('.lieu-demo');
    for (var i = 0; i < boutons.length; i++) {
      boutons[i].setAttribute('aria-pressed', String(!!actif && boutons[i].getAttribute('data-id') === actif.id));
    }
    etatDemo.textContent = actif ? 'Position simulée : ' + actif.nom + ". Toute l'appli suit." : 'Position réelle.';
    arretDemo.disabled = !actif;
  }

  if (!demoDispo) {
    // Vieux js/app.js en cache : pas de mode démo, mais l'écran ne plante pas.
    listeDemo.hidden = true;
    arretDemo.hidden = true;
    etatDemo.textContent = 'Mode démo indisponible. Rechargez la page.';
  } else {
    listeDemo.innerHTML = lieuxDemo.map(function (l) {
      return '<li><button type="button" class="carte lieu-demo" data-id="' + N2I.esc(l.id) + '" aria-pressed="false">' +
        '<span class="lieu-demo-nom">' + N2I.esc(l.nom) + '</span>' +
        '<span>' + N2I.esc(l.pays || 'En mer') + ' · Biome : ' + N2I.esc(NOMS_BIOMES[l.biome] || l.biome) + '</span>' +
        '<span class="lieu-demo-etat"><span aria-hidden="true">✓</span> Actif</span>' +
        '</button></li>';
    }).join('');
    listeDemo.addEventListener('click', function (e) {
      var b = e.target.closest('.lieu-demo');
      if (!b) return;
      N2I.setDemo(b.getAttribute('data-id')); // position simulée partout + couleur du lieu, tout de suite
      marquerDemo();
    });
    arretDemo.addEventListener('click', function () {
      N2I.setDemo(null);
      marquerDemo();
    });
    marquerDemo();
  }
  var bouton = document.getElementById('ma-position');
  var resultat = document.getElementById('position-resultat');

  afficherBiomes(conteneurBiomes).then(marquerDemo);

  function message(icone, texte) {
    resultat.innerHTML = '<p class="carte position-message"><span aria-hidden="true">' + icone + '</span> ' + N2I.esc(texte) + '</p>';
  }

  function finRecherche() {
    bouton.disabled = false;
  }

  // Premier biome dont la zone contient le point (bornes incluses).
  function biomeDe(biomes, lat, lon) {
    return biomes.filter(function (b) {
      var z = b.zone || {};
      return lat >= z.lat_min && lat <= z.lat_max && lon >= z.lon_min && lon <= z.lon_max;
    })[0] || null;
  }

  function proposer(lat, lon) {
    N2I.api('/api/biomes').then(function (data) {
      var b = biomeDe((data && data.biomes) || [], lat, lon);
      finRecherche();
      if (!b) { message('❓', 'Position inconnue. Choisissez votre biome.'); return; }
      resultat.innerHTML =
        '<p class="carte position-message"><span aria-hidden="true">📍</span> Vous êtes en ' + N2I.esc(b.nom) + '.</p>' +
        '<button type="button" class="bouton" id="appliquer" data-biome-id="' + N2I.esc(b.id) + '">Appliquer ce biome</button>';
      document.getElementById('appliquer').addEventListener('click', function () {
        N2I.setBiome(b.id);
        message('✓', 'Biome appliqué : ' + b.nom + '.');
        afficherBiomes(conteneurBiomes); // la coche « Choisi » suit
      });
    }).catch(function (e) {
      finRecherche();
      resultat.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span>' +
        '<p><strong>Erreur :</strong> ' + N2I.esc(e.message) + '</p></div>';
    });
  }

  bouton.addEventListener('click', function () {
    if (!('geolocation' in navigator)) { message('❓', 'Position inconnue. Choisissez votre biome.'); return; }
    bouton.disabled = true;
    message('⏳', 'Recherche de votre position…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      proposer(pos.coords.latitude, pos.coords.longitude);
    }, function (err) {
      finRecherche();
      if (err.code === err.PERMISSION_DENIED) message('🚫', 'Position refusée. Choisissez votre biome.');
      else message('❓', 'Position inconnue. Choisissez votre biome.');
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
})();
