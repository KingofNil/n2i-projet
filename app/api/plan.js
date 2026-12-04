// Plan de marche (v2) : durée, découpage en jours, eau, nourriture, dangers, liste de sac.
// propriétaire : Maixent, rôle R6 (tâche R6-09) — seul R6 modifie ce fichier.
//
// calculer() : le calcul pur du plan, formules du contrat à la lettre, sans réseau (R6-09.1).
// creer() : assemble le plan réel (trajet.js, meteo.js, secours.js), puis met à jour plan, parcours et profil (R6-09.2).
// Formules et format : contracts/api.md, « v2 », partie « Plan ». ctx : voir app/api/meteo.js.

'use strict';

const TYPES = ['aller_simple', 'boucle', 'aller_retour'];
const RYTHMES = ['tranquille', 'normal', 'soutenu'];
const estNombre = (v) => typeof v === 'number' && Number.isFinite(v);
const estPoint = (p) => p !== null && typeof p === 'object' && estNombre(p.lat) && p.lat >= -90 && p.lat <= 90 && estNombre(p.lon) && p.lon >= -180 && p.lon <= 180;

// Renvoie une phrase d'erreur, ou null si la demande est bonne.
function erreurDemande(c) {
  if (!estPoint(c.depart)) return 'Le point de départ est invalide.';
  if (!estPoint(c.arrivee)) return "Le point d'arrivée est invalide.";
  if (c.type !== undefined && !TYPES.includes(c.type)) return 'Le type de trajet est inconnu.';
  if (c.passages !== undefined && (!Array.isArray(c.passages) || c.passages.length > 5 || !c.passages.every(estPoint))) return 'Les passages sont invalides (5 au plus).';
  if (c.date_depart !== undefined && (typeof c.date_depart !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.date_depart) || Number.isNaN(Date.parse(c.date_depart + 'T00:00:00Z')))) return 'La date de départ est invalide.';
  if (c.heures_par_jour !== undefined && (!estNombre(c.heures_par_jour) || c.heures_par_jour < 1 || c.heures_par_jour > 12)) return 'Les heures par jour vont de 1 à 12.';
  if (c.rythme !== undefined && !RYTHMES.includes(c.rythme)) return 'Le rythme est inconnu.';
  if (c.poids_kg !== undefined && (!estNombre(c.poids_kg) || c.poids_kg < 30 || c.poids_kg > 250)) return 'Le poids doit être entre 30 et 250 kg.';
  return null;
}

// POST /api/plan  ->  [201, plan]  ou  [400, { erreur }]
// Assemble le plan réel : itinéraire, altitudes, météo au départ, points d'eau, puis calculer().
// Chaque service peut manquer : le plan se calcule quand même. Le tout tient sous 25 s.
const BUDGET_MS = 22000;   // marge sous les 25 s (le calcul et l'écriture prennent peu)

// Attend une promesse au plus « ms » ; sinon (ou si elle échoue) renvoie « repli ».
function auPlus(promesse, ms, repli) {
  let minuteur;
  const delai = new Promise((ok) => { minuteur = setTimeout(() => ok(repli), Math.max(0, ms)); });
  return Promise.race([Promise.resolve(promesse).catch(() => repli), delai]).finally(() => clearTimeout(minuteur));
}

