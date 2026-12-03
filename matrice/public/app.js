// Matrice 120F — rendu des pages. Toute donnée venant de git, de tasks.json ou des prompts passe par esc().
'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = document.body.getAttribute('data-page');
  var SLUG = PAGE === 'perso' ? decodeURIComponent(location.pathname.split('/')[2] || '') : null;
  var ETAT = null, PROMPTS = null, promptsCle = null;
  var direct = false;
  var ouvert = {}; // data-id -> ouvert/fermé choisi par la personne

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
  function ilya(iso) {
    var m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return 'à l\'instant';
    if (m < 60) return 'il y a ' + m + ' min';
    return 'il y a ' + Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  }
  function restant(iso) {
    var ms = Date.parse(iso) - Date.now();
    return ms > 0 ? 'reste ' + duree(ms) : 'heure dépassée';
  }

  // États : toujours icône + mot, jamais la couleur seule.
  var SVG = function (d) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ICO = {
    a_faire: SVG('<circle cx="12" cy="12" r="8"/>'),
    en_cours: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
    validee: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    en_retard: SVG('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'),
    suivante: SVG('<path d="M5 12h13M13 6l6 6-6 6"/>'),
    branche: SVG('<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-12 7"/>')
  };
  var MOT = { a_faire: 'À faire', en_cours: 'En cours', validee: 'Validée', en_retard: 'En retard' };
  function badge(t) {
    var cls = t.etat === 'validee' ? 'plein' : t.etat === 'en_retard' ? 'alerte-p' : '';
    var mot = MOT[t.etat] + (t.etat === 'en_retard' && t.demarree ? ' · commencée' : '');
    return '<span class="pastille ' + cls + '">' + ICO[t.etat] + esc(mot) + '</span>';
  }
  function barre(pct) { return '<div class="barre" aria-hidden="true"><span style="width:' + Math.max(0, Math.min(100, pct | 0)) + '%"></span></div>'; }
  function remplir(s, slug) { return String(s == null ? '' : s).split('{slug}').join(slug || 'prenom'); }
  function membre(slug) { return (ETAT.membres || []).find(function (m) { return m.slug === slug; }); }
  function prenomDe(auteur) {
    var a = String(auteur || '').toLowerCase();
    var p = (ETAT.membres || []).find(function (x) {
      return !x.ia && ((x.github && x.github.toLowerCase() === a) || a.indexOf(x.prenom.toLowerCase().replace(/\s.*$/, '').replace(/\./g, '')) >= 0 || (x.nom && a.indexOf(x.nom.toLowerCase()) >= 0));
    });
    return p ? p.prenom : auteur;
  }
  function phraseAlerte(a) {
    return esc(a.qui) + ' a modifié <code>' + esc(a.fichier) + '</code>, qui n\'est pas à ' + (a.role ? esc(a.role) : 'cette tâche') +
      ' (tâche ' + esc(a.tache) + ', commit ' + esc(a.sha) + (a.dans_main ? ', déjà dans main' : '') + ').';
  }

  function jalonSuivant() { var now = Date.now(); return (ETAT.jalons || []).find(function (x) { return Date.parse(x.heure) >= now; }); }
  function courtJ(j) { return j.court || String(j.titre).split(' :')[0]; }

  function compteurs() {
    if (!ETAT || !ETAT.pret) return;
    var now = Date.now(), j = jalonSuivant();
    document.querySelectorAll('[data-restant]').forEach(function (el) { el.textContent = restant(el.getAttribute('data-restant')); });
    if (PAGE === 'ensemble') return compteursEnsemble(j, now);
    var el = $('compte');
    if (!el) return;
    el.innerHTML = (j ? '<p><strong>' + esc(courtJ(j)) + ' dans ' + esc(duree(Date.parse(j.heure) - now)) + '</strong><br>' + esc(heure(j.heure)) + ' · ' + esc(j.titre) + '</p>' : '') +
      '<p><strong>Fin des rendus dans ' + esc(duree(Date.parse(ETAT.fin) - now)) + '</strong><br>Vendredi 4 décembre, 08:01. Sans exception.</p>';
  }

  function pied() {
    var txt = direct ? ICO.validee + ' En direct' : ICO.en_retard + ' Reconnexion…';
    if (PAGE === 'ensemble') { $('pied').innerHTML = txt; return; }
    $('pied').innerHTML = '<span class="direct">' + txt + '</span> · mis à jour à ' +
      esc(ETAT && ETAT.maj ? new Date(ETAT.maj).toLocaleTimeString('fr-FR', TZ) : '—') + ' · <a href="/">Toute l\'équipe</a> · <a href="/api/state">données brutes</a>';
  }

  // =====================================================================
  // Vue d'ensemble : tableau de bord plein écran
  // =====================================================================
  var DEFIS_ORDRE = [['national', 'National'], ['curl', 'curl'], ['mcp', 'MCP'], ['greenskill', 'GreenSkill'], ['ailes', 'Ailes'], ['making-of', 'Making-of']];
  var avant = {}, TACHES = {};

  function compteursEnsemble(j, now) {
    var e = ETAT;
    $('horloge').textContent = new Date().toLocaleTimeString('fr-FR', Object.assign({ hour: '2-digit', minute: '2-digit', second: '2-digit' }, TZ));
    $('compte').innerHTML =
      (j ? '<div class="compte"><span class="lbl">' + esc(courtJ(j)) + ' à ' + esc(heure(j.heure)) + ' dans</span><span class="val">' + esc(duree(Date.parse(j.heure) - now)) + '</span></div>' : '') +
      '<div class="compte"><span class="lbl">Fin des rendus (08:01) dans</span><span class="val">' + esc(duree(Date.parse(e.fin) - now)) + '</span></div>';
    var frise = $('frise');
    if (frise) {
      var h = '', ici = false, maint = '<li class="ici"><span class="h">' + esc(heure(new Date(now).toISOString())) + '</span><span>Maintenant</span></li>';
      e.jalons.forEach(function (x) {
        var t = Date.parse(x.heure);
        if (!ici && t >= now) { ici = true; h += maint; }
        h += '<li class="' + (t < now ? 'passe' : (j === x ? 'prochain' : '')) + '" title="' + esc(x.titre) + '"><span class="h">' + esc(heure(x.heure)) + '</span><span>' + esc(courtJ(x)) + '</span></li>';
      });
      if (!ici) h += maint;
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
    $('global-txt').textContent = e.global.n_valides + ' tâches validées sur ' + e.global.n + ' · étapes pondérées par l\'effort';
    var roles = e.roles.filter(function (r) { return !r.fixe; });
    var parRole = {}, maxN = 0;
    TACHES = {};
    e.taches.forEach(function (t) { TACHES[t.id] = t; if (!t.owner) return; (parRole[t.owner] = parRole[t.owner] || []).push(t); });
    roles.forEach(function (r) { var l = parRole[r.code] || []; l.sort(function (a, b) { return a.order - b.order; }); maxN = Math.max(maxN, l.length); });

    var h = '';
    if (e.erreur) h += '<div class="alerte alerte-bandeau" role="alert">' + ICO.en_retard + '<span>' + esc(e.erreur) + '</span></div>';
    var al = e.alertes_fichiers || [];
    if (al.length) {
      h += '<div class="alerte alerte-bandeau" role="alert">' + ICO.en_retard + '<span>' + phraseAlerte(al[0]) +
        (al.length > 1 ? ' Et ' + (al.length - 1) + ' autre' + (al.length > 2 ? 's' : '') + ' : voir les pages perso.' : '') + '</span></div>';
    }
    h += '<div class="grille" style="--cols:' + maxN + '"><div class="entetes"><span></span>';
    for (var i = 0; i < maxN; i++) h += '<span>' + String(i).padStart(2, '0') + '</span>';
    h += '</div>';
    roles.forEach(function (r) {
      var l = parRole[r.code] || [];
      var suiv = r.titulaire && r.courante ? r.courante.id : null;
      h += '<div class="qui' + (r.titulaire ? '' : ' libre') + '">' +
        (r.titulaire ? '<a class="nom" href="/p/' + encodeURIComponent(r.titulaire.slug) + '">' + esc(r.titulaire.prenom) + '</a>'
                     : '<span class="nom">' + ICO.a_faire + ' Libre</span>') +
        '<span class="role">' + esc(r.code) + ' · ' + esc(r.nom) + '</span>' +
        '<div class="mini">' + barre(r.pct) + '<b>' + esc(r.pct) + ' %</b></div></div>';
      for (var k = 0; k < maxN; k++) {
        var t = l[k];
        if (!t) { h += '<span class="case vide" aria-hidden="true"></span>'; continue; }
        var flash = avant[t.id] && avant[t.id] !== t.etat ? ' flash' : '';
        avant[t.id] = t.etat;
        h += '<button type="button" class="case e-' + esc(t.etat) + (t.id === suiv ? ' suivante' : '') + flash + '" data-id="' + esc(t.id) + '"' +
          ' aria-label="' + esc(t.id + ' : ' + t.title + ', ' + MOT[t.etat] + (t.id === suiv ? ', tâche actuelle' : '')) + '">' +
          '<span class="num">' + esc(t.id.split('-').pop()) + '</span>' + ICO[t.etat] + '</button>';
      }
    });
    h += '</div>';
    h += '<div class="legende" aria-label="Légende">' + ['a_faire', 'en_cours', 'validee', 'en_retard'].map(function (k) {
      return '<span><span class="case e-' + k + '">' + ICO[k] + '</span>' + MOT[k] + '</span>';
    }).join('') + '<span><span class="case e-a_faire suivante"></span>Tâche actuelle</span></div>';
    var sansRole = e.membres.filter(function (m) { return !m.ia; });
    h += '<div class="qui-etes-vous"><strong>Votre page :</strong> ' + sansRole.map(function (m) {
      return '<a href="/p/' + encodeURIComponent(m.slug) + '">' + esc(m.prenom) + (m.role ? '' : ' (à choisir)') + '</a>';
    }).join(' · ') + '</div>';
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

  var bulleId = null;
  function montrerBulle(el) {
    var b = $('bulle');
    if (!b) return;
    var t = el && TACHES[el.getAttribute('data-id')];
    if (!t) { b.hidden = true; bulleId = null; return; }
    bulleId = t.id;
    var faites = (t.steps || []).filter(function (s) { return s.faite; }).length;
    b.innerHTML = '<strong>' + esc(t.id) + ' · ' + esc(t.title) + '</strong>' + badge(t) +
      '<div>Branche : <code>' + esc(remplir(t.branche_info ? t.branche_info.nom : t.branch, 'prenom')) + '</code></div>' +
      ((t.steps || []).length ? '<div>Étapes : ' + faites + ' sur ' + t.steps.length + '</div>' : '') +
      '<div>Merge avant ' + esc(heure(t.merge_by)) + '</div>';
    b.hidden = false;
    var r = el.getBoundingClientRect(), bw = b.offsetWidth, bh = b.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), innerWidth - bw - 8);
    var y = r.top - bh - 10; if (y < 8) y = r.bottom + 10;
    b.style.left = x + 'px'; b.style.top = y + 'px';
  }
  if (PAGE === 'ensemble') {
    document.addEventListener('mouseover', function (ev) { var c = ev.target.closest && ev.target.closest('.matrice .case[data-id]'); if (c) montrerBulle(c); });
    document.addEventListener('mouseout', function (ev) { var c = ev.target.closest && ev.target.closest('.matrice .case[data-id]'); if (c && !c.contains(ev.relatedTarget)) montrerBulle(null); });
    document.addEventListener('focusin', function (ev) { montrerBulle(ev.target.closest && ev.target.closest('.matrice .case[data-id]')); });
    document.addEventListener('click', function (ev) {
      var c = ev.target.closest && ev.target.closest('.matrice .case[data-id]');
      if (c && bulleId === c.getAttribute('data-id') && ev.pointerType !== 'mouse') return montrerBulle(null);
      montrerBulle(c);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') montrerBulle(null); });
    window.addEventListener('scroll', function () { montrerBulle(null); }, true);
    window.addEventListener('resize', function () { montrerBulle(null); });
  }

  // =====================================================================
  // Page perso
  // =====================================================================
  function blocCode(texte, bouton) {
    return '<div class="code"><button class="copier" type="button" data-label="' + esc(bouton) + '">' + esc(bouton) + '</button><pre>' + esc(texte) + '</pre></div>';
  }
  function estOuvert(id, defaut) { return Object.prototype.hasOwnProperty.call(ouvert, id) ? ouvert[id] : defaut; }

  function etatBranche(t) {
    var b = t.branche_info || {};
    if (b.mergee) return ICO.validee + ' Mergée dans main ✓';
    if (!b.existe) return ICO.a_faire + ' Pas encore créée';
    return ICO.branche + ' Créée · ' + b.avance + ' commit' + (b.avance > 1 ? 's' : '') + ' d\'avance sur main' + (b.dernier ? ' · dernier commit ' + ilya(b.dernier) : '');
  }
  function commandesBranche(t, slug) {
    var b = remplir(t.branche_info && t.branche_info.existe ? t.branche_info.nom : t.branch, slug);
    if (t.branche_info && t.branche_info.existe) return 'git fetch origin && git checkout ' + b + ' && git pull --rebase origin main';
    return 'git checkout main && git pull --rebase && git checkout -b ' + b;
  }

  function carteTache(t, slug, defautOuvert) {
    var branche = remplir(t.branche_info && t.branche_info.existe ? t.branche_info.nom : t.branch, slug);
    var steps = t.steps || [];
    var faites = steps.filter(function (s) { return s.faite; }).length;
    var prochaine = steps.find(function (s) { return !s.faite; });
    var h = '<details class="tache' + (defautOuvert ? ' maintenant' : '') + '" data-id="' + esc(t.id) + '"' + (estOuvert(t.id, defautOuvert) ? ' open' : '') + '>' +
      '<summary><span class="t">' + esc(t.id) + ' · ' + esc(remplir(t.title, slug)) + '</span>' +
      '<span class="pastilles">' + badge(t) +
      (steps.length ? '<span class="pastille">Étapes ' + faites + ' sur ' + steps.length + '</span>' : '') +
      '<span class="pastille">Avant ' + esc(heure(t.merge_by)) + ' · <span data-restant="' + esc(t.merge_by) + '">' + esc(restant(t.merge_by)) + '</span></span></span>' +
      '<span class="plus">Ouvrir la tâche</span></summary><div class="corps">';
    if (t.branch !== 'main') {
      h += '<div class="branche"><span class="lbl">Votre branche</span><code class="nom-branche">' + esc(branche) + '</code>' +
        '<span class="etat-branche">' + etatBranche(t) + '</span></div>' +
        blocCode(commandesBranche(t, slug), 'Copier');
    }
    if (steps.length) {
      h += '<div><h3>Les étapes, dans l\'ordre</h3><div class="etapes">' + steps.map(function (s) {
        var suiv = prochaine && s.id === prochaine.id;
        var mot = s.faite ? ICO.validee + ' Faite' : suiv ? ICO.suivante + ' Suivante' : ICO.a_faire + ' À faire';
        var p = PROMPTS && PROMPTS.etapes ? PROMPTS.etapes[s.id] : null;
        return '<details class="etape' + (s.faite ? ' faite' : '') + (suiv ? ' suivante' : '') + '" data-id="' + esc(s.id) + '"' + (estOuvert(s.id, !!suiv && defautOuvert) ? ' open' : '') + '>' +
          '<summary><span class="pastille' + (s.faite ? ' plein' : '') + '">' + mot + '</span><span class="t">' + esc(s.id) + ' · ' + esc(remplir(s.title, slug)) + '</span></summary>' +
          '<div class="corps-etape"><p><strong>C\'est fini quand :</strong> ' + esc(remplir(s.done_when, slug)) + '</p>' +
          (s.preuve ? '<p class="aide">Commit <code>' + esc(s.preuve.sha) + '</code> ' + esc(s.preuve.sujet) + ' · ' + esc(ilya(s.preuve.date)) + '</p>' : '') +
          (p ? blocCode(p, 'Copier le prompt') : '<p class="aide">Chargement du prompt…</p>') +
          '</div></details>';
      }).join('') + '</div></div>';
    }
    h += '<details class="infos" data-id="' + esc(t.id) + '-infos"' + (estOuvert(t.id + '-infos', false) ? ' open' : '') + '><summary>Détails de la tâche</summary>' +
      '<div><h3>Ce qu\'il faut faire</h3><ol>' + (t.details || []).map(function (d) { return '<li>' + esc(remplir(d, slug)) + '</li>'; }).join('') + '</ol></div>' +
      '<div><h3>Fichiers autorisés</h3><p>' + (t.files || []).map(function (f) { return '<code>' + esc(remplir(f, slug)) + '</code>'; }).join(', ') + '</p></div>' +
      '<div><h3>C\'est fini quand</h3><p>' + esc(remplir(t.done_when, slug)) + '</p></div>' +
      '<div><h3>Défis</h3><div class="pastilles">' + (t.defis || []).map(function (d) { return '<span class="pastille">' + esc((ETAT.defis.find(function (x) { return x.cle === d; }) || { nom: d }).nom) + '</span>'; }).join('') + '</div></div>' +
      '</details>';
    if (t.branch !== 'main') h += '<a class="bouton-2" href="' + esc(ETAT.depot_web + '/compare/main...' + encodeURIComponent(branche).replace(/%2F/g, '/') + '?expand=1') + '" target="_blank" rel="noopener">Ouvrir la Pull Request sur GitHub</a>';
    return h + '</div></details>';
  }

  function choixRole(e) {
    var h = '<section class="carte"><h2>Choisissez votre rôle</h2><p>Premier arrivé, premier servi. Un rôle par personne.</p></section>';
    h += '<div id="msg-role" aria-live="polite"></div>';
    h += e.roles.filter(function (r) { return !r.fixe; }).map(function (r) {
      var taches = e.taches.filter(function (t) { return t.owner === r.code; });
      var pris = r.titulaire;
      return '<section class="carte role' + (pris ? ' pris' : '') + '"><h3>' + esc(r.code) + ' · ' + esc(r.nom) + '</h3>' +
        '<p>' + esc(r.resume) + '</p>' +
        '<div class="pastilles">' + (r.defis || []).map(function (d) { return '<span class="pastille">' + esc((e.defis.find(function (x) { return x.cle === d; }) || { nom: d }).nom) + '</span>'; }).join('') +
        '<span class="pastille">' + taches.length + ' tâches · effort ' + r.effort + '</span></div>' +
        (pris ? '<p class="pris-par">' + ICO.validee + ' Pris par ' + esc(pris.prenom) + '</p>'
              : '<button type="button" class="bouton" data-choisir="' + esc(r.code) + '">Je prends ' + esc(r.code) + '</button>') +
        '</section>';
    }).join('');
    return h;
  }

  function chargerPrompts(force) {
    if (!ETAT || !SLUG) return;
    var m = membre(SLUG);
    var cle = (m && m.role) + '|' + ETAT.prompts_version;
    if (!force && cle === promptsCle) return;
    promptsCle = cle;
    if (!m || !m.role) { PROMPTS = null; return; }
    fetch('/api/prompts/' + encodeURIComponent(SLUG), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (p) { PROMPTS = p; rendre(); }).catch(function () { promptsCle = null; });
  }

  function perso(e) {
    var m = membre(SLUG);
    if (!m || m.ia) { $('nom').textContent = 'Personne inconnue'; $('contenu').innerHTML = '<p>Ce prénom n\'est pas dans l\'équipe. <a href="/">Revenir à la matrice</a>.</p>'; return; }
    chargerPrompts(false);
    var r = m.role ? e.roles.find(function (x) { return x.code === m.role; }) : null;
    document.documentElement.setAttribute('data-biome', (r && r.biome) || 'desert');
    document.title = m.prenom + ' · Matrice 120F';
    $('nom').textContent = m.prenom + ' ' + m.nom;
    $('role').textContent = r ? r.code + ' · ' + r.nom : 'Pas encore de rôle';
    if (!r) {
      $('global').innerHTML = '—'; $('global-barre').style.width = '0';
      $('global-txt').textContent = 'Choisissez un rôle pour voir vos tâches.';
      $('contenu').innerHTML = choixRole(e);
      return;
    }
    $('global').innerHTML = esc(r.pct) + '<small> %</small>';
    $('global-barre').style.width = r.pct + '%';
    $('global-txt').textContent = 'Vous : ' + r.n_valides + ' tâches validées sur ' + r.n + ' · étapes pondérées par l\'effort.';

    var mes = e.taches.filter(function (t) { return t.owner === r.code; }).sort(function (a, b) { return a.order - b.order; });
    var c = r.courante && mes.find(function (t) { return t.id === r.courante.id; });
    var h = '';
    if (e.erreur) h += '<div class="alerte" role="alert">' + ICO.en_retard + '<span>' + esc(e.erreur) + '</span></div>';
    (e.alertes_fichiers || []).filter(function (a) { return a.role === r.code || a.slug === SLUG; }).forEach(function (a) {
      h += '<div class="alerte" role="alert">' + ICO.en_retard + '<span>' + phraseAlerte(a) + ' Retirez-le de votre branche ou prévenez R1.</span></div>';
    });
    h += '<section class="carte" id="compte"></section>';
    var rienFait = !mes.some(function (t) { return t.progression > 0; });
    h += '<details class="tache prompt0" data-id="prompt0"' + (estOuvert('prompt0', rienFait) ? ' open' : '') + '><summary><span class="t">Prompt 0 · Démarrage</span>' +
      '<span class="aide">À coller une seule fois, au début de votre session IA (Claude Code, Cursor ou ChatGPT).</span></summary><div class="corps">' +
      (PROMPTS && PROMPTS.demarrage ? blocCode(PROMPTS.demarrage, 'Copier le prompt') : '<p class="aide">Chargement du prompt…</p>') + '</div></details>';
    if (c) h += '<section><h2>À faire maintenant</h2>' + carteTache(c, SLUG, true) + '</section>';
    else if (mes.length) h += '<section class="carte"><h2>Tout est validé</h2><p>Bravo. Prenez une tâche bonus ci-dessous.</p></section>';
    h += '<section><h2>Toutes mes tâches</h2><div style="display:grid;gap:12px">' + mes.map(function (t) { return c && t.id === c.id ? '' : carteTache(t, SLUG, false); }).join('') + '</div></section>';
    var libre = mes.every(function (t) { return t.etat === 'validee' || t.demarree; });
    var bonus = e.taches.filter(function (t) { return !t.owner; });
    if (libre && bonus.length) {
      h += '<section><h2>Tâches bonus</h2><p>Elles n\'appartiennent à personne. Prévenez l\'équipe avant d\'en prendre une.</p><div style="display:grid;gap:12px">' +
        bonus.map(function (t) { return carteTache(t, SLUG, false); }).join('') + '</div></section>';
    }
    h += '<section class="carte"><h2>La règle d\'or</h2><p>Une tâche = une branche. L\'ID entre crochets dans chaque commit. On ne touche qu\'à ses fichiers. On merge avant l\'heure indiquée.</p>' +
      '<p class="aide">Une étape passe « Faite » dès qu\'un commit porte son sous-ID, ex. [' + esc(c ? c.id : 'R3-02') + '.1]. La tâche passe « Validée » quand elle est mergée dans main.</p></section>';
    h += '<section class="carte"><h2>Changer de rôle</h2><p>Libérez ce rôle pour en prendre un autre.</p><button type="button" class="bouton-2" data-liberer>Libérer ' + esc(r.code) + '</button></section>';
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

  function poster(url, corps) {
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        poll(); chargerPrompts(true);
        if (!x.ok) setTimeout(function () {
          var msg = $('msg-role');
          if (msg) msg.innerHTML = '<div class="alerte" role="alert">' + ICO.en_retard + '<span>' + esc(x.d.erreur || 'Action impossible.') + '</span></div>';
          else alert(x.d.erreur || 'Action impossible.');
        }, 300);
      })
      .catch(function () { alert('Pas de réseau. Réessayez.'); });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.copier');
    if (b) {
      var txt = b.parentNode.querySelector('pre').textContent, label = b.getAttribute('data-label') || 'Copier';
      var ok = function () { b.textContent = 'Copié ✓'; setTimeout(function () { b.textContent = label; }, 2000); };
      var secours = function () {
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (e) { b.textContent = 'Sélectionnez le texte'; }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, secours); else secours();
      return;
    }
    var ch = ev.target.closest && ev.target.closest('[data-choisir]');
    if (ch) { ch.disabled = true; ch.textContent = 'Un instant…'; return poster('/api/choisir', { slug: SLUG, role: ch.getAttribute('data-choisir') }); }
    var li = ev.target.closest && ev.target.closest('[data-liberer]');
    if (li) { if (confirm('Libérer votre rôle ? Quelqu\'un d\'autre pourra le prendre.')) poster('/api/liberer', { slug: SLUG }); return; }
    var s = ev.target.closest && ev.target.closest('details[data-id] > summary');
    if (s) { var d = s.parentNode; setTimeout(function () { ouvert[d.getAttribute('data-id')] = d.open; }, 0); }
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
