// Plan de marche (v2) : durée, découpage en jours, eau, nourriture, dangers, liste de sac.
// propriétaire : Maixent, rôle R6 (tâche R6-09) — seul R6 modifie ce fichier.
//
// BOUCHON posé par R0 : il renvoie le plan de data/mock/plan.json avec le départ, l'arrivée et les réglages reçus.
// À remplacer par le vrai calcul (formules et format : contracts/api.md, « v2 »). ctx : voir app/api/meteo.js.

'use strict';

const TYPES = ['aller_simple', 'boucle', 'aller_retour'];
const RYTHMES = ['tranquille', 'normal', 'soutenu'];
const estNombre = (v) => typeof v === 'number' && Number.isFinite(v);
const estPoint = (p) => p !== null && typeof p === 'object' && estNombre(p.lat) && p.lat >= -90 && p.lat <= 90 && estNombre(p.lon) && p.lon >= -180 && p.lon <= 180;

// Renvoie une phrase d'erreur, ou null si la demande est bonne.
function erreurDemande(c) {
  if (!estPoint(c.depart)) return 'Le point de départ est invalide.';
  if (!estPoint(c.arrivee)) return "Le point d'arrivée est invalide.";
  if (c.type !== undefined && !TYPES.includes(c.type)) return 'Le type de trajet est inconnu.';
  if (c.passages !== undefined && (!Array.isArray(c.passages) || c.passages.length > 5 || !c.passages.every(estPoint))) return 'Les passages sont invalides (5 au plus).';
  if (c.date_depart !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(c.date_depart))) return 'La date de départ est invalide.';
  if (c.heures_par_jour !== undefined && (!estNombre(c.heures_par_jour) || c.heures_par_jour < 1 || c.heures_par_jour > 12)) return 'Les heures par jour vont de 1 à 12.';
  if (c.rythme !== undefined && !RYTHMES.includes(c.rythme)) return 'Le rythme est inconnu.';
  if (c.poids_kg !== undefined && (!estNombre(c.poids_kg) || c.poids_kg < 30 || c.poids_kg > 250)) return 'Le poids doit être entre 30 et 250 kg.';
  return null;
}

// POST /api/plan  ->  [201, plan]  ou  [400, { erreur }]
exports.creer = async function creer(corps, ctx) {
  const err = erreurDemande(corps);
  if (err) return [400, { erreur: err }];
  const nom = (p, defaut) => (typeof p.nom === 'string' && p.nom.trim() ? p.nom.trim().slice(0, 80) : defaut);
  const plan = {
    ...structuredClone(ctx.lireEtat('plan')),
    cree_le: new Date().toISOString(),
    depart: { nom: nom(corps.depart, 'Départ'), lat: corps.depart.lat, lon: corps.depart.lon },
    arrivee: { nom: nom(corps.arrivee, 'Arrivée'), lat: corps.arrivee.lat, lon: corps.arrivee.lon },
    type: corps.type || 'aller_simple',
    source: 'mock',
  };
  if (corps.date_depart) plan.date_depart = corps.date_depart;
  if (corps.heures_par_jour) plan.heures_par_jour = corps.heures_par_jour;
  if (corps.rythme) plan.rythme = corps.rythme;
  ctx.remplacer('plan', plan);
  await ctx.sauver('plan');
  return [201, plan];
};

exports.erreurDemande = erreurDemande;
