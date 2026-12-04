// Serveur MCP en HTTP (Streamable HTTP, JSON-RPC 2.0) branché sur l'API de l'appli.
// Défi « IA qu'à demander ».
// propriétaire : Maixent, rôle R6 (tâches R6-01 à R6-04)
//
// Transport : POST /mcp reçoit un message JSON-RPC 2.0 (ou un tableau) et répond en
// application/json. Pas de SSE, pas de session, zéro dépendance. GET /mcp répond 405.
// Le serveur principal (app/server.js) route déjà /mcp ici.

'use strict';

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']; // la première est celle par défaut
const SERVEUR = { name: 'explorateur', version: '1.0.0' };
const TAILLE_MAX = 64 * 1024; // un message MCP tient largement dans 64 Ko

// Registre d'outils : nom -> { name, description, inputSchema, handler(args) } (voir outils.js).
const { OUTILS, DESCRIPTIONS, valider, pret, erreurOutil } = require('./outils');
const { controler, compter } = require('./securite'); // jeton, Origin, 30 appels/min (R6-04)

const JSON_TYPE = { 'Content-Type': 'application/json; charset=utf-8' };

function envoyer(res, code, corps) {
  res.writeHead(code, JSON_TYPE);
  res.end(JSON.stringify(corps));
}

const erreur = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
const resultat = (id, result) => ({ jsonrpc: '2.0', id, result });

// Lit le corps en refusant au-delà de TAILLE_MAX (renvoie null si trop gros :
// on arrête de stocker, on jette le reste, et la réponse fermera la connexion).
function lireCorps(req) {
  if (Number(req.headers['content-length']) > TAILLE_MAX) return Promise.resolve(null);
  return new Promise((ok, ko) => {
    const morceaux = [];
    let taille = 0;
    req.on('data', (m) => {
      taille += m.length;
      if (taille > TAILLE_MAX) { req.removeAllListeners('data'); req.resume(); ok(null); return; }
      morceaux.push(m);
    });
    req.on('end', () => ok(Buffer.concat(morceaux).toString('utf8')));
    req.on('error', ko);
  });
}

const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Journal des actions, une ligne par tools/call, dans la console. Rien de sensible : les textes libres
// sont réduits à leur longueur, la position est masquée, seuls les nombres, booléens, enums et
// article_id apparaissent (JSON.stringify échappe les retours à la ligne : pas de fausse ligne de log).
const VISIBLES = new Set(['article_id']);
const MASQUES = new Set(['lat', 'lon']);
function journal(nom, args, schema, issue, debut) {
  const props = (schema && schema.properties) || {};
  const resume = {};
  for (const [cle, v] of Object.entries(estObjet(args) ? args : {})) {
    const p = props[cle];
    if (!p) { resume[String(cle).slice(0, 32)] = '[inconnu]'; continue; }
    if (MASQUES.has(cle)) resume[cle] = '[masqué]';
    else if (typeof v === 'string' && !(p.enum || VISIBLES.has(cle))) resume[cle] = `[${v.length} car.]`;
    else resume[cle] = typeof v === 'string' ? v.slice(0, 60) : v;
  }
  console.log(`${new Date().toISOString()} mcp ${nom} ${JSON.stringify(resume)} -> ${issue} (${Date.now() - debut} ms)`);
}

