// Trajet (v2) : chercher un lieu par son nom, tracer un itinéraire à pied, lire les altitudes.
// propriétaire : Maixent, rôle R6 (tâche R6-08) — seul R6 modifie ce fichier.
//
// geo : Open-Meteo Geocoding, avec les lieux du mock en tête (R6-08.1).
// itineraire : Valhalla piéton ; au-delà de 70 km, guide en voiture redemandé à pied par tronçons (R6-08.4).
// altitudes : Open-Meteo Elevation (R6-08.2).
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

// ---------- Itinéraire à pied (Valhalla) ----------

const MAX_TRACE = 200;   // points de la trace au plus (contrat)
const PAS_KM = 2;        // repli en ligne droite : un point tous les 2 km environ
const LOT_ALTITUDES = 100; // Open-Meteo Elevation : 100 points par appel au plus

const pointValide = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
  p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180;
const arrondi = (x, n) => Math.round(x * 10 ** n) / 10 ** n;

// Polyline encodée (format Google, précision 6 chez Valhalla) -> [[lat, lon], …].
function decoder(shape) {
  const points = [];
  let i = 0; let lat = 0; let lon = 0;
  const suivant = () => {
    let res = 0; let dec = 0; let b;
    do {
      if (i >= shape.length) throw new Error('Polyline tronquée.');
      b = shape.charCodeAt(i++) - 63;
      res |= (b & 0x1f) << dec;
      dec += 5;
    } while (b >= 0x20);
    return res & 1 ? ~(res >> 1) : res >> 1;
  };
  while (i < shape.length) {
    lat += suivant(); lon += suivant();
    points.push([lat / 1e6, lon / 1e6]);
  }
  return points;
}

// Garde un point sur N, avec toujours le premier et le dernier : MAX_TRACE points au plus.
function reduire(trace) {
  if (trace.length <= MAX_TRACE) return trace;
  const pas = Math.ceil((trace.length - 1) / (MAX_TRACE - 2));
  const garde = [];
  for (let i = 0; i < trace.length - 1; i += pas) garde.push(trace[i]);
  garde.push(trace[trace.length - 1]);
  return garde;
}

// Repli : ligne droite entre les points, avec un point tous les PAS_KM environ (le profil garde du relief).
// Renvoie { km, trace } sans réduire la trace (elle peut être mise bout à bout avec d'autres morceaux).
function ligneDroiteBrute(points, ctx) {
  let km = 0;
  const trace = points.length ? [[points[0].lat, points[0].lon]] : [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]; const b = points[i];
    const d = ctx.haversine(a.lat, a.lon, b.lat, b.lon);
    km += d;
    const n = Math.max(1, Math.ceil(d / PAS_KM));
    for (let k = 1; k <= n; k++) {
      trace.push([arrondi(a.lat + ((b.lat - a.lat) * k) / n, 6), arrondi(a.lon + ((b.lon - a.lon) * k) / n, 6)]);
    }
  }
  return { km, trace };
}
function ligneDroite(points, ctx) {
  const { km, trace } = ligneDroiteBrute(points, ctx);
  return { distance_km: arrondi(km, 1), trace: reduire(trace), source: 'ligne_droite' };
}

// Le serveur Valhalla public refuse les trajets à pied de plus de 100 km (erreur 154). Pour un long trajet :
// 1) un itinéraire « guide » en voiture (pas de limite de 100 km) donne le vrai réseau de routes et de pistes ;
// 2) on le coupe en tronçons de 60 km, chacun redemandé À PIED (sentiers, pas d'autoroute) ;
//    un tronçon à pied introuvable garde le tracé du guide : c'est toujours un vrai chemin.
// Sans guide (aucune route, ex. une ville sans voitures) : tronçons de 70 km à vol d'oiseau, demandés à pied.
// La ligne droite ne reste que là où aucun chemin n'existe (dunes, mer, banquise).
const MAX_TRONCON_KM = 70;          // à vol d'oiseau : le vrai chemin reste sous la limite de 100 km
const PAS_GUIDE_KM = 60;            // longueur des tronçons coupés le long du guide
const BUDGET_ITINERAIRE_MS = 15000; // plan.js doit répondre en moins de 25 s au total

