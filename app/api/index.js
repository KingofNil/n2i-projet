// API JSON de l'appli. Contrat figé : contracts/api.md
// propriétaire : Arthur P., rôle R5 (tâches R5-01 à R5-04)
//
// PERSISTANCE (R5-01) :
//  - au démarrage, chaque mock de data/mock/ est chargé en mémoire ;
//    si data/state/<nom>.json existe, il prend la place du mock ;
//  - les GET servent cet état (jamais de relecture de fichier) ;
//  - chaque POST qui modifie l'état l'écrit dans data/state/<nom>.json
//    (écriture dans un .tmp puis renommage : le fichier n'est jamais à moitié écrit).
// Le FORMAT des réponses ne change pas : voir contracts/api.md.
//
// V2 (R0-11) : ce fichier ne fait qu'AIGUILLER les routes v2 vers un module par domaine.
//   meteo.js, secours.js  -> R5        trajet.js, plan.js, biome.js -> R6        externe.js (appels + cache) -> R0
// On n'ajoute plus de logique ici : chacun travaille dans son module, sans toucher à celui des autres.

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MOCK = path.join(__dirname, '..', '..', 'data', 'mock');
const STATE = path.join(__dirname, '..', '..', 'data', 'state');

// Garde-fous mémoire (défi « Prends tes ailes ») : on ne garde que les plus récents.
const MAX_POSITIONS = 500;
const MAX_RESULTATS = 200;
const MAX_NOTIFICATIONS = 200;
const MAX_PERTES = 500;

const _envSeuil = Number(process.env.SEUIL_MIN);
const SEUIL_MIN = Number.isFinite(_envSeuil) && _envSeuil > 0 ? _envSeuil : 30;
const RAYON_IMMOBILITE_M = 50;

// ---------- État en mémoire ----------

const etat = new Map();

// Ressources sans mock : état de départ vide (comptes = identifiants, jamais servis en GET).
const DEPART = { comptes: { comptes: {} } };

function charger(nom) {
  const fichierEtat = path.join(STATE, nom + '.json');
  if (fs.existsSync(fichierEtat)) {
    try { return JSON.parse(fs.readFileSync(fichierEtat, 'utf8')); }
    catch { console.error(`État illisible (${nom}.json) : retour au mock.`); }
  }
  if (DEPART[nom]) return structuredClone(DEPART[nom]);
  return JSON.parse(fs.readFileSync(path.join(MOCK, nom + '.json'), 'utf8'));
}

function lireEtat(nom) {
  if (!etat.has(nom)) etat.set(nom, charger(nom));
  return etat.get(nom);
}

// Copie, pour les appelants (curl, MCP) qui voudraient modifier ce qu'ils lisent.
function lireMock(nom) {
  return structuredClone(lireEtat(nom));
}

// Écritures sérialisées par ressource : .tmp puis renommage.
const files = new Map();
function sauver(nom) {
  const suite = (files.get(nom) || Promise.resolve()).then(async () => {
    await fs.promises.mkdir(STATE, { recursive: true });
    const cible = path.join(STATE, nom + '.json');
    const tmp = cible + '.tmp';
    await fs.promises.writeFile(tmp, JSON.stringify(lireEtat(nom)), { mode: 0o600 });
    await fs.promises.rename(tmp, cible);
  });
  files.set(nom, suite.catch(() => {}));
  return suite;
}

// ---------- Utilitaires HTTP ----------

function json(res, code, data) {
  const corps = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(corps),
    'Cache-Control': 'no-store',
  });
  res.end(corps);
}

const erreur = (res, code, phrase) => json(res, code, { erreur: phrase });

function lireCorps(req, max = 64 * 1024) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on('data', (m) => { taille += m.length; if (taille > max) { req.removeAllListeners('data'); req.resume(); ko(new Error('Message trop gros.')); } else morceaux.push(m); });
    req.on('end', () => {
      if (!morceaux.length) return ok({});
      try { ok(JSON.parse(Buffer.concat(morceaux).toString('utf8'))); } catch { ko(new Error('JSON invalide.')); }
    });
    req.on('error', ko);
  });
}