exports.creer = async function creer(corps, ctx) {
  if (corps === null || typeof corps !== 'object' || Array.isArray(corps)) return [400, { erreur: 'Envoyez le trajet en JSON.' }];
  const err = erreurDemande(corps);
  if (err) return [400, { erreur: err }];
  const debut = Date.now();
  const reste = () => BUDGET_MS - (Date.now() - debut);
  const trajet = require('./trajet');
  const { depart, arrivee } = corps;

  // 1) Points dans l'ordre ; en boucle, on revient au départ.
  const points = [depart, ...(corps.passages || []), arrivee];
  if (corps.type === 'boucle') points.push(depart);

  // 4) Météo au départ, lancée tout de suite, en parallèle de l'itinéraire.
  const meteo = auPlus(
    require('./meteo').meteo({ lat: depart.lat, lon: depart.lon }, ctx).then(([, m]) => m), BUDGET_MS, null);

  // 2) Itinéraire (ne lève jamais d'erreur ; Valhalla a 12 s au plus).
  const t = await trajet.itineraire(points, ctx);

  // 3) et 5) Altitudes et points d'eau en parallèle, dans le temps qui reste.
  const milieu = t.trace[Math.floor(t.trace.length / 2)];
  const fin = t.trace[t.trace.length - 1];
  const autour = [[depart.lat, depart.lon], milieu, fin].map(([lat, lon]) =>
    require('./secours').lieux({ lat, lon, type: 'eau' }, ctx).then(([, r]) => (r && Array.isArray(r.lieux) ? r.lieux : [])).catch(() => []));
  const [altitudes, lots, mBrut] = await Promise.all([
    auPlus(trajet.altitudes(t.trace, ctx), reste(), null),
    auPlus(Promise.all(autour), reste(), []),
    meteo,
  ]);
  // La météo du mock est celle de Sossusvlei : on ne s'en sert que pour un départ dans le Namib.
  const m = mBrut && mBrut.source === 'mock' && ctx.haversine(depart.lat, depart.lon, -24.7275, 15.342) > 300 ? null : mBrut;
  // Points d'eau sans doublon ; calculer() ne garde que ceux à moins de 2 km de la trace et calcule leur km.
  const vus = new Set();
  const points_eau = [];
  for (const l of lots.flat()) {
    if (!l || !estNombre(l.lat) || !estNombre(l.lon)) continue;
    const cle = l.lat.toFixed(5) + ',' + l.lon.toFixed(5);
    if (vus.has(cle)) continue;
    vus.add(cle);
    points_eau.push({ nom: l.nom, type: ['source', 'puits', 'robinet'].includes(l.type) ? l.type : 'source', lat: l.lat, lon: l.lon });
  }

  // 6) Le plan.
  const profil = ctx.lireEtat('profil');
  const poids = estNombre(corps.poids_kg) ? corps.poids_kg : estNombre(profil.poids_kg) ? profil.poids_kg : 70;
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const plan = calculer({
    demande: { ...corps, poids_kg: poids },
    distance_km: t.distance_km, trace: t.trace, altitudes, source: t.source,
    jours_meteo: m && Array.isArray(m.jours) ? m.jours : [],
    soleil: m && m.soleil, points_eau, aujourdhui,
  });
  plan.id = 'plan-' + Date.now().toString(36);
  plan.cree_le = new Date().toISOString();
  const finTrajet = plusJours(plan.date_depart, plan.nb_jours - 1);
  plan.attribution = ATTRIBUTION;

  // Parcours (format v1) : une étape importante par fin de journée et par point d'eau, une dangereuse par danger situé.
  const D = t.distance_km;
  const cum = kmCumules(plan.trace, D);
  const position = (km) => pointAuKm(plan.trace, cum, km > D ? 2 * D - km : km); // aller-retour : le retour repasse par l'aller
  const jourAuKm = (km) => { let s = 0; for (const j of plan.jours) { s += j.km; if (km <= s + 0.05) return j.jour; } return plan.nb_jours; };
  const brutes = [];
  let kmFait = 0;
  for (const j of plan.jours) {
    kmFait += j.km;
    const derniere = j.jour === plan.nb_jours;
    brutes.push({ km: kmFait, fin: derniere, nom: j.arrivee.nom, lat: j.arrivee.lat, lon: j.arrivee.lon, jour: j.jour, type: 'importante',
      raison: derniere ? 'Arrivée.' : `Fin du jour ${j.jour} : ${virgule(j.km)} km.`,
      consigne: derniere ? 'Prévenez le QG de votre arrivée.' : 'Installez le bivouac, buvez et mangez.' });
  }
  for (const p of plan.eau.points) {
    brutes.push({ km: p.km, nom: p.nom, lat: p.lat, lon: p.lon, jour: jourAuKm(p.km), type: 'importante',
      raison: `Point d'eau (${p.type}).`, consigne: 'Remplissez toutes les gourdes.' });
  }
  for (const d of plan.dangers) {
    if (!estNombre(d.km)) continue;
    const [lat, lon] = position(d.km);
    brutes.push({ km: d.km, nom: d.titre, lat, lon, jour: d.jour || jourAuKm(d.km), type: 'dangereuse', raison: d.message, consigne: d.consigne });
  }
  brutes.sort((a, b) => a.km - b.km || (a.fin ? 1 : 0) - (b.fin ? 1 : 0)); // au même km, l'arrivée reste la dernière étape
  const etapes = brutes.map(({ km, fin, ...e }, i) => ({ id: 'e' + (i + 1), ordre: i + 1, ...e }));
  const km = Math.round(plan.distance_km);
  ctx.remplacer('plan', plan);
  ctx.remplacer('parcours', {
    id: 'parcours-' + plan.id.slice(5),
    description: `De ${plan.depart.nom} à ${plan.arrivee.nom}, ${km} km, ${plan.nb_jours} jour${plan.nb_jours > 1 ? 's' : ''}.`,
    depart: plan.depart, arrivee: plan.arrivee, etapes,
  });
  ctx.remplacer('profil', { ...profil, mission: { nom: `${plan.depart.nom} → ${plan.arrivee.nom}`, debut: plan.date_depart, duree_jours: plan.nb_jours, jour: 1 } });
  // Rationnement : il suit le plan (durée, ravitaillement à la fin du trajet, besoin d'eau par jour).
  const rations = ctx.lireEtat('rations');
  const finTrajetNom = plan.type === 'aller_simple' ? plan.arrivee.nom : plan.depart.nom;
  ctx.remplacer('rations', {
    ...rations,
    jours_restants_mission: plan.nb_jours,
    prochain_ravitaillement: { nom: finTrajetNom, dans_jours: plan.nb_jours },
    besoins_jour: (Array.isArray(rations.besoins_jour) ? rations.besoins_jour : []).map((b) => (
      b.article_id === 'eau' && estNombre(plan.eau.par_jour_l) && plan.eau.par_jour_l > 0
        ? { ...b, par_jour: plan.eau.par_jour_l, pourquoi: 'Besoin calculé par votre plan.' } : b)),
  });
  await Promise.all([ctx.sauver('plan'), ctx.sauver('parcours'), ctx.sauver('profil'), ctx.sauver('rations')]);
  return [201, plan];
};

