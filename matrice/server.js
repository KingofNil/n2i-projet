// La Matrice de l'équipe 120F : qui fait quoi, en direct, validé par git.
// Zéro dépendance (Node >= 18). Voir matrice/README.md.
//
// Variables d'environnement (ou fichier ENV_FILE, par défaut ~/n2i/.env) :
//   MATRICE_USER, MATRICE_PASS  obligatoires (authentification basique)
//   PORT=8420  REPO_URL  REPO_DIR=~/n2i/repo  FETCH_EVERY=30 (s)
//   SSH_KEY (clé de déploiement lecture seule, avec REPO_URL=git@github.com:…)  ou GITHUB_TOKEN (https)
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

const C = {
  port: Number(process.env.PORT) || 8420,
  repoUrl: process.env.REPO_URL || 'https://github.com/KingofNil/n2i-projet.git',
  repoDir: process.env.REPO_DIR || path.join(os.homedir(), 'n2i', 'repo'),
  every: Math.max(10, Number(process.env.FETCH_EVERY) || 30) * 1000,
  token: process.env.GITHUB_TOKEN || '',
  sshKey: process.env.SSH_KEY ? process.env.SSH_KEY.replace(/^~(?=\/)/, os.homedir()) : '',
  hookSecret: process.env.HOOK_SECRET || '',
  user: process.env.MATRICE_USER || '',
  pass: process.env.MATRICE_PASS || '',
};
if (!C.user || !C.pass) {
  console.error('Refus de démarrer : MATRICE_USER et MATRICE_PASS doivent être définis (dans ' + ENV_FILE + ' ou l\'environnement).');
  process.exit(1);
}
const depotWeb = C.repoUrl.replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/');
const PUBLIC = path.join(__dirname, 'public');
const log = (...a) => console.log(new Date().toISOString(), ...a);
const masquer = (s) => (C.token ? String(s).split(C.token).join('***') : String(s));

