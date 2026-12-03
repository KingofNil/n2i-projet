// Version terminal de l'appli, pour le défi « curl-moi ça ».
// propriétaire : Arthur P., rôle R5 (tâche R5-07)
//
// Règles du défi : curl -sL --max-time 10 https://site -> text/plain; charset=utf-8,
// 80 colonnes max, même contenu et mêmes données que l'appli, en moins de 10 s.
//
// VERSION MINIMALE posée par les fondations (R0-01) : un résumé lu dans les mocks.
// R5 l'enrichit (toutes les rubriques, cadres, routes /meteo, /parcours…).

'use strict';
const { lireMock } = require('../api');

const L = 80;
const ligne = (c = '─') => c.repeat(L);
const couper = (txt) => {
  const mots = String(txt).split(/\s+/); const out = []; let cur = '';
  for (const m of mots) { if ((cur + ' ' + m).trim().length > L) { out.push(cur); cur = m; } else cur = (cur + ' ' + m).trim(); }
  if (cur) out.push(cur); return out.join('\n');
};

module.exports = async function curl(req, res) {
  const meteo = lireMock('meteo');
  const alertes = lireMock('alertes');
  const profil = lireMock('profil');
  const t = [
    ligne('═'),
    "  L'ASSISTANT DE L'EXPLORATEUR · version terminal",
    ligne('═'),
    `  ${profil.prenom} ${profil.nom} · biome : ${profil.biome}`,
    `  Température : ${meteo.actuel.temperature_c} °C · ${meteo.actuel.resume}`,
    ligne(),
    '  ALERTES',
    ...alertes.alertes.map((a) => couper(`  [!] ${a.titre} : ${a.consigne}`)),
    ligne(),
    '  Version minimale (fondations). La version complète arrive (R5-07).',
    '',
  ].join('\n');
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : t);
};
