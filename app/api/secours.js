// Secours au point demandé (v2) : numéros d'urgence du pays, hôpital le plus proche, points d'eau.
// propriétaire : Arthur P., rôle R5 (tâches R5-09 et R5-11) — seul R5 modifie ce fichier.
//
// Chaque fonction reçoit (paramètres, ctx) et renvoie [code HTTP, réponse]. ctx : voir app/api/meteo.js.

'use strict';

const NUMEROS = require('./numeros.json');
const arrondi = (km) => Math.round(km * 10) / 10;
const MAX_DISTANCE_KM = 300;

function plusProche(liste, lat, lon, haversine) {
  let meilleur = null; let min = MAX_DISTANCE_KM;
  for (const h of liste) {
    if (!Number.isFinite(h.lat) || !Number.isFinite(h.lon)) continue;
    const d = haversine(lat, lon, h.lat, h.lon);
    if (d < min) {
      min = d;
      meilleur = {
        nom: h.nom || 'Hôpital',
        lat: h.lat,
        lon: h.lon,
        distance_km: arrondi(d),
        telephone: h.telephone || null,
      };
    }
  }
  return meilleur;
}

async function hopitauxOverpass(lat2, lon2, ctx) {
  const requete = `[out:json][timeout:8];nwr(around:60000,${lat2},${lon2})[amenity=hospital];out tags center 30;`;
  const d = await ctx.externe.appel('https://overpass-api.de/api/interpreter', {
    methode: 'POST',
    corps: 'data=' + encodeURIComponent(requete),
    entetes: { 'Content-Type': 'application/x-www-form-urlencoded' },
    ttl_s: 21600,
    delai_ms: 8000,
    cle: `hopital ${lat2} ${lon2}`,
  });
  return (d && d.elements ? d.elements : []).map((el) => {
    const tags = el.tags || {};
    return {
      nom: tags.name || tags['name:fr'] || '',
      lat: el.lat ?? (el.center && el.center.lat),
      lon: el.lon ?? (el.center && el.center.lon),
      telephone: tags.phone || tags['contact:phone'] || null,
    };
  }).filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lon));
}

async function hopitauxNominatim(lat2, lon2, delta, ctx) {
  const loMin = Math.max(-180, lon2 - delta).toFixed(2);
  const loMax = Math.min(180, lon2 + delta).toFixed(2);
  const laMin = Math.max(-90, lat2 - delta).toFixed(2);
  const laMax = Math.min(90, lat2 + delta).toFixed(2);
  const url = 'https://nominatim.openstreetmap.org/search?amenity=hospital&format=jsonv2&limit=20&extratags=1&bounded=1&accept-language=fr'
    + `&viewbox=${loMin},${laMax},${loMax},${laMin}`;
  const d = await ctx.externe.appel(url, { ttl_s: 21600, intervalle_ms: 1100, delai_ms: 8000 });
  return (Array.isArray(d) ? d : []).map((r) => ({
    nom: r.name || (r.display_name ? r.display_name.split(',')[0] : ''),
    lat: Number(r.lat),
    lon: Number(r.lon),
    telephone: r.extratags && (r.extratags.phone || r.extratags['contact:phone']) || null,
  })).filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lon));
}

async function chercherHopitaux(lat2, lon2, u, ctx) {
  try {
    const ov = await hopitauxOverpass(lat2, lon2, ctx);
    if (ov.length) return { liste: ov, source: 'overpass' };
  } catch { /* repli Nominatim */ }

  try {
    for (const delta of [0.6, 2.5]) {
      const nom = await hopitauxNominatim(lat2, lon2, delta, ctx);
      if (nom.length) return { liste: nom, source: 'nominatim' };
    }
  } catch { /* repli mock */ }

  const mock = (u.centres || [])
    .filter((c) => c.type === 'hopital' || c.type === 'clinique')
    .map((c) => ({ nom: c.nom, lat: c.lat, lon: c.lon, telephone: c.telephone || null }));
  return { liste: mock, source: 'mock' };
}

// GET /api/secours?lat=&lon=
exports.secours = async function secours({ lat, lon }, ctx) {
  const u = ctx.lireEtat('urgences');
  const lat2 = Math.round(lat * 100) / 100;
  const lon2 = Math.round(lon * 100) / 100;

  const [resPays, resHop] = await Promise.all([
    ctx.externe.pays(lat, lon).then((p) => ({ ok: true, p })).catch(() => ({ ok: false, p: null })),
    chercherHopitaux(lat2, lon2, u, ctx),
  ]);

  let pays = null;
  let numeros = { general: '112' };
  if (resPays.ok) {
    if (resPays.p === null) {
      numeros = { general: '112', mer: 'Canal 16 (VHF)' };
    } else if (resPays.p && resPays.p.code) {
      pays = resPays.p;
      numeros = NUMEROS[resPays.p.code] || { general: '112' };
    }
  }

  return [200, {
    position: { lat, lon },
    pays,
    numeros,
    hopital: plusProche(resHop.liste, lat, lon, ctx.haversine),
    qg: u.qg,
    source: resHop.source,
  }];
};

