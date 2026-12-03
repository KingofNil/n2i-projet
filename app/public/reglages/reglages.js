// Écran « Réglages » : choix du biome, à la main ou selon la position. propriétaire : Jules, rôle R2
// Le sélecteur vient de biomes.js (partagé avec l'étape 5 de l'inscription).
// Position : navigator.geolocation, puis la zone de GET /api/biomes qui contient le point.
// Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var conteneurBiomes = document.getElementById('biomes');
  var bouton = document.getElementById('ma-position');
  var resultat = document.getElementById('position-resultat');

  afficherBiomes(conteneurBiomes);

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