exports.erreurDemande = erreurDemande;

// ---------- Calcul pur du plan (R6-09.1) ----------
// Aucune lecture de fichier, aucun appel réseau : tout arrive en paramètre.

const RYTHME = { tranquille: 1.2, normal: 1, soutenu: 0.85 };
const VITESSE_KMH = 5;            // Naismith, sur sentier
const VITESSE_HORS_SENTIER = 4;   // Aitken, en ligne droite
const MONTEE_M_PAR_H = 600;
const SEUIL_DENIVELE_M = 3;       // variations plus petites ignorées
const MAX_PROFIL = 60;
const PENTE_MAX = 0.2;            // 20 %
const SANS_EAU_KM = 20;
const MAX_DEFAUT_C = 25;          // sans météo
const PROCHE_EAU_KM = 2;          // point d'eau sans « km » : gardé s'il est à moins de 2 km de la trace
const SOLEIL_DEFAUT = { lever: '06:00', coucher: '19:30' };
const ATTRIBUTION = "Itinéraire : Valhalla (FOSSGIS), © les contributeurs d'OpenStreetMap. Altitude et météo : Open-Meteo.com.";

const r1 = (x) => Math.round(x * 10) / 10;
const virgule = (x) => String(r1(x)).replace('.', ',');
const nombre = (v, defaut) => (estNombre(v) ? v : defaut);