// GET /api/lieux?lat=&lon=&type=eau|hopital
async function eauOverpass(lat2, lon2, ctx) {
  const requete = `[out:json][timeout:8];(nwr(around:25000,${lat2},${lon2})[amenity=drinking_water];nwr(around:25000,${lat2},${lon2})[natural=spring];nwr(around:25000,${lat2},${lon2})[man_made=water_well];);out tags center 60;`;
  const d = await ctx.externe.appel('https://overpass-api.de/api/interpreter', {
    methode: 'POST',
    corps: 'data=' + encodeURIComponent(requete),
    entetes: { 'Content-Type': 'application/x-www-form-urlencoded' },
    ttl_s: 21600,
    delai_ms: 8000,
    cle: `eau ${lat2} ${lon2}`,
  });
  return (d && d.elements ? d.elements : []).map((el) => {
    const tags = el.tags || {};
    const type = tags.natural === 'spring' ? 'source'
      : tags.man_made === 'water_well' ? 'puits' : 'robinet';
    return {
      id: `${el.type || 'osm'}-${el.id}`,
      nom: tags.name || tags['name:fr'] || "Point d'eau",
      type,
      lat: el.lat ?? (el.center && el.center.lat),
      lon: el.lon ?? (el.center && el.center.lon),
      telephone: null,
    };
  }).filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lon));
}

async function eauNominatim(lat2, lon2, ctx) {
  const delta = 0.25;
  const loMin = Math.max(-180, lon2 - delta).toFixed(2);
  const loMax = Math.min(180, lon2 + delta).toFixed(2);
  const laMin = Math.max(-90, lat2 - delta).toFixed(2);
  const laMax = Math.min(90, lat2 + delta).toFixed(2);
  const url = 'https://nominatim.openstreetmap.org/search?amenity=drinking_water&format=jsonv2&limit=30&bounded=1&accept-language=fr'
    + `&viewbox=${loMin},${laMax},${loMax},${laMin}`;
  const d = await ctx.externe.appel(url, { ttl_s: 21600, intervalle_ms: 1100, delai_ms: 8000 });
  return (Array.isArray(d) ? d : []).map((r, i) => ({
    id: r.osm_id ? `nom-${r.osm_id}` : `nom-${i + 1}`,
    nom: r.name || (r.display_name && r.display_name.split(',')[0].trim() ? "Point d'eau, " + r.display_name.split(',')[0].trim() : "Point d'eau"),
    type: 'robinet',
    lat: Number(r.lat),
    lon: Number(r.lon),
    telephone: null,
  })).filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lon));
}

async function chercherEau(lat2, lon2, ctx) {
  try {
    const ov = await eauOverpass(lat2, lon2, ctx);
    if (ov.length) return { liste: ov, source: 'overpass' };
  } catch { /* repli Nominatim */ }

  try {
    const nom = await eauNominatim(lat2, lon2, ctx);
    if (nom.length) return { liste: nom, source: 'nominatim' };
  } catch { /* repli mock */ }

  const mock = ctx.lireEtat('lieux').lieux.filter((l) => l.categorie === 'eau');
  return { liste: mock, source: 'mock' };
}

exports.lieux = async function lieux({ lat, lon, type }, ctx) {
  const lat2 = Math.round(lat * 100) / 100;
  const lon2 = Math.round(lon * 100) / 100;

  let res;
  if (type === 'hopital') {
    res = await chercherHopitaux(lat2, lon2, ctx.lireEtat('urgences'), ctx);
    if (res.source === 'mock') {
      res.liste = ctx.lireEtat('lieux').lieux.filter((l) => l.categorie === 'hopital');
    }
  } else {
    res = await chercherEau(lat2, lon2, ctx);
  }

  const tries = res.liste
    .map((l, i) => ({
      id: l.id || `${type}-${i + 1}`,
      nom: l.nom || (type === 'hopital' ? 'Hôpital' : "Point d'eau"),
      type: l.type || (type === 'hopital' ? 'hopital' : 'robinet'),
      lat: l.lat,
      lon: l.lon,
      distance_km: arrondi(ctx.haversine(lat, lon, l.lat, l.lon)),
      telephone: l.telephone || null,
    }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, 20);

  return [200, {
    type,
    lieux: tries,
    rayon_km: res.source === 'mock' ? 50 : (type === 'hopital' ? 60 : 25),
    source: res.source,
  }];
};