// ---------- Validation ----------

const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const estNombre = (v) => typeof v === 'number' && Number.isFinite(v);
const estTexte = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const dateIso = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

let compteur = 0;
const nouvelId = (prefixe) => `${prefixe}-${Date.now().toString(36)}${(compteur++).toString(36)}`;

function garderDerniers(liste, max) {
  if (liste.length > max) liste.splice(0, liste.length - max);
}

const TYPES_TEST = ['reflexe', 'memoire', 'logique'];
const TYPES_ALERTE = ['immobilite', 'vigilance', 'manuelle', 'sos'];
const BIOMES = ['desert', 'montagne', 'jungle', 'banquise', 'ocean', 'savane'];

// Hash scrypt avec sel aléatoire (asynchrone : ne bloque pas le serveur).
function hacher(motDePasse) {
  return new Promise((ok, ko) => {
    const sel = crypto.randomBytes(16);
    crypto.scrypt(motDePasse, sel, 64, (err, cle) => err ? ko(err) : ok({ algo: 'scrypt', sel: sel.toString('hex'), hash: cle.toString('hex') }));
  });
}

// Valide l'inscription. Renvoie une phrase d'erreur, ou null si tout est bon.
function erreurProfil(c) {
  if (!estTexte(c.email, 120) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) return "L'adresse mail est invalide.";
  if (!estTexte(c.telephone, 25) || !/^\+?[\d\s.-]+$/.test(c.telephone) || c.telephone.replace(/\D/g, '').length < 10) return 'Le téléphone doit avoir 10 chiffres au moins.';
  if (!estTexte(c.nom, 60)) return 'Le nom est obligatoire.';
  if (!estTexte(c.prenom, 60)) return 'Le prénom est obligatoire.';
  if (!Number.isInteger(c.age) || c.age < 16 || c.age > 99) return "L'âge doit être entre 16 et 99 ans.";
  if (!estNombre(c.poids_kg) || c.poids_kg < 30 || c.poids_kg > 250) return 'Le poids doit être entre 30 et 250 kg.';
  if (!estNombre(c.taille_cm) || c.taille_cm < 100 || c.taille_cm > 230) return 'La taille doit être entre 100 et 230 cm.';
  if (!BIOMES.includes(c.biome)) return 'Le biome est inconnu.';
  const m = c.mot_de_passe;
  if (typeof m !== 'string' || m.length < 8 || m.length > 128) return 'Le mot de passe doit avoir 8 caractères au moins.';
  if (!/[A-Z]/.test(m)) return 'Le mot de passe doit avoir une majuscule.';
  if (!/\d/.test(m)) return 'Le mot de passe doit avoir un chiffre.';
  if (!/[^A-Za-z0-9]/.test(m)) return 'Le mot de passe doit avoir un caractère spécial.';
  return null;
}

// ---------- Centre d'urgence le plus proche ----------

const RAYON_TERRE_KM = 6371;
const rad = (deg) => deg * Math.PI / 180;

// Distance de haversine, en km.
function haversine(lat1, lon1, lat2, lon2) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * RAYON_TERRE_KM * Math.asin(Math.sqrt(a));
}

// Nombre lu dans l'URL : null si absent, vide ou pas un nombre.
function nombreParam(texte) {
  if (texte === null || texte.trim() === '') return null;
  const n = Number(texte);
  return Number.isFinite(n) ? n : null;
}

const NOM_TYPE = {
  hopital: 'Hôpital', clinique: 'Clinique', secours: 'Poste de secours',
  antipoison: 'Centre antipoison', evacuation: "Centre d'évacuation",
};

