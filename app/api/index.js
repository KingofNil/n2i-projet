// API JSON de l'appli. Contrat figé : contracts/api.md
// propriétaire : Arthur P., rôle R5 (tâches R5-01 à R5-04)
//
// VERSION FACTICE posée par les fondations (R0-02) :
//  - chaque GET renvoie le fichier data/mock/<ressource>.json ;
//  - chaque POST valide grossièrement puis renvoie une réponse au bon format, sans rien garder.
// R5 remplace ce comportement par du vrai SANS CHANGER LE FORMAT des réponses.

'use strict';
const fs = require('node:fs');
const path = require('node:path');

const MOCK = path.join(__dirname, '..', '..', 'data', 'mock');
const cache = new Map();

function lireMock(nom) {
  if (!cache.has(nom)) cache.set(nom, JSON.parse(fs.readFileSync(path.join(MOCK, nom + '.json'), 'utf8')));
  return structuredClone(cache.get(nom));
}

function json(res, code, data) {
  const corps = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(corps),
    'Cache-Control': 'no-store',
  });
  res.end(corps);
}

function lireCorps(req, max = 64 * 1024) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on('data', (m) => { taille += m.length; if (taille > max) { ko(new Error('trop gros')); req.destroy(); } else morceaux.push(m); });
    req.on('end', () => {
      if (!morceaux.length) return ok({});
      try { ok(JSON.parse(Buffer.concat(morceaux).toString('utf8'))); } catch { ko(new Error('JSON invalide')); }
    });
    req.on('error', ko);
  });
}

// Ressources servies telles quelles en GET (nom d'URL -> fichier mock).
const LECTURE = {
  profil: 'profil', biomes: 'biomes', parcours: 'parcours', meteo: 'meteo', alertes: 'alertes',
  stocks: 'stocks', rations: 'rations', positions: 'positions', tests: 'tests', urgences: 'urgences',
  taches: 'taches', sac: 'sac', 'centre/notifications': 'notifications', 'suivi/statut': 'suivi',
};

module.exports = async function api(req, res, url) {
  const route = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');

  if (req.method === 'GET') {
    if (route === 'urgences/proche') {
      // Factice : renvoie le premier centre. R5-04 calcule le vrai plus proche.
      const u = lireMock('urgences');
      return json(res, 200, { centre: u.centres[0], distance_km: 42.0, raison: 'Centre de démonstration (données factices).' });
    }
    if (LECTURE[route]) return json(res, 200, lireMock(LECTURE[route]));
    return json(res, 404, { erreur: 'Ressource inconnue. Voir contracts/api.md.' });
  }

  if (req.method === 'POST') {
    let corps;
    try { corps = await lireCorps(req); } catch (e) { return json(res, 400, { erreur: e.message }); }
    const maintenant = new Date().toISOString();
    switch (route) {
      case 'profil': {
        const { mot_de_passe, ...profil } = corps; // le mot de passe n'est jamais renvoyé
        return json(res, 201, { ...lireMock('profil'), ...profil });
      }
      case 'parcours':
        return json(res, 201, { ...lireMock('parcours'), ...(corps.description ? { description: corps.description } : {}) });
      case 'positions':
        return json(res, 201, { ok: true, recu: { lat: corps.lat, lon: corps.lon, date: corps.date || maintenant } });
      case 'tests':
        return json(res, 201, { ok: true, resultat: { id: 'res-' + Date.now(), date: maintenant, ...corps } });
      case 'stocks/pertes': {
        const stocks = lireMock('stocks');
        const art = stocks.articles.find((a) => a.id === corps.article_id);
        if (!art) return json(res, 404, { erreur: 'Article inconnu.' });
        art.quantite = Math.max(0, art.quantite - (Number(corps.quantite) || 0));
        return json(res, 201, { ok: true, article: art });
      }
      case 'taches':
        return json(res, 200, { ok: true, id: corps.id, faite: !!corps.faite });
      case 'centre/alerte':
        return json(res, 201, { ok: true, notification: { id: 'notif-' + Date.now(), date: maintenant, type: corps.type || 'manuelle', message: corps.message || 'Alerte envoyée au centre.', statut: 'envoyee' } });
      default:
        return json(res, 404, { erreur: 'Action inconnue. Voir contracts/api.md.' });
    }
  }

  return json(res, 405, { erreur: 'Méthode non autorisée.' });
};

module.exports.lireMock = lireMock;
