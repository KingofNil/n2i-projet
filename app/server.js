// Serveur de l'appli « Assistant de l'explorateur » — Nuit de l'Info 2026, équipe 120F.
// propriétaire : Maixent, rôle R1 (fichier gelé : on demande à R1 avant de le modifier)
//
// Un seul process Node, zéro dépendance. Il sert :
//   /api/*   l'API JSON (app/api/, propriétaire R5)        — contrat : contracts/api.md
//   /mcp     le serveur MCP en HTTP (app/mcp/, R6)
//   curl     la version terminal 80 colonnes (app/curl/, R5) si le client est un terminal
//   le reste les fichiers statiques de app/public/
//
// Lancer : node app/server.js   (PORT=8080 par défaut)

'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, 'public');

const api = require('./api');
const curl = require('./curl');
const mcp = require('./mcp');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

// Un terminal (curl, wget, httpie) ou un client qui préfère text/plain reçoit la version texte.
function estTerminal(req) {
  const ua = req.headers['user-agent'] || '';
  const accept = req.headers.accept || '';
  if (/^(curl|wget|httpie|xh)\b/i.test(ua)) return true;
  return /text\/plain/.test(accept) && !/text\/html/.test(accept);
}

function servirFichier(req, res, url) {
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { p = '\0'; }
  if (p.includes('\0')) { res.writeHead(400).end('Adresse invalide'); return; }
  if (p.endsWith('/')) p += 'index.html';
  const fichier = path.normalize(path.join(PUBLIC, p));
  if (!fichier.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end('Interdit'); return; }
  fs.stat(fichier, (err, st) => {
    if (!err && st.isDirectory()) { res.writeHead(301, { Location: url.pathname.replace(/^\/+/, '/') + '/' }).end(); return; }
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>Introuvable</title><p>Page introuvable. <a href="/">Revenir à l\'accueil</a></p>');
      return;
    }
    const ext = path.extname(fichier);
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(fichier).on('error', () => res.destroy()).pipe(res);
  });
}

const serveur = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); }
  catch { res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' }).end('{"erreur":"Adresse invalide."}'); return; }
  try {
    if (url.pathname === '/mcp' || url.pathname.startsWith('/mcp/')) return await mcp(req, res, url);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    // Version texte pour les terminaux ; une adresse de fichier (/sw.js, /css/charte.css) reste servie telle quelle.
    if (estTerminal(req) && (req.method === 'GET' || req.method === 'HEAD') && path.extname(url.pathname) === '') return await curl(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    servirFichier(req, res, url);
  } catch (e) {
    console.error(new Date().toISOString(), req.method, url.pathname, e);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ erreur: 'Erreur interne du serveur.' }));
  }
});

if (require.main === module) {
  serveur.listen(PORT, () => console.log(`Appli prête sur http://localhost:${PORT}`));
}
module.exports = serveur;
