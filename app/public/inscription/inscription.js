// Écran « Inscription » : stepper en 3 étapes. propriétaire : Jules, rôle R2
// Étapes : 1 Votre compte (mail, téléphone, mot de passe), 2 Votre profil (prénom, nom, âge, poids, taille),
// 3 Votre trajet (le formulaire arrive avec la tâche R2-10).
// Les valeurs saisies restent dans l'objet profil ; « Terminer » les envoie à POST /api/profil.
// Le biome ne se choisit plus ici : on envoie N2I.biome() (R2-10 le trouvera d'après le départ).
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
    contact_tel: function (v) { return v ? REGLES.telephone(v) : ''; }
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
    var champs = sections[etape - 1].querySelectorAll('[name], [data-medical]');
    for (var i = 0; i < champs.length; i++) {
      var regle = REGLES[champs[i].name || champs[i].getAttribute('data-medical')];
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
    var champs = sections[etape - 1].querySelectorAll('[name]');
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

  // Fin du stepper : POST /api/profil, puis l'accueil.
  // Le mot de passe part dans le corps de la requête, mais n'est jamais stocké ni affiché.
  function envoyer() {
    var corps = {};
    for (var cle in profil) corps[cle] = profil[cle];
    corps.age = Number(profil.age);
    corps.poids_kg = Number(profil.poids_kg);
    corps.taille_cm = Number(profil.taille_cm);
    corps.biome = N2I.biome(); // plus de choix à la main : le biome suivra le lieu de départ (R2-10)

    cacherErreurs();
    continuer.disabled = true;
    retour.disabled = true;
    continuer.textContent = 'Envoi en cours…';

    N2I.api('/api/profil', { body: corps }).then(function (reponse) {
      delete reponse.mot_de_passe; // par sécurité : la réponse ne doit jamais l'avoir
      N2I.setProfil(reponse);
      garderFicheMedicale();
      delete profil.mot_de_passe;
      mdp.value = '';
      location.href = '/accueil/';
    }).catch(function (e) {
      montrerErreur(e.message || "L'envoi a échoué. Réessayez.");
      continuer.disabled = false;
      retour.disabled = false;
      continuer.textContent = 'Terminer';
    });
  }

  function afficher(n, focus) {
    etape = n;
    for (var i = 0; i < sections.length; i++) sections[i].hidden = (i !== n - 1);
    progression.textContent = 'Étape ' + n + ' sur ' + TOTAL;
    retour.hidden = (n === 1);
    continuer.textContent = n === TOTAL ? 'Terminer' : 'Continuer';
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
    cacherErreurs();
    if (etape > 1) afficher(etape - 1, true);
  });

  afficher(1, false);
  verifierMdp(); // un mot de passe déjà rempli par le navigateur
})();
