// Sécurité du serveur MCP : jeton, Origin, limite d'appels.
// propriétaire : Maixent, rôle R6 (tâche R6-04)
//
// - Jeton : si la variable d'environnement MCP_TOKEN est définie, chaque appel doit porter
//   « Authorization: Bearer <MCP_TOKEN> », sinon 401. Comparaison en temps constant.
//   Le jeton n'est jamais écrit dans le dépôt ni dans les logs.
// - Origin : s'il est présent, il doit être localhost ou l'hôte du site (anti DNS rebinding), sinon 403.
// - Débit : 30 appels par minute et par IP au plus, sinon 429.

'use strict';
const crypto = require('node:crypto');

const LIMITE = 30;          // appels
const FENETRE_MS = 60_000;  // par minute
const MAX_IPS = 10_000;     // garde-fou mémoire : au-delà, on repart de zéro

// Lu une seule fois au démarrage. On garde seulement son empreinte : même longueur pour
// timingSafeEqual quel que soit le jeton reçu, et le jeton en clair ne traîne pas en mémoire.
const empreinte = (s) => crypto.createHash('sha256').update(s, 'utf8').digest();
const JETON = process.env.MCP_TOKEN ? empreinte(process.env.MCP_TOKEN) : null;

const LOCAUX = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

// ip -> { debut, n } en fenêtre fixe d'une minute ; ménage au plus une fois par minute.
const compteurs = new Map();
let prochainMenage = 0;

function jetonValide(req) {
  if (!JETON) return true; // pas de MCP_TOKEN : aucun jeton demandé (réglage par défaut, y compris en ligne)
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');
  return m !== null && crypto.timingSafeEqual(empreinte(m[1]), JETON);
}

function origineValide(req) {
  const origin = req.headers.origin;
  if (origin === undefined) return true; // clients hors navigateur (Claude, Inspector, curl)
  let url;
  try { url = new URL(origin); } catch { return false; }
  if (LOCAUX.has(url.hostname)) return true;
  return url.host === req.headers.host; // le site lui-même
}

function sousLaLimite(req, maintenant, poids = 1) {
  if (maintenant >= prochainMenage || compteurs.size > MAX_IPS) {
    for (const [ip, c] of compteurs) if (maintenant - c.debut >= FENETRE_MS) compteurs.delete(ip);
    if (compteurs.size > MAX_IPS) compteurs.clear();
    prochainMenage = maintenant + FENETRE_MS;
  }
  const ip = req.socket.remoteAddress || 'inconnue'; // pas X-Forwarded-For : falsifiable
  const c = compteurs.get(ip);
  if (!c || maintenant - c.debut >= FENETRE_MS) { compteurs.set(ip, { debut: maintenant, n: poids }); return poids > LIMITE ? 60 : 0; }
  c.n += poids;
  return c.n > LIMITE ? Math.ceil((c.debut + FENETRE_MS - maintenant) / 1000) : 0;
}

// Renvoie null si l'appel peut passer, sinon { code, entetes, corps } à envoyer tel quel.
function controler(req) {
  const attente = sousLaLimite(req, Date.now());
  if (attente) {
    return { code: 429, entetes: { 'Retry-After': String(attente) }, corps: { erreur: 'Trop d’appels. Réessayez dans une minute.' } };
  }
  if (!origineValide(req)) return { code: 403, entetes: {}, corps: { erreur: 'Origine non autorisée.' } };
  if (!jetonValide(req)) {
    return { code: 401, entetes: { 'WWW-Authenticate': 'Bearer' }, corps: { erreur: 'Jeton manquant ou invalide.' } };
  }
  return null;
}

module.exports = { controler, compter: (req, n) => sousLaLimite(req, Date.now(), n), jetonActif: JETON !== null };
