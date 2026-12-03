// Écran « Inscription » : stepper en 5 étapes. propriétaire : Jules, rôle R2
// Étapes : 1 Vous joindre, 2 Qui êtes-vous ?, 3 Votre corps, 4 Mot de passe, 5 Biome.
// Les valeurs saisies restent dans l'objet profil (l'envoi à POST /api/profil viendra en R2-02).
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
    for (var i = 0; i < champs.length; i++) profil[champs[i].name] = champs[i].value.trim();
  }

  function afficher(n, focus) {
    etape = n;
    for (var i = 0; i < sections.length; i++) sections[i].hidden = (i !== n - 1);
    progression.textContent = 'Étape ' + n + ' sur ' + TOTAL;
    retour.hidden = (n === 1);
    continuer.textContent = n === TOTAL ? 'Terminer' : 'Continuer';
    continuer.disabled = (n === TOTAL); // l'envoi arrive en R2-02
    if (focus) sections[n - 1].querySelector('h2').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    memoriser();
    if (!valider()) return; // « Continuer » ne passe pas
    if (etape < TOTAL) afficher(etape + 1, true);
  });

  retour.addEventListener('click', function () {
    memoriser(); // Retour n'efface rien
    cacherErreur();
    if (etape > 1) afficher(etape - 1, true);
  });

  afficher(1, false);
})();
