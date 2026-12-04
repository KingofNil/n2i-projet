// Écran « Rationnement ». propriétaire : Sasha, tâche R4-06
// Données : GET /api/rations et GET /api/stocks, en parallèle (voir contracts/api.md).
// Ration conseillée par jour = min(par_jour, quantite / dans_jours), 1 décimale.
// Toujours N2I.esc() avant d'insérer du texte dans innerHTML.
'use strict';

(function () {
  var ICONES = {
    eau: '<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/>',
    nourriture: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 6s1 5 3 5v7"/>',
    sante: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    autre: '<rect x="4" y="4" width="16" height="16" rx="3"/>'
  };
  var ICONE_STOCK = '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/>';
  var ICONE_INFO = '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>';
  var ICONE_OK = '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>';
  var ICONE_BAISSE = '<path d="M12 5v14M6 13l6 6 6-6"/>';

  var chargementEl = document.getElementById('rations-chargement');
  var alerteEl = document.getElementById('rations-alerte');
  var alerteMsgEl = document.getElementById('rations-alerte-msg');
  var reessayerEl = document.getElementById('rations-reessayer');
  var raviEl = document.getElementById('rations-ravitaillement');
  var raviTexteEl = document.getElementById('rations-ravitaillement-texte');
  var besoinsEl = document.getElementById('rations-besoins');
  var insuffisantEl = document.getElementById('rations-insuffisant');
  var insuffisantMsgEl = document.getElementById('rations-insuffisant-msg');
  var ICONE_DANGER = '<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>';

  if (!besoinsEl) return;

  // 0.8 → « 0,8 » ; 6 → « 6 »
  function nombre(n) {
    return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  }

  // Arrondi vers le bas à 1 décimale : la ration ne dépasse jamais le stock.
  function uneDecimale(n) {
    return Math.floor(n * 10 + 1e-9) / 10;
  }

  function texteJours(n) {
    return n + (n > 1 ? ' jours' : ' jour');
  }

  // { ration, limitee, article } pour un besoin, selon le stock et le prochain ravitaillement.
  function calculerRation(besoin, articles, dansJours) {
    var parJour = Number(besoin.par_jour) || 0;
    var article = null;
    for (var i = 0; i < articles.length; i++) {
      if (articles[i].id === besoin.article_id) { article = articles[i]; break; }
    }
    if (!article || !(dansJours > 0)) {
      return { ration: uneDecimale(parJour), limitee: false, article: article };
    }
    var possible = (Number(article.quantite) || 0) / dansJours;
    var ration = uneDecimale(Math.min(parJour, possible));
    return { ration: ration, limitee: possible < parJour, article: article };
  }

  // Minimum vital pour ce besoin (eau ou repas), ou null s'il n'y a pas de règle.
  function regleVitale(besoin, regles) {
    regles = regles || {};
    if (besoin.article_id === 'eau') {
      var eau = Number(regles.eau_min_par_jour);
      return isFinite(eau) && eau > 0 ? { min: eau, libelle: 'Eau insuffisante' } : null;
    }
    if (besoin.article_id === 'rations' || besoin.unite === 'repas') {
      var repas = Number(regles.repas_min_par_jour);
      return isFinite(repas) && repas > 0 ? { min: repas, libelle: 'Repas insuffisants' } : null;
    }
    return null;
  }

  function afficherInsuffisants(calculs, dansJours) {
    var manques = calculs.filter(function (c) { return c.calcul.insuffisant; });
    if (manques.length === 0) {
      insuffisantEl.hidden = true;
      return;
    }
    var duree = dansJours > 0 ? ' pour ' + texteJours(dansJours) : '';
    insuffisantMsgEl.innerHTML = manques.map(function (c) {
      return '<strong>' + N2I.esc(c.calcul.regle.libelle + duree + '.') + '</strong>';
    }).join(' ') + ' <strong>Prévenez le QG.</strong>';
    insuffisantEl.hidden = false;
  }

  function carteBesoin(besoin, calcul, dansJours) {
    var a = calcul.article;
    var nom = a ? a.nom : besoin.article_id;
    var icone = ICONES[a && a.categorie] || ICONES.autre;
    var unite = besoin.unite || (a && a.unite) || '';
    var etat = calcul.insuffisant
      ? '<span class="pastille ration-etat"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_DANGER + '</svg>Insuffisant</span>'
      : calcul.limitee
      ? '<span class="pastille ration-etat"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_BAISSE + '</svg>Rationné</span>'
      : '<span class="pastille ration-etat"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_OK + '</svg>Ration normale</span>';
    var stock = a
      ? 'Stock : ' + nombre(a.quantite) + ' ' + a.unite + (dansJours > 0 ? ' pour ' + texteJours(dansJours) : '') + '.'
      : 'Stock introuvable. Ration normale affichée.';
    var conseil = calcul.limitee
      ? 'Normalement ' + nombre(besoin.par_jour) + ' ' + unite + ' par jour.'
      : '';
    var minimum = calcul.insuffisant
      ? '<p class="ration-ligne"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_DANGER + '</svg>' +
        N2I.esc('Minimum vital : ' + nombre(calcul.regle.min) + ' ' + unite + ' par jour.') + '</p>'
      : '';

    return '<article class="carte ration-carte" id="ration-' + N2I.esc(besoin.article_id) + '">' +
      '<div class="ration-tete">' +
        '<h2 class="ration-nom"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + icone + '</svg>' + N2I.esc(nom) + '</h2>' +
        etat +
      '</div>' +
      '<p class="ration-valeur">' +
        '<span class="ration-nombre">' + N2I.esc(nombre(calcul.ration)) + '</span> ' +
        '<span class="ration-unite">' + N2I.esc(unite) + ' par jour</span>' +
      '</p>' +
      (conseil ? '<p class="ration-ligne">' + N2I.esc(conseil) + '</p>' : '') +
      minimum +
      '<p class="ration-ligne"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_STOCK + '</svg>' + N2I.esc(stock) + '</p>' +
      '<p class="ration-ligne"><svg class="icone-etat" viewBox="0 0 24 24" aria-hidden="true">' + ICONE_INFO + '</svg>' + N2I.esc(besoin.pourquoi || '') + '</p>' +
    '</article>';
  }

  function afficher(rations, stocks) {
    var articles = Array.isArray(stocks && stocks.articles) ? stocks.articles : [];
    var besoins = Array.isArray(rations && rations.besoins_jour) ? rations.besoins_jour : [];
    var ravi = rations && rations.prochain_ravitaillement;
    var dansJours = ravi ? Number(ravi.dans_jours) : NaN;

    if (ravi && ravi.nom && dansJours >= 0) {
      raviTexteEl.textContent = 'Prochain ravitaillement : ' + ravi.nom + ', dans ' + texteJours(dansJours) + '.';
    } else {
      raviTexteEl.textContent = 'Aucun ravitaillement prévu. Économisez vos réserves.';
    }
    raviEl.hidden = false;

    if (besoins.length === 0) {
      besoinsEl.innerHTML = '<p class="carte">Aucun besoin quotidien enregistré.</p>';
      return;
    }

    var calculs = besoins.map(function (b) {
      var calcul = calculerRation(b, articles, dansJours);
      calcul.regle = regleVitale(b, rations && rations.regles);
      calcul.insuffisant = !!calcul.regle && calcul.ration < calcul.regle.min;
      return { besoin: b, calcul: calcul };
    });
    afficherInsuffisants(calculs, dansJours);
    besoinsEl.innerHTML = calculs.map(function (c) {
      return carteBesoin(c.besoin, c.calcul, dansJours);
    }).join('');

    // Partagé avec l'alerte de rationnement (R4-06.2).
    window.rations = { donnees: rations, articles: articles, calculs: calculs, dansJours: dansJours };
  }

  function charger() {
    alerteEl.hidden = true;
    reessayerEl.hidden = true;
    chargementEl.hidden = false;

    Promise.all([N2I.api('/api/rations'), N2I.api('/api/stocks')]).then(function (res) {
      chargementEl.hidden = true;
      afficher(res[0], res[1]);
    }).catch(function (err) {
      chargementEl.hidden = true;
      raviEl.hidden = true;
      insuffisantEl.hidden = true;
      besoinsEl.innerHTML = '';
      alerteMsgEl.textContent = (err && err.message ? err.message + ' ' : '') + 'Rations non calculées.';
      alerteEl.hidden = false;
      reessayerEl.hidden = false;
    });
  }

  reessayerEl.addEventListener('click', charger);
  charger();
})();
