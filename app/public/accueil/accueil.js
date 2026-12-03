// Écran « Accueil » (cockpit). propriétaire : Arthur C. (R3), tâche R3-01
// Données : voir contracts/api.md. Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };

  // En-tête : « Jour 3 sur 121 », chiffre vital (température) et résumé.
  function afficherEntete(profil, meteo) {
    var m = profil.mission || {};
    $('jour').innerHTML = 'Jour ' + N2I.esc(m.jour) + ' sur ' + N2I.esc(m.duree_jours);
    $('chiffre').innerHTML = N2I.esc(meteo.actuel.temperature_c) + ' °C';
    $('resume').innerHTML = N2I.esc(meteo.actuel.resume);
  }

  function afficherErreur(e) {
    $('entete').classList.add('erreur');
    $('jour').textContent = 'Données indisponibles';
    $('chiffre').textContent = '⚠ Erreur';
    $('resume').innerHTML = N2I.esc((e && e.message) || 'Erreur inconnue. Réessayez.');
  }

  // Bouton « Appeler le QG » : lien tel: vers urgences.qg.telephone.
  // Le bouton reste visible même si la donnée manque (il est alors grisé).
  function afficherQG(urgences) {
    var tel = String((urgences && urgences.qg && urgences.qg.telephone) || '').replace(/[^+\d]/g, '');
    if (!tel) throw new Error('Pas de numéro.');
    var b = $('appel-qg');
    b.setAttribute('href', 'tel:' + tel);
    b.removeAttribute('aria-disabled');
  }

  function afficherIndisponible() {
    var m = $('message');
    m.innerHTML = '⚠ Données indisponibles. Réessayez plus tard.';
    m.hidden = false;
  }

  // Les données arrivent en parallèle.
  Promise.all([N2I.api('/api/profil'), N2I.api('/api/meteo')])
    .then(function (r) { afficherEntete(r[0], r[1]); })
    .catch(afficherErreur);

  // Le numéro du QG est indépendant : une panne météo ne le bloque pas.
  N2I.api('/api/urgences').then(afficherQG).catch(afficherIndisponible);

  // Alerte la plus grave : danger > attention > info.
  var NIVEAUX = {
    danger: { rang: 3, mot: 'Danger', icone: '⚠' },
    attention: { rang: 2, mot: 'Attention', icone: '!' },
    info: { rang: 1, mot: 'Info', icone: 'ℹ' }
  };
  var INDISPO = '<p>⚠ Données indisponibles. Réessayez plus tard.</p>';

  function afficherAlerte(data) {
    var liste = (data && data.alertes) || [];
    var pire = null;
    liste.forEach(function (a) {
      var r = (NIVEAUX[a.niveau] || { rang: 0 }).rang;
      if (!pire || r > pire.rang) pire = { rang: r, alerte: a };
    });
    var zone = $('alerte');
    if (!pire) { zone.innerHTML = '<p class="carte">✔ Aucune alerte. Continuez prudemment.</p>'; return; }
    var a = pire.alerte, n = NIVEAUX[a.niveau] || { mot: 'Alerte', icone: '!' };
    zone.innerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">' + n.icone + '</span>' +
      '<div class="alerte-corps"><strong>' + N2I.esc(n.mot) + ' : ' + N2I.esc(a.titre) + '</strong>' +
      '<p>' + N2I.esc(a.consigne) + '</p></div></div>';
  }

  // Prochaine étape : première étape du parcours.
  function afficherEtape(data) {
    var e = ((data && data.etapes) || [])[0];
    if (!e) throw new Error('Pas d\'étape.');
    $('etape').innerHTML = '<h2 id="t-etape">Prochaine étape</h2>' +
      '<p class="grand">' + N2I.esc(e.nom) + '</p>' +
      '<p>Jour ' + N2I.esc(e.jour) + '. ' + N2I.esc(e.consigne) + '</p>';
  }

  // Eau : article « eau » des stocks.
  function afficherEau(data) {
    var a = ((data && data.articles) || []).filter(function (x) { return x.id === 'eau'; })[0];
    if (!a) throw new Error('Pas d\'eau.');
    $('eau').innerHTML = '<h2 id="t-eau">Eau</h2>' +
      '<p class="grand">' + N2I.esc(a.quantite) + ' ' + N2I.esc(a.unite) + '</p>' +
      '<p>En stock.</p>';
  }

  function enPanne(id, titre) {
    return function () { $(id).innerHTML = '<h2>' + titre + '</h2>' + INDISPO; };
  }

  N2I.api('/api/alertes').then(afficherAlerte).catch(function () { $('alerte').innerHTML = '<p class="alerte">⚠ Alertes indisponibles. Réessayez plus tard.</p>'; });
  N2I.api('/api/parcours').then(afficherEtape).catch(enPanne('etape', 'Prochaine étape'));
  N2I.api('/api/stocks').then(afficherEau).catch(enPanne('eau', 'Eau'));
})();
