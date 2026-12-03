// La Matrice de l'équipe 120F : qui fait quoi, en direct, validé par git.
// Zéro dépendance (Node >= 18). Voir matrice/README.md.
//
// Variables d'environnement (ou fichier ENV_FILE, par défaut ~/n2i/.env) :
//   PORT=8420  REPO_URL  REPO_DIR=~/n2i/repo  FETCH_EVERY=30 (s)  CHOIX_FILE=~/n2i/choix.json
//   SSH_KEY (clé de déploiement lecture seule, avec REPO_URL=git@github.com:…)  ou GITHUB_TOKEN (https)
//   MATRICE_USER + MATRICE_PASS (optionnels : active une authentification basique)
//   HOOK_SECRET (webhook GitHub, optionnel)

'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

// ---------- Configuration ----------
const ENV_FILE = process.env.ENV_FILE || path.join(os.homedir(), 'n2i', '.env');
try {
  for (const l of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch { /* pas de fichier .env : on se contente de l'environnement */ }

const tilde = (p) => (p ? p.replace(/^~(?=\/)/, os.homedir()) : p);
const C = {
  port: Number(process.env.PORT) || 8420,
  repoUrl: process.env.REPO_URL || 'https://github.com/KingofNil/n2i-projet.git',
  repoDir: tilde(process.env.REPO_DIR) || path.join(os.homedir(), 'n2i', 'repo'),
  choixFile: tilde(process.env.CHOIX_FILE) || path.join(os.homedir(), 'n2i', 'choix.json'),
  every: Math.max(10, Number(process.env.FETCH_EVERY) || 30) * 1000,
  token: process.env.GITHUB_TOKEN || '',
  sshKey: tilde(process.env.SSH_KEY) || '',
  hookSecret: process.env.HOOK_SECRET || '',
  user: process.env.MATRICE_USER || '',
  pass: process.env.MATRICE_PASS || '',
};
const depotWeb = C.repoUrl.replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/');
const PUBLIC = path.join(__dirname, 'public');
const log = (...a) => console.log(new Date().toISOString(), ...a);
const masquer = (s) => (C.token ? String(s).split(C.token).join('***') : String(s));

// ---------- Git ----------
// Le jeton (s'il y en a un) passe par GIT_CONFIG_* : jamais dans l'URL, la ligne de commande ni .git/config.
function gitEnv() {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
  if (C.sshKey) env.GIT_SSH_COMMAND = 'ssh -i "' + C.sshKey + '" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o BatchMode=yes';
  if (C.token) {
    env.GIT_CONFIG_COUNT = '1';
    env.GIT_CONFIG_KEY_0 = 'http.https://github.com/.extraheader';
    env.GIT_CONFIG_VALUE_0 = 'AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + C.token).toString('base64');
  }
  return env;
}
function git(args) {
  return new Promise((ok, ko) => {
    execFile('git', args, { cwd: C.repoDir, env: gitEnv(), maxBuffer: 64 * 1024 * 1024, timeout: 60000 }, (err, out, errOut) => {
      if (err) return ko(new Error(masquer((errOut || err.message).trim().split('\n').slice(-2).join(' '))));
      ok(out);
    });
  });
}
async function preparerDepot() {
  if (fs.existsSync(path.join(C.repoDir, '.git'))) { await git(['remote', 'set-url', 'origin', C.repoUrl]); return; }
  fs.mkdirSync(C.repoDir, { recursive: true });
  await git(['init', '-q']);
  await git(['remote', 'add', 'origin', C.repoUrl]);
  log('Dépôt initialisé dans', C.repoDir);
}

// ---------- Lecture de git ----------
// IDs : R3-02 (tâche), R3-02.1 (étape), B-01, B-01.2.
const ID_RE = /^(R\d+-\d+|B-\d+)(\.\d+)?$/;
function idsDuMessage(msg) {
  const ids = new Set();
  for (const m of String(msg).matchAll(/\[([^\]\n]{1,80})\]/g)) {
    for (const t of m[1].split(/[\s,;]+/)) { const u = t.toUpperCase(); if (ID_RE.test(u)) ids.add(u); }
  }
  return ids;
}
const base = (id) => id.split('.')[0];
const S1 = '\x1e', S2 = '\x1f', S3 = '\x1d';
const FMT = '--format=' + S1 + '%H' + S2 + '%S' + S2 + '%an' + S2 + '%aI' + S2 + '%s' + S2 + '%b' + S3;
function lireLog(txt) {
  return txt.split(S1).filter((b) => b.includes(S3)).map((b) => {
    const [tete, queue] = b.split(S3);
    const [sha, ref, auteur, date, sujet, corps] = tete.split(S2);
    const fichiers = (queue || '').split('\n').map((s) => s.trim()).filter(Boolean);
    // Les IDs se lisent dans le titre du commit. Le corps ne compte que pour un commit de merge
    // (GitHub y met le titre de la PR) : un exemple cité dans un message ne valide rien.
    const ids = idsDuMessage((sujet || '') + (/^Merge /.test(sujet || '') ? '\n' + (corps || '') : ''));
    return { sha, ref: (ref || '').replace(/^(refs\/remotes\/)?origin\//, ''), auteur, date, sujet: sujet || '', corps: corps || '', fichiers, ids };
  });
}
async function lireFichierMain(chemin) {
  // TASKS_LOCAL=1 (développement) : lire la copie locale au lieu d'origin/main.
  if (process.env.TASKS_LOCAL) return JSON.parse(fs.readFileSync(path.join(__dirname, '..', chemin), 'utf8'));
  try { return JSON.parse(await git(['show', 'origin/main:' + chemin])); }
  catch { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', chemin), 'utf8')); }
}

const avanceCache = new Map(); // sha de branche -> commits d'avance sur main (clé : sha + sha de main)
let G = null; // dernières données git lues
let refsVues = null; // refs du dernier passage (GreenSkill M1)

async function lireGit() {
  await git(['fetch', '--prune', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*']);
  // GreenSkill M1 : si aucune branche n'a bougé depuis le dernier passage, l'historique est le même.
  // On garde les données déjà lues au lieu de relancer 6 commandes git (environ 600 Ko relus).
  // construire() tourne quand même ensuite : les retards dépendent de l'heure.
  const brutRefs = await git(['for-each-ref', '--format=%(refname:short)%09%(objectname)%09%(committerdate:iso-strict)', 'refs/remotes/origin']);
  if (G && brutRefs === refsVues && !process.env.TASKS_LOCAL) return G;
  const def = await lireFichierMain('matrice/tasks.json');
  let prompts = { etapes: {}, demarrage: {} };
  try { prompts = await lireFichierMain('matrice/prompts/prompts.json'); } catch { /* pas encore de prompts */ }
  const mainSha = (await git(['rev-parse', 'origin/main'])).trim();
  const refs = brutRefs
    .split('\n').map((l) => l.split('\t')).filter((x) => x[0] && x[0] !== 'origin/HEAD' && x[0] !== 'origin')
    .map(([r, sha, date]) => ({ nom: r.replace(/^origin\//, ''), sha, date }));
  for (const b of refs) {
    if (b.nom === 'main') continue;
    const cle = b.sha + mainSha;
    if (!avanceCache.has(cle)) avanceCache.set(cle, Number((await git(['rev-list', '--count', 'origin/main..' + b.sha])).trim()) || 0);
    b.avance = avanceCache.get(cle);
  }
  if (avanceCache.size > 2000) avanceCache.clear();
  const main = lireLog(await git(['log', '--source', '--no-merges', '--name-only', 'origin/main', FMT]))
    .concat(lireLog(await git(['log', '--source', '--merges', 'origin/main', FMT])));
  const autres = lireLog(await git(['log', '--source', '--no-merges', '--name-only', '--remotes=origin', '--not', 'origin/main', '-n', '3000', FMT]));
  const recents = lireLog(await git(['log', '--source', '--remotes=origin', '-n', '25', FMT]));
  refsVues = brutRefs; // seulement une fois tout lu : un passage en erreur sera refait en entier
  return { def, prompts, refs, main, autres, recents };
}

// ---------- Choix des rôles (premier arrivé, premier servi) ----------
let choix = {}; // code de rôle -> slug
try { choix = JSON.parse(fs.readFileSync(C.choixFile, 'utf8')); } catch { choix = {}; }
function sauverChoix() {
  const tmp = C.choixFile + '.tmp';
  fs.mkdirSync(path.dirname(C.choixFile), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(choix, null, 1));
  fs.renameSync(tmp, C.choixFile);
}

// ---------- Construction de l'état ----------
function remplacer(obj, slug, prenom) {
  if (!slug) return obj;
  return JSON.parse(JSON.stringify(obj).split('{slug}').join(slug).split('{prenom}').join(prenom));
}
function fichierAutorise(f, motifs) {
  return motifs.some((m) => (m.endsWith('/') ? f.startsWith(m) : f === m));
}

function construire(g) {
  const { def } = g;
  const membres = (def.membres || []);
  const parSlug = Object.fromEntries(membres.map((m) => [m.slug, m]));
  const titulaire = (code) => {
    const r = (def.roles || []).find((x) => x.code === code);
    const s = (r && r.titulaire) || choix[code];
    return s && parSlug[s] ? parSlug[s] : null;
  };

  // Ce que git sait : IDs dans main, IDs ailleurs, étapes faites.
  const dansMain = new Map(), ailleurs = new Map(), etapesFaites = new Map();
  for (const c of g.main) for (const id of c.ids) {
    if (!dansMain.has(base(id))) dansMain.set(base(id), c);
    if (id.includes('.') && !etapesFaites.has(id)) etapesFaites.set(id, c);
  }
  for (const c of g.autres) for (const id of c.ids) {
    if (!ailleurs.has(base(id))) ailleurs.set(base(id), c);
    if (id.includes('.') && !etapesFaites.has(id)) etapesFaites.set(id, c);
  }
  const branches = g.refs.filter((b) => b.nom !== 'main');

  // GreenSkill M3 : une regex par tâche, compilée une fois par construction (et non une par commit).
  const idRes = new Map((def.taches || []).map((t) => {
    const id = String(t.id).toUpperCase();
    return [id, new RegExp('(^|[/_-])' + id + '($|[/_.-])', 'i')];
  }));

  const maintenant = Date.now();
  const taches = (def.taches || []).map((t0) => {
    const tit = t0.owner ? titulaire(t0.owner) : null;
    const t = remplacer(t0, tit && tit.slug, tit && tit.prenom);
    const id = String(t.id).toUpperCase();
    const idRe = idRes.get(id) || new RegExp('(^|[/_-])' + id + '($|[/_.-])', 'i');
    const br = branches.find((b) => (t.branch && b.nom.toLowerCase() === String(t.branch).toLowerCase()) || idRe.test(b.nom)) || null;
    const v = dansMain.get(id);
    const ec = ailleurs.get(id);
    const steps = (t.steps || []).map((s) => {
      const c = etapesFaites.get(s.id.toUpperCase());
      return { ...s, faite: s.merge ? !!v : !!c, preuve: c ? { sha: c.sha.slice(0, 7), sujet: c.sujet, date: c.date } : null };
    });
    const nFaites = steps.filter((s) => s.faite).length;
    const e = v ? 'validee' : (br || ec || nFaites) ? 'en_cours' : 'a_faire';
    const retard = !v && t.merge_by && Date.parse(t.merge_by) < maintenant;
    const preuve = v || ec;
    return {
      ...t, id, steps, etat: retard ? 'en_retard' : e, demarree: e === 'en_cours',
      progression: v ? 1 : steps.length ? nFaites / steps.length : 0,
      branche_info: {
        nom: br ? br.nom : t.branch, existe: !!br, avance: br ? br.avance : 0, dernier: br ? br.date : null, mergee: !!v,
      },
      preuve: preuve ? { sha: preuve.sha.slice(0, 7), sujet: preuve.sujet, auteur: preuve.auteur, date: preuve.date } : null,
    };
  });
  const parId = Object.fromEntries(taches.map((t) => [t.id, t]));

  // Complétion : étapes faites, pondérées par l'effort de la tâche.
  const pct = (l) => {
    const tot = l.reduce((s, t) => s + (t.weight || 1), 0);
    const ok = l.reduce((s, t) => s + (t.weight || 1) * t.progression, 0);
    return { total: tot, valide: Math.round(ok * 10) / 10, pct: tot ? Math.round((ok * 100) / tot) : 0, n: l.length, n_valides: l.filter((t) => t.etat === 'validee').length };
  };
  const assignees = taches.filter((t) => t.owner);
  const roles = (def.roles || []).map((r) => {
    const mes = assignees.filter((t) => t.owner === r.code).sort((a, b) => a.order - b.order);
    const reste = mes.filter((t) => t.etat !== 'validee');
    const courante = reste.find((t) => t.demarree) || reste[0] || null;
    const tit = titulaire(r.code);
    return {
      ...r, titulaire: tit ? { slug: tit.slug, prenom: tit.prenom } : null, fixe: !!r.titulaire,
      ...pct(mes), effort: mes.reduce((s, t) => s + (t.weight || 1), 0),
      courante: courante ? { id: courante.id, title: courante.title, etat: courante.etat } : null,
    };
  });
  const roleDe = Object.fromEntries(roles.filter((r) => r.titulaire).map((r) => [r.titulaire.slug, r.code]));
  const defis = Object.entries(def.defis || {}).map(([cle, nom]) => ({ cle, nom, ...pct(assignees.filter((t) => (t.defis || []).includes(cle))) }));

  // Fichiers modifiés hors de la tâche (l'IA peut se tromper).
  const alertes = [], vus = new Set();
  for (const c of g.main.concat(g.autres)) {
    if (!c.fichiers.length || /\[bot\]/i.test(c.auteur)) continue;
    let tachesC = [...c.ids].map((i) => parId[base(i)]).filter(Boolean);
    if (!tachesC.length && c.ref && c.ref !== 'main') tachesC = taches.filter((t) => idRes.has(t.id) && idRes.get(t.id).test(c.ref));
    tachesC = tachesC.filter((t) => t.owner && t.owner !== 'R0' && !(t.files || []).some((f) => / /.test(f)));
    if (!tachesC.length) continue;
    const prefixe = c.ref && c.ref.includes('/') ? c.ref.split('/')[0] : null;
    const motifs = tachesC.flatMap((t) => (t.files || []).map((f) => (prefixe ? f.split('{slug}').join(prefixe) : f)));
    for (const f of c.fichiers) {
      if (fichierAutorise(f, motifs)) continue;
      const t = tachesC[0];
      const cle = t.id + '|' + f;
      if (vus.has(cle)) continue;
      vus.add(cle);
      const tit = t.owner ? titulaire(t.owner) : null;
      const qui = tit || (prefixe && parSlug[prefixe]) || null;
      alertes.push({ qui: qui ? qui.prenom : c.auteur, slug: qui ? qui.slug : null, role: t.owner, fichier: f, tache: t.id, sha: c.sha.slice(0, 7), date: c.date, dans_main: g.main.includes(c) });
    }
  }
  alertes.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  return {
    pret: true, erreur: null, projet: def.projet, fin: def.fin, depot_web: depotWeb,
    jalons: def.jalons || [], roles, membres: membres.map((m) => ({ ...m, role: roleDe[m.slug] || null })),
    defis, global: pct(assignees.filter((t) => t.owner !== 'R0').concat(assignees.filter((t) => t.owner === 'R0'))), taches,
    alertes_fichiers: alertes.slice(0, 50), prompts_version: g.prompts.genere_le || null,
    branches: g.refs.map((b) => b.nom),
    commits: g.recents.map((c) => ({ sha: c.sha.slice(0, 7), ref: c.ref, auteur: c.auteur, date: c.date, sujet: c.sujet, ids: [...c.ids] })),
  };
}

let etat = { pret: false, maj: null, erreur: 'Premier chargement en cours…' };
let etatJson = JSON.stringify(etat);
// GreenSkill M2 : l'état publié est gardé sérialisé (sans « maj ») pour la comparaison suivante.
// Avant, on resérialisait l'ancien ET le nouveau état à chaque passage.
let signature = '';
function publier(n, raison) {
  const sig = JSON.stringify(n);
  if (sig !== signature) {
    signature = sig;
    etat = n; etat.maj = new Date().toISOString(); etatJson = JSON.stringify(etat);
    diffuser();
    log('État mis à jour (' + raison + ') : global ' + n.global.pct + ' %');
  } else etat.maj = new Date().toISOString();
}

let enCoursDeCalcul = null, relancer = false;
async function rafraichir(raison) {
  if (enCoursDeCalcul) { relancer = true; return enCoursDeCalcul; }
  enCoursDeCalcul = (async () => {
    try {
      G = await lireGit();
      publier(construire(G), raison);
    } catch (e) {
      log('Erreur de mise à jour :', masquer(e.message));
      etat = { ...etat, erreur: 'Mise à jour impossible : ' + masquer(e.message) };
      etatJson = JSON.stringify(etat);
      signature = ''; // l'état affiché n'est plus le dernier publié : le prochain bon état sera republié
      diffuser();
    } finally {
      enCoursDeCalcul = null;
      if (relancer) { relancer = false; setImmediate(() => rafraichir('relance')); }
    }
  })();
  return enCoursDeCalcul;
}

// ---------- Prompts d'une personne ----------
function promptsDe(slug) {
  if (!G) return null;
  const m = (G.def.membres || []).find((x) => x.slug === slug);
  if (!m) return null;
  const code = Object.keys(choix).find((k) => choix[k] === slug) || ((G.def.roles || []).find((r) => r.titulaire === slug) || {}).code;
  const out = { slug, role: code || null, demarrage: null, etapes: {} };
  const r = (s) => s.split('{slug}').join(slug).split('{prenom}').join(m.prenom);
  if (code && G.prompts.demarrage && G.prompts.demarrage[code]) out.demarrage = r(G.prompts.demarrage[code]);
  for (const t of G.def.taches || []) {
    if (t.owner && t.owner !== code) continue;
    for (const s of t.steps || []) if (G.prompts.etapes && G.prompts.etapes[s.id]) out.etapes[s.id] = r(G.prompts.etapes[s.id]);
  }
  return out;
}

// ---------- Diffusion en direct (Server-Sent Events) ----------
const clients = new Set();
function diffuser() { for (const res of clients) res.write('data: ' + etatJson + '\n\n'); }
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000).unref();

// ---------- HTTP ----------
function authOk(req) {
  if (!C.user || !C.pass) return true; // pas d'identifiants configurés : accès libre
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, ...p] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':');
  const eq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  return eq(u, C.user) & eq(p.join(':'), C.pass);
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
// GreenSkill M4 : contenu des pages gardé en mémoire (5 fichiers, 46 Ko). Un simple stat vérifie
// qu'il n'a pas changé sur le disque (déploiement sans redémarrage) : on ne relit que dans ce cas.
const statiques = new Map(); // nom -> { mtime, buf }
function envoyerStatique(res, nom, buf) {
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(nom)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  res.end(buf);
}
function fichier(res, nom) {
  const chemin = path.join(PUBLIC, nom);
  fs.stat(chemin, (errStat, st) => {
    if (errStat) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable'); return; }
    const c = statiques.get(nom);
    if (c && c.mtime === st.mtimeMs) return envoyerStatique(res, nom, c.buf);
    fs.readFile(chemin, (err, buf) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable'); return; }
      statiques.set(nom, { mtime: st.mtimeMs, buf });
      envoyerStatique(res, nom, buf);
    });
  });
}
function json(res, code, data) {
  const b = JSON.stringify(data);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(b);
}
function lireCorps(req, max, cb) {
  const morceaux = []; let taille = 0;
  req.on('data', (m) => { taille += m.length; if (taille > max) req.destroy(); else morceaux.push(m); });
  req.on('end', () => cb(Buffer.concat(morceaux)));
}

function hook(req, res) {
  if (!C.hookSecret) { res.writeHead(404).end(); return; }
  lireCorps(req, 1024 * 1024, (corps) => {
    const attendu = 'sha256=' + crypto.createHmac('sha256', C.hookSecret).update(corps).digest('hex');
    const recu = String(req.headers['x-hub-signature-256'] || '');
    if (recu.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(attendu))) {
      res.writeHead(401).end('Signature invalide'); return;
    }
    res.writeHead(202).end('OK');
    rafraichir('webhook');
  });
}

function actionRole(req, res, action) {
  lireCorps(req, 4096, (corps) => {
    let d; try { d = JSON.parse(corps.toString('utf8') || '{}'); } catch { return json(res, 400, { erreur: 'Requête invalide.' }); }
    if (!G) return json(res, 503, { erreur: 'La matrice démarre. Réessayez.' });
    const m = (G.def.membres || []).find((x) => x.slug === d.slug && !x.ia);
    if (!m) return json(res, 400, { erreur: 'Personne inconnue.' });
    const actuel = Object.keys(choix).find((k) => choix[k] === m.slug);
    if (action === 'liberer') {
      if (!actuel) return json(res, 409, { erreur: 'Vous n\'avez pas de rôle.' });
      delete choix[actuel];
    } else {
      const r = (G.def.roles || []).find((x) => x.code === d.role);
      if (!r || r.titulaire) return json(res, 400, { erreur: 'Rôle inconnu.' });
      if (actuel === r.code) return json(res, 200, { ok: true, role: r.code });
      if (choix[r.code]) {
        const pris = (G.def.membres || []).find((x) => x.slug === choix[r.code]);
        return json(res, 409, { erreur: 'Déjà pris par ' + (pris ? pris.prenom : 'quelqu\'un') + '. Choisissez un autre rôle.' });
      }
      if (actuel) return json(res, 409, { erreur: 'Vous avez déjà le rôle ' + actuel + '. Libérez-le d\'abord.' });
      choix[r.code] = m.slug;
    }
    try { sauverChoix(); } catch (e) { log('Choix non sauvé :', e.message); }
    log('Rôles :', JSON.stringify(choix));
    publier(construire(G), action);
    json(res, 200, { ok: true, role: action === 'liberer' ? null : d.role });
  });
}

const serveur = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/hook' && req.method === 'POST') return hook(req, res);
  if (!authOk(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Matrice 120F", charset="UTF-8"', 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Authentification requise.');
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/choisir') return actionRole(req, res, 'choisir');
  if (req.method === 'POST' && url.pathname === '/api/liberer') return actionRole(req, res, 'liberer');
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (url.pathname === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(etatJson); return;
  }
  const mp = url.pathname.match(/^\/api\/prompts\/([a-z0-9-]+)$/);
  if (mp) { const p = promptsDe(mp[1]); return p ? json(res, 200, p) : json(res, 404, { erreur: 'Personne inconnue.' }); }
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 5000\ndata: ' + etatJson + '\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url.pathname === '/' || url.pathname === '/index.html') return fichier(res, 'index.html');
  if (/^\/p\/[a-z0-9-]+\/?$/.test(url.pathname)) return fichier(res, 'perso.html');
  if (/^\/[a-z0-9-]+\.(js|css|svg)$/.test(url.pathname)) return fichier(res, url.pathname.slice(1));
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable');
});

(async () => {
  try { await preparerDepot(); } catch (e) { log('Préparation du dépôt impossible :', masquer(e.message)); }
  serveur.listen(C.port, () => log('Matrice prête sur le port ' + C.port + ', dépôt ' + C.repoDir +
    (C.sshKey ? ' (clé SSH)' : C.token ? ' (avec jeton)' : '') + (C.user && C.pass ? ', avec authentification' : ', accès libre')));
  await rafraichir('démarrage');
  setInterval(() => rafraichir('polling'), C.every).unref();
})();