const METHODES = {
  initialize(params) {
    const demandee = params.protocolVersion;
    return {
      protocolVersion: VERSIONS.includes(demandee) ? demandee : VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: SERVEUR,
    };
  },
  ping() { return {}; },
  async 'tools/list'() { await pret(); return { tools: DESCRIPTIONS }; },
  async 'tools/call'(params) {
    await pret();
    if (typeof params.name !== 'string') throw { code: -32602, message: 'Paramètre « name » manquant.' };
    const outil = OUTILS.get(params.name);
    if (!outil) throw { code: -32602, message: `Outil inconnu : ${params.name.slice(0, 64)}.` };
    const debut = Date.now();
    const args = params.arguments === undefined ? {} : params.arguments;
    if (!estObjet(args)) {
      journal(outil.name, {}, outil.inputSchema, 'refusé (arguments pas objet)', debut);
      throw { code: -32602, message: 'Les « arguments » doivent être un objet.' };
    }
    const probleme = valider(outil.inputSchema, args);
    if (probleme) {
      journal(outil.name, args, outil.inputSchema, 'refusé (arguments invalides)', debut);
      throw { code: -32602, message: probleme };
    }
    try {
      const r = await outil.handler(args);
      const s = r.structuredContent || {};
      journal(outil.name, args, outil.inputSchema, s.apercu === true ? 'aperçu' : s.apercu === false ? 'ACTION FAITE' : 'ok', debut);
      return r;
    } catch (e) {
      // Erreur métier (API en panne, article inconnu…) : c'est un résultat d'outil, lisible par l'IA.
      if (e && typeof e.outil === 'string') {
        journal(outil.name, args, outil.inputSchema, 'erreur outil', debut);
        return erreurOutil(e);
      }
      journal(outil.name, args, outil.inputSchema, 'erreur interne', debut);
      throw e;
    }
  },
};

// Traite un message ; renvoie la réponse, ou undefined pour une notification.
async function traiter(msg) {
  if (!estObjet(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return erreur(estObjet(msg) && msg.id !== undefined ? msg.id : null, -32600, 'Requête JSON-RPC invalide.');
  }
  const estNotification = msg.id === undefined;
  if (estNotification) return undefined; // notifications/initialized et autres : rien à répondre
  if (msg.params !== undefined && !estObjet(msg.params)) {
    return erreur(msg.id, -32602, 'Les « params » doivent être un objet.');
  }
  const methode = Object.hasOwn(METHODES, msg.method) ? METHODES[msg.method] : null;
  if (!methode) return erreur(msg.id, -32601, `Méthode inconnue : ${msg.method.slice(0, 64)}.`);
  try {
    return resultat(msg.id, await methode(msg.params || {}));
  } catch (e) {
    if (e && Number.isInteger(e.code)) return erreur(msg.id, e.code, e.message);
    console.error(new Date().toISOString(), 'mcp', msg.method, e && e.message);
    return erreur(msg.id, -32603, 'Erreur interne du serveur MCP.');
  }
}

module.exports = async function mcp(req, res) {
  const refus = controler(req);
  if (refus) {
    res.writeHead(refus.code, { ...JSON_TYPE, ...refus.entetes });
    res.end(JSON.stringify(refus.corps));
    return;
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { ...JSON_TYPE, Allow: 'POST' });
    res.end(JSON.stringify({ erreur: 'Utilisez POST sur /mcp.' }));
    return;
  }
  if (!/application\/json/i.test(req.headers['content-type'] || '')) {
    envoyer(res, 400, { erreur: 'Envoyez du JSON (application/json).' });
    return;
  }
  const texte = await lireCorps(req);
  if (texte === null) {
    res.setHeader('Connection', 'close');
    envoyer(res, 400, { erreur: 'Message trop gros, 64 Ko maximum.' });
    return;
  }

  let msg;
  try { msg = JSON.parse(texte); } catch {
    envoyer(res, 400, erreur(null, -32700, 'JSON invalide.'));
    return;
  }

  if (Array.isArray(msg)) {
    if (msg.length === 0) { envoyer(res, 400, erreur(null, -32600, 'Tableau de messages vide.')); return; }
    if (msg.length > 1 && compter(req, msg.length - 1)) { envoyer(res, 429, { erreur: 'Trop d’appels. Réessayez dans une minute.' }); return; }
    const reponses = (await Promise.all(msg.map(traiter))).filter((r) => r !== undefined);
    if (reponses.length === 0) { res.writeHead(202).end(); return; }
    envoyer(res, 200, reponses);
    return;
  }

  const reponse = await traiter(msg);
  if (reponse === undefined) { res.writeHead(202).end(); return; }
  envoyer(res, 200, reponse);
};
