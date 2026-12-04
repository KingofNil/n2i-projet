// Biome automatique d'un point (v2).
// propriétaire : Maixent, rôle R6 (tâche R6-10) — seul R6 modifie ce fichier.
//
// Règles du contrat (contracts/api.md, « v2 », « Biome automatique ») sur trois données lues en parallèle :
// altitude (Open-Meteo Elevation), pays (ctx.externe.pays : null = en mer), climat de 2025 (Open-Meteo Archive).
// Une donnée manquante rend sa règle fausse. Si les trois manquent : repli sur les zones de data/mock/biomes.json.
// ctx : voir app/api/meteo.js.

'use strict';

const CACHE_S = 30 * 86400; // le relief et le climat de l'an dernier ne bougent pas : 30 jours
const TROPIQUE = 23.5;

const arrondi = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
// « 3 623 », « −6 » : espace pour les milliers, vrai signe moins (comme dans le contrat).
const chiffre = (x) => String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ').replace(/^/, x < -0.5 ? '−' : '');

// Moyenne et somme d'une série, en ignorant les valeurs absentes. null si rien d'utilisable.
function moyenne(serie) {
  const v = Array.isArray(serie) ? serie.filter(Number.isFinite) : [];
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}
function somme(serie) {
  const v = Array.isArray(serie) ? serie.filter(Number.isFinite) : [];
  return v.length ? v.reduce((s, x) => s + x, 0) : null;
}

// Repli : les zones du mock (l'ancien bouchon), quand aucune donnée réelle n'est arrivée.
function parZone(lat, lon, ctx) {
  const zone = ctx.lireEtat('biomes').biomes.find((b) => b.zone && lat >= b.zone.lat_min && lat <= b.zone.lat_max && lon >= b.zone.lon_min && lon <= b.zone.lon_max);
  return {
    biome: zone ? zone.id : null,
    raison: zone ? 'Zone connue : ' + zone.nom + '.' : 'Aucune règle ne correspond ici.',
    altitude_m: null, pays: null, temperature_moyenne_c: null, pluie_mm_an: null,
    source: 'zone',
  };
}

// GET /api/biome?lat=&lon=  ->  [200, { biome, raison, altitude_m, pays, temperature_moyenne_c, pluie_mm_an, source }]
// lat et lon sont déjà validés par l'aiguillage (app/api/index.js).
exports.biome = async function biome({ lat, lon }, ctx) {
  const la = arrondi(lat, 2);
  const lo = arrondi(lon, 2);
  const [rAlt, rPays, rClimat] = await Promise.allSettled([
    ctx.externe.appel(`https://api.open-meteo.com/v1/elevation?latitude=${la}&longitude=${lo}`, { ttl_s: CACHE_S }),
    ctx.externe.pays(la, lo),
    ctx.externe.appel(
      `https://archive-api.open-meteo.com/v1/archive?latitude=${la}&longitude=${lo}` +
        '&start_date=2025-01-01&end_date=2025-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto',
      { ttl_s: CACHE_S }
    ),
  ]);

  // Chaque donnée vaut undefined si son appel a échoué (sa règle sera fausse).
  const e = rAlt.status === 'fulfilled' && rAlt.value && Array.isArray(rAlt.value.elevation) ? rAlt.value.elevation[0] : undefined;
  const altitude = Number.isFinite(e) ? e : undefined;
  const pays = rPays.status === 'fulfilled' ? rPays.value : undefined; // null = en mer
  const jours = rClimat.status === 'fulfilled' && rClimat.value ? rClimat.value.daily : undefined;
  const temperature = jours ? moyenne(jours.temperature_2m_mean) ?? undefined : undefined;
  const pluie = jours ? somme(jours.precipitation_sum) ?? undefined : undefined;

  if (altitude === undefined && pays === undefined && temperature === undefined && pluie === undefined) {
    return [200, parZone(lat, lon, ctx)];
  }

  const tropiques = lat >= -TROPIQUE && lat <= TROPIQUE;
  let choix = [null, 'Aucune règle ne correspond ici.'];
  if (altitude !== undefined && altitude > 1500) choix = ['montagne', `Altitude : ${chiffre(altitude)} m.`];
  else if (Math.abs(lat) > 60 && temperature !== undefined && temperature < 0) choix = ['banquise', `Froid polaire : ${chiffre(temperature)} °C en moyenne.`];
  else if (pays === null) choix = ['ocean', 'Aucun pays ici : vous êtes en mer.'];
  else if (pluie !== undefined && pluie < 250) choix = ['desert', `Pluie : ${chiffre(pluie)} mm par an.`];
  else if (tropiques && pluie !== undefined && pluie > 1500) choix = ['jungle', `Tropiques, pluie : ${chiffre(pluie)} mm par an.`];
  else if (tropiques && pluie !== undefined && pluie >= 500 && pluie <= 1500) choix = ['savane', `Tropiques, pluie : ${chiffre(pluie)} mm par an.`];

  return [200, {
    biome: choix[0],
    raison: choix[1],
    altitude_m: altitude === undefined ? null : Math.round(altitude),
    pays: pays && pays.code ? pays.code : null,
    temperature_moyenne_c: temperature === undefined ? null : arrondi(temperature, 1),
    pluie_mm_an: pluie === undefined ? null : Math.round(pluie),
    source: 'regles',
  }];
};
