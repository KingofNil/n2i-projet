// Météo et alertes au point demandé (v2).
// propriétaire : Arthur P., rôle R5 (tâche R5-08) — seul R5 modifie ce fichier.
//
// BOUCHON posé par R0 : il renvoie le mock, pour que les écrans avancent tout de suite.
// À remplacer par les vraies données Open-Meteo (format : contracts/api.md, partie « v2 »).
// Chaque fonction reçoit ({ lat, lon }, ctx) et renvoie [code HTTP, réponse].
// ctx = { lireEtat(nom), remplacer(nom, valeur), sauver(nom), haversine(lat1, lon1, lat2, lon2), externe: { appel, pays } }

'use strict';

exports.meteo = async function meteo({ lat, lon }, ctx) {
  return [200, { ...ctx.lireEtat('meteo'), source: 'mock' }];
};

exports.alertes = async function alertes({ lat, lon }, ctx) {
  return [200, { ...ctx.lireEtat('alertes'), source: 'mock' }];
};
