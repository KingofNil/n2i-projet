// Sélecteur de biome partagé (étape 5 de l'inscription + page Réglages). propriétaire : Jules, rôle R2
// Usage : <link rel="stylesheet" href="/reglages/biomes.css"> et <script src="/reglages/biomes.js"></script>
//   afficherBiomes(conteneur, surChoix?) -> Promise ; surChoix(id) est appelé à chaque choix.
// Données : GET /api/biomes. Textes passés par N2I.esc() ; couleurs acceptées seulement en #RRGGBB.
'use strict';

function afficherBiomes(conteneur, surChoix) {
  var HEX = /^#[0-9a-f]{6}$/i;
  var ROLES = ['encre', 'surface', 'fond', 'alerte'];

  function pastilles(couleurs) {
    return ROLES.map(function (r) {
      var c = couleurs && couleurs[r];
      return HEX.test(c) ? '<span class="biome-pastille" style="background:' + c + '"></span>' : '';
    }).join('');
  }

  function carte(b, choisi) {
    return '<li><button type="button" class="carte biome-carte" data-biome-id="' + N2I.esc(b.id) + '" aria-pressed="' + choisi + '">' +
      '<span class="biome-nom">' + N2I.esc(b.nom) + '</span>' +
      '<span class="biome-vitale">Donnée vitale : ' + N2I.esc(b.donnee_vitale) + '</span>' +
      '<span class="biome-pastilles" aria-hidden="true">' + pastilles(b.couleurs) + '</span>' +
      '<span class="biome-etat"><span aria-hidden="true">✓</span> Choisi</span>' +
      '</button></li>';
  }

  // Met à jour la carte choisie (aria-pressed + coche « Choisi »).
  function marquer(id) {
    var boutons = conteneur.querySelectorAll('.biome-carte');
    for (var i = 0; i < boutons.length; i++) {
      boutons[i].setAttribute('aria-pressed', String(boutons[i].getAttribute('data-biome-id') === id));
    }
  }

  conteneur.innerHTML = '<p class="aide">Chargement des biomes…</p>';

  return N2I.api('/api/biomes').then(function (data) {
    var biomes = (data && data.biomes) || [];
    var actuel = N2I.biome();
    conteneur.innerHTML = '<ul class="liste-biomes" aria-label="Biomes">' +
      biomes.map(function (b) { return carte(b, b.id === actuel); }).join('') + '</ul>';

    conteneur.onclick = function (e) {
      var bouton = e.target.closest('.biome-carte');
      if (!bouton) return;
      var id = bouton.getAttribute('data-biome-id');
      N2I.setBiome(id); // toute la page change de couleur tout de suite
      marquer(id);
      if (typeof surChoix === 'function') surChoix(id);
    };
  }).catch(function (e) {
    conteneur.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span>' +
      '<p><strong>Erreur :</strong> ' + N2I.esc(e.message) + '</p></div>';
  });
}
