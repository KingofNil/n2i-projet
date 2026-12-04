// Écran « Réglages » : mode démo « Me placer à… », puis biome automatique ou forcé. propriétaire : Jules, rôle R2
// Mode démo : N2I.setDemo(id) simule la position dans toute l'appli et pose le biome du lieu ; N2I.setDemo(null) l'arrête.
// Biome automatique : N2I.apiIci('/api/biome') (biome du point, ou null). Interrupteur mémorisé dans localStorage n2i.biome.auto.
// Forcer un biome : le sélecteur de biomes.js ; un choix à la main coupe l'automatique.
// Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var NOMS_BIOMES = { desert: 'Désert', montagne: 'Montagne', jungle: 'Jungle', banquise: 'Banquise', ocean: 'Océan', savane: 'Savane' };
  var BIOMES = Array.isArray(N2I.biomes) ? N2I.biomes : Object.keys(NOMS_BIOMES);
  var conteneurBiomes = document.getElementById('biomes');

  // La coche « Choisi » du sélecteur suit le biome de la page.
  function marquerBiome() {
    var cartes = conteneurBiomes.querySelectorAll('.biome-carte');
    for (var j = 0; j < cartes.length; j++) cartes[j].setAttribute('aria-pressed', String(cartes[j].getAttribute('data-biome-id') === N2I.biome()));
  }

  // ---------- Biome automatique ----------
  var CLE_AUTO = 'n2i.biome.auto';
  var interrupteur = document.getElementById('biome-auto');
  var etatAuto = interrupteur.querySelector('.interrupteur-etat');
  var detecterBouton = document.getElementById('detecter');
  var resultat = document.getElementById('biome-resultat');
  var numero = 0; // seule la dernière détection compte

  function lireAuto() {
    try { return localStorage.getItem(CLE_AUTO) !== 'false'; } catch (e) { return true; } // true par défaut
  }
  var auto = lireAuto();

  function poserAuto(valeur) {
    auto = valeur;
    try { localStorage.setItem(CLE_AUTO, String(valeur)); } catch (e) { /* stockage interdit : l'écran suit quand même */ }
    montrerAuto();
  }

  function montrerAuto() {
    interrupteur.setAttribute('aria-checked', String(auto));
    etatAuto.textContent = auto ? 'Activé' : 'Coupé';
    detecterBouton.hidden = !auto;
  }

  // Icône + phrase, puis le détail éventuel (la raison du serveur).
  function dire(icone, texte, detail) {
    resultat.innerHTML = '<div class="carte biome-message"><span aria-hidden="true">' + icone + '</span><div>' +
      '<p><strong>' + N2I.esc(texte) + '</strong></p>' +
      (detail ? '<p>' + N2I.esc(detail) + '</p>' : '') + '</div></div>';
  }

  function direErreur(texte) {
    resultat.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span><p><strong>' + N2I.esc(texte) + '</strong></p></div>';
  }

  function detecter() {
    var n = ++numero;
    detecterBouton.disabled = true;
    dire('⏳', 'Détection du biome en cours…');
    var requete = typeof N2I.apiIci === 'function' ? N2I.apiIci('/api/biome') : Promise.reject(new Error('apiIci absent'));
    requete.then(function (r) {
      if (n !== numero || !auto) return; // forcé ou relancé entre-temps
      var b = r && r.biome;
      var raison = r && typeof r.raison === 'string' ? r.raison : '';
      if (b && BIOMES.indexOf(b) >= 0) {
        N2I.setBiome(b);
        dire('✓', 'Biome détecté : ' + (NOMS_BIOMES[b] || b) + '.', raison);
      } else {
        dire('=', 'Biome inchangé.', raison); // null : on garde le biome actuel
      }
      marquerBiome();
    }).catch(function () {
      if (n !== numero || !auto) return;
      direErreur('Détection impossible. Biome inchangé.');
    }).then(function () {
      if (n === numero) detecterBouton.disabled = false;
    });
  }

  interrupteur.addEventListener('click', function () {
    poserAuto(!auto);
    if (auto) detecter();
    else { numero++; detecterBouton.disabled = false; dire('○', 'Automatique coupé. Choisissez un biome plus bas.'); }
  });
  detecterBouton.addEventListener('click', detecter);

  // Forcer un biome : le choix à la main coupe l'automatique.
  function forcer() {
    numero++; // une détection en cours ne l'écrasera pas
    detecterBouton.disabled = false;
    if (auto) poserAuto(false);
    dire('✓', "Biome forcé. L'automatique est coupé.");
    marquerDemo();
  }

  // ---------- Me placer à… (mode démo) ----------
  var listeDemo = document.getElementById('lieux-demo');
  var arretDemo = document.getElementById('demo-arret');
  var etatDemo = document.getElementById('demo-etat');
  var lieuxDemo = Array.isArray(N2I.lieuxDemo) ? N2I.lieuxDemo : [];
  var demoDispo = lieuxDemo.length > 0 && typeof N2I.setDemo === 'function' && typeof N2I.demo === 'function';

  // Le lieu actif : aria-pressed + coche « Actif » ; la phrase sous la liste ; la coche du biome choisi.
  function marquerDemo() {
    marquerBiome();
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
      if (auto) detecter(); // le lieu a changé : on redemande son biome
    });
    arretDemo.addEventListener('click', function () {
      N2I.setDemo(null);
      marquerDemo();
      if (auto) detecter();
    });
  }

  // ---------- Ouverture de la page ----------
  montrerAuto();
  marquerDemo();
  afficherBiomes(conteneurBiomes, forcer).then(marquerBiome);
  if (auto) detecter();
})();
