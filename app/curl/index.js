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

function blocMeteo(meteo) {
  const a = meteo.actuel;
  const resume = cadre(`MÉTÉO · ${meteo.lieu}`, [
    `${a.temperature_c} °C (ressenti ${a.ressenti_c} °C) · ${a.resume}`,
    `Vent ${a.vent_kmh} km/h · Humidité ${a.humidite_pct}% · UV ${a.uv}`,
  ]);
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
  return [resume, tableau(cols, lignes)].join('\n');
}

function blocAlertes(alertes) {
  const picto = { danger: '[!]', attention: '[~]', info: '[i]' };
  const lignes = (alertes.alertes || []).map((a) =>
    `${picto[a.niveau] || '[i]'} ${a.niveau.toUpperCase()} · ${a.titre} : ${a.message} ${a.consigne}`
  );
  return cadre('ALERTES', lignes.length ? lignes : ['Aucune alerte en cours.']);
}

function blocEtapes(parcours, jour) {
  const toutes = parcours.etapes || [];
  const aVenir = toutes.filter((e) => e.jour >= (jour || 1));
  const liste = (aVenir.length ? aVenir : toutes).slice(0, 5);
  const lignes = liste.map((e) => {
    const marque = e.type === 'dangereuse' ? '[!]' : '[•]';
    return `${marque} J${e.jour} ${e.nom} : ${e.raison} ${e.consigne}`;
  });
  return cadre('PROCHAINES ÉTAPES', lignes.length ? lignes : ['Aucune étape prévue.']);
}

function blocStocks(stocks) {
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
  return [tronquer('  STOCKS', LARGEUR), tableau(cols, lignes)].join('\n');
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

module.exports = async function curl(req, res) {
  const profil = lire('profil');
  const jour = profil.mission && profil.mission.jour;
  const sortie = [
    blocEntete(profil),
    blocMeteo(lire('meteo')),
    blocAlertes(lire('alertes')),
    blocEtapes(lire('parcours'), jour),
    blocStocks(lire('stocks')),
    blocSuivi(lire('suivi')),
    blocUrgences(lire('urgences')),
    '',
  ].join('\n\n');

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : sortie);
};
