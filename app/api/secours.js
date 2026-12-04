// Secours au point demandé (v2) : numéros d'urgence du pays, hôpital le plus proche, points d'eau.
// propriétaire : Arthur P., rôle R5 (tâches R5-09 et R5-11) — seul R5 modifie ce fichier.
//
// Chaque fonction reçoit (paramètres, ctx) et renvoie [code HTTP, réponse]. ctx : voir app/api/meteo.js.

'use strict';

const NUMEROS = require('./numeros.json');
const arrondi = (km) => Math.round(km * 10) / 10;

// GET /api/secours?lat=&lon=
exports.secours = async function secours({ lat, lon }, ctx) {
  const u = ctx.lireEtat('urgences');
  let hopital = null;
  for (const c of u.centres) {
    if (c.type !== 'hopital' && c.type !== 'clinique') continue;
    const d = ctx.haversine(lat, lon, c.lat, c.lon);
    if (!hopital || d < hopital.distance_km) {
      hopital = { nom: c.nom, lat: c.lat, lon: c.lon, distance_km: arrondi(d), telephone: c.telephone };
    }
  }

  let pays = null;
  let numeros = { general: '112' };
  try {
    const p = await ctx.externe.pays(lat, lon);
    if (p === null) {
      numeros = { general: '112', mer: 'Canal 16 (VHF)' };
    } else if (p && p.code) {
      pays = p;
      numeros = NUMEROS[p.code] || { general: '112' };
    }
  } catch {
    // Repli silencieux sur { general: '112' } et pays: null si Nominatim échoue.
  }

  return [200, {
    position: { lat, lon },
    pays,
    numeros,
    hopital,
    qg: u.qg,
    source: 'mock',
  }];
};

// GET /api/lieux?lat=&lon=&type=eau|hopital
exports.lieux = async function lieux({ lat, lon, type }, ctx) {
  const tous = ctx.lireEtat('lieux').lieux.filter((l) => l.categorie === type);
  const tries = tous
    .map((l) => ({ id: l.id, nom: l.nom, type: l.type, lat: l.lat, lon: l.lon, distance_km: arrondi(ctx.haversine(lat, lon, l.lat, l.lon)), telephone: l.telephone || null }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, 20);
  return [200, { type, lieux: tries, rayon_km: 50, source: 'mock' }];
};