// Centres dont les compétences contiennent la situation ; sinon tous. Un seul passage.
function centreLePlusProche(centres, lat, lon, situation) {
  const adaptes = situation ? centres.filter((c) => c.competences.includes(situation)) : [];
  const liste = adaptes.length ? adaptes : centres;
  let meilleur = null; let min = Infinity;
  for (const c of liste) {
    const d = haversine(lat, lon, c.lat, c.lon);
    if (d < min) { min = d; meilleur = c; }
  }
  if (!meilleur) return null;
  const nom = NOM_TYPE[meilleur.type] || 'Centre';
  const km = Math.round(min);
  return {
    centre: meilleur,
    distance_km: Math.round(min * 10) / 10,
    raison: adaptes.length || !situation
      ? `${nom} le plus proche : ${km} km.`
      : `Aucun centre spécialisé. ${nom} le plus proche : ${km} km.`,
  };
}

function ajouterNotification(type, message, date) {
  const notification = { id: nouvelId('notif'), date, type, message, statut: 'envoyee' };
  const notifs = lireEtat('notifications');
  notifs.notifications.push(notification);
  garderDerniers(notifs.notifications, MAX_NOTIFICATIONS);
  console.log(`[centre] notification ${notification.id} (${type}) : ${message}`);
  return notification;
}

function recalculerSuivi(maintenant) {
  const liste = lireEtat('positions').positions;
  const suivi = lireEtat('suivi');
  const etaitImmobile = Boolean(suivi.immobile);
  suivi.seuil_min = SEUIL_MIN;
  if (!liste.length) return { suivi, alerteImmobilite: false };

  // Les positions arrivent presque toujours dans l'ordre : on ne trie que si besoin (GreenSkill, issue #25).
  const triees = [];
  let enOrdre = true;
  for (const p of liste) {
    const t = Date.parse(p.date);
    if (Number.isNaN(t)) continue;
    if (triees.length && t < triees[triees.length - 1].t) enOrdre = false;
    triees.push({ p, t });
  }
  if (!enOrdre) triees.sort((a, b) => a.t - b.t);
  if (!triees.length) return { suivi, alerteImmobilite: false };

  const derniere = triees[triees.length - 1];
  const plusAncienne = triees[0];
  const seuilMs = SEUIL_MIN * 60000;

  // Remonte depuis la dernière position tant que le déplacement reste < 50 m.
  let debutImmobile = derniere.t;
  for (let i = triees.length - 2; i >= 0; i--) {
    const distM = haversine(derniere.p.lat, derniere.p.lon, triees[i].p.lat, triees[i].p.lon) * 1000;
    if (distM >= RAYON_IMMOBILITE_M) break;
    debutImmobile = triees[i].t;
  }

  const dureeMs = derniere.t - debutImmobile;
  const fenetreComplete = (derniere.t - plusAncienne.t) >= seuilMs;
  const immobile = fenetreComplete && dureeMs >= seuilMs;
  const immobileMin = immobile ? Math.floor(dureeMs / 60000) : 0;

  suivi.immobile = immobile;
  suivi.immobile_depuis_min = immobileMin;
  suivi.derniere_position = { lat: derniere.p.lat, lon: derniere.p.lon, date: derniere.p.date };
  suivi.etat = immobile ? 'alerte' : 'ok';
  suivi.message = immobile
    ? `Aucun mouvement depuis ${immobileMin} min. Confirmez que tout va bien.`
    : 'Position reçue. Tout va bien.';

  const alerteImmobilite = !etaitImmobile && immobile;
  if (alerteImmobilite) {
    ajouterNotification('immobilite', `Aucun mouvement depuis ${immobileMin} min.`, maintenant);
  }
  return { suivi, alerteImmobilite };
}

// ---------- Routes ----------

// Ressources servies en GET (nom d'URL -> nom de l'état).
const LECTURE = {
  profil: 'profil', biomes: 'biomes', parcours: 'parcours', meteo: 'meteo', alertes: 'alertes',
  stocks: 'stocks', rations: 'rations', positions: 'positions', tests: 'tests', urgences: 'urgences',
  taches: 'taches', sac: 'sac', 'centre/notifications': 'notifications', 'suivi/statut': 'suivi',
  plan: 'plan',
};

