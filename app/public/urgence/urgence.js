// Écran « Urgence » v2. propriétaire : Arthur P., tâche R5-10
// Données : GET /api/secours, /api/urgences/proche, /api/suivi/statut, POST /api/centre/alerte.
// Le 112 et les 5 situations sont dans le HTML : ils marchent même sans réseau.
'use strict';

(function () {
  var CLE_SECOURS = 'n2i.secours';
  var CLE_MEDICAL = 'n2i.medical';
  var appelGeneral = document.getElementById('appel-general');
  var libelleGeneral = document.getElementById('libelle-general');
  var autresNumeros = document.getElementById('autres-numeros');
  var qg = document.getElementById('appel-qg');
  var smsSecours = document.getElementById('sms-secours');
  var message = document.getElementById('message');
  var blocPos = document.getElementById('bloc-position');
  var blocHopital = document.getElementById('bloc-hopital');
  var blocMedical = document.getElementById('bloc-medical');
  var resultat = document.getElementById('resultat');
  var suivi = document.getElementById('suivi');
  var boutons = document.querySelectorAll('[data-situation]');
  var NOMS = { chaleur: 'Chaleur', blessure: 'Blessure', serpent: 'Serpent', scorpion: 'Scorpion', perdu: 'Perdu' };
  var dernier = 0;

  var ICONES = {
    tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    attention: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
    alerte: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>'
  };
  function icone(nom) { return '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[nom] + '</svg>'; }
  function numero(tel) { return String(tel == null ? '' : tel).replace(/[^+\d]/g, ''); }
  function textePropre(v) { return typeof v === 'string' ? v.trim() : ''; }

  function alerteHtml(texte, titre) {
    return '<div class="alerte"><span aria-hidden="true">⚠</span><p>' +
      (titre ? '<strong>' + N2I.esc(titre) + '</strong> ' : '') +
      N2I.esc(texte) + '</p></div>';
  }
  function alerte(zone, texte, titre) { zone.innerHTML = alerteHtml(texte, titre); }

  function lireJson(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; }
  }
  function sauverCacheSecours(s) {
    try { localStorage.setItem(CLE_SECOURS, JSON.stringify(s)); } catch (e) {}
  }

  function copierTexte(texte, btn) {
    var ok = function () { btn.textContent = 'Copié'; setTimeout(function () { btn.textContent = 'Copier'; }, 2000); };
    // Presse-papiers refusé : on essaie la sélection ; sinon on le dit.
    var parSelection = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = texte; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var fait = document.execCommand('copy'); ta.remove();
        if (fait) ok(); else btn.textContent = 'Copie impossible';
      } catch (e) { btn.textContent = 'Copie impossible'; }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texte).then(ok).catch(parSelection);
      return;
    }
    parSelection();
  }

  // 0. Alerte SOS déclenchée par appui long (?sos=1)
  var params = new URLSearchParams(location.search);
  var sosActif = params.get('sos') === '1';
  // Message tout de suite (le GPS peut mettre 6 s), et un bouton pour renvoyer si l'alerte n'est pas partie.
  function envoyerSos() {
    alerte(message, "Envoi de l'alerte au QG…");
    N2I.position().then(function (pos) {
      var coords = pos.lat.toFixed(4) + ', ' + pos.lon.toFixed(4);
      var prefixe = pos.source === 'demo' ? '[DÉMO] ' : '';
      return N2I.api('/api/centre/alerte', {
        body: { type: 'sos', message: prefixe + 'SOS. Position : ' + coords + '.' }
      });
    }).then(function () {
      alerte(message, 'Alerte envoyée au QG.');
    }).catch(function () {
      message.innerHTML = alerteHtml('Alerte non envoyée. Appelez le 112.') +
        "<button type='button' class='bouton' id='sos-renvoyer'>Renvoyer l'alerte</button>";
      document.getElementById('sos-renvoyer').addEventListener('click', envoyerSos);
    });
  }
  if (sosActif) {
    params.delete('sos');
    var q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
    envoyerSos();
  }

  function afficherAppels(s) {
    var nums = (s && s.numeros) || {};
    var gen = numero(nums.general) || '112';
    appelGeneral.href = 'tel:' + gen;
    libelleGeneral.textContent = 'Appeler le ' + gen;

    var autres = [];
    [['police', 'Police'], ['ambulance', 'Ambulance'], ['pompiers', 'Pompiers']].forEach(function (pair) {
      var n = numero(nums[pair[0]]);
      if (n) autres.push('<a class="bouton-2" href="tel:' + N2I.esc(n) + '">' + N2I.esc(pair[1]) + ' · ' + N2I.esc(n) + '</a>');
    });
    if (nums.mer) {
      autres.push('<p class="mer-info">En mer : ' + N2I.esc(nums.mer) + '</p>');
    }
    autresNumeros.innerHTML = autres.join('');

    var telQg = numero(s && s.qg && s.qg.telephone);
    if (telQg) {
      qg.href = 'tel:' + telQg;
      qg.removeAttribute('aria-disabled');
    }
  }

  function afficherPosition(p, s) {
    var coords = p.lat.toFixed(4) + ', ' + p.lon.toFixed(4);
    var paysTxt = s === undefined ? 'Recherche du pays…' : s && s.pays && s.pays.nom
      ? s.pays.nom
      : (s && s.numeros && s.numeros.mer ? 'En mer' : 'Pays inconnu');
    var avert = '';
    if (p.source === 'demo') {
      avert = alerteHtml('Position simulée (mode démo). Ce ne sont pas vos vraies coordonnées.', 'Attention.');
    } else if (p.source === 'memoire' || p.source === 'defaut') {
      avert = alerteHtml('Position approximative.', 'Attention.');
    }
    blocPos.innerHTML =
      '<p class="coords">' + N2I.esc(coords) + '</p>' +
      '<p>' + N2I.esc(paysTxt) + '</p>' +
      avert +
      '<div class="actions-carte"><button type="button" class="bouton-2" id="btn-copier">Copier</button></div>';
    document.getElementById('btn-copier').addEventListener('click', function () {
      copierTexte(coords, this);
    });
  }

  function afficherHopital(s) {
    var h = s && s.hopital;
    if (!h || !isFinite(Number(h.distance_km)) || !isFinite(Number(h.lat)) || !isFinite(Number(h.lon))) {
      blocHopital.innerHTML = '<p>Aucun hôpital à moins de 300 km.</p>';
      return;
    }
    var km = Number(h.distance_km).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    var tel = numero(h.telephone);
    var geo = 'geo:' + h.lat + ',' + h.lon;
    blocHopital.innerHTML =
      '<h3>' + N2I.esc(h.nom) + '</h3>' +
      '<p>À ' + N2I.esc(km) + ' km.</p>' +
      '<div class="actions-carte">' +
        (tel ? '<a class="bouton" href="tel:' + N2I.esc(tel) + '">' + icone('tel') + 'Appeler</a>' : '') +
        '<a class="bouton-2" href="' + N2I.esc(geo) + '">Ouvrir dans une carte</a>' +
      '</div>';
  }

  function afficherMedical(med) {
    if (!med) {
      blocMedical.innerHTML = '<p>Aucune fiche médicale. Remplissez-la à l\'inscription.</p>';
      return;
    }
    var lignes = [];
    if (textePropre(med.groupe)) lignes.push('<p><strong>Groupe sanguin :</strong> ' + N2I.esc(med.groupe) + '</p>');
    if (textePropre(med.allergies)) lignes.push('<p><strong>Allergies :</strong> ' + N2I.esc(med.allergies) + '</p>');
    if (textePropre(med.traitements)) lignes.push('<p><strong>Traitements :</strong> ' + N2I.esc(med.traitements) + '</p>');
    var nomC = textePropre(med.contact_nom);
    var telC = numero(med.contact_tel);
    if (nomC || telC) {
      lignes.push('<p><strong>Contact proche :</strong> ' + N2I.esc(nomC || telC) + '</p>');
      if (telC) {
        lignes.push('<a class="bouton-2" href="tel:' + N2I.esc(telC) + '">' + icone('tel') + 'Appeler le contact</a>');
      }
    }
    blocMedical.innerHTML = lignes.length
      ? lignes.join('')
      : '<p>Aucune fiche médicale. Remplissez-la à l\'inscription.</p>';
  }

  function preparerSms(p, s, med) {
    var tel = numero(med && med.contact_tel) || numero(s && s.qg && s.qg.telephone);
    var profil = N2I.profil();
    var identite = profil ? [textePropre(profil.prenom), textePropre(profil.nom)].filter(Boolean).join(' ') : '';
    var lat4 = p.lat.toFixed(4);
    var lon4 = p.lon.toFixed(4);
    var pays = s && s.pays && s.pays.nom ? ' (' + s.pays.nom + ')' : '';

    var morceaux = [(p.source === 'demo' ? '[DÉMO] ' : '') + 'SOS.'];
    if (identite) morceaux.push('Je suis ' + identite + '.');
    morceaux.push('Position : ' + lat4 + ', ' + lon4 + pays + '.');
    morceaux.push('Carte : https://www.openstreetmap.org/?mlat=' + lat4 + '&mlon=' + lon4);
    if (med && textePropre(med.groupe)) morceaux.push('Groupe sanguin : ' + textePropre(med.groupe) + '.');
    if (med && textePropre(med.allergies)) morceaux.push('Allergies : ' + textePropre(med.allergies) + '.');
    if (med && textePropre(med.traitements)) morceaux.push('Traitements : ' + textePropre(med.traitements) + '.');

    smsSecours.href = 'sms:' + tel + '?body=' + encodeURIComponent(morceaux.join(' '));
  }

  var med = lireJson(CLE_MEDICAL);
  afficherMedical(med);

  // Coordonnées et SMS tout de suite : les secours (pays, hôpital) peuvent mettre 8 s à répondre.
  N2I.position().then(function (p) {
    if (blocPos.querySelector('.coords')) return;
    afficherPosition(p, undefined);
    preparerSms(p, null, med);
  });

  // 1. Chargement secours + position (avec cache hors ligne n2i.secours)
  Promise.all([N2I.position(), N2I.apiIci('/api/secours').then(function (s) {
    sauverCacheSecours(s);
    return { s: s, cache: false };
  }).catch(function (e) {
    var c = lireJson(CLE_SECOURS);
    if (c) return { s: c, cache: true, err: e };
    throw e;
  })]).then(function (res) {
    var p = res[0];
    var s = res[1].s;
    if (res[1].cache && !sosActif) alerte(message, 'Hors ligne. Derniers secours affichés.', 'Attention.');
    afficherAppels(s);
    afficherPosition(p, s);
    afficherHopital(s);
    preparerSms(p, s, med);
  }).catch(function (e) {
    if (!sosActif) alerte(message, 'Secours indisponibles. Appelez le 112. ' + (e && e.message ? e.message : ''), 'Attention.');
    N2I.position().then(function (p) {
      afficherPosition(p, null);
      preparerSms(p, null, med);
    });
    blocHopital.innerHTML = '<p>Hôpital indisponible hors ligne.</p>';
  });

  // 2. Situations v1
  function afficherCentre(situation, pos, r) {
    // Un centre d'exemple à des milliers de km n'aide personne : on renvoie vers les numéros du haut.
    if (!(Number(r.distance_km) <= 300)) {
      alerte(resultat, 'Aucun centre adapté à moins de 300 km. Appelez le numéro en haut.', NOMS[situation] + '.');
      return;
    }
    var c = r.centre || {};
    var tel = numero(c.telephone);
    var km = Number(r.distance_km).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    resultat.innerHTML =
      '<div class="carte">' +
        '<p class="aide">' + N2I.esc(NOMS[situation]) + ' · ' + N2I.esc(pos.nom || ({ gps: 'Position GPS', memoire: 'Dernière position connue', demo: 'Position simulée' })[pos.source] || 'Position par défaut') + '</p>' +
        '<h3>' + N2I.esc(c.nom) + '</h3>' +
        '<p>À ' + N2I.esc(km) + ' km. ' + N2I.esc(r.raison) + '</p>' +
        (tel
          ? '<a class="bouton" href="tel:' + N2I.esc(tel) + '">' + icone('tel') + 'Appeler</a>'
          : '<p><strong>Numéro absent.</strong> Appelez le 112.</p>') +
      '</div>';
  }

  function choisir(situation, bouton) {
    var moi = ++dernier;
    boutons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === bouton)); });
    resultat.innerHTML = '<p class="aide">Recherche du centre le plus proche…</p>';
    N2I.position().then(function (pos) {
      var q = '/api/urgences/proche?lat=' + encodeURIComponent(pos.lat) + '&lon=' + encodeURIComponent(pos.lon) +
        '&situation=' + encodeURIComponent(situation);
      return N2I.api(q).then(function (r) { if (moi === dernier) afficherCentre(situation, pos, r); });
    }).catch(function (e) {
      if (moi !== dernier) return;
      alerte(resultat, 'Centre introuvable. Appelez le 112. ' + (e && e.message ? e.message : ''), 'Attention.');
    });
  }

  boutons.forEach(function (b) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-situation'), b); });
  });

  // 3. État du suivi
  var ETATS = { ok: ['ok', 'OK'], attention: ['attention', 'Attention'], alerte: ['alerte', 'Alerte'] };
  N2I.api('/api/suivi/statut').then(function (s) {
    var e = ETATS[s.etat] || ETATS.attention;
    suivi.innerHTML = '<div class="carte"><p><span class="pastille">' + icone(e[0]) + N2I.esc(e[1]) + '</span></p>' +
      '<p>' + N2I.esc(s.message) + '</p></div>';
  }).catch(function (e) {
    alerte(suivi, 'Suivi indisponible. ' + (e && e.message ? e.message : ''), 'Attention.');
  });
})();
