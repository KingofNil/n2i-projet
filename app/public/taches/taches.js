// Écran « Mes tâches » : les tâches du jour, triées par heure, à cocher. propriétaire : Jules, rôle R2
// Données : GET /api/taches, POST /api/taches { id, faite } (contracts/api.md).
// Hors connexion : la liste et les coches sont gardées dans localStorage (clé n2i.taches) ;
// au chargement, l'état du téléphone l'emporte sur celui de l'API.
// Textes passés par N2I.esc() avant innerHTML.
'use strict';

(function () {
  var CLE = 'n2i.taches';
  var liste = document.getElementById('taches');
  var resume = document.getElementById('resume');
  var info = document.getElementById('info');
  var taches = [];

  function lireLocal() {
    try { var d = JSON.parse(localStorage.getItem(CLE)); return d && Array.isArray(d.taches) ? d.taches : null; }
    catch (e) { return null; }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify({ taches: taches })); } catch (e) { /* stockage plein : on continue */ }
  }

  function montrerInfo(texte) {
    info.querySelector('span:last-child').textContent = texte;
    info.hidden = !texte;
  }

  function resumer() {
    var faites = taches.filter(function (t) { return t.faite; }).length;
    var s = faites > 1 ? 's' : '';
    resume.textContent = faites + ' tâche' + s + ' sur ' + taches.length + ' faite' + s + '.';
  }

  function ligne(t) {
    return '<li data-id="' + N2I.esc(t.id) + '">' +
      '<button type="button" class="case-zone" role="checkbox" aria-checked="false" aria-label="' + N2I.esc(t.titre) + '">' +
        '<span class="case" aria-hidden="true"></span>' +
      '</button>' +
      '<span class="tache-texte">' +
        '<span class="tache-titre">' + N2I.esc(t.titre) + '</span>' +
        '<span class="tache-etat"></span>' +
      '</span>' +
      '<span class="pastille"><span class="visuellement-cache">Heure : </span>' + N2I.esc(t.moment) + '</span>' +
    '</li>';
  }

  // Met une ligne à jour sans la redessiner (le focus reste sur la case).
  function majLigne(li, t) {
    li.classList.toggle('fait', !!t.faite);
    li.querySelector('[role="checkbox"]').setAttribute('aria-checked', String(!!t.faite));
    li.querySelector('.case').textContent = t.faite ? '✓' : '';
    li.querySelector('.tache-etat').textContent = t.faite ? '✓ Faite' : '○ À faire';
  }

  function dessiner() {
    liste.innerHTML = taches.map(ligne).join('');
    var lis = liste.children;
    for (var i = 0; i < lis.length; i++) majLigne(lis[i], taches[i]);
    resumer();
  }

  function trier(arr) {
    return arr.slice().sort(function (a, b) { return String(a.moment).localeCompare(String(b.moment)); });
  }

  liste.addEventListener('click', function (e) {
    var bouton = e.target.closest('.case-zone');
    if (!bouton) return;
    var li = bouton.closest('li');
    var id = li.getAttribute('data-id');
    var t = taches.filter(function (x) { return String(x.id) === id; })[0];
    if (!t) return;
    t.faite = !t.faite;
    majLigne(li, t);
    resumer();
    sauver(); // gardé sur le téléphone avant même l'envoi
    N2I.api('/api/taches', { body: { id: t.id, faite: t.faite } }).then(function () {
      montrerInfo('');
    }).catch(function (err) {
      montrerInfo(/^Pas de réseau/.test(err.message)
        ? 'Pas de réseau. Enregistré sur le téléphone.'
        : 'Serveur indisponible. Enregistré sur le téléphone.');
    });
  });

  var locales = lireLocal();

  N2I.api('/api/taches').then(function (data) {
    var etats = {};
    (locales || []).forEach(function (t) { etats[t.id] = !!t.faite; });
    taches = trier((data && data.taches) || []).map(function (t) {
      var copie = { id: t.id, titre: t.titre, moment: t.moment, categorie: t.categorie, faite: !!t.faite };
      if (Object.prototype.hasOwnProperty.call(etats, t.id) && etats[t.id] !== !!t.faite) {
        copie.faite = etats[t.id]; // le téléphone l'emporte, et le serveur est remis à jour (coche faite sans réseau)
        N2I.api('/api/taches', { body: { id: t.id, faite: copie.faite } }).catch(function () {});
      }
      return copie;
    });
    if (!taches.length) { resume.textContent = 'Aucune tâche aujourd’hui. Reposez-vous.'; return; }
    sauver();
    dessiner();
  }).catch(function (e) {
    if (locales && locales.length) {
      taches = trier(locales);
      dessiner();
      montrerInfo('Pas de réseau. Tâches du téléphone affichées.');
      return;
    }
    resume.textContent = 'Tâches indisponibles.';
    liste.outerHTML = '<div class="alerte" role="alert"><span aria-hidden="true">⚠</span>' +
      '<p><strong>Erreur :</strong> ' + N2I.esc(e.message) + '</p></div>';
  });
})();
