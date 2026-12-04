// Biome automatique d'un point (v2).
// propriétaire : Maixent, rôle R6 (tâche R6-10) — seul R6 modifie ce fichier.
//
// BOUCHON posé par R0 : il regarde seulement les zones de data/mock/biomes.json.
// À remplacer par les règles (altitude, latitude, pays, température et pluie de l'année) : contracts/api.md, « v2 ».
// ctx : voir app/api/meteo.js.

'use strict';

// GET /api/biome?lat=&lon=  ->  [200, { biome: 'desert' | … | null, raison, source }]
exports.biome = async function biome({ lat, lon }, ctx) {
  const zone = ctx.lireEtat('biomes').biomes.find((b) => b.zone && lat >= b.zone.lat_min && lat <= b.zone.lat_max && lon >= b.zone.lon_min && lon <= b.zone.lon_max);
  if (!zone) return [200, { biome: null, raison: 'Aucune règle ne correspond ici.', source: 'zone' }];
  return [200, { biome: zone.id, raison: 'Zone connue : ' + zone.nom + '.', source: 'zone' }];
};
