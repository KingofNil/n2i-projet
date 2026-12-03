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
    var el = $('compte');
    if (!el) return;
    var now = Date.now(), j = jalons(ETAT).prochain;
    var fin = Date.parse(ETAT.fin);
    el.innerHTML = (j ? '<p><strong>Prochain jalon dans ' + esc(duree(Date.parse(j.heure) - now)) + '</strong><br>' + esc(heure(j.heure)) + ' · ' + esc(j.titre) + '</p>' : '') +
      '<p><strong>Fin des rendus dans ' + esc(duree(fin - now)) + '</strong><br>Vendredi 4 décembre, 08:01. Sans exception.</p>';
  }

  function pied() {
    $('pied').innerHTML = '<span class="direct">' + (direct ? ICO.validee + ' En direct' : ICO.en_retard + ' Reconnexion…') + '</span> · mis à jour à ' +
      esc(ETAT && ETAT.maj ? new Date(ETAT.maj).toLocaleTimeString('fr-FR', TZ) : '—') + ' · <a href="/api/state">données brutes</a>';
  }

  // ---------- Vue d'ensemble ----------
  function ensemble(e) {
    entete(e.global, 'Équipe');
    var h = '';
    if (e.erreur) h += '<div class="alerte" role="alert">' + ICO.en_retard + '<span>' + esc(e.erreur) + '</span></div>';
    h += '<section class="carte" id="compte"></section>';
    h += '<section><h2>L\'équipe</h2><div style="display:grid;gap:12px">' + e.equipe.map(function (p) {
      var c = p.courante;
      return '<a class="carte personne" href="/p/' + encodeURIComponent(p.slug) + '">' +
        '<div class="ligne"><span class="nom">' + esc(p.prenom) + '</span><span class="pct">' + esc(p.pct) + ' %</span></div>' +
        '<div class="aide">' + esc(p.role) + ' · ' + esc(p.role_nom) + ' · ' + p.n_valides + ' sur ' + p.n + ' validées</div>' +
        barre(p.pct) +
        (c ? '<div class="cour">' + badge(c) + '<span>' + esc(c.id) + ' · ' + esc(c.title) + '</span></div>'
           : (p.n ? '<div class="cour">' + ICO.validee + '<span>Tout est validé. Bravo.</span></div>' : '')) +
        '</a>';
    }).join('') + '</div></section>';
    h += '<section class="carte"><h2>Les défis</h2><ul class="liste">' + e.defis.map(function (d) {
      return '<li><div class="ligne"><strong>' + esc(d.nom) + '</strong><span>' + esc(d.pct) + ' %</span></div>' + barre(d.pct) +
        '<div class="aide">' + d.n_valides + ' tâches validées sur ' + d.n + '</div></li>';
    }).join('') + '</ul></section>';
    h += '<section class="carte"><h2>Les jalons de la nuit</h2><ul class="liste">' + jalons(e).html + '</ul></section>';
    h += '<section class="carte"><h2>Derniers commits</h2><ul class="liste">' + e.commits.map(function (c) {
      return '<li class="commit"><div class="sujet">' + esc(c.sujet) + '</div><div class="meta">' + esc(c.auteur) + ' · ' + esc(heure(c.date)) +
        ' · <code>' + esc(c.ref) + '</code></div></li>';
    }).join('') + '</ul></section>';
    h += '<section class="carte"><h2>La règle d\'or</h2><p>Une tâche = une branche. L\'ID entre crochets dans chaque commit. On ne touche qu\'à ses fichiers. On merge avant l\'heure indiquée.</p></section>';
    $('contenu').innerHTML = h;
    compteurs();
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