// ---------- Git ----------
// Le jeton passe par GIT_CONFIG_* (en-tête HTTP) : jamais dans l'URL, la ligne de commande ni .git/config.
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
function git(args, opts = {}) {
  return new Promise((ok, ko) => {
    execFile('git', args, { cwd: C.repoDir, env: gitEnv(), maxBuffer: 32 * 1024 * 1024, timeout: 60000, ...opts }, (err, out, errOut) => {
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

// ---------- Calcul de l'état ----------
const ID_RE = /^(R\d+-\d+|B-\d+)$/;
function idsDuMessage(msg) {
  const ids = new Set();
  for (const m of msg.matchAll(/\[([^\]\n]{1,80})\]/g)) {
    for (const t of m[1].split(/[\s,;]+/)) { const u = t.toUpperCase(); if (ID_RE.test(u)) ids.add(u); }
  }
  return ids;
}
const SEP_C = '\x1e', SEP_F = '\x1f';
function lireLog(txt) {
  return txt.split(SEP_C).map((b) => b.replace(/^\n/, '')).filter(Boolean).map((b) => {
    const [sha, ref, auteur, date, sujet, corps] = b.split(SEP_F);
    return { sha, ref: (ref || '').replace(/^(refs\/remotes\/)?origin\//, ''), auteur, date, sujet: sujet || '', corps: corps || '' };
  });
}
const FMT = ['--format=%H' + SEP_F + '%S' + SEP_F + '%an' + SEP_F + '%aI' + SEP_F + '%s' + SEP_F + '%b' + SEP_C];

async function lireTaches() {
  try { return JSON.parse(await git(['show', 'origin/main:matrice/tasks.json'])); }
  catch (e) {
    // Avant le premier push de tasks.json, on se rabat sur la copie locale.
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'tasks.json'), 'utf8'));
  }
}

let etat = { pret: false, maj: null, erreur: 'Premier chargement en cours…' };
let etatJson = JSON.stringify(etat);

async function calculer() {
  await git(['fetch', '--prune', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*']);
  const def = await lireTaches();
  const branches = (await git(['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin']))
    .split('\n').map((s) => s.trim().replace(/^origin\//, '')).filter((b) => b && b !== 'HEAD' && b !== 'origin');
  const main = lireLog(await git(['log', '--source', 'origin/main', ...FMT]));
  const autres = lireLog(await git(['log', '--source', '--remotes=origin', '--not', 'origin/main', '-n', '3000', ...FMT]));
  const recents = lireLog(await git(['log', '--source', '--remotes=origin', '-n', '25', ...FMT]));

  const valides = new Map(); // id -> commit (le plus ancien dans main)
  for (const c of main) for (const id of idsDuMessage(c.sujet + '\n' + c.corps)) valides.set(id, c);
  const enCours = new Map(); // id -> commit hors main
  for (const c of autres) for (const id of idsDuMessage(c.sujet + '\n' + c.corps)) if (!enCours.has(id)) enCours.set(id, c);

  const maintenant = Date.now();
  const taches = (def.taches || []).map((t) => {
    const id = String(t.id).toUpperCase();
    const idRe = new RegExp('(^|[/_-])' + id + '($|[/_-])', 'i');
    const branche = branches.find((b) => b !== 'main' && ((t.branch && b.toLowerCase() === String(t.branch).toLowerCase()) || idRe.test(b))) || null;
    const v = valides.get(id);
    const ec = enCours.get(id);
    let e = v ? 'validee' : (branche || ec) ? 'en_cours' : 'a_faire';
    const retard = !v && t.merge_by && Date.parse(t.merge_by) < maintenant;
    const preuve = v || ec;
    return {
      ...t, id, etat: retard ? 'en_retard' : e, demarree: e === 'en_cours',
      branche_vue: branche || (ec ? ec.ref : null),
      preuve: preuve ? { sha: preuve.sha.slice(0, 7), sujet: preuve.sujet, auteur: preuve.auteur, date: preuve.date } : null,
    };
  });

  const pct = (l) => { const tot = l.reduce((s, t) => s + (t.weight || 1), 0); const ok = l.filter((t) => t.etat === 'validee').reduce((s, t) => s + (t.weight || 1), 0); return { total: tot, valide: ok, pct: tot ? Math.round((ok * 100) / tot) : 0, n: l.length, n_valides: l.filter((t) => t.etat === 'validee').length }; };
  const assignees = taches.filter((t) => t.owner);
  const personnes = (def.equipe || []).map((p) => {
    const mes = assignees.filter((t) => t.owner === p.slug).sort((a, b) => a.order - b.order);
    const reste = mes.filter((t) => t.etat !== 'validee');
    const courante = reste.find((t) => t.demarree) || reste[0] || null;
    return { ...p, ...pct(mes), courante: courante ? { id: courante.id, title: courante.title, etat: courante.etat } : null };
  });
  const defis = Object.entries(def.defis || {}).map(([cle, nom]) => ({ cle, nom, ...pct(assignees.filter((t) => (t.defis || []).includes(cle))) }));

  const nouveau = {
    pret: true, erreur: null, projet: def.projet, fin: def.fin, depot_web: depotWeb,
    jalons: def.jalons || [], equipe: personnes, defis, global: pct(assignees), taches,
    branches,
    commits: recents.map((c) => ({ sha: c.sha.slice(0, 7), ref: c.ref, auteur: c.auteur, date: c.date, sujet: c.sujet, ids: [...idsDuMessage(c.sujet + '\n' + c.corps)] })),
  };
  return nouveau;
}

let enCoursDeCalcul = null, relancer = false;
async function rafraichir(raison) {
  if (enCoursDeCalcul) { relancer = true; return enCoursDeCalcul; }
  enCoursDeCalcul = (async () => {
    try {
      const n = await calculer();
      const sansDate = JSON.stringify(n);
      if (sansDate !== JSON.stringify({ ...etat, maj: undefined })) {
        etat = n;
        etat.maj = new Date().toISOString();
        etatJson = JSON.stringify(etat);
        diffuser();
        log('État mis à jour (' + raison + ') : global ' + n.global.pct + ' %');
      } else {
        etat.maj = new Date().toISOString();
      }
    } catch (e) {
      log('Erreur de mise à jour :', masquer(e.message));
      etat = { ...etat, erreur: 'Mise à jour impossible : ' + masquer(e.message) };
      etatJson = JSON.stringify(etat);
      diffuser();
    } finally {
      enCoursDeCalcul = null;
      if (relancer) { relancer = false; setImmediate(() => rafraichir('relance')); }
    }
  })();
  return enCoursDeCalcul;
}

// ---------- Diffusion en direct (Server-Sent Events) ----------
const clients = new Set();
function diffuser() { for (const res of clients) res.write('data: ' + etatJson + '\n\n'); }
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000).unref();

// ---------- HTTP ----------
function authOk(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, ...p] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':');
  const eq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  return eq(u, C.user) & eq(p.join(':'), C.pass);
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
function fichier(res, nom) {
  fs.readFile(path.join(PUBLIC, nom), (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(nom)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  });
}

function hook(req, res) {
  if (!C.hookSecret) { res.writeHead(404).end(); return; }
  const morceaux = []; let taille = 0;
  req.on('data', (m) => { taille += m.length; if (taille > 1024 * 1024) req.destroy(); else morceaux.push(m); });
  req.on('end', () => {
    const corps = Buffer.concat(morceaux);
    const attendu = 'sha256=' + crypto.createHmac('sha256', C.hookSecret).update(corps).digest('hex');
    const recu = String(req.headers['x-hub-signature-256'] || '');
    if (recu.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(attendu))) {
      res.writeHead(401).end('Signature invalide'); return;
    }
    res.writeHead(202).end('OK');
    rafraichir('webhook');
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
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (url.pathname === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(etatJson); return;
  }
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
  serveur.listen(C.port, () => log('Matrice prête sur le port ' + C.port + ', dépôt ' + C.repoDir + (C.sshKey ? ' (clé SSH)' : C.token ? ' (avec jeton)' : '')));
  await rafraichir('démarrage');
  setInterval(() => rafraichir('polling'), C.every).unref();
})();
