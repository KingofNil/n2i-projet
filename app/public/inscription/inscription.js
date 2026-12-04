// Écran « Inscription » : stepper en 3 étapes. propriétaire : Jules, rôle R2
// Étapes : 1 Votre compte (mail, téléphone, mot de passe), 2 Votre profil (prénom, nom, âge, poids, taille),
// 3 Votre trajet : départ et arrivée cherchés par GET /api/geo (ou « Partir d'ici »), type, date, heures, rythme.
//   « Créer mon plan » reste inactif tant que départ et arrivée ne sont pas choisis dans la liste.
// « Créer mon plan » : POST /api/profil, POST /api/plan, GET /api/biome du départ, fiche médicale, puis /plan/.
// Profil déjà là : « Refaire seulement mon trajet » (/inscription/?etape=3) n'envoie que le plan.
// Fiche médicale (étape 2, facultative) : champs data-medical sans name, donc jamais envoyés au serveur.
// Elle est gardée seulement sur le téléphone, dans localStorage n2i.medical, une fois l'inscription finie.
// Le mot de passe reste en mémoire seulement : jamais dans localStorage ni dans les logs.
// Les textes passent par textContent ; N2I.esc() si un jour on passe par innerHTML.
'use strict';

(function () {
  var TOTAL = 3;
  var profil = {};
  var etape = 1;

  var form = document.getElementById('stepper');
  var sections = form.querySelectorAll('.etape');
  var progression = document.getElementById('progression');
  var continuer = document.getElementById('continuer');
  var retour = document.getElementById('retour');
  var erreur = document.getElementById('erreur');                // erreur d'envoi, au-dessus des boutons
  var erreurTexte = document.getElementById('erreur-texte');
  var erreurChamp = document.getElementById('erreur-champ');     // erreur de saisie, sous le champ fautif
  var erreurChampTexte = document.getElementById('erreur-champ-texte');
  var mdp = document.getElementById('mot_de_passe');
  var mdpVoir = document.getElementById('mdp-voir');
  var mdpLignes = document.querySelectorAll('#mdp-regles li');

  // Les 4 règles du contrat : 8 caractères, une majuscule, un chiffre, un caractère spécial.
  var REGLES_MDP = {
    longueur: function (v) { return Array.from(v).length >= 8; },
    majuscule: function (v) { return /[A-Z]/.test(v); }, // même règle que l'API
    chiffre: function (v) { return /\d/.test(v); },
    special: function (v) { return /[^\p{L}\p{N}\s]/u.test(v); }
  };
  // Message sous le champ pour la première règle qui manque.
  var MANQUE_MDP = {
    longueur: 'Mot de passe trop court. Mettez 8 caractères au moins.',
    majuscule: 'Il manque une majuscule. Ajoutez-en une.',
    chiffre: 'Il manque un chiffre. Ajoutez-en un.',
    special: 'Il manque un caractère spécial, comme # ou @. Ajoutez-en un.'
  };

  // Met à jour chaque règle en direct (icône + mot).
  function verifierMdp() {
    for (var i = 0; i < mdpLignes.length; i++) {
      var ok = REGLES_MDP[mdpLignes[i].getAttribute('data-regle')](mdp.value);
      mdpLignes[i].classList.toggle('ok', ok);
      mdpLignes[i].querySelector('.mdp-icone').textContent = ok ? '✓' : '✗';
      mdpLignes[i].querySelector('strong').textContent = ok ? 'OK' : 'Manque';
    }
  }

  mdp.addEventListener('input', verifierMdp);
  mdpVoir.addEventListener('click', function () {
    var cache = mdp.type === 'password';
    mdp.type = cache ? 'text' : 'password';
    mdpVoir.textContent = cache ? 'Masquer' : 'Afficher';
    mdpVoir.setAttribute('aria-pressed', String(cache));
  });

  // Règles par champ : renvoie un message (10 mots max. par phrase) si la valeur est fausse.
  function entre(min, max, message) {
    return function (v) {
      var n = Number(v);
      return (v === '' || !isFinite(n) || n < min || n > max) ? message : '';
    };
  }
  var REGLES = {
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : "Ce mail n'est pas valide. Vérifiez le @."; },
    telephone: function (v) {
      if (!/^[+\d\s]+$/.test(v)) return 'Numéro invalide. Gardez chiffres, espaces et +.';
      return v.replace(/\D/g, '').length >= 10 ? '' : "Numéro trop court. Ajoutez l'indicatif.";
    },
    mot_de_passe: function (v) {
      if (!v) return 'Votre mot de passe manque. Choisissez-en un.';
      for (var cle in REGLES_MDP) if (!REGLES_MDP[cle](v)) return MANQUE_MDP[cle];
      return '';
    },
    prenom: function (v) { return v ? '' : 'Votre prénom manque. Écrivez-le ici.'; },
    nom: function (v) { return v ? '' : 'Votre nom manque. Écrivez-le ici.'; },
    age: entre(16, 99, 'Âge entre 16 et 99 ans.'),
    poids_kg: entre(30, 250, 'Poids entre 30 et 250 kg.'),
    taille_cm: entre(100, 230, 'Taille entre 100 et 230 cm.'),
    // Fiche médicale : tout est facultatif ; le téléphone du contact, s'il est rempli, suit la règle du téléphone.
    contact_tel: function (v) { return v ? REGLES.telephone(v) : ''; },
    // Trajet (étape 3)
    date_depart: function (v) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'La date manque. Choisissez un jour.';
      return v < jour(0) ? "Date passée. Choisissez aujourd'hui ou plus tard." : '';
    },
    heures_par_jour: entre(1, 12, 'Heures de marche entre 1 et 12.')
  };

  // Le mot de passe est pris tel quel ; les autres champs sans espaces autour.
  function valeur(champ) {
    return champ.name === 'mot_de_passe' ? champ.value : champ.value.trim();
  }

  function cacherErreurs() {
    erreur.hidden = true;
    erreurChamp.hidden = true;
    var fautifs = form.querySelectorAll('[aria-invalid="true"]');
    for (var i = 0; i < fautifs.length; i++) {
      fautifs[i].removeAttribute('aria-invalid');
      // On retire le lien vers l'erreur, mais on garde l'aide (les règles du mot de passe).
      var aide = (fautifs[i].getAttribute('aria-describedby') || '').replace('erreur-champ', '').trim();
      if (aide) fautifs[i].setAttribute('aria-describedby', aide);
      else fautifs[i].removeAttribute('aria-describedby');
    }
  }

  // Affiche le message juste sous le champ fautif, et y met le focus.
  function montrerErreurChamp(champ, message) {
    champ.closest('.champ').appendChild(erreurChamp);
    erreurChampTexte.textContent = message; // textContent : jamais d'injection HTML
    erreurChamp.hidden = false;
    champ.setAttribute('aria-invalid', 'true');
    var aide = champ.getAttribute('aria-describedby');
    champ.setAttribute('aria-describedby', aide ? 'erreur-champ ' + aide : 'erreur-champ');
    champ.focus();
  }

  // Vérifie les champs de l'étape affichée (fiche médicale comprise) ; s'arrête au premier fautif.
  function valider() {
    cacherErreurs();
    if (etape === TOTAL && !trajetPret()) { majBouton(); return false; }
    var champs = sections[etape - 1].querySelectorAll('[name]:not([type="radio"]), [data-medical], [data-trajet]');
    for (var i = 0; i < champs.length; i++) {
      var regle = REGLES[champs[i].name || champs[i].getAttribute('data-medical') || champs[i].getAttribute('data-trajet')];
      var message = regle ? regle(valeur(champs[i])) : '';
      if (message) {
        montrerErreurChamp(champs[i], message);
        return false;
      }
    }
    return true;
  }

  // Garde dans profil les champs nommés de l'étape affichée.
  function memoriser() {
    var champs = sections[etape - 1].querySelectorAll('[name]:not([type="radio"])');
    for (var i = 0; i < champs.length; i++) profil[champs[i].name] = valeur(champs[i]);
  }

  // Fiche médicale : seulement sur le téléphone, jamais dans le corps de POST /api/profil.
  function garderFicheMedicale() {
    var fiche = {};
    var champs = form.querySelectorAll('[data-medical]');
    for (var i = 0; i < champs.length; i++) fiche[champs[i].getAttribute('data-medical')] = champs[i].value.trim();
    try { localStorage.setItem('n2i.medical', JSON.stringify(fiche)); } catch (e) { /* stockage plein ou interdit */ }
  }

  function montrerErreur(message) {
    erreurTexte.textContent = message; // textContent : jamais d'injection HTML
    erreur.hidden = false;
  }

  var seulTrajet = false;   // « Refaire seulement mon trajet » : le profil existe déjà, on n'envoie que le plan
  var profilEnvoye = false; // un nouvel essai après une erreur ne renvoie pas le profil (remis à false par Retour)

  // Le mot de passe part dans le corps de la requête, mais n'est jamais stocké ni affiché.
  function corpsProfil() {
    var corps = {};
    for (var cle in profil) corps[cle] = profil[cle];
    corps.age = Number(profil.age);
    corps.poids_kg = Number(profil.poids_kg);
    corps.taille_cm = Number(profil.taille_cm);
    corps.biome = N2I.biome(); // le biome du départ arrive juste après, par GET /api/biome
    return corps;
  }

  // Corps de POST /api/plan. Sans poids connu, le serveur prend celui du profil.
  function corpsPlan(poids) {
    var corps = {
      depart: lieux.depart,
      arrivee: lieux.arrivee,
      type: form.querySelector('input[name="type_trajet"]:checked').value,
      date_depart: dateDepart.value,
      heures_par_jour: Number(document.getElementById('heures_par_jour').value),
      rythme: form.querySelector('input[name="rythme"]:checked').value
    };
    if (typeof poids === 'number' && isFinite(poids)) corps.poids_kg = poids;
    return corps;
  }

  // « Créer mon plan » : 1) profil, 2) plan, 3) biome du départ, 4) fiche médicale, 5) l'écran /plan/.
  // Une erreur arrête tout et laisse l'étape 3, sauf celle du biome : on va quand même au plan.
  function envoyer() {
    var depart = lieux.depart;
    cacherErreurs();
    continuer.disabled = true;
    retour.disabled = true;
    continuer.textContent = 'Calcul du plan…'; // jusqu'à une dizaine de secondes

    var etapeProfil = (seulTrajet || profilEnvoye) ? Promise.resolve(N2I.profil()) :
      N2I.api('/api/profil', { body: corpsProfil() }).then(function (reponse) {
        delete reponse.mot_de_passe; // par sécurité : la réponse ne doit jamais l'avoir
        N2I.setProfil(reponse);
        profilEnvoye = true;
        return reponse;
      });

    etapeProfil.then(function (p) {
      return N2I.api('/api/plan', { body: corpsPlan(p && Number(p.poids_kg)) });
    }).then(function () {
      return N2I.api('/api/biome?lat=' + depart.lat + '&lon=' + depart.lon).then(function (d) {
        if (d && d.biome) N2I.setBiome(d.biome); // biome null : on garde le biome actuel
      }).catch(function () { /* biome introuvable : on garde le biome actuel */ });
    }).then(function () {
      if (!seulTrajet) garderFicheMedicale(); // sinon la fiche (vide ici) écraserait l'ancienne
      delete profil.mot_de_passe;
      mdp.value = '';
      location.href = '/plan/';
    }).catch(function (e) {
      montrerErreur(e.message || "Le plan n'a pas été créé. Réessayez.");
      continuer.disabled = false;
      retour.disabled = false;
      continuer.textContent = 'Créer mon plan';
    });
  }

  function afficher(n, focus) {
    etape = n;
    for (var i = 0; i < sections.length; i++) sections[i].hidden = (i !== n - 1);
    progression.textContent = 'Étape ' + n + ' sur ' + TOTAL;
    retour.hidden = (n === 1) || seulTrajet; // trajet seul : pas de retour vers un profil vide
    continuer.textContent = n === TOTAL ? 'Créer mon plan' : 'Continuer';
    continuer.disabled = false;
    if (n === TOTAL) { continuer.setAttribute('aria-describedby', 'plan-aide'); majBouton(); }
    else continuer.removeAttribute('aria-describedby');
    if (focus) sections[n - 1].querySelector('h2').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    memoriser();
    if (!valider()) return; // « Continuer » ne passe pas : le message est sous le champ
    if (etape < TOTAL) afficher(etape + 1, true);
    else envoyer();
  });

  retour.addEventListener('click', function () {
    memoriser(); // Retour n'efface rien
    profilEnvoye = false; // le profil a pu changer : il repartira
    cacherErreurs();
    if (etape > 1) afficher(etape - 1, true);
  });

  // ---------- Étape 3 « Votre trajet » ----------
  var lieux = { depart: null, arrivee: null }; // { nom, lat, lon }, choisis dans la liste
  var planAide = document.getElementById('plan-aide');
  var arriveeLabel = document.getElementById('arrivee-label');
  var partirIci = document.getElementById('partir-ici');
  var dateDepart = document.getElementById('date_depart');

  // Date locale AAAA-MM-JJ, décalée de n jours (aujourd'hui : 0).
  function jour(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  dateDepart.min = jour(0);   // pas avant aujourd'hui
  dateDepart.value = jour(1); // demain par défaut

  function enBoucle() { return form.querySelector('input[name="type_trajet"]:checked').value === 'boucle'; }
  function trajetPret() { return !!(lieux.depart && lieux.arrivee); }

  // « Créer mon plan » : inactif tant qu'un lieu manque, avec la phrase qui dit lequel.
  function majBouton() {
    if (etape !== TOTAL) return;
    continuer.disabled = !trajetPret();
    var manque = [];
    if (!lieux.depart) manque.push('le départ');
    if (!lieux.arrivee) manque.push(enBoucle() ? 'le point le plus loin' : "l'arrivée");
    planAide.textContent = manque.length ? 'Il manque ' + manque.join(' et ') + '. Touchez un lieu dans la liste.' : '';
  }

  // Recherche d'un lieu : 2 lettres au moins, 300 ms après la frappe, 5 résultats au plus.
  // Renvoie la fonction qui choisit un lieu pour ce champ.
  function brancherRecherche(cle) {
    var input = document.getElementById(cle);
    var etat = document.getElementById(cle + '-etat');
    var liste = document.getElementById(cle + '-liste');
    var minuteur = null;
    var numero = 0;     // seule la dernière recherche s'affiche
    var resultats = [];

    function fermer() {
      liste.hidden = true;
      liste.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
    }

    function choisir(lieu, texte) {
      numero++;
      clearTimeout(minuteur);
      lieux[cle] = lieu;
      input.value = lieu.nom;
      fermer();
      etat.textContent = '✓ Choisi : ' + texte + '.';
      majBouton();
    }

    function chercher(q) {
      var n = ++numero;
      etat.textContent = 'Recherche en cours…';
      N2I.api('/api/geo?q=' + encodeURIComponent(q)).then(function (data) {
        if (n !== numero) return;
        resultats = (data && Array.isArray(data.resultats) ? data.resultats : []).filter(function (l) {
          return l && typeof l.nom === 'string' && typeof l.lat === 'number' && typeof l.lon === 'number';
        }).slice(0, 5);
        if (!resultats.length) { fermer(); etat.textContent = 'Aucun lieu trouvé. Essayez un autre nom.'; return; }
        liste.innerHTML = resultats.map(function (l, i) {
          var detail = [l.pays, typeof l.altitude_m === 'number' ? Math.round(l.altitude_m).toLocaleString('fr-FR') + ' m' : '']
            .filter(Boolean).join(' · ');
          return '<li><button type="button" class="lieu-resultat" data-i="' + i + '"><span class="lieu-nom">' + N2I.esc(l.nom) + '</span>' +
            (detail ? '<span class="lieu-detail">' + N2I.esc(detail) + '</span>' : '') + '</button></li>';
        }).join('');
        liste.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        etat.textContent = resultats.length + (resultats.length > 1 ? ' lieux trouvés.' : ' lieu trouvé.') + ' Touchez le bon.';
      }).catch(function (e) {
        if (n !== numero) return;
        fermer();
        etat.textContent = '⚠ Erreur : ' + (e.message || 'La recherche a échoué. Réessayez.');
      });
    }

    input.addEventListener('input', function () {
      lieux[cle] = null; // un lieu tapé à la main ne compte pas : il faut le choisir
      majBouton();
      clearTimeout(minuteur);
      numero++;          // une réponse en retard ne s'affiche plus
      var q = input.value.trim();
      if (Array.from(q).length < 2) { fermer(); etat.textContent = ''; return; }
      minuteur = setTimeout(function () { chercher(q); }, 300);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') e.preventDefault(); // Entrée ne crée pas le plan
      if (e.key === 'Escape' && !liste.hidden) { e.preventDefault(); fermer(); }
    });

    liste.addEventListener('click', function (e) {
      var b = e.target.closest('.lieu-resultat');
      if (!b) return;
      var l = resultats[Number(b.getAttribute('data-i'))];
      choisir({ nom: l.nom, lat: l.lat, lon: l.lon }, l.pays ? l.nom + ', ' + l.pays : l.nom);
      input.focus();
    });

    return choisir;
  }

  var choisirDepart = brancherRecherche('depart');
  brancherRecherche('arrivee');

  // « Partir d'ici » : la position commune de l'appli (démo, GPS, dernière connue, Sossusvlei).
  var SOURCES = { gps: 'GPS', memoire: 'dernière position connue', defaut: 'GPS absent : Sossusvlei' };
  partirIci.addEventListener('click', function () {
    var etat = document.getElementById('depart-etat');
    if (typeof N2I.position !== 'function') { etat.textContent = '⚠ Erreur : Position indisponible. Cherchez un lieu.'; return; }
    partirIci.disabled = true;
    partirIci.textContent = 'Position en cours…';
    Promise.resolve().then(function () { return N2I.position(); }).then(function (p) {
      if (!p || typeof p.lat !== 'number' || typeof p.lon !== 'number') throw new Error('Position introuvable. Cherchez un lieu.');
      var source = p.source === 'demo' ? 'démo : ' + p.nom : SOURCES[p.source];
      choisirDepart({ nom: 'Ma position', lat: p.lat, lon: p.lon }, 'Ma position' + (source ? ' (' + source + ')' : ''));
    }).catch(function (e) {
      etat.textContent = '⚠ Erreur : ' + (e.message || 'Position introuvable. Cherchez un lieu.');
    }).then(function () {
      partirIci.disabled = false;
      partirIci.textContent = "Partir d'ici";
    });
  });

  // En boucle, l'arrivée devient le point le plus loin.
  form.addEventListener('change', function (e) {
    if (e.target.name !== 'type_trajet') return;
    arriveeLabel.textContent = enBoucle() ? 'Point le plus loin' : 'Arrivée';
    majBouton();
  });

  // Profil déjà là : lien « Refaire seulement mon trajet » ; /inscription/?etape=3 ouvre directement l'étape 3.
  // Sans profil, ?etape=3 est ignoré : il faut d'abord un compte.
  if (N2I.profil()) {
    document.getElementById('deja-inscrit').hidden = false;
    seulTrajet = new URLSearchParams(location.search).get('etape') === '3';
  }
  afficher(seulTrajet ? TOTAL : 1, false);
  verifierMdp(); // un mot de passe déjà rempli par le navigateur
})();
