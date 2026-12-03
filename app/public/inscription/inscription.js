// Écran « Inscription » : stepper en 5 étapes. propriétaire : Jules, rôle R2
// Étapes : 1 Vous joindre, 2 Qui êtes-vous ?, 3 Votre corps, 4 Mot de passe, 5 Biome.
// Les valeurs saisies restent dans l'objet profil ; « Terminer » les envoie à POST /api/profil.
// Le mot de passe reste en mémoire seulement : jamais dans localStorage ni dans les logs.
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var TOTAL = 5;
  var profil = {};
  var etape = 1;

  var form = document.getElementById('stepper');
  var sections = form.querySelectorAll('.etape');
  var progression = document.getElementById('progression');
  var continuer = document.getElementById('continuer');
  var retour = document.getElementById('retour');
  var erreur = document.getElementById('erreur');
  var erreurTexte = document.getElementById('erreur-texte');
  var ETAPE_MDP = 4;
  var biomesAffiches = false;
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

  // Met à jour chaque règle (icône + mot) ; renvoie true si toutes sont OK.
  function verifierMdp() {
    var tout = true;
    for (var i = 0; i < mdpLignes.length; i++) {
      var ok = REGLES_MDP[mdpLignes[i].getAttribute('data-regle')](mdp.value);
      mdpLignes[i].classList.toggle('ok', ok);
      mdpLignes[i].querySelector('.mdp-icone').textContent = ok ? '✓' : '✗';
      mdpLignes[i].querySelector('strong').textContent = ok ? 'OK' : 'Manque';
      if (!ok) tout = false;
    }
    if (etape === ETAPE_MDP) continuer.disabled = !tout;
    return tout;
  }

  mdp.addEventListener('input', verifierMdp);
  mdpVoir.addEventListener('click', function () {
    var cache = mdp.type === 'password';
    mdp.type = cache ? 'text' : 'password';
    mdpVoir.textContent = cache ? 'Masquer' : 'Afficher';
    mdpVoir.setAttribute('aria-pressed', String(cache));
  });

  // Règles par champ : renvoie un message (10 mots max.) si la valeur est fausse.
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
    nom: function (v) { return v ? '' : 'Votre nom manque. Écrivez-le ici.'; },
    prenom: function (v) { return v ? '' : 'Votre prénom manque. Écrivez-le ici.'; },
    age: entre(16, 99, 'Âge entre 16 et 99 ans.'),
    poids_kg: entre(30, 250, 'Poids entre 30 et 250 kg.'),
    taille_cm: entre(100, 230, 'Taille entre 100 et 230 cm.')
  };

  function cacherErreur() {
    erreur.hidden = true;
    var fautifs = form.querySelectorAll('[aria-invalid="true"]');
    for (var i = 0; i < fautifs.length; i++) {
      fautifs[i].removeAttribute('aria-invalid');
      fautifs[i].removeAttribute('aria-describedby');
    }
  }

  // Vérifie les champs de l'étape affichée ; s'arrête au premier fautif.
  function valider() {
    cacherErreur();
    var champs = sections[etape - 1].querySelectorAll('[name]');
    for (var i = 0; i < champs.length; i++) {
      var regle = REGLES[champs[i].name];
      var message = regle ? regle(champs[i].value.trim()) : '';
      if (message) {
        erreurTexte.textContent = message;
        erreur.hidden = false;
        champs[i].setAttribute('aria-invalid', 'true');
        champs[i].setAttribute('aria-describedby', 'erreur');
        champs[i].focus();
        return false;
      }
    }
    return true;
  }

  // Garde dans profil les champs nommés de l'étape affichée.
  function memoriser() {
    var champs = sections[etape - 1].querySelectorAll('[name]');
    for (var i = 0; i < champs.length; i++) profil[champs[i].name] = champs[i].name === 'mot_de_passe' ? champs[i].value : champs[i].value.trim();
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
    corps.biome = profil.biome || N2I.biome();

    cacherErreur();
    continuer.disabled = true;
    retour.disabled = true;
    continuer.textContent = 'Envoi en cours…';

    N2I.api('/api/profil', { body: corps }).then(function (reponse) {
      delete reponse.mot_de_passe; // par sécurité : la réponse ne doit jamais l'avoir
      N2I.setProfil(reponse);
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
    continuer.disabled = false;
    if (n === ETAPE_MDP) verifierMdp(); // désactivé tant qu'une règle manque
    if (n === TOTAL && !biomesAffiches) {
      // Étape 5 « Votre terrain » : sélecteur partagé (/reglages/biomes.js).
      biomesAffiches = true;
      profil.biome = profil.biome || N2I.biome();
      afficherBiomes(document.getElementById('biomes'), function (id) { profil.biome = id; });
    }
    if (focus) sections[n - 1].querySelector('h2').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    memoriser();
    if (!valider()) return; // « Continuer » ne passe pas
    if (etape === ETAPE_MDP && !verifierMdp()) return;
    if (etape < TOTAL) afficher(etape + 1, true);
    else envoyer();
  });

  retour.addEventListener('click', function () {
    memoriser(); // Retour n'efface rien
    cacherErreur();
    if (etape > 1) afficher(etape - 1, true);
  });

  afficher(1, false);
})();
