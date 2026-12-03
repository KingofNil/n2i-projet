// Écran « Mon sac » : contrôle du sac avant une sortie. propriétaire : Jules, rôle R2
// Données : GET /api/sac (contracts/api.md). Pas d'envoi au serveur : les coches restent
// sur le téléphone (localStorage, clé n2i.sac) et l'emportent sur l'API au chargement.
// Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var CLE = 'n2i.sac';
  var liste = document.getElementById('sac');
  var sortie = document.getElementById('sortie');
  var info = document.getElementById('info');
  var actions = document.getElementById('actions');
  var manque = document.getElementById('manque');
  var manqueTexte = document.getElementById('manque-texte');
  var pret = document.getElementById('pret');
  var sortir = document.getElementById('sortir');
  var sortieNotee = document.getElementById('sortie-notee');
  var sac = { sortie: '', elements: [] };

  // « Je peux sortir » reste désactivé tant qu'un objet obligatoire manque.
  function verifierSac() {
    var n = sac.elements.filter(function (o) { return o.obligatoire && !o.coche; }).length;
    manque.hidden = n === 0;
    pret.hidden = n !== 0;
    manqueTexte.textContent = n === 1
      ? 'Il manque 1 objet obligatoire. Vérifiez votre sac.'
      : 'Il manque ' + n + ' objets obligatoires. Vérifiez votre sac.';
    sortir.disabled = n !== 0;
    if (n !== 0) sortieNotee.hidden = true;
  }

  function lireLocal() {
    try { var d = JSON.parse(localStorage.getItem(CLE)); return d && Array.isArray(d.elements) ? d : null; }
    catch (e) { return null; }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(sac)); } catch (e) { /* stockage plein : on continue */ }
  }

  function montrerInfo(texte) {
    info.querySelector('span:last-child').textContent = texte;
    info.hidden = !texte;
  }

  function ligne(o) {
    return '<li data-id="' + N2I.esc(o.id) + '">' +
      '<button type="button" class="case-zone" role="checkbox" aria-checked="false" aria-label="' + N2I.esc(o.nom) + '">' +
        '<span class="case" aria-hidden="true"></span>' +
      '</button>' +
      '<span class="objet-texte">' +
        '<span class="objet-nom">' + N2I.esc(o.nom) + '</span>' +
        '<span class="objet-etat"></span>' +
      '</span>' +
      (o.obligatoire ? '<span class="pastille"><span aria-hidden="true">!</span> Obligatoire</span>' : '') +
    '</li>';
  }

  // Met une ligne à jour sans la redessiner (le focus reste sur la case).
  function majLigne(li, o) {
    li.classList.toggle('fait', !!o.coche);
    li.querySelector('[role="checkbox"]').setAttribute('aria-checked', String(!!o.coche));
    li.querySelector('.case').textContent = o.coche ? '✓' : '';
    li.querySelector('.objet-etat').textContent = o.coche ? '✓ Dans le sac' : '○ Pas encore';
  }

  function dessiner() {
    sortie.textContent = sac.sortie || 'Prochaine sortie';
    liste.innerHTML = sac.elements.map(ligne).join('');
    var lis = liste.children;
    for (var i = 0; i < lis.length; i++) majLigne(lis[i], sac.elements[i]);
    actions.hidden = false;
    verifierSac();
  }

  sortir.addEventListener('click', function () {
    if (sortir.disabled) return;
    sortieNotee.hidden = false;
  });

  // Pour la sortie suivante : tout décocher.
  document.getElementById('decocher').addEventListener('click', function () {
    sac.elements.forEach(function (o) { o.coche = false; });
    var lis = liste.children;
    for (var i = 0; i < lis.length; i++) majLigne(lis[i], sac.elements[i]);
    sortieNotee.hidden = true;
    verifierSac();
    sauver();
  });

  liste.addEventListener('click', function (e) {
    var bouton = e.target.closest('.case-zone');
    if (!bouton) return;
    var li = bouton.closest('li');
    var id = li.getAttribute('data-id');
    var o = sac.elements.filter(function (x) { return String(x.id) === id; })[0];
    if (!o) return;
    o.coche = !o.coche;
    majLigne(li, o);
    verifierSac();
    sauver();
  });

  var local = lireLocal();

  N2I.api('/api/sac').then(function (data) {
    var etats = {};
    ((local && local.elements) || []).forEach(function (o) { etats[o.id] = !!o.coche; });
    sac = {
      sortie: (data && data.sortie) || '',
      elements: ((data && data.elements) || []).map(function (o) {
        var copie = { id: o.id, nom: o.nom, obligatoire: !!o.obligatoire, coche: !!o.coche };
        if (Object.prototype.hasOwnProperty.call(etats, o.id)) copie.coche = etats[o.id]; // le téléphone l'emporte
        return copie;
      })
    };
    sauver();
    dessiner();
  }).catch(function (e) {
    if (local && local.elements.length) {
      sac = local;
      dessiner();
      montrerInfo('Pas de réseau. Sac du téléphone affiché.');
      return;
    }
    sortie.textContent = 'Sac indisponible.';
    liste.outerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span>' +
      '<p><strong>Erreur :</strong> ' + N2I.esc(e.message) + '</p></div>';
  });
})();