// ---------- v2 : routes aiguillées vers les modules par domaine ----------

// Ce que chaque module reçoit en second paramètre.
const ctx = {
  lireEtat,
  remplacer: (nom, valeur) => { etat.set(nom, valeur); },
  sauver,
  haversine,
  externe: require('./externe'),
};

// Lit lat et lon dans l'URL. Renvoie { lat, lon }, ou une phrase d'erreur.
function pointParam(q) {
  const lat = nombreParam(q.get('lat'));
  const lon = nombreParam(q.get('lon'));
  if (lat === null || lat < -90 || lat > 90) return 'La latitude est invalide.';
  if (lon === null || lon < -180 || lon > 180) return 'La longitude est invalide.';
  return { lat, lon };
}

// route -> (paramètres de l'URL) => [code, réponse] ou promesse. Une route absente d'ici suit le chemin v1.
const V2 = {
  // Avec lat et lon : données réelles du point. Sans : le mock, comme en v1.
  meteo: (q) => (q.has('lat') || q.has('lon') ? avecPoint(q, (p) => require('./meteo').meteo(p, ctx)) : null),
  alertes: (q) => (q.has('lat') || q.has('lon') ? avecPoint(q, (p) => require('./meteo').alertes(p, ctx)) : null),
  secours: (q) => avecPoint(q, (p) => require('./secours').secours(p, ctx)),
  lieux: (q) => {
    const type = q.get('type') || 'eau';
    if (type !== 'eau' && type !== 'hopital') return [400, { erreur: 'Le type est inconnu : eau ou hopital.' }];
    return avecPoint(q, (p) => require('./secours').lieux({ ...p, type }, ctx));
  },
  biome: (q) => avecPoint(q, (p) => require('./biome').biome(p, ctx)),
  geo: (q) => {
    const texte = (q.get('q') || '').trim();
    if (texte.length < 2 || texte.length > 80) return [400, { erreur: 'Écrivez 2 lettres au moins.' }];
    return require('./trajet').geo({ q: texte }, ctx);
  },
};

function avecPoint(q, suite) {
  const p = pointParam(q);
  return typeof p === 'string' ? [400, { erreur: p }] : suite(p);
}

// GET /api/tuile?z=&x=&y=  ->  tuile OpenStreetMap (PNG 256 px), passée par le serveur : le navigateur
// n'appelle jamais un service extérieur. Cache 7 jours (règles d'usage des tuiles OSM). Issue #78.
async function tuile(res, q) {
  const [z, x, y] = ['z', 'x', 'y'].map((k) => Number(q.get(k)));
  if (![z, x, y].every(Number.isInteger) || z < 1 || z > 19 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) {
    return erreur(res, 400, 'La tuile est invalide.');
  }
  let png;
  try {
    png = await ctx.externe.appel(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
      { brut: true, ttl_s: 7 * 86400, delai_ms: 6000, cle: `tuile ${z}/${x}/${y}` });
  } catch {
    return erreur(res, 502, 'Carte indisponible pour le moment.');
  }
  res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length, 'Cache-Control': 'public, max-age=604800' });
  res.end(png);
}

// Un module qui plante ne fait jamais tomber le serveur : 502 et une phrase claire.
async function executer(res, travail) {
  let resultat;
  try { resultat = await travail(); }
  catch (e) {
    console.error('[v2] ' + (e && e.message));
    return erreur(res, 502, 'Service indisponible. Réessayez plus tard.');
  }
  return json(res, resultat[0], resultat[1]);
}

