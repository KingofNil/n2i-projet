// Matrice 120F — rendu des pages. Toute donnée venant de git ou de tasks.json passe par esc().
'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = document.body.getAttribute('data-page');
  var SLUG = PAGE === 'perso' ? decodeURIComponent(location.pathname.split('/')[2] || '') : null;
  var ETAT = null;
  var direct = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var TZ = { timeZone: 'Europe/Paris' };
  function heure(iso) { return iso ? new Date(iso).toLocaleTimeString('fr-FR', Object.assign({ hour: '2-digit', minute: '2-digit' }, TZ)) : ''; }
  function duree(ms) {
    if (ms <= 0) return 'maintenant';
    var m = Math.floor(ms / 60000), h = Math.floor(m / 60), s = Math.floor(ms / 1000) % 60;
    if (h) return h + ' h ' + String(m % 60).padStart(2, '0');
    if (m >= 10) return m + ' min';
    return m + ' min ' + String(s).padStart(2, '0') + ' s';
  }

  // États : toujours icône + mot, jamais la couleur seule.
  var SVG = function (d) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ICO = {
    a_faire: SVG('<circle cx="12" cy="12" r="8"/>'),
    en_cours: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
    validee: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    en_retard: SVG('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>')
  };
  var MOT = { a_faire: 'À faire', en_cours: 'En cours', validee: 'Validée', en_retard: 'En retard' };
  function badge(t) {
    var cls = t.etat === 'validee' ? 'plein' : t.etat === 'en_retard' ? 'alerte-p' : '';
    var mot = MOT[t.etat] + (t.etat === 'en_retard' && t.demarree ? ' · commencée' : '');
    return '<span class="pastille ' + cls + '">' + ICO[t.etat] + esc(mot) + '</span>';
  }
  function barre(pct) { return '<div class="barre" aria-hidden="true"><span style="width:' + Math.max(0, Math.min(100, pct | 0)) + '%"></span></div>'; }

  function entete(p, titre) {
    $('global').innerHTML = esc(p.pct) + '<small> %</small>';
    $('global-barre').style.width = p.pct + '%';
    $('global-txt').textContent = titre + ' : ' + p.n_valides + ' tâches validées sur ' + p.n + ' (pondéré par l\'effort).';
  }

  function jalons(e) {
    var now = Date.now(), prochain = null;
    var li = e.jalons.map(function (j) {
      var t = Date.parse(j.heure), passe = t < now;
      if (!passe && !prochain) prochain = j;
      var cls = passe ? 'passe' : (prochain === j ? 'prochain' : '');
      var etat = passe ? ICO.validee + ' Passé' : (prochain === j ? ICO.en_cours + ' Prochain' : ICO.a_faire + ' À venir');
      return '<li class="jalon ' + cls + '"><span class="h">' + esc(heure(j.heure)) + '</span><span>' + esc(j.titre) + '<br><span class="pastille">' + etat + '</span></span></li>';
    }).join('');
    return { html: li, prochain: prochain };
  }

  function compteurs() {
    if (!ETAT || !ETAT.pret) return;
    if (PAGE === 'ensemble') return compteursEnsemble();
    var el = $('compte');
    if (!el) return;
    var now = Date.now(), j = jalons(ETAT).prochain;
    var fin = Date.parse(ETAT.fin);
    el.innerHTML = (j ? '<p><strong>Prochain jalon dans ' + esc(duree(Date.parse(j.heure) - now)) + '</strong><br>' + esc(heure(j.heure)) + ' · ' + esc(j.titre) + '</p>' : '') +
      '<p><strong>Fin des rendus dans ' + esc(duree(fin - now)) + '</strong><br>Vendredi 4 décembre, 08:01. Sans exception.</p>';
  }

  function pied() {
    if (PAGE === 'ensemble') {
      $('pied').innerHTML = (direct ? ICO.validee + ' En direct' : ICO.en_retard + ' Reconnexion…');
      return;
    }
    $('pied').innerHTML = '<span class="direct">' + (direct ? ICO.validee + ' En direct' : ICO.en_retard + ' Reconnexion…') + '</span> · mis à jour à ' +
      esc(ETAT && ETAT.maj ? new Date(ETAT.maj).toLocaleTimeString('fr-FR', TZ) : '—') + ' · <a href="/api/state">données brutes</a>';
  }

  // ---------- Vue d'ensemble : tableau de bord plein écran ----------
  var DEFIS_ORDRE = [['national', 'National'], ['curl', 'curl'], ['mcp', 'MCP'], ['greenskill', 'GreenSkill'], ['ailes', 'Ailes'], ['making-of', 'Making-of']];
  var avant = {};          // id -> état au rendu précédent (pour l'animation)
  var TACHES = {};         // id -> tâche (pour la bulle)

  function ilya(iso) {
    var m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return 'à l\'instant';
    if (m < 60) return 'il y a ' + m + ' min';
    return 'il y a ' + Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  }
  function prenomDe(auteur) {
    var a = String(auteur || '').toLowerCase();
    var p = (ETAT.equipe || []).find(function (x) {
      return x.role !== 'R0' && ((x.github && x.github.toLowerCase() === a) || a.indexOf(x.prenom.toLowerCase().replace(/\s.*$/, '').replace(/\./g, '')) >= 0 || (x.nom && a.indexOf(x.nom.toLowerCase()) >= 0));
    });
    return p ? p.prenom : auteur;
  }

  function compteursEnsemble() {
    var e = ETAT, now = Date.now();
    $('horloge').textContent = new Date().toLocaleTimeString('fr-FR', Object.assign({ hour: '2-digit', minute: '2-digit', second: '2-digit' }, TZ));
    var j = e.jalons.find(function (x) { return Date.parse(x.heure) >= now; });
    $('compte').innerHTML =
      (j ? '<div class="compte"><span class="lbl">' + esc(j.court || j.titre.split(' :')[0]) + ' à ' + esc(heure(j.heure)) + ' dans</span><span class="val">' + esc(duree(Date.parse(j.heure) - now)) + '</span></div>' : '') +
      '<div class="compte"><span class="lbl">Fin des rendus (08:01) dans</span><span class="val">' + esc(duree(Date.parse(e.fin) - now)) + '</span></div>';
    // Frise des jalons avec la position actuelle
    var frise = $('frise');
    if (frise) {
      var h = '', ici = false;
      e.jalons.forEach(function (x) {
        var t = Date.parse(x.heure);
        if (!ici && t >= now) { ici = true; h += '<li class="ici"><span class="h">' + esc(heure(new Date(now).toISOString())) + '</span><span>Maintenant</span></li>'; }
        h += '<li class="' + (t < now ? 'passe' : (j === x ? 'prochain' : '')) + '" title="' + esc(x.titre) + '"><span class="h">' + esc(heure(x.heure)) + '</span><span>' + esc(x.court || x.titre.split(' :')[0]) + '</span></li>';
      });
      if (!ici) h += '<li class="ici"><span class="h">' + esc(heure(new Date(now).toISOString())) + '</span><span>Maintenant</span></li>';
      frise.innerHTML = h;
    }
    var com = $('commits');
    if (com) {
      com.innerHTML = e.commits.filter(function (c) { return !/\[bot\]/i.test(c.auteur); }).slice(0, 6).map(function (c) {
        var msg = c.sujet.length > 70 ? c.sujet.slice(0, 69) + '…' : c.sujet;
        return '<li><span class="msg" title="' + esc(c.sujet) + '">' + esc(msg) + '</span><span class="meta">' + esc(prenomDe(c.auteur)) + ' · ' + esc(ilya(c.date)) + '</span></li>';
      }).join('') || '<li>Aucun commit pour l\'instant.</li>';
    }
  }

  function ensemble(e) {
    $('global').innerHTML = esc(e.global.pct) + '<small> %</small>';
    $('global-barre').style.width = e.global.pct + '%';
    $('global-txt').textContent = e.global.n_valides + ' tâches validées sur ' + e.global.n + ' · pondéré par l\'effort';
    var equipe = e.equipe.filter(function (p) { return p.role !== 'R0'; });
    var parPersonne = {}, maxN = 0;
    TACHES = {};
    e.taches.forEach(function (t) { TACHES[t.id] = t; if (!t.owner) return; (parPersonne[t.owner] = parPersonne[t.owner] || []).push(t); });
    equipe.forEach(function (p) { var l = parPersonne[p.slug] || []; l.sort(function (a, b) { return a.order - b.order; }); maxN = Math.max(maxN, l.length); });

    var h = '';
    if (e.erreur) h += '<div class="alerte alerte-bandeau" role="alert">' + ICO.en_retard + '<span>' + esc(e.erreur) + '</span></div>';
    h += '<div class="grille" style="--cols:' + maxN + '"><div class="entetes"><span></span>';
    for (var i = 0; i < maxN; i++) h += '<span>' + String(i).padStart(2, '0') + '</span>';
    h += '</div>';
    equipe.forEach(function (p) {
      var l = parPersonne[p.slug] || [];
      var suiv = p.courante ? p.courante.id : null;
      h += '<div class="qui"><a class="nom" href="/p/' + encodeURIComponent(p.slug) + '">' + esc(p.prenom) + '</a>' +
        '<span class="role">' + esc(p.role) + ' · ' + esc(p.role_nom) + '</span>' +
        '<div class="mini">' + barre(p.pct) + '<b>' + esc(p.pct) + ' %</b></div></div>';
      for (var k = 0; k < maxN; k++) {
        var t = l[k];
        if (!t) { h += '<span class="case vide" aria-hidden="true"></span>'; continue; }
        var flash = avant[t.id] && avant[t.id] !== t.etat ? ' flash' : '';
        avant[t.id] = t.etat;
        var court = t.id.split('-').pop();
        h += '<button type="button" class="case e-' + esc(t.etat) + (t.id === suiv ? ' suivante' : '') + flash + '" data-id="' + esc(t.id) + '"' +
          ' aria-label="' + esc(t.id + ' : ' + t.title + ', ' + MOT[t.etat] + (t.id === suiv ? ', tâche actuelle' : '')) + '">' +
          '<span class="num">' + esc(court) + '</span>' + ICO[t.etat] + '</button>';
      }
    });
    h += '</div>';
    h += '<div class="legende" aria-label="Légende">' + ['a_faire', 'en_cours', 'validee', 'en_retard'].map(function (k) {
      return '<span><span class="case e-' + k + '">' + ICO[k] + '</span>' + MOT[k] + '</span>';
    }).join('') + '<span><span class="case e-a_faire suivante"></span>Tâche actuelle</span></div>';
    $('contenu').innerHTML = h;

    var defis = {};
    e.defis.forEach(function (d) { defis[d.cle] = d; });
    $('cote').innerHTML =
      '<section><h2>Défis</h2>' + DEFIS_ORDRE.map(function (d) {
        var x = defis[d[0]] || { pct: 0 };
        return '<div class="defi"><span>' + esc(d[1]) + '</span>' + barre(x.pct) + '<b>' + esc(x.pct) + ' %</b></div>';
      }).join('') + '</section>' +
      '<section><h2>Jalons</h2><ol class="frise" id="frise"></ol></section>' +
      '<section class="commits"><h2>Derniers commits</h2><ul id="commits"></ul></section>';
    compteurs();
    if (bulleId) montrerBulle(document.querySelector('.case[data-id="' + bulleId + '"]'));
  }

  // Bulle d'information d'une case (survol, focus clavier ou toucher)
  var bulleId = null;
  function montrerBulle(el) {
    var b = $('bulle');
    if (!b) return;
    var t = el && TACHES[el.getAttribute('data-id')];
    if (!t) { b.hidden = true; bulleId = null; return; }
    bulleId = t.id;
    var branche = String(t.branch || '').replace('{prenom}', t.owner || 'prenom');
    b.innerHTML = '<strong>' + esc(t.id) + ' · ' + esc(t.title) + '</strong>' + badge(t) +
      '<div>Branche : <code>' + esc(branche) + '</code></div><div>Merge avant ' + esc(heure(t.merge_by)) + '</div>';
    b.hidden = false;
    var r = el.getBoundingClientRect(), bw = b.offsetWidth, bh = b.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), innerWidth - bw - 8);
    var y = r.top - bh - 10; if (y < 8) y = r.bottom + 10;
    b.style.left = x + 'px'; b.style.top = y + 'px';
  }
  if (PAGE === 'ensemble') {
    document.addEventListener('mouseover', function (ev) { var c = ev.target.closest('.matrice .case[data-id]'); if (c) montrerBulle(c); });
    document.addEventListener('mouseout', function (ev) { var c = ev.target.closest('.matrice .case[data-id]'); if (c && !c.contains(ev.relatedTarget)) montrerBulle(null); });
    document.addEventListener('focusin', function (ev) { var c = ev.target.closest('.matrice .case[data-id]'); montrerBulle(c); });
    document.addEventListener('click', function (ev) {
      var c = ev.target.closest('.matrice .case[data-id]');
      if (c && bulleId === c.getAttribute('data-id') && ev.pointerType !== 'mouse') return montrerBulle(null);
      montrerBulle(c);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') montrerBulle(null); });
    window.addEventListener('scroll', function () { montrerBulle(null); }, true);
    window.addEventListener('resize', function () { montrerBulle(null); });
  }

  // ---------- Page perso ----------
  function commandes(t, slug) {
    var branche = String(t.branch || '').replace('{prenom}', slug);
    var fichiers = (t.files || []).join(' ');
    return [
      'git checkout main && git pull --rebase',
      'git checkout -b ' + branche,
      '# ... travailler uniquement dans : ' + fichiers,
      'git add ' + fichiers + ' && git commit -m "[' + t.id + '] ' + String(t.title).replace(/["`$\\!]/g, '') + '"',
      'git push -u origin ' + branche,
      '# puis Pull Request vers main et merge, avant ' + heure(t.merge_by)
    ].join('\n');
  }
  function carteTache(t, slug, ouverte) {
    var branche = String(t.branch || '').replace('{prenom}', slug);
    var pr = ETAT.depot_web + '/compare/main...' + encodeURIComponent(branche).replace(/%2F/g, '/') + '?expand=1';
    return '<details class="tache' + (ouverte ? ' maintenant' : '') + '" data-id="' + esc(t.id) + '"' + (ouverte ? ' open' : '') + '>' +
      '<summary><span class="ligne"><span class="t">' + esc(t.id) + ' · ' + esc(t.title) + '</span></span>' +
      '<span class="pastilles">' + badge(t) + '<span class="pastille">Avant ' + esc(heure(t.merge_by)) + '</span><span class="pastille">Effort ' + esc(t.weight) + '</span></span>' +
      '<span class="plus">Voir le détail</span></summary>' +
      '<div class="corps">' +
      '<div><h3>Ce qu\'il faut faire</h3><ol>' + (t.details || []).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ol></div>' +
      '<div><h3>Fichiers autorisés</h3><p>' + (t.files || []).map(function (f) { return '<code>' + esc(f) + '</code>'; }).join(', ') + '</p></div>' +
      '<div><h3>Branche</h3><p><code>' + esc(branche) + '</code></p></div>' +
      '<div><h3>C\'est fini quand</h3><p>' + esc(t.done_when) + '</p></div>' +
      '<div><h3>Défis</h3><div class="pastilles">' + (t.defis || []).map(function (d) { return '<span class="pastille">' + esc((ETAT.defis.find(function (x) { return x.cle === d; }) || { nom: d }).nom) + '</span>'; }).join('') + '</div></div>' +
      (t.preuve ? '<div><h3>Dernière trace git</h3><p><code>' + esc(t.preuve.sha) + '</code> ' + esc(t.preuve.sujet) + '<br><span class="aide">' + esc(t.preuve.auteur) + ' · ' + esc(heure(t.preuve.date)) + '</span></p></div>' : '') +
      (t.branch === 'main' ? '' :
        '<div class="code"><button class="copier" type="button">Copier</button><pre>' + esc(commandes(t, slug)) + '</pre></div>' +
        '<a class="bouton-2" href="' + esc(pr) + '" target="_blank" rel="noopener">Ouvrir la Pull Request</a>') +
      '</div></details>';
  }
  function perso(e) {
    var p = e.equipe.find(function (x) { return x.slug === SLUG; });
    if (!p) { $('nom').textContent = 'Personne inconnue'; $('contenu').innerHTML = '<p>Ce prénom n\'est pas dans l\'équipe. <a href="/">Revenir à la matrice</a>.</p>'; return; }
    document.documentElement.setAttribute('data-biome', p.biome || 'desert');
    document.title = p.prenom + ' · Matrice 120F';
    $('nom').textContent = p.prenom + ' ' + p.nom;
    $('role').textContent = p.role + ' · ' + p.role_nom;
    entete(p, 'Vous');
    var ouvertes = {};
    document.querySelectorAll('details.tache[open]').forEach(function (d) { ouvertes[d.getAttribute('data-id')] = true; });
    var premiere = !$('contenu').querySelector('details');
    var mes = e.taches.filter(function (t) { return t.owner === SLUG; }).sort(function (a, b) { return a.order - b.order; });
    var c = p.courante && mes.find(function (t) { return t.id === p.courante.id; });
    var h = '';
    if (e.erreur) h += '<div class="alerte" role="alert">' + ICO.en_retard + '<span>' + esc(e.erreur) + '</span></div>';
    h += '<section class="carte" id="compte"></section>';
    if (c) h += '<section><h2>À faire maintenant</h2>' + carteTache(c, SLUG, premiere || ouvertes[c.id]) + '</section>';
    else if (mes.length) h += '<section class="carte"><h2>Tout est validé</h2><p>Bravo. Prenez une tâche bonus ci-dessous.</p></section>';
    h += '<section><h2>Toutes mes tâches</h2><div style="display:grid;gap:12px">' + mes.map(function (t) { return c && t.id === c.id ? '' : carteTache(t, SLUG, ouvertes[t.id]); }).join('') + '</div></section>';
    var libre = mes.every(function (t) { return t.etat === 'validee' || t.demarree; });
    var bonus = e.taches.filter(function (t) { return !t.owner; });
    if (libre && bonus.length) {
      h += '<section><h2>Tâches bonus</h2><p>Elles n\'appartiennent à personne. Prévenez l\'équipe avant d\'en prendre une.</p><div style="display:grid;gap:12px">' +
        bonus.map(function (t) { return carteTache(t, SLUG, ouvertes[t.id]); }).join('') + '</div></section>';
    }
    h += '<section class="carte"><h2>La règle d\'or</h2><p>Une tâche = une branche. L\'ID entre crochets dans chaque commit. On ne touche qu\'à ses fichiers. On merge avant l\'heure indiquée.</p>' +
      '<p class="aide">La matrice voit votre branche en moins de 30 s. La tâche passe « Validée » quand le commit est dans main.</p></section>';
    $('contenu').innerHTML = h;
    compteurs();
  }

  function rendre() {
    if (!ETAT) return;
    if (!ETAT.pret) { $('contenu').innerHTML = '<p>' + esc(ETAT.erreur || 'Chargement…') + '</p>'; pied(); return; }
    if (PAGE === 'perso') perso(ETAT); else ensemble(ETAT);
    pied();
  }
  function recevoir(txt) { try { ETAT = JSON.parse(txt); rendre(); } catch (e) { /* message partiel : ignoré */ } }

  // Copier : presse-papiers moderne, sinon sélection + execCommand (http sans TLS).
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('.copier'); if (!b) return;
    var txt = b.parentNode.querySelector('pre').textContent;
    function ok() { b.textContent = 'Copié'; setTimeout(function () { b.textContent = 'Copier'; }, 2000); }
    function secours() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { b.textContent = 'Sélectionnez le texte'; }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, secours); else secours();
  });

  // Direct : Server-Sent Events, avec polling toutes les 15 s en secours.
  function poll() { fetch('/api/state', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(recevoir).catch(function () {}); }
  if (window.EventSource) {
    var es = new EventSource('/events');
    es.onmessage = function (m) { direct = true; recevoir(m.data); };
    es.onerror = function () { direct = false; pied(); };
  }
  poll();
  setInterval(function () { if (!direct) poll(); }, 15000);
  setInterval(compteurs, 1000);
})();
