// Version terminal de l'appli, pour le défi « curl-moi ça ».
// propriétaire : Arthur P., rôle R5 (tâche R5-06)
//
// Règles du défi : curl -sL --max-time 10 https://site -> text/plain; charset=utf-8,
// 80 colonnes max, même contenu et mêmes données que l'appli, en moins de 10 s.

'use strict';
const api = require('../api');
const { LARGEUR, cadre, tableau, tronquer } = require('./format');

const lire = (nom) => (api.lireEtat ? api.lireEtat(nom) : api.lireMock(nom));
const ligne = (c = '─') => c.repeat(LARGEUR);

function blocEntete(profil) {
  const m = profil.mission || {};
  return [
    ligne('═'),
    tronquer("  L'ASSISTANT DE L'EXPLORATEUR · version terminal", LARGEUR),
    tronquer(`  ${profil.prenom} ${profil.nom} · biome : ${profil.biome}`, LARGEUR),
    tronquer(`  ${m.nom || 'Mission'} · Jour ${m.jour || 1}/${m.duree_jours || '?'}`, LARGEUR),
    ligne('═'),
  ].join('\n');
}

function blocMeteo(meteo, avecHeures = false) {
  const a = meteo.actuel;
  const resume = cadre(`MÉTÉO · ${meteo.lieu}`, [
    `${a.temperature_c} °C (ressenti ${a.ressenti_c} °C) · ${a.resume}`,
    `Vent ${a.vent_kmh} km/h · Humidité ${a.humidite_pct}% · UV ${a.uv}`,
  ]);
  const parties = [resume];
  if (avecHeures && meteo.heures && meteo.heures.length) {
    parties.push(tableau(
      [{ titre: 'Heure', largeur: 7 }, { titre: 'Temp.', largeur: 7, align: 'droite' }, 'Tendance'],
      meteo.heures.map((h) => [h.heure, `${h.temperature_c} °C`, h.resume])
    ));
  }
  const cols = [
    { titre: 'Date', largeur: 10 },
    { titre: 'Min', largeur: 5, align: 'droite' },
    { titre: 'Max', largeur: 5, align: 'droite' },
    { titre: 'Orage', largeur: 5, align: 'droite' },
    { titre: 'Prévision' },
  ];
  const lignes = (meteo.jours || []).slice(0, 5).map((j) => [
    j.date, `${j.min_c}°`, `${j.max_c}°`, `${j.risque_orage_pct}%`, j.resume,
  ]);
  parties.push(tableau(cols, lignes));
  return parties.join('\n');
}

function blocAlertes(alertes) {
  const picto = { danger: '[!]', attention: '[~]', info: '[i]' };
  const lignes = (alertes.alertes || []).map((a) =>
    `${picto[a.niveau] || '[i]'} ${a.niveau.toUpperCase()} · ${a.titre} : ${a.message} ${a.consigne}`
  );
  return cadre('ALERTES', lignes.length ? lignes : ['Aucune alerte en cours.']);
}

function blocEtapes(parcours, jour, toutesEtapes = false) {
  const toutes = parcours.etapes || [];
  const liste = toutesEtapes
    ? toutes
    : (toutes.filter((e) => e.jour >= (jour || 1)).length ? toutes.filter((e) => e.jour >= (jour || 1)) : toutes).slice(0, 5);
  const lignes = [];
  if (toutesEtapes && parcours.description) {
    lignes.push(parcours.description);
    if (parcours.depart && parcours.arrivee) {
      lignes.push(`Départ : ${parcours.depart.nom} → Arrivée : ${parcours.arrivee.nom}`);
    }
    lignes.push('');
  }
  for (const e of liste) {
    const marque = e.type === 'dangereuse' ? '[!]' : '[•]';
    lignes.push(`${marque} J${e.jour} ${e.nom} : ${e.raison} ${e.consigne}`);
  }
  return cadre(toutesEtapes ? 'PARCOURS COMPLET' : 'PROCHAINES ÉTAPES', lignes.length ? lignes : ['Aucune étape prévue.']);
}

function blocStocks(stocks, avecPertes = false) {
  const cols = [
    { titre: 'Stock', largeur: 24 },
    { titre: 'Qté', largeur: 11, align: 'droite' },
    { titre: 'Reste', largeur: 8, align: 'droite' },
    { titre: 'État' },
  ];
  const lignes = (stocks.articles || []).map((a) => {
    const jours = a.conso_jour > 0 ? Math.floor((a.quantite / a.conso_jour) * 10) / 10 : null;
    const bas = jours !== null && jours <= a.seuil_alerte_jours;
    return [
      a.nom,
      `${a.quantite} ${a.unite}`,
      jours !== null ? `${jours} j` : '—',
      bas ? '[!] Bas' : 'OK',
    ];
  });
  const parties = [tronquer('  STOCKS', LARGEUR), tableau(cols, lignes)];
  if (avecPertes) {
    const pertes = (stocks.pertes || []).slice(-5).map((p) => `${p.article_id} : -${p.quantite} (${p.raison})`);
    parties.push(cadre('DERNIÈRES PERTES', pertes.length ? pertes : ['Aucune perte déclarée.']));
  }
  return parties.join('\n');
}

