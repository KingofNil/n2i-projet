// Trajet (v2) : chercher un lieu par son nom, tracer un itinéraire à pied, lire les altitudes.
// propriétaire : Maixent, rôle R6 (tâche R6-08) — seul R6 modifie ce fichier.
//
// BOUCHON posé par R0 : recherche dans data/mock/geo.json, itinéraire en ligne droite, altitude inconnue.
// À remplacer par Open-Meteo Geocoding, Valhalla (piéton) et Open-Meteo Elevation : contracts/api.md, « v2 ».
// ctx : voir app/api/meteo.js.

'use strict';

const sansAccent = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// GET /api/geo?q=  ->  [200, { resultats: [ { nom, pays, code_pays, lat, lon, altitude_m } ], source }]
exports.geo = async function geo({ q }, ctx) {
  const cherche = sansAccent(q);
  const resultats = ctx.lireEtat('geo').lieux.filter((l) => sansAccent(l.nom).includes(cherche)).slice(0, 5);
  return [200, { resultats, source: 'mock' }];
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