const distance = (a, b, ctx) => ctx.haversine(a[0], a[1], b[0], b[1]);
const longueur = (trace, ctx) => { let km = 0; for (let i = 1; i < trace.length; i++) km += distance(trace[i - 1], trace[i], ctx); return km; };

// Une demande à Valhalla. Renvoie { km, legs: [trace d'un leg, …] } ou lève une erreur (injoignable, pas de chemin…).
async function demander(points, costing, ctx, delai_ms, poli) {
  const d = await ctx.externe.appel('https://valhalla1.openstreetmap.de/route', {
    methode: 'POST',
    corps: JSON.stringify({
      locations: points.map((p) => ({ lat: p.lat, lon: p.lon })),
      costing, units: 'kilometers', directions_type: 'none',
    }),
    entetes: { 'Content-Type': 'application/json' },
    ttl_s: 86400, delai_ms,
    intervalle_ms: poli ? 1000 : 0, // plusieurs demandes d'affilée : une par seconde au plus (serveur public)
    cle: (costing === 'pedestrian' ? 'route ' : 'route-' + costing + ' ') + points.map((p) => p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).join(' '),
  });
  const legs = d && d.trip && Array.isArray(d.trip.legs) ? d.trip.legs : [];
  if (!legs.length) throw new Error('Aucun chemin.');
  let km = 0;
  const traces = [];
  for (const leg of legs) {
    if (!leg || typeof leg.shape !== 'string' || !Number.isFinite(leg.summary && leg.summary.length)) throw new Error('Leg illisible.');
    km += leg.summary.length;
    traces.push(decoder(leg.shape));
  }
  if (traces.reduce((n, t) => n + t.length, 0) < 2) throw new Error('Trace vide.');
  return { km, legs: traces };
}

// Met un morceau au bout de la trace, sans répéter le point de jonction.
function ajouter(trace, morceau) {
  const dernier = trace[trace.length - 1];
  const debut = dernier && morceau.length && morceau[0][0] === dernier[0] && morceau[0][1] === dernier[1] ? 1 : 0;
  for (let i = debut; i < morceau.length; i++) trace.push(morceau[i]);
}

// Coupe une trace en morceaux d'environ PAS_GUIDE_KM (chaque morceau commence où finit le précédent).
function couperGuide(trace, ctx) {
  const morceaux = [];
  let debut = 0; let km = 0;
  for (let i = 1; i < trace.length; i++) {
    km += distance(trace[i - 1], trace[i], ctx);
    if (km >= PAS_GUIDE_KM && i < trace.length - 1) { morceaux.push(trace.slice(debut, i + 1)); debut = i; km = 0; }
  }
  morceaux.push(trace.slice(debut));
  return morceaux;
}

// Sans guide : points -> groupes de 70 km au plus à vol d'oiseau (points intermédiaires sur la ligne droite).
function decouper(points, ctx) {
  const pts = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]; const b = points[i];
    const n = Math.max(1, Math.ceil(ctx.haversine(a.lat, a.lon, b.lat, b.lon) / MAX_TRONCON_KM));
    for (let k = 1; k <= n; k++) {
      pts.push(k === n ? b : { lat: arrondi(a.lat + ((b.lat - a.lat) * k) / n, 6), lon: arrondi(a.lon + ((b.lon - a.lon) * k) / n, 6) });
    }
  }
  const groupes = [];
  let groupe = [pts[0]]; let cumul = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = ctx.haversine(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon);
    if (cumul + d > MAX_TRONCON_KM && groupe.length >= 2) { groupes.push(groupe); groupe = [pts[i - 1]]; cumul = 0; }
    groupe.push(pts[i]);
    cumul += d;
  }
  groupes.push(groupe);
  return groupes;
}

