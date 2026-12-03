// Registre des outils du serveur MCP : { name, description, inputSchema, handler }.
// propriétaire : Maixent, rôle R6
//
// Les handlers passent par l'API du site (fetch sur 127.0.0.1) et jamais par les fichiers :
// le MCP utilise vraiment l'appli, avec les mêmes données que le front.

'use strict';

const API = 'http://127.0.0.1:' + (Number(process.env.PORT) || 8080) + '/api';
const DELAI_MS = 5000; // un appel d'API local ne doit jamais bloquer le client MCP

// Appelle l'API ; renvoie le JSON, ou lève { outil: 'phrase' } si l'API répond une erreur.
async function api(chemin, options = {}) {
  let rep;
  try {
    rep = await fetch(API + chemin, {
      method: options.method || 'GET',
      headers: options.corps ? { 'Content-Type': 'application/json' } : undefined,
      body: options.corps ? JSON.stringify(options.corps) : undefined,
      signal: AbortSignal.timeout(DELAI_MS),
    });
  } catch {
    throw { outil: "L'API de l'appli ne répond pas." };
  }
  const donnees = await rep.json().catch(() => null);
  if (!rep.ok) throw { outil: (donnees && donnees.erreur) || `L'API a répondu ${rep.status}.` };
  return donnees;
}

// Réponse d'outil MCP : du texte lisible, plus les données brutes pour les clients qui les lisent.
const texte = (phrase, donnees) => ({
  content: [{ type: 'text', text: phrase }],
  ...(donnees === undefined ? {} : { structuredContent: donnees }),
});

// Valide des arguments contre un inputSchema simple (objet à plat : type, enum,
// minimum, maximum, maxLength, required, additionalProperties). Renvoie une phrase ou null.
function valider(schema, args) {
  const props = schema.properties || {};
  for (const nom of schema.required || []) {
    if (args[nom] === undefined) return `Argument « ${nom} » manquant.`;
  }
  for (const [nom, valeur] of Object.entries(args)) {
    const p = props[nom];
    if (!p) {
      if (schema.additionalProperties === false) return `Argument « ${nom.slice(0, 32)} » inconnu.`;
      continue;
    }
    const type = p.type === 'integer' ? (Number.isInteger(valeur) ? 'integer' : typeof valeur) : typeof valeur;
    if (type !== p.type) return `Argument « ${nom} » : ${p.type} attendu.`;
    if (p.enum && !p.enum.includes(valeur)) return `Argument « ${nom} » : valeur non autorisée.`;
    if (p.minimum !== undefined && valeur < p.minimum) return `Argument « ${nom} » trop petit.`;
    if (p.maximum !== undefined && valeur > p.maximum) return `Argument « ${nom} » trop grand.`;
    if (p.maxLength !== undefined && valeur.length > p.maxLength) return `Argument « ${nom} » trop long.`;
  }
  return null;
}

const SANS_ARGUMENT = { type: 'object', properties: {}, additionalProperties: false };

// Gravité des alertes, de la plus grave à la moins grave (contrat : info | attention | danger).
const GRAVITE = { danger: 0, attention: 1, info: 2 };
const ETATS = { ok: 'va bien', attention: 'demande de l’attention', alerte: 'est en alerte' };

// « 2026-12-03T20:30:00+01:00 » -> « 03/12 à 20:30 » (sans Date : l'heure locale de la mission est gardée).
const quand = (iso) => (typeof iso === 'string' && iso.length >= 16 ? `${iso.slice(8, 10)}/${iso.slice(5, 7)} à ${iso.slice(11, 16)}` : 'date inconnue');