function haversine(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// « HH:MM » <-> minutes.
const minutes = (h) => (typeof h === 'string' && /^\d{2}:\d{2}$/.test(h) ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null);
const heure = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

// « 2026-12-10 » + n jours (en UTC : pas de décalage d'heure d'été).
function plusJours(date, n) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Km cumulés le long d'une trace, mis à l'échelle pour finir à distance_km (la trace réduite coupe les virages).
function kmCumules(trace, distance) {
  const cum = [0];
  for (let i = 1; i < trace.length; i++) cum.push(cum[i - 1] + haversine(trace[i - 1][0], trace[i - 1][1], trace[i][0], trace[i][1]));
  const total = cum[cum.length - 1];
  if (total > 0) return cum.map((k) => (k * distance) / total);
  return cum.map((_, i) => (trace.length > 1 ? (i * distance) / (trace.length - 1) : 0)); // points confondus
}

// Profil : MAX points au plus { km, altitude_m }, pris parmi les points dont l'altitude est connue.
function profilDe(cum, altitudes, max) {
  if (!Array.isArray(altitudes)) return [];
  const connus = [];
  for (let i = 0; i < cum.length; i++) if (estNombre(altitudes[i])) connus.push(i);
  if (connus.length < 2) return [];
  const n = Math.min(max, connus.length);
  const profil = [];
  for (let k = 0; k < n; k++) {
    const i = connus[Math.round((k * (connus.length - 1)) / (n - 1))];
    profil.push({ km: cum[i], altitude_m: Math.round(altitudes[i]) });
  }
  return profil;
}

// Montées et descentes d'un profil, en ignorant les variations de moins de 3 m.
// cum[i] : montée cumulée jusqu'au point i (sert à couper les jours).
function denivele(profil) {
  let plus = 0; let moins = 0;
  const cum = [];
  let ref = profil.length ? profil[0].altitude_m : 0;
  for (const p of profil) {
    const d = p.altitude_m - ref;
    if (d >= SEUIL_DENIVELE_M) { plus += d; ref = p.altitude_m; } else if (d <= -SEUIL_DENIVELE_M) { moins -= d; ref = p.altitude_m; }
    cum.push(plus);
  }
  return { plus, moins, cum };
}

// Valeur interpolée de ys au point x (xs croissants).
function interpoler(xs, ys, x) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      const t = xs[i] === xs[i - 1] ? 1 : (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + t * (ys[i] - ys[i - 1]);
    }
  }
  return ys[ys.length - 1];
}

// Point de la trace au km donné.
function pointAuKm(trace, cum, km) {
  const lat = interpoler(cum, trace.map((p) => p[0]), km);
  const lon = interpoler(cum, trace.map((p) => p[1]), km);
  return [Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4];
}

// Météo d'un jour : par date si la météo est datée, sinon par rang. Le dernier jour connu sert pour la suite.
function meteoDuJour(jours_meteo, date, rang) {
  if (!jours_meteo.length) return null;
  const dates = jours_meteo.every((j) => typeof j.date === 'string');
  if (!dates) return jours_meteo[Math.min(rang, jours_meteo.length - 1)];
  let choisi = jours_meteo[0];
  for (const j of jours_meteo) if (j.date <= date) choisi = j;
  return choisi;
}

// Fenêtres de marche (formule du contrat).
function fenetres(maxC, soleil) {
  const lever = minutes(soleil.lever) ?? minutes(SOLEIL_DEFAUT.lever);
  const coucher = minutes(soleil.coucher) ?? minutes(SOLEIL_DEFAUT.coucher);
  if (maxC > 30) {
    const f = [];
    if (lever < 630) f.push({ debut: heure(lever), fin: '10:30' });
    if (coucher > 990) f.push({ debut: '16:30', fin: heure(coucher) });
    if (f.length) return f;
  }
  if (coucher - lever > 120) return [{ debut: heure(lever + 60), fin: heure(coucher - 60) }];
  return [{ debut: heure(lever), fin: heure(Math.max(lever, coucher)) }];
}