// Itinéraire à pied entre des points [{ lat, lon }, …] (2 au moins).
// Renvoie { distance_km, trace: [[lat, lon], …], source: 'valhalla' | 'ligne_droite' }. Ne lève jamais d'erreur.
// source vaut 'valhalla' si tout le trajet suit un vrai chemin. Sinon 'ligne_droite' (durée hors sentier, plus prudente),
// mais la trace garde les vrais chemins trouvés : seuls les tronçons sans chemin sont en ligne droite.
exports.itineraire = async function itineraire(points, ctx) {
  const valides = (Array.isArray(points) ? points : []).filter(pointValide);
  if (valides.length < 2) return ligneDroite(valides, ctx);
  const debut = Date.now();
  const reste = () => BUDGET_ITINERAIRE_MS - (Date.now() - debut);
  const delai = () => Math.min(12000, reste());

  // Trajet court : une seule demande à pied (comme avant).
  let volOiseau = 0;
  for (let i = 1; i < valides.length; i++) volOiseau += ctx.haversine(valides[i - 1].lat, valides[i - 1].lon, valides[i].lat, valides[i].lon);
  if (volOiseau <= MAX_TRONCON_KM) {
    try {
      const r = await demander(valides, 'pedestrian', ctx, delai(), false);
      const trace = [];
      for (const t of r.legs) ajouter(trace, t);
      return { distance_km: arrondi(r.km, 1), trace: reduire(trace), source: 'valhalla' };
    } catch {
      return ligneDroite(valides, ctx); // Valhalla injoignable, ou pas de chemin (désert, mer, banquise)
    }
  }

  // Trajet long : le guide en voiture, puis chaque tronçon redemandé à pied.
  let km = 0;
  let toutChemin = true;
  const trace = [];
  let guide = null;
  try { guide = await demander(valides, 'auto', ctx, delai(), true); } catch { /* pas de route : sans guide */ }
  if (guide) {
    for (const leg of guide.legs) {
      for (const morceau of couperGuide(leg, ctx)) {
        let pied = null;
        if (reste() > 1500 && morceau.length >= 2) {
          const bouts = [morceau[0], morceau[morceau.length - 1]].map(([lat, lon]) => ({ lat, lon }));
          try { pied = await demander(bouts, 'pedestrian', ctx, delai(), true); } catch { /* garde le guide */ }
        }
        if (pied) { km += pied.km; for (const t of pied.legs) ajouter(trace, t); } else { km += longueur(morceau, ctx); ajouter(trace, morceau); }
      }
    }
  } else {
    for (const g of decouper(valides, ctx)) {
      let pied = null;
      if (reste() > 1500) { try { pied = await demander(g, 'pedestrian', ctx, delai(), true); } catch { /* ligne droite */ } }
      if (pied) { km += pied.km; for (const t of pied.legs) ajouter(trace, t); } else {
        toutChemin = false;
        const l = ligneDroiteBrute(g, ctx);
        km += l.km; ajouter(trace, l.trace);
      }
    }
  }
  return { distance_km: arrondi(km, 1), trace: reduire(trace), source: toutChemin ? 'valhalla' : 'ligne_droite' };
};

// ---------- Altitudes (Open-Meteo Elevation) ----------

// Altitude (m) de chaque point d'une trace [[lat, lon], …]. Renvoie un tableau de même longueur (null si inconnue).
// Par lots de 100 points, un lot après l'autre. Un lot qui échoue donne null pour ses points.
exports.altitudes = async function altitudes(trace, ctx) {
  const liste = Array.isArray(trace) ? trace : [];
  const resultat = new Array(liste.length).fill(null);
  for (let debut = 0; debut < liste.length; debut += LOT_ALTITUDES) {
    const lot = [];
    for (let i = debut; i < Math.min(debut + LOT_ALTITUDES, liste.length); i++) {
      const p = liste[i];
      if (Array.isArray(p) && pointValide({ lat: p[0], lon: p[1] })) lot.push(i);
    }
    if (!lot.length) continue;
    try {
      const d = await ctx.externe.appel(
        'https://api.open-meteo.com/v1/elevation?latitude=' + lot.map((i) => arrondi(liste[i][0], 5)).join(',') +
          '&longitude=' + lot.map((i) => arrondi(liste[i][1], 5)).join(','),
        { ttl_s: 86400 }
      );
      const alt = d && Array.isArray(d.elevation) ? d.elevation : [];
      lot.forEach((i, k) => { if (Number.isFinite(alt[k])) resultat[i] = Math.round(alt[k]); });
    } catch {
      // Service injoignable : ces points restent à null.
    }
  }
  return resultat;
};