const LISTE = [
  {
    name: 'ping_explorateur',
    description: "Vérifie que l'appli répond et dit qui est l'explorateur, sa mission et le jour en cours.",
    inputSchema: SANS_ARGUMENT,
    async handler() {
      const p = await api('/profil');
      const m = p.mission || {};
      // Pas d'e-mail ni de téléphone : l'IA n'en a pas besoin pour ce ping.
      const phrase = `${p.prenom} ${p.nom} est en mission « ${m.nom} », jour ${m.jour} sur ${m.duree_jours}, biome ${p.biome}.`;
      return texte(phrase, { prenom: p.prenom, nom: p.nom, biome: p.biome, mission: m });
    },
  },
  {
    name: 'etat_explorateur',
    description:
      "À utiliser pour savoir si l'explorateur va bien : « Comment va-t-il ? », « Bouge-t-il encore ? ». " +
      'Renvoie une phrase de synthèse en tête, puis le jour de mission, le suivi (immobile ou non, ' +
      'dernière position, dernier signe de vie) et le dernier test de vigilance comparé au seuil.',
    inputSchema: SANS_ARGUMENT,
    async handler() {
      const [p, s, t] = await Promise.all([api('/profil'), api('/suivi/statut'), api('/tests')]);
      const m = p.mission || {};
      const v = s.dernier_test_vigilance || {};
      const seuil = t.seuil_vigilance;
      const vigilant = typeof v.score === 'number' && typeof seuil === 'number' ? v.score >= seuil : null;
      const pos = s.derniere_position || {};

      const lignes = [
        `${p.prenom} ${ETATS[s.etat] || 'a un état inconnu'}, jour ${m.jour} sur ${m.duree_jours}.`,
        `Suivi : ${s.message || 'aucun message.'}`,
        s.immobile
          ? `Immobile depuis ${s.immobile_depuis_min} min (seuil : ${s.seuil_min} min).`
          : `En mouvement (alerte si immobile plus de ${s.seuil_min} min).`,
        `Dernière position : ${pos.lat}, ${pos.lon}, le ${quand(pos.date)}.`,
        `Dernier test de vigilance : ${v.score ?? '?'}/100 le ${quand(v.date)}` +
          (vigilant === null ? '.' : vigilant ? ` (seuil ${seuil} : vigilant).` : ` (seuil ${seuil} : sous le seuil).`),
      ];
      return texte(lignes.join('\n'), {
        explorateur: { prenom: p.prenom, nom: p.nom, biome: p.biome, mission: m },
        suivi: s,
        vigilance: { dernier_test: v, seuil, vigilant },
      });
    },
  },
  {
    name: 'meteo_et_alertes',
    description:
      "À utiliser pour « Quel temps fait-il ? », « Y a-t-il un danger ? ». Renvoie la météo actuelle " +
      "(température, ressenti, vent, UV), les prévisions sur 5 jours avec le risque d'orage, et les alertes " +
      'en cours (chaleur, orage, serpent…) triées de la plus grave à la moins grave, avec leur consigne.',
    inputSchema: SANS_ARGUMENT,
    async handler() {
      const [mt, al] = await Promise.all([api('/meteo'), api('/alertes')]);
      const a = mt.actuel || {};
      const jours = (mt.jours || []).slice(0, 5);
      const alertes = (al.alertes || []).slice().sort((x, y) => (GRAVITE[x.niveau] ?? 3) - (GRAVITE[y.niveau] ?? 3));

      const lignes = [
        `${mt.lieu} : ${a.temperature_c} °C (ressenti ${a.ressenti_c} °C), ${String(a.resume || '').toLowerCase()}.`,
        `Vent ${a.vent_kmh} km/h, humidité ${a.humidite_pct} %, UV ${a.uv}.`,
        '',
        'Prévisions :',
        ...jours.map((j) => `- ${j.date} : ${j.min_c} à ${j.max_c} °C, ${j.resume}, orage ${j.risque_orage_pct} %.`),
        '',
        alertes.length ? `Alertes (${alertes.length}), de la plus grave à la moins grave :` : 'Aucune alerte en cours.',
        ...alertes.map((x) => `- [${String(x.niveau).toUpperCase()}] ${x.titre} : ${x.message} Consigne : ${x.consigne}`),
      ];
      return texte(lignes.join('\n'), {
        lieu: mt.lieu, mis_a_jour: mt.mis_a_jour, actuel: a, jours, alertes,
      });
    },
  },
];

const OUTILS = new Map(LISTE.map((o) => [o.name, o]));

// Ce que tools/list renvoie : calculé une seule fois au chargement.
const DESCRIPTIONS = LISTE.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));

module.exports = { OUTILS, DESCRIPTIONS, valider };
