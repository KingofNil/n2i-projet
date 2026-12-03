// Version terminal de l'appli, pour le défi « curl-moi ça ».
// propriétaire : Arthur P., rôle R5 (tâche R5-06)
//
// Règles du défi : curl -sL --max-time 10 https://site -> text/plain; charset=utf-8,
// 80 colonnes max, même contenu et mêmes données que l'appli, en moins de 10 s.

'use strict';
const api = require('../api');
const { LARGEUR, couper, cadre } = require('./format');

const lire = (nom) => (api.lireEtat ? api.lireEtat(nom) : api.lireMock(nom));
const ligne = (c = '─') => c.repeat(LARGEUR);

module.exports = async function curl(req, res) {
  const meteo = lire('meteo');
  const alertes = lire('alertes');
  const profil = lire('profil');
  const t = [
    ligne('═'),
    "  L'ASSISTANT DE L'EXPLORATEUR · version terminal",
    ligne('═'),
    `  ${profil.prenom} ${profil.nom} · biome : ${profil.biome}`,
    `  Température : ${meteo.actuel.temperature_c} °C · ${meteo.actuel.resume}`,
    cadre('ALERTES', alertes.alertes.map((a) => `[!] ${a.titre} : ${a.consigne}`)),
    couper('  Version complète en cours (R5-06).'),
    '',
  ].join('\n');
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : t);
};
