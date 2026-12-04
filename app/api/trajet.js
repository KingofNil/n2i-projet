// Trajet (v2) : chercher un lieu par son nom, tracer un itinéraire à pied, lire les altitudes.
// propriétaire : Maixent, rôle R6 (tâche R6-08) — seul R6 modifie ce fichier.
//
// geo : Open-Meteo Geocoding, avec les lieux du mock en tête (R6-08.1).
// BOUCHON posé par R0, encore à remplacer : itinéraire en ligne droite (→ Valhalla piéton),
// altitude inconnue (→ Open-Meteo Elevation). Voir contracts/api.md, « v2 ».
// ctx : voir app/api/meteo.js.

'use strict';

const sansAccent = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const MAX_RESULTATS = 5;
const PROCHE_KM = 5; // même nom à moins de 5 km : c'est le même lieu (ex. Chamonix du mock et d'Open-Meteo)

// Lieux du mock avec leur nom déjà normalisé : calculé une fois, pas à chaque requête.
const mockNormalise = new WeakMap(); // tableau des lieux -> [{ lieu, cle }]
function lieuxMock(ctx) {
  const lieux = ctx.lireEtat('geo').lieux;
  if (!mockNormalise.has(lieux)) mockNormalise.set(lieux, lieux.map((lieu) => ({ lieu, cle: sansAccent(lieu.nom) })));
  return mockNormalise.get(lieux);
}

// Un résultat Open-Meteo -> format du contrat, ou null s'il est inutilisable.
function versContrat(r) {
  if (!r || typeof r.name !== 'string' || !r.name) return null;
  if (!Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) return null;
  return {
    nom: r.name + (typeof r.admin1 === 'string' && r.admin1 ? ` (${r.admin1})` : ''),
    pays: typeof r.country === 'string' ? r.country : null,
    code_pays: typeof r.country_code === 'string' ? r.country_code.toUpperCase() : null,
    lat: r.latitude,
    lon: r.longitude,
    altitude_m: Number.isFinite(r.elevation) ? Math.round(r.elevation) : null,
    cle: sansAccent(r.name), // nom sans la région, pour repérer les doublons
  };
}

// GET /api/geo?q=  ->  [200, { resultats: [ { nom, pays, code_pays, lat, lon, altitude_m } ], source }]
// q est déjà validé par l'aiguillage (2 à 80 caractères). Les lieux du mock passent en tête :
// les 6 lieux de démo restent trouvables. Si Open-Meteo ne répond pas : le mock seul, source « mock ».
exports.geo = async function geo({ q }, ctx) {
  const cherche = sansAccent(q);
  const gardes = lieuxMock(ctx).filter((m) => m.cle.includes(cherche)).slice(0, MAX_RESULTATS);

  let externes;
  try {
    const d = await ctx.externe.appel(
      'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=5&language=fr&format=json',
      { ttl_s: 86400 }
    );
    externes = Array.isArray(d && d.results) ? d.results : []; // pas de « results » : aucun lieu trouvé
  } catch {
    return [200, { resultats: gardes.map((m) => m.lieu), source: 'mock' }];
  }

  const resultats = gardes.map((m) => ({ ...m.lieu, cle: m.cle }));
  for (const r of externes) {
    if (resultats.length >= MAX_RESULTATS) break;
    const lieu = versContrat(r);
    if (!lieu) continue;
    const doublon = resultats.some((x) => x.nom === lieu.nom ||
      (x.cle === lieu.cle && ctx.haversine(x.lat, x.lon, lieu.lat, lieu.lon) < PROCHE_KM));
    if (!doublon) resultats.push(lieu);
  }
  return [200, { resultats: resultats.map(({ cle, ...lieu }) => lieu), source: 'open-meteo' }];
};

// Itinéraire à pied entre des points [{ lat, lon }, …] (2 au moins).
// Renvoie { distance_km, trace: [[lat, lon], …], source: 'valhalla' | 'ligne_droite' }. Ne lève jamais d'erreur.
exports.itineraire = async function itineraire(points, ctx) {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += ctx.haversine(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
  return { distance_km: Math.round(km * 10) / 10, trace: points.map((p) => [p.lat, p.lon]), source: 'ligne_droite' };
};

// Altitude (m) de chaque point d'une trace [[lat, lon], …]. Renvoie un tableau de même longueur (null si inconnue).
exports.altitudes = async function altitudes(trace, ctx) {
  return trace.map(() => null);
};
