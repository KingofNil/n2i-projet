// Écran « Mes stocks ». propriétaire : Sasha, tâche R4-05
// Données : GET /api/stocks (voir contracts/api.md).
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var ICONES = {
    eau: '<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/>',
    nourriture: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 6s1 5 3 5v7"/>',
    sante: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    materiel: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M11 10v4"/>',
    autre: '<rect x="4" y="4" width="16" height="16" rx="3"/>'
  };
  var ICONE_JOURS = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
  var ICONE_PERTE = '<path d="M12 5v14M6 13l6 6 6-6"/>';
  var ICONE_DANGER = '<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>';

  var majEl = document.getElementById('stocks-maj');
  var alerteEl = document.getElementById('stocks-alerte');
  var alerteMsgEl = document.getElementById('stocks-alerte-msg');
  var reessayerEl = document.getElementById('stocks-reessayer');
  var articlesEl = document.getElementById('stocks-articles');
  var pertesEl = document.getElementById('stocks-pertes');
  var pertesListeEl = document.getElementById('pertes-liste');
  var pertesVideEl = document.getElementById('pertes-vide');
  var perteZoneEl = document.getElementById('perte-zone');
  var perteOuvrirEl = document.getElementById('perte-ouvrir');
  var perteFormEl = document.getElementById('perte-form');
  var perteTitreEl = document.getElementById('perte-form-titre');
  var perteArticleEl = document.getElementById('perte-article');
  var perteQuantiteEl = document.getElementById('perte-quantite');
  var perteUniteEl = document.getElementById('perte-unite');
  var perteRaisonEl = document.getElementById('perte-raison');
  var perteErreurEl = document.getElementById('perte-erreur');
  var perteErreurMsgEl = document.getElementById('perte-erreur-msg');
  var perteEnregistrerEl = document.getElementById('perte-enregistrer');
  var perteAnnulerEl = document.getElementById('perte-annuler');
  var perteSuccesEl = document.getElementById('perte-succes');
  var basEl = document.getElementById('stocks-bas');
  var basMsgEl = document.getElementById('stocks-bas-msg');

  // État de l'écran : rempli par /api/stocks, réutilisé par la déclaration de perte.
  var etat = { articles: [], pertes: [] };

  if (!articlesEl) return;

  // 0.5 → « 0,5 » ; 38 → « 38 »
  function nombre(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return v.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  }

  function formaterDate(iso, avecHeure) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return '—';
    var jour = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    if (!avecHeure) return jour;
    return jour + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // Jours restants (entier) ou null si aucune consommation prévue.
  function joursRestants(article) {
    var conso = Number(article.conso_jour);
    if (!conso || conso <= 0) return null;
    return Math.floor((Number(article.quantite) || 0) / conso);
  }

  function texteJours(jours) {
    if (jours === null) return 'Pas de consommation prévue';
    if (jours <= 1) return 'Encore ' + jours + ' jour';
    return 'Encore ' + jours + ' jours';
  }

  function trouverArticle(id) {
    for (var i = 0; i < etat.articles.length; i++) {
      if (etat.articles[i].id === id) return etat.articles[i];
    }
    return null;
  }

  // Stock bas : jours restants < seuil_alerte_jours (jamais si aucune consommation prévue).
  function estBas(a) {
    var jours = joursRestants(a);
    var seuil = Number(a.seuil_alerte_jours);
    return jours !== null && isFinite(seuil) && jours < seuil;
  }

  function carteArticle(a) {
    var icone = ICONES[a.categorie] || ICONES.autre;
    var jours = joursRestants(a);
    var bas = estBas(a);
    return '<article class="carte stock-carte' + (bas ? ' stock-carte-bas' : '') + '" id="stock-' + N2I.esc(a.id) + '">' +
      '<div class="stock-tete">' +
        '<h2 class="stock-nom">' +
          '<svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' +
          N2I.esc(a.nom) +
        '</h2>' +
        (bas
          ? '<span class="pastille stock-pastille-bas"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_DANGER + '</svg>Stock bas</span>'
          : '') +
      '</div>' +
      '<p class="stock-quantite">' +
        '<span class="stock-nombre">' + N2I.esc(nombre(a.quantite)) + '</span> ' +
        '<span class="stock-unite">' + N2I.esc(a.unite) + '</span>' +
      '</p>' +
      '<p class="stock-jours">' +
        '<svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_JOURS + '</svg>' +
        N2I.esc(texteJours(jours)) +
      '</p>' +
    '</article>';
  }

  function afficherArticles() {
    if (etat.articles.length === 0) {
      articlesEl.innerHTML = '<p class="carte">Aucun article en stock.</p>';
      basEl.hidden = true;
      return;
    }
    // Stocks bas en tête ; sinon l'ordre de l'API est gardé.
    var bas = etat.articles.filter(estBas);
    var autres = etat.articles.filter(function (a) { return !estBas(a); });
    articlesEl.innerHTML = bas.concat(autres).map(carteArticle).join('');
    afficherAlerteBas(bas.length);
  }

  function afficherAlerteBas(n) {
    if (n === 0) {
      basEl.hidden = true;
      return;
    }
    basMsgEl.textContent = n + (n > 1 ? ' stocks bas.' : ' stock bas.') + ' Rationnez dès aujourd\'hui.';
    basEl.hidden = false;
  }

  function lignePerte(p) {
    var article = trouverArticle(p.article_id);
    var nom = article ? article.nom : p.article_id;
    var unite = article ? ' ' + article.unite : '';
    return '<li class="perte-ligne">' +
      '<svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_PERTE + '</svg>' +
      '<span class="perte-texte">' +
        '<strong>' + N2I.esc(nom) + ' : −' + N2I.esc(nombre(p.quantite) + unite) + '</strong>' +
        '<span>' + N2I.esc(p.raison || 'Raison non précisée') + '</span>' +
        '<span class="aide">' + N2I.esc(formaterDate(p.date, true)) + '</span>' +
      '</span>' +
    '</li>';
  }

  function afficherPertes() {
    pertesEl.hidden = false;
    // Plus récente en premier.
    var liste = etat.pertes.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    pertesVideEl.hidden = liste.length > 0;
    pertesListeEl.innerHTML = liste.map(lignePerte).join('');
  }

  function afficherErreur(message) {
    alerteMsgEl.textContent = message;
    alerteEl.hidden = false;
    reessayerEl.hidden = false;
  }

  function charger() {
    alerteEl.hidden = true;
    reessayerEl.hidden = true;
    majEl.textContent = 'Chargement des stocks…';

    N2I.api('/api/stocks').then(function (data) {
      etat.articles = Array.isArray(data && data.articles) ? data.articles : [];
      etat.pertes = Array.isArray(data && data.pertes) ? data.pertes : [];
      majEl.textContent = data && data.mis_a_jour
        ? 'Mis à jour le ' + formaterDate(data.mis_a_jour, true) + '.'
        : 'Vos réserves pour la mission.';
      afficherArticles();
      afficherPertes();
      remplirSelect();
      perteZoneEl.hidden = etat.articles.length === 0;
    }).catch(function (err) {
      majEl.textContent = 'Stocks indisponibles.';
      articlesEl.innerHTML = '';
      pertesEl.hidden = true;
      basEl.hidden = true;
      perteZoneEl.hidden = true;
      afficherErreur((err && err.message ? err.message + ' ' : '') + 'Stocks non chargés.');
    });
  }

  reessayerEl.addEventListener('click', charger);

  // ---- Déclarer une perte (R4-05.2) ----

  function remplirSelect() {
    var choisi = perteArticleEl.value;
    perteArticleEl.innerHTML = etat.articles.map(function (a) {
      return '<option value="' + N2I.esc(a.id) + '">' + N2I.esc(a.nom) + '</option>';
    }).join('');
    if (choisi && trouverArticle(choisi)) perteArticleEl.value = choisi;
    majUnite();
  }

  function majUnite() {
    var a = trouverArticle(perteArticleEl.value);
    perteUniteEl.textContent = a ? 'En ' + a.unite + '. Il en reste ' + nombre(a.quantite) + '.' : '';
  }

  function erreurPerte(message) {
    perteErreurMsgEl.textContent = message;
    perteErreurEl.hidden = false;
  }

  function ouvrirFormulaire() {
    perteSuccesEl.hidden = true;
    perteErreurEl.hidden = true;
    perteFormEl.hidden = false;
    perteOuvrirEl.hidden = true;
    perteOuvrirEl.setAttribute('aria-expanded', 'true');
    perteTitreEl.focus();
  }

  function fermerFormulaire() {
    perteFormEl.hidden = true;
    perteOuvrirEl.hidden = false;
    perteOuvrirEl.setAttribute('aria-expanded', 'false');
  }

  function lireQuantite() {
    var brut = String(perteQuantiteEl.value || '').replace(',', '.').trim();
    if (brut === '') return null;
    var q = Number(brut);
    return isFinite(q) && q > 0 ? q : null;
  }

  function enregistrerPerte(e) {
    e.preventDefault();
    if (perteEnregistrerEl.disabled) return;
    perteErreurEl.hidden = true;

    var articleId = perteArticleEl.value;
    var quantite = lireQuantite();
    var raison = perteRaisonEl.value.trim();

    if (!trouverArticle(articleId)) {
      erreurPerte('Article introuvable. Choisissez un article.');
      perteArticleEl.focus();
      return;
    }
    if (quantite === null) {
      erreurPerte('Quantité invalide. Indiquez un nombre positif.');
      perteQuantiteEl.focus();
      return;
    }

    var reste = Number(trouverArticle(articleId).quantite);
    if (isFinite(reste) && quantite > reste) {
      erreurPerte('Quantité trop grande. Il en reste ' + nombre(reste) + '.');
      perteQuantiteEl.focus();
      return;
    }

    var corps = { article_id: articleId, quantite: quantite };
    if (raison) corps.raison = raison;

    perteEnregistrerEl.disabled = true;
    perteEnregistrerEl.textContent = 'Envoi en cours…';

    N2I.api('/api/stocks/pertes', { body: corps }).then(function (data) {
      var maj = data && data.article;
      var article = trouverArticle(articleId);
      if (article && maj) {
        for (var cle in maj) {
          if (Object.prototype.hasOwnProperty.call(maj, cle)) article[cle] = maj[cle];
        }
      }
      var maintenant = new Date().toISOString();
      etat.pertes.push({
        id: 'local-' + Date.now(),
        article_id: articleId,
        quantite: quantite,
        raison: raison || 'Non précisée',
        date: maintenant
      });
      majEl.textContent = 'Mis à jour le ' + formaterDate(maintenant, true) + '.';
      afficherArticles();
      afficherPertes();
      majUnite();

      perteQuantiteEl.value = '';
      perteRaisonEl.value = '';
      fermerFormulaire();
      perteSuccesEl.hidden = false;
      perteSuccesEl.focus();
    }).catch(function (err) {
      erreurPerte((err && err.message ? err.message + ' ' : '') + 'Perte non enregistrée.');
    }).then(function () {
      perteEnregistrerEl.disabled = false;
      perteEnregistrerEl.textContent = 'Enregistrer la perte';
    });
  }

  perteOuvrirEl.addEventListener('click', ouvrirFormulaire);
  perteAnnulerEl.addEventListener('click', function () {
    perteErreurEl.hidden = true;
    fermerFormulaire();
    perteOuvrirEl.focus();
  });
  perteArticleEl.addEventListener('change', majUnite);
  perteFormEl.addEventListener('submit', enregistrerPerte);

  // Partagé avec la déclaration de perte (R4-05.2).
  window.stocks = {
    etat: etat,
    afficherArticles: afficherArticles,
    afficherPertes: afficherPertes,
    trouverArticle: trouverArticle,
    nombre: nombre
  };

  charger();
})();
