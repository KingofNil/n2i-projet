// Appels aux API extérieures (v2) : un seul endroit pour le cache, le délai et la politesse.
// propriétaire : R0 — FICHIER GELÉ. Utilisé par meteo.js et secours.js (R5), trajet.js, plan.js et biome.js (R6),
// et par la route /api/tuile (mode brut, ajouté par Maixent R6 en l'absence de R1, issue #78).
//
//   const { appel, pays } = require('./externe');
//   const d = await appel('https://api.open-meteo.com/v1/forecast?…', { ttl_s: 900 });   -> JSON (ou lève une erreur)
//   const p = await pays(45.83, 6.86);                                                   -> { code: 'FR', nom: 'France' } ou null (en mer)
//
// Règles : le navigateur n'appelle JAMAIS ces services, seul le serveur le fait. Chaque réponse est gardée
// en cache. Si le service ne répond pas, appel() lève une erreur : à vous de vous replier sur le mock.
// HORS_LIGNE=1 coupe tous les appels (tests, démo sans réseau).

'use strict';

const UA = "n2i-explorateur/2.0 (Nuit de l'Info 2026, appli etudiante)";
const HORS_LIGNE = process.env.HORS_LIGNE === '1';
const MAX_CACHE = 300;          // garde-fou mémoire (défi « Prends tes ailes »)
const cache = new Map();        // clé -> { fin, valeur }
// Réponses brutes (tuiles de carte, PNG de 10 à 30 Ko) : cache à part, pour ne jamais chasser la météo
// ou les itinéraires du cache JSON. 200 tuiles au plus, soit 6 Mo au pire.
const MAX_CACHE_BRUT = 200;
const cacheBrut = new Map();
const enCours = new Map();      // clé -> promesse (deux demandes identiques = un seul appel)
const files = new Map();        // hôte -> promesse (appels en file pour les services à 1 requête par seconde)

function lireCache(cle, carte = cache) {
  const c = carte.get(cle);
  if (!c) return undefined;
  if (c.fin < Date.now()) { carte.delete(cle); return undefined; }
  return c.valeur;
}

function ecrireCache(cle, valeur, ttl_s, carte = cache, max = MAX_CACHE) {
  if (carte.size >= max) carte.delete(carte.keys().next().value);
  carte.set(cle, { fin: Date.now() + ttl_s * 1000, valeur });
}

// options : ttl_s (durée du cache, 600 s par défaut), delai_ms (6000), methode, corps (texte), entetes,
//           intervalle_ms (attente entre deux appels au même hôte, 0 par défaut), cle (clé de cache),
//           brut (true : renvoie un Buffer au lieu du JSON, pour les tuiles de carte).
async function appel(url, options = {}) {
  const { ttl_s = 600, delai_ms = 6000, methode = 'GET', corps, entetes = {}, intervalle_ms = 0, brut = false } = options;
  const cle = (brut ? 'brut ' : '') + (options.cle || methode + ' ' + url + (corps ? ' ' + corps : ''));
  const carte = brut ? cacheBrut : cache;
  const garde = lireCache(cle, carte);
  if (garde !== undefined) return garde;
  if (HORS_LIGNE) throw new Error('Hors ligne.');
  if (enCours.has(cle)) return enCours.get(cle);

  const lancer = async () => {
    const r = await fetch(url, {
      method: methode, body: corps,
      headers: { 'User-Agent': UA, Accept: brut ? 'image/png' : 'application/json', ...entetes },
      signal: AbortSignal.timeout(delai_ms),
    });
    if (!r.ok) throw new Error('Service extérieur : ' + r.status + '.');
    const data = brut ? Buffer.from(await r.arrayBuffer()) : await r.json();
    ecrireCache(cle, data, ttl_s, carte, brut ? MAX_CACHE_BRUT : MAX_CACHE);
    return data;
  };

  let promesse;
  if (intervalle_ms > 0) {
    const hote = new URL(url).host;
    const avant = files.get(hote) || Promise.resolve();
    promesse = avant.then(lancer);
    files.set(hote, promesse.catch(() => {}).then(() => new Promise((ok) => setTimeout(ok, intervalle_ms))));
  } else promesse = lancer();

  enCours.set(cle, promesse);
  try { return await promesse; } finally { enCours.delete(cle); }
}

// Pays d'un point (Nominatim, 1 requête par seconde au plus, cache 7 jours, point arrondi à 0,01°).
// Renvoie { code: 'NA', nom: 'Namibie' }, ou null s'il n'y a pas de pays (en mer). Lève une erreur si le service est injoignable.
async function pays(lat, lon) {
  const la = Math.round(lat * 100) / 100; const lo = Math.round(lon * 100) / 100;
  const d = await appel(
    `https://nominatim.openstreetmap.org/reverse?lat=${la}&lon=${lo}&format=jsonv2&zoom=3&accept-language=fr`,
    { ttl_s: 7 * 86400, intervalle_ms: 1100, delai_ms: 8000, cle: `pays ${la} ${lo}` }
  );
  const a = d && d.address;
  if (!a || !a.country_code) return null;
  return { code: String(a.country_code).toUpperCase(), nom: a.country || '' };
}

module.exports = { appel, pays, HORS_LIGNE };