// Chaque action valide, modifie l'état, le sauve, puis renvoie [code, réponse].
// Elle renvoie [400, { erreur }] si une entrée est invalide.
const ACTIONS = {
  'stocks/pertes': async (corps, maintenant) => {
    if (!estTexte(corps.article_id, 60)) return [400, { erreur: "L'article est obligatoire." }];
    if (!estNombre(corps.quantite) || corps.quantite <= 0 || corps.quantite > 100000) return [400, { erreur: 'La quantité doit être positive.' }];
    if (corps.raison !== undefined && !estTexte(corps.raison, 200)) return [400, { erreur: 'La raison est invalide.' }];
    const stocks = lireEtat('stocks');
    const art = stocks.articles.find((a) => a.id === corps.article_id);
    if (!art) return [404, { erreur: 'Article inconnu.' }];
    art.quantite = Math.max(0, Math.round((art.quantite - corps.quantite) * 100) / 100);
    stocks.pertes.push({ id: nouvelId('p'), article_id: art.id, quantite: corps.quantite, raison: corps.raison || 'Non précisée', date: maintenant });
    garderDerniers(stocks.pertes, MAX_PERTES);
    stocks.mis_a_jour = maintenant;
    await sauver('stocks');
    return [201, { ok: true, article: art }];
  },

  taches: async (corps) => {
    if (!estTexte(corps.id, 60)) return [400, { erreur: "L'identifiant est obligatoire." }];
    if (typeof corps.faite !== 'boolean') return [400, { erreur: 'Indiquez vrai ou faux pour « faite ».' }];
    const tache = lireEtat('taches').taches.find((t) => t.id === corps.id);
    if (!tache) return [404, { erreur: 'Tâche inconnue.' }];
    tache.faite = corps.faite;
    await sauver('taches');
    return [200, { ok: true, id: tache.id, faite: tache.faite }];
  },

  tests: async (corps, maintenant) => {
    if (!TYPES_TEST.includes(corps.type)) return [400, { erreur: 'Le type de test est invalide.' }];
    if (!estNombre(corps.score) || corps.score < 0 || corps.score > 100) return [400, { erreur: 'Le score doit être entre 0 et 100.' }];
    if (corps.detail !== undefined && !estObjet(corps.detail)) return [400, { erreur: 'Le détail est invalide.' }];
    const resultat = { id: nouvelId('res'), type: corps.type, score: corps.score, detail: corps.detail || {}, date: maintenant };
    const tests = lireEtat('tests');
    tests.resultats.push(resultat);
    garderDerniers(tests.resultats, MAX_RESULTATS);
    lireEtat('suivi').dernier_test_vigilance = { date: maintenant, score: corps.score };
    await Promise.all([sauver('tests'), sauver('suivi')]);
    return [201, { ok: true, resultat }];
  },

  positions: async (corps, maintenant) => {
    if (!estNombre(corps.lat) || corps.lat < -90 || corps.lat > 90) return [400, { erreur: 'La latitude est invalide.' }];
    if (!estNombre(corps.lon) || corps.lon < -180 || corps.lon > 180) return [400, { erreur: 'La longitude est invalide.' }];
    if (corps.date !== undefined && (!dateIso(corps.date) || Date.parse(corps.date) > Date.now() + 5 * 60000)) return [400, { erreur: 'La date est invalide.' }];
    if (corps.precision_m !== undefined && (!estNombre(corps.precision_m) || corps.precision_m < 0)) return [400, { erreur: 'La précision est invalide.' }];
    const recu = { lat: corps.lat, lon: corps.lon, date: corps.date || maintenant };
    if (corps.precision_m !== undefined) recu.precision_m = corps.precision_m;
    const positions = lireEtat('positions');
    positions.positions.push(recu);
    garderDerniers(positions.positions, MAX_POSITIONS);
    const { alerteImmobilite } = recalculerSuivi(maintenant);
    const sauvegardes = [sauver('positions'), sauver('suivi')];
    if (alerteImmobilite) sauvegardes.push(sauver('notifications'));
    await Promise.all(sauvegardes);
    return [201, { ok: true, recu }];
  },

  'centre/alerte': async (corps, maintenant) => {
    if (corps.type !== undefined && !TYPES_ALERTE.includes(corps.type)) return [400, { erreur: "Le type d'alerte est invalide." }];
    if (corps.message !== undefined && !estTexte(corps.message, 280)) return [400, { erreur: 'Le message doit faire 280 caractères maximum.' }];
    const notification = ajouterNotification(
      corps.type || 'manuelle',
      corps.message || 'Alerte envoyée au centre.',
      maintenant
    );
    await sauver('notifications');
    return [201, { ok: true, notification }];
  },
};