const litresParHeure = (maxC) => (maxC < 20 ? 0.5 : maxC <= 30 ? 0.75 : 1);
const kcalJour = (poids, h) => Math.round(7 * poids * h + 1 * poids * (24 - h));
const estPluie = (code) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
const ORAGE = [95, 96, 99];

/**
 * Calcule le plan au format du contrat.
 * demande : la requête POST /api/plan (déjà validée). trace : [[lat, lon], …] de l'aller. altitudes : même longueur
 * que trace (null ou valeurs null si inconnues). jours_meteo : [{ date?, max_c, ressenti_max_c, min_c?, code, uv_max,
 * rafales_max_kmh, pluie_mm }]. soleil : { lever, coucher }. points_eau : [{ nom, type, lat, lon, km? }].
 * aujourdhui (facultatif, « AAAA-MM-JJ ») : pour dire si la météo est une prévision.
 */
function calculer({ demande = {}, distance_km, trace, altitudes, source, jours_meteo, soleil, points_eau, aujourdhui }) {
  const type = TYPES.includes(demande.type) ? demande.type : 'aller_simple';
  const ar = type === 'aller_retour';
  const rythme = RYTHMES.includes(demande.rythme) ? demande.rythme : 'normal';
  const heuresParJour = nombre(demande.heures_par_jour, 6);
  const poids = nombre(demande.poids_kg, 70);
  const auj = typeof aujourdhui === 'string' ? aujourdhui : new Date().toISOString().slice(0, 10);
  const dateDepart = typeof demande.date_depart === 'string' ? demande.date_depart : auj;
  const nom = (p, defaut) => (p && typeof p.nom === 'string' && p.nom.trim() ? p.nom.trim().slice(0, 80) : defaut);
  const depart = { nom: nom(demande.depart, 'Départ'), lat: demande.depart.lat, lon: demande.depart.lon };
  const arrivee = { nom: nom(demande.arrivee, 'Arrivée'), lat: demande.arrivee.lat, lon: demande.arrivee.lon };
  const meteoJours = Array.isArray(jours_meteo) ? jours_meteo.filter((j) => j && typeof j === 'object') : [];
  const sol = soleil && typeof soleil === 'object' ? soleil : SOLEIL_DEFAUT;
  const ligneDroite = source === 'ligne_droite';

  // Trace de l'aller, km cumulés, profil et dénivelés.
  const traceAller = Array.isArray(trace) && trace.length ? trace : [[depart.lat, depart.lon], [arrivee.lat, arrivee.lon]];
  const D = Math.max(0, nombre(distance_km, 0));
  const cumAller = kmCumules(traceAller, D);
  const profilAller = profilDe(cumAller, altitudes, ar ? MAX_PROFIL / 2 : MAX_PROFIL);
  const denAller = denivele(profilAller);

  // Aller-retour : le même chemin en sens inverse (la montée de l'aller devient la descente du retour).
  let traceTout = traceAller; let cumTout = cumAller; let profil = profilAller;
  if (ar) {
    traceTout = traceAller.concat(traceAller.slice(0, -1).reverse());
    cumTout = cumAller.concat(cumAller.slice(0, -1).reverse().map((k) => 2 * D - k));
    profil = profilAller.concat(profilAller.slice(0, -1).reverse().map((p) => ({ km: 2 * D - p.km, altitude_m: p.altitude_m })));
  }
  const den = denivele(profil);
  const distance = ar ? 2 * D : D;
  const plus = ar ? denAller.plus + denAller.moins : den.plus;
  const moins = ar ? denAller.moins + denAller.plus : den.moins;
  const alts = profil.map((p) => p.altitude_m);

  // Durée (Naismith, ou Aitken en ligne droite), rythme, puis doublée en aller-retour.
  const dureeAller = (ligneDroite ? D / VITESSE_HORS_SENTIER : D / VITESSE_KMH + denAller.plus / MONTEE_M_PAR_H) * RYTHME[rythme];
  const duree = ar ? 2 * dureeAller : dureeAller;
  const nbJours = Math.max(1, Math.ceil(r1(duree) / heuresParJour));
  const dureeJour = r1(duree / nbJours);

  // Jours de durée égale : on coupe la trace là où l'effort (temps de marche) atteint 1/n, 2/n…
  const xs = profil.length ? profil.map((p) => p.km) : [0, distance];
  const montee = profil.length ? den.cum : [0, 0];
  const effort = xs.map((k, i) => (ligneDroite ? k / VITESSE_HORS_SENTIER : k / VITESSE_KMH + montee[i] / MONTEE_M_PAR_H));
  const kmEffort = (e) => interpoler(effort, xs, e);
  const total = effort[effort.length - 1];

  // Points d'eau rangés par km (km donné, sinon le point de la trace le plus proche, à moins de 2 km).
  const eauListe = [];
  for (const p of Array.isArray(points_eau) ? points_eau : []) {
    if (!p || !estNombre(p.lat) || !estNombre(p.lon)) continue;
    let km = p.km;
    if (!estNombre(km)) {
      let mieux = Infinity;
      traceAller.forEach((t, i) => { const d = haversine(p.lat, p.lon, t[0], t[1]); if (d < mieux) { mieux = d; km = cumAller[i]; } });
      if (mieux > PROCHE_EAU_KM) continue;
    }
    eauListe.push({ nom: typeof p.nom === 'string' ? p.nom.slice(0, 80) : "Point d'eau", type: p.type, lat: p.lat, lon: p.lon, km: r1(km) });
  }
  eauListe.sort((a, b) => a.km - b.km);
  // Plus long tronçon sans eau, sur tout le trajet (en aller-retour, chaque point sert aussi au retour).
  const arrets = eauListe.map((p) => p.km).concat(ar ? eauListe.map((p) => 2 * D - p.km) : []).filter((k) => k >= 0 && k <= distance).sort((a, b) => a - b);
  let trou = { debut: 0, km: distance };
  if (arrets.length) {
    const bornes = [0, ...arrets, distance];
    trou = { debut: 0, km: 0 };
    for (let i = 1; i < bornes.length; i++) if (bornes[i] - bornes[i - 1] > trou.km) trou = { debut: bornes[i - 1], km: bornes[i] - bornes[i - 1] };
  }

  // Les jours.
  const jours = [];
  let kmDebut = 0;
  let etape = depart;
  for (let n = 1; n <= nbJours; n++) {
    const dernier = n === nbJours;
    const kmFin = dernier ? distance : kmEffort((total * n) / nbJours);
    const date = plusJours(dateDepart, n - 1);
    const m = meteoDuJour(meteoJours, date, n - 1);
    const maxC = m && estNombre(m.max_c) ? m.max_c : MAX_DEFAUT_C;
    const lph = litresParHeure(maxC);
    const [lat, lon] = pointAuKm(traceTout, cumTout, kmFin);
    const fin = dernier ? (ar || type === 'boucle' ? { ...depart } : arrivee) : { nom: `Bivouac du jour ${n}`, lat, lon }; // boucle et aller-retour : retour au départ
    const dplus = Math.round(interpoler(xs, montee, kmFin) - interpoler(xs, montee, kmDebut));
    const km = r1(kmFin - kmDebut);
    jours.push({
      jour: n, date, km, denivele_plus_m: dplus, duree_h: dureeJour,
      depart: etape, arrivee: fin,
      fenetres: fenetres(maxC, sol),
      eau_l: r1((dureeJour * lph + 1) * 1.2),
      nourriture_kcal: kcalJour(poids, dureeJour),
      resume: `${dernier ? 'Dernier jour' : `Jour ${n}`} : ${virgule(km)} km, ${dplus} m de montée.`,
      _meteo: m, _maxC: maxC, _lph: lph, _kmDebut: kmDebut, _kmFin: kmFin,
    });
    kmDebut = kmFin;
    etape = fin;
  }
  const jourAuKm = (km) => (jours.find((j) => km <= j._kmFin) || jours[jours.length - 1]).jour;

  // Eau et nourriture.
  const totalEau = r1(jours.reduce((s, j) => s + j.eau_l, 0));
  const eau = {
    litres_par_heure: Math.max(...jours.map((j) => j._lph)),
    par_jour_l: Math.max(...jours.map((j) => j.eau_l)),
    total_l: totalEau,
    portage_max_l: distance > 0 ? r1((totalEau * trou.km) / distance) : 0,
    points: eauListe,
  };
  const kcal = Math.max(...jours.map((j) => j.nourriture_kcal));
  const nourriture = {
    kcal_par_jour: kcal,
    poids_par_jour_g: Math.round(kcal / 4.2),
    poids_total_kg: r1(jours.reduce((s, j) => s + j.nourriture_kcal / 4.2, 0) / 1000),
  };

  // Dangers (un par type, au premier jour concerné).
  const dangers = [];
  let pente = { valeur: 0, km: 0 };
  for (let i = 1; i < profil.length; i++) {
    const dkm = profil[i].km - profil[i - 1].km;
    if (dkm <= 0) continue;
    const v = Math.abs(profil[i].altitude_m - profil[i - 1].altitude_m) / (dkm * 1000);
    if (v > pente.valeur) pente = { valeur: v, km: profil[i - 1].km };
  }
  if (pente.valeur > PENTE_MAX) {
    dangers.push({ type: 'pente', niveau: pente.valeur > 0.3 ? 'danger' : 'attention', titre: 'Pente raide',
      message: `Pente de ${Math.round(pente.valeur * 100)} % vers le km ${virgule(pente.km)}.`,
      consigne: 'Ralentissez et assurez chaque pas.', jour: jourAuKm(pente.km), km: r1(pente.km) });
  }
  if (trou.km > SANS_EAU_KM) {
    dangers.push({ type: 'sans_eau', niveau: 'attention', titre: 'Long tronçon sans eau',
      message: `Aucun point d'eau pendant ${Math.round(trou.km)} km.`,
      consigne: `Portez ${virgule(eau.portage_max_l)} L au départ de ce tronçon.`, jour: jourAuKm(trou.debut), km: r1(trou.debut) });
  }
  const premier = (test) => jours.find((j) => j._meteo && test(j._meteo));
  const ressentiMax = (m) => nombre(m.ressenti_max_c, m.max_c);
  // Froid : le plus bas connu (ressenti minimal, sinon ressenti maximal, sinon température minimale).
  const ressentiMin = (m) => Math.min(...[m.ressenti_min_c, m.ressenti_max_c, m.min_c].filter(estNombre));
  let j = premier((m) => ressentiMax(m) > 40);
  if (j) {
    dangers.push({ type: 'chaleur', niveau: 'danger', titre: 'Chaleur extrême',
      message: `Le ressenti atteint ${Math.round(ressentiMax(j._meteo))} °C.`,
      consigne: 'Marchez avant 10 h 30 et après 16 h 30.', jour: j.jour });
  }
  const chaleur = Boolean(j);
  j = premier((m) => ressentiMin(m) < -10);
  if (j) {
    dangers.push({ type: 'froid', niveau: 'attention', titre: 'Grand froid',
      message: `Jusqu'à ${Math.round(ressentiMin(j._meteo))} °C dans la journée.`,
      consigne: 'Couvrez mains, tête et visage.', jour: j.jour });
  }
  const froid = Boolean(j);
  j = premier((m) => ORAGE.includes(m.code));
  if (j) {
    dangers.push({ type: 'orage', niveau: 'danger', titre: 'Orage prévu',
      message: `Orage prévu le jour ${j.jour}.`, consigne: 'Quittez les crêtes et les lits de rivière.', jour: j.jour });
  }
  const orage = Boolean(j);
  j = premier((m) => nombre(m.rafales_max_kmh, 0) > 60);
  if (j) {
    dangers.push({ type: 'vent', niveau: 'attention', titre: 'Vent fort',
      message: `Rafales jusqu'à ${Math.round(j._meteo.rafales_max_kmh)} km/h.`, consigne: 'Évitez les crêtes, abritez-vous.', jour: j.jour });
  }
  const uvMax = Math.max(0, ...jours.map((x) => (x._meteo ? nombre(x._meteo.uv_max, 0) : 0)));
  const pluie = jours.some((x) => x._meteo && (nombre(x._meteo.pluie_mm, 0) > 0 || estPluie(x._meteo.code)));

  // Liste de sac.
  const objet = (nomObjet, quantite, pourquoi) => ({ nom: nomObjet, quantite, pourquoi, obligatoire: true });
  const sac = [
    objet('Eau', `${virgule(eau.portage_max_l)} L`, "Le plus long tronçon sans point d'eau."),
    objet('Nourriture', `${virgule(nourriture.poids_total_kg)} kg`, `${kcal} kcal par jour pendant ${nbJours} jour${nbJours > 1 ? 's' : ''}.`),
  ];
  if (chaleur || uvMax > 6) {
    const pourquoi = chaleur ? 'Ressenti au-dessus de 40 °C.' : `UV forts : indice ${Math.round(uvMax)}.`;
    sac.push(objet('Chapeau et lunettes', '1', pourquoi), objet('Crème solaire', '1', pourquoi));
  }
  if (froid) sac.push(objet('Veste chaude et gants', '1', 'Ressenti sous −10 °C.'));
  if (pluie || orage) sac.push(objet('Veste de pluie', '1', orage ? 'Orage prévu pendant le trajet.' : 'Pluie prévue pendant le trajet.'));
  sac.push(
    objet('Téléphone et batterie', '1', 'Position, météo et SOS.'),
    objet('Trousse de secours', '1', 'Ampoules, coupures, piqûres : soignez-vous seul.'),
    objet('Lampe frontale', '1', 'Marcher ou camper après le coucher du soleil.'),
    objet('Boussole', '1', 'Se repérer si le téléphone s’éteint.'),
    objet('Couverture de survie', '1', 'Garder la chaleur en attendant les secours.'),
  );

  const finTrajet = plusJours(dateDepart, nbJours - 1);
  return {
    id: 'plan-1',
    cree_le: new Date().toISOString(),
    source: ['valhalla', 'ligne_droite', 'mock'].includes(source) ? source : 'mock',
    depart, arrivee, type,
    passages: Array.isArray(demande.passages) ? demande.passages.map((p) => ({ nom: nom(p, 'Passage'), lat: p.lat, lon: p.lon })) : [],
    date_depart: dateDepart, heures_par_jour: heuresParJour, rythme, poids_kg: poids,
    distance_km: r1(distance),
    denivele_plus_m: Math.round(plus),
    denivele_moins_m: Math.round(moins),
    altitude_min_m: alts.length ? Math.min(...alts) : null,
    altitude_max_m: alts.length ? Math.max(...alts) : null,
    duree_marche_h: r1(duree),
    nb_jours: nbJours,
    trace: traceAller,
    profil: profil.map((p) => ({ km: r1(p.km), altitude_m: p.altitude_m })),
    jours: jours.map(({ _meteo, _maxC, _lph, _kmDebut, _kmFin, ...reste }) => reste),
    eau, nourriture, dangers, sac,
    meteo: dateDepart >= auj && finTrajet <= plusJours(auj, 15) ? 'prevision' : 'habituelle',
    attribution: ATTRIBUTION,
  };
}

exports.calculer = calculer;