function blocSuivi(suivi) {
  const etiquette = { ok: '[OK]', attention: '[~] ATTENTION', alerte: '[!] ALERTE' }[suivi.etat] || '[~]';
  const pos = suivi.derniere_position;
  const lignes = [
    `${etiquette} · ${suivi.message}`,
    pos ? `Dernière position : ${pos.lat}, ${pos.lon} (${pos.date})` : 'Aucune position enregistrée.',
  ];
  if (suivi.immobile) lignes.push(`[!] Immobile depuis ${suivi.immobile_depuis_min} min (seuil ${suivi.seuil_min} min).`);
  return cadre('SUIVI', lignes);
}

function blocUrgences(urgences) {
  const lignes = [
    `[!] Urgence universelle : ${urgences.numero_universel}`,
    `${urgences.qg.nom} : ${urgences.qg.telephone}`,
    ...(urgences.centres || []).map((c) => `${c.nom} (${c.competences.join(', ')}) : ${c.telephone}`),
  ];
  return cadre('URGENCES', lignes);
}

function blocAide(routeInconnue, hote) {
  const lignes = [];
  if (routeInconnue) lignes.push(`Route inconnue : ${routeInconnue}`, '');
  lignes.push(
    'Routes disponibles :',
    '  /          Vue complète (météo, alertes, étapes, stocks, suivi, urgences)',
    '  /meteo     Météo actuelle, par heure, sur 5 jours et alertes',
    '  /parcours  Itinéraire complet et consignes des étapes',
    '  /stocks    Stocks restants en jours et dernières pertes',
    '  /urgence   État du suivi et numéros d\'urgence',
    '  /aide      Cette liste des routes',
    '',
    'Exemple : curl -sL ' + hote + '/meteo'
  );
  return cadre('AIDE TERMINAL', lignes);
}

// Météo et alertes du départ du plan en cours (comme l'appli) ; le mock s'il n'y a pas de plan ou après 3 s.
async function meteoDuPlan() {
  const repli = { meteo: lire('meteo'), alertes: lire('alertes') };
  const p = lire('plan');
  if (!p || p.source === 'mock' || !p.depart) return repli;
  const point = { lat: p.depart.lat, lon: p.depart.lon };
  const m = require('../api/meteo');
  let minuteur;
  const delai = new Promise((ok) => { minuteur = setTimeout(() => ok(null), 3000); });
  const reel = Promise.all([m.meteo(point, api.ctx), m.alertes(point, api.ctx)]).catch(() => null);
  const r = await Promise.race([reel, delai]);
  clearTimeout(minuteur);
  return r ? { meteo: r[0][1], alertes: r[1][1] } : repli;
}

const ROUTES = {
  '/': (profil, mt) => [
    blocMeteo(mt.meteo),
    blocAlertes(mt.alertes),
    blocEtapes(lire('parcours'), profil.mission && profil.mission.jour),
    blocStocks(lire('stocks')),
    blocSuivi(lire('suivi')),
    blocUrgences(lire('urgences')),
    tronquer('  Aide et routes : curl -sL ' + mt.hote + '/aide', LARGEUR),
  ],
  '/meteo': (profil, mt) => [blocMeteo(mt.meteo, true), blocAlertes(mt.alertes)],
  '/parcours': (profil) => [blocEtapes(lire('parcours'), profil.mission && profil.mission.jour, true)],
  '/stocks': () => [blocStocks(lire('stocks'), true)],
  '/urgence': () => [blocSuivi(lire('suivi')), blocUrgences(lire('urgences'))],
  '/aide': (profil, mt) => [blocAide(null, mt.hote)],
};

module.exports = async function curl(req, res, url) {
  const route = url.pathname.replace(/\/+$/, '') || '/';
  const profil = lire('profil');
  const handler = ROUTES[route];
  // Adresse à recopier dans les exemples : celle que le visiteur vient d'utiliser (en-tête Host), si elle est saine.
  const hote = /^[\w.:\[\]-]{1,80}$/.test(req.headers.host || '') ? req.headers.host : 'localhost:8080';
  const mt = route === '/' || route === '/meteo' ? await meteoDuPlan() : {};
  mt.hote = hote;
  const corps = handler ? handler(profil, mt) : [blocAide(route, hote)];
  const sortie = [blocEntete(profil), ...corps, ''].join('\n\n');

  res.writeHead(handler ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : sortie);
};