module.exports = async function api(req, res, url) {
  const route = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');

  if (req.method === 'GET') {
    if (route === 'urgences/proche') {
      const q = url.searchParams;
      const lat = nombreParam(q.get('lat'));
      const lon = nombreParam(q.get('lon'));
      if (lat === null || lat < -90 || lat > 90) return erreur(res, 400, 'La latitude est invalide.');
      if (lon === null || lon < -180 || lon > 180) return erreur(res, 400, 'La longitude est invalide.');
      const situation = q.get('situation');
      const u = lireEtat('urgences');
      if (situation && !u.situations.includes(situation)) return erreur(res, 400, 'La situation est inconnue.');
      const resultat = centreLePlusProche(u.centres, lat, lon, situation);
      if (!resultat) return erreur(res, 404, 'Aucun centre disponible.');
      return json(res, 200, resultat);
    }
    if (route === 'suivi/statut') {
      const s = lireEtat('suivi');
      s.seuil_min = SEUIL_MIN;
      return json(res, 200, s);
    }
    if (route === 'tuile') return tuile(res, url.searchParams);
    if (Object.hasOwn(V2, route)) {
      // Même une erreur immédiate (module en cours d'écriture) finit en 502, jamais en plantage.
      let travail;
      try { travail = V2[route](url.searchParams); } catch (e) { travail = Promise.reject(e); }
      if (travail) return executer(res, () => travail);
    }
    if (Object.hasOwn(LECTURE, route)) return json(res, 200, lireEtat(LECTURE[route]));
    return erreur(res, 404, 'Ressource inconnue. Voir contracts/api.md.');
  }

  if (req.method === 'POST') {
    let corps;
    try { corps = await lireCorps(req); } catch (e) {
      if (e.message === 'Message trop gros.') { res.setHeader('Connection', 'close'); return erreur(res, 413, 'Message trop gros, 64 Ko maximum.'); }
      return erreur(res, 400, e.message);
    }
    if (!estObjet(corps)) return erreur(res, 400, 'Le message doit être un objet JSON.');
    const maintenant = new Date().toISOString();

    if (Object.hasOwn(ACTIONS, route)) {
      const [code, reponse] = await ACTIONS[route](corps, maintenant);
      return json(res, code, reponse);
    }

    if (route === 'plan') return executer(res, () => require('./plan').creer(corps, ctx));

    if (route === 'profil') {
      const err = erreurProfil(corps);
      if (err) return erreur(res, 400, err);
      const email = corps.email.trim().toLowerCase();
      lireEtat('comptes').comptes[email] = await hacher(corps.mot_de_passe);
      // Le profil ne reprend que les champs du contrat : ni mot de passe, ni hash.
      const ancien = lireEtat('profil');
      const profil = {
        id: ancien.id, email, telephone: corps.telephone.trim(), nom: corps.nom.trim(), prenom: corps.prenom.trim(),
        age: corps.age, poids_kg: corps.poids_kg, taille_cm: corps.taille_cm, biome: corps.biome,
        inscrit_le: maintenant, mission: ancien.mission,
      };
      etat.set('profil', profil);
      await Promise.all([sauver('comptes'), sauver('profil')]);
      return json(res, 201, profil);
    }

    // Pas encore persistant : réponse au bon format, sans rien garder.
    switch (route) {
      case 'parcours':
        return json(res, 201, { ...lireEtat('parcours'), ...(corps.description ? { description: corps.description } : {}) });
      default:
        return erreur(res, 404, 'Action inconnue. Voir contracts/api.md.');
    }
  }

  return erreur(res, 405, 'Méthode non autorisée.');
};

module.exports.lireMock = lireMock;
module.exports.lireEtat = lireEtat;

module.exports.ctx = ctx;
