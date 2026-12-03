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
    if (p.exclusiveMinimum !== undefined && valeur <= p.exclusiveMinimum) return `Argument « ${nom} » trop petit.`;
    if (p.maximum !== undefined && valeur > p.maximum) return `Argument « ${nom} » trop grand.`;
    if (p.maxLength !== undefined && valeur.length > p.maxLength) return `Argument « ${nom} » trop long.`;
  }
  return null;
}

const SANS_ARGUMENT = { type: 'object', properties: {}, additionalProperties: false };

// Gravité des alertes, de la plus grave à la moins grave (contrat : info | attention | danger).
const GRAVITE = { danger: 0, attention: 1, info: 2 };
const ETATS = { ok: 'va bien', attention: 'demande de l’attention', alerte: 'est en alerte' };

// Situations d'urgence : l'enum vient de /api/urgences, lue une seule fois puis gardée en mémoire.
// Valeur de départ = celle du contrat, utilisée si l'API ne répond pas (on retentera au prochain appel).
const SCHEMA_URGENCE = {
  type: 'object',
  properties: {
    lat: { type: 'number', minimum: -90, maximum: 90, description: 'Latitude en degrés décimaux (ex. -24.7).' },
    lon: { type: 'number', minimum: -180, maximum: 180, description: 'Longitude en degrés décimaux (ex. 15.3).' },
    situation: { type: 'string', enum: ['chaleur', 'blessure', 'serpent', 'scorpion', 'perdu'], description: "Nature de l'urgence." },
  },
  required: ['lat', 'lon', 'situation'],
  additionalProperties: false,
};
let urgences = null; // promesse partagée : un seul appel à /api/urgences même si plusieurs requêtes arrivent
function chargerUrgences() {
  if (!urgences) {
    urgences = api('/urgences').then((u) => {
      if (Array.isArray(u.situations) && u.situations.length && u.situations.every((s) => typeof s === 'string')) {
        SCHEMA_URGENCE.properties.situation.enum = u.situations;
      }
      return u;
    }).catch(() => { urgences = null; return null; });
  }
  return urgences;
}

// Nombre lisible : 34, 0.5, 12.25 (jamais 33.999999).
const nombre = (n) => String(Math.round(n * 100) / 100);
// « d'eau », « de rations lyophilisées »
const de = (nom) => {
  const n = String(nom || '').toLowerCase();
  return (/^[aeiouyhàâéèêîôû]/.test(n) ? "d'" : 'de ') + n;
};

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
  {
    name: 'etapes_du_parcours',
    description:
      "À utiliser pour « Quelles sont les prochaines étapes ? », « Où sont les passages dangereux ? ». " +
      'Renvoie le départ, l’arrivée et les étapes dans l’ordre (jour, nom, raison, consigne, position). ' +
      'Filtre optionnel « type » : importante ou dangereuse.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['importante', 'dangereuse'], description: 'Ne garder que ce type d’étape.' },
      },
      additionalProperties: false,
    },
    async handler({ type }) {
      const p = await api('/parcours');
      const etapes = (p.etapes || []).filter((e) => !type || e.type === type);
      const titre = type ? `${etapes.length} étape(s) ${type}(s)` : `${etapes.length} étape(s)`;
      const lignes = [
        `${p.depart?.nom} → ${p.arrivee?.nom} : ${titre}.`,
        ...etapes.map((e) => `- Jour ${e.jour}, ${e.nom}${e.type === 'dangereuse' ? ' (DANGER)' : ''} : ${e.raison} Consigne : ${e.consigne}`),
      ];
      return texte(lignes.join('\n'), { id: p.id, depart: p.depart, arrivee: p.arrivee, filtre: type || null, etapes });
    },
  },
  {
    name: 'centre_urgence_proche',
    description:
      "À utiliser en cas d'urgence pour savoir qui appeler : « Il a été mordu par un serpent, où aller ? ». " +
      'Prend la position (lat, lon) et la situation, renvoie le centre adapté le plus proche, ' +
      'son téléphone, la distance en km et la raison du choix, plus le numéro universel.',
    inputSchema: SCHEMA_URGENCE,
    async handler({ lat, lon, situation }) {
      const u = await chargerUrgences();
      const q = new URLSearchParams({ lat: String(lat), lon: String(lon), situation });
      const r = await api('/urgences/proche?' + q);
      const c = r.centre || {};
      const universel = (u && u.numero_universel) || '112';
      const lignes = [
        `${c.nom} (${c.type}), à ${r.distance_km} km : appelez le ${c.telephone}.`,
        r.raison || '',
        `Si personne ne répond : ${universel}.`,
      ].filter(Boolean);
      return texte(lignes.join('\n'), { ...r, numero_universel: universel });
    },
  },

  // ---- Outils d'action : ils ne font RIEN sans confirmer: true (aperçu d'abord). ----
  {
    name: 'declarer_perte',
    description:
      'À utiliser quand l’explorateur a perdu une partie d’un stock (« J’ai renversé 4 L d’eau »). ' +
      'ACTION EN DEUX TEMPS : appelez d’abord sans « confirmer » pour obtenir un aperçu (rien n’est modifié), ' +
      'montrez-le, puis rappelez avec confirmer: true seulement après accord. ' +
      'article_id parmi ceux du stock (eau, rations…), quantité positive et au plus égale au stock.',
    inputSchema: {
      type: 'object',
      properties: {
        article_id: { type: 'string', maxLength: 60, description: 'Identifiant de l’article (ex. « eau »).' },
        quantite: { type: 'number', exclusiveMinimum: 0, description: 'Quantité perdue, dans l’unité de l’article.' },
        raison: { type: 'string', maxLength: 140, description: 'Cause de la perte, 140 caractères max.' },
        confirmer: { type: 'boolean', description: 'true pour enregistrer vraiment. Absent ou false : aperçu seulement.' },
      },
      required: ['article_id', 'quantite', 'raison'],
      additionalProperties: false,
    },
    async handler({ article_id, quantite, raison, confirmer }) {
      // Toujours relire le stock : la validation se fait contre l'état réel, même au moment de confirmer.
      const stocks = await api('/stocks');
      const articles = stocks.articles || [];
      const art = articles.find((a) => a.id === article_id);
      if (!art) throw { outil: `Article inconnu. Choix possibles : ${articles.map((a) => a.id).join(', ')}.` };
      if (!raison.trim()) throw { outil: 'Indiquez la raison de la perte.' };
      if (quantite > art.quantite) {
        throw { outil: `Impossible : il ne reste que ${nombre(art.quantite)} ${art.unite} ${de(art.nom)}.` };
      }
      const apres = art.quantite - quantite;
      const resume = `${nombre(quantite)} ${art.unite} ${de(art.nom)} (${nombre(art.quantite)} → ${nombre(apres)} ${art.unite})`;

      if (confirmer !== true) {
        return texte(`Je vais retirer ${resume}, raison : « ${raison} ». Rappelez-moi avec confirmer: true.`, {
          apercu: true, article_id, quantite, raison, avant: art.quantite, apres,
        });
      }
      const r = await api('/stocks/pertes', { method: 'POST', corps: { article_id, quantite, raison } });
      const a = r.article || {};
      return texte(`Perte enregistrée : ${resume}. Il reste ${nombre(a.quantite)} ${a.unite}.`, { apercu: false, ...r });
    },
  },
  {
    name: 'alerter_le_qg',
    description:
      'ACTION RÉELLE : envoie une alerte au centre (QG) de l’expédition, qui la reçoit et peut appeler l’explorateur ' +
      'ou les secours. À utiliser si l’explorateur demande de prévenir le QG, ne répond plus, ou est en danger. ' +
      'Types : sos (danger immédiat), vigilance (fatigue, tests ratés), manuelle (autre). ' +
      'EN DEUX TEMPS : appelez d’abord sans « confirmer » pour un aperçu (rien n’est envoyé), ' +
      'puis avec confirmer: true seulement après accord explicite.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['vigilance', 'manuelle', 'sos'], description: 'sos, vigilance ou manuelle.' },
        message: { type: 'string', maxLength: 280, description: 'Ce que le QG doit savoir, 280 caractères max.' },
        confirmer: { type: 'boolean', description: 'true pour envoyer vraiment. Absent ou false : aperçu seulement.' },
      },
      required: ['type', 'message'],
      additionalProperties: false,
    },
    async handler({ type, message, confirmer }) {
      const msg = message.trim();
      if (!msg) throw { outil: 'Écrivez le message pour le QG.' };
      const u = await chargerUrgences(); // déjà en mémoire : pas d'appel en plus
      const qg = (u && u.qg && u.qg.nom) || 'le QG';

      if (confirmer !== true) {
        return texte(
          `Je vais envoyer une alerte ${type.toUpperCase()} à ${qg} : « ${msg} ». ` +
            "C'est une vraie alerte, le centre sera prévenu. Rappelez-moi avec confirmer: true.",
          { apercu: true, type, message: msg },
        );
      }
      const r = await api('/centre/alerte', { method: 'POST', corps: { type, message: msg } });
      const n = r.notification || {};
      return texte(`Alerte ${String(n.type).toUpperCase()} envoyée à ${qg} (${n.id}, statut : ${n.statut}).`, { apercu: false, ...r });
    },
  },
];

const OUTILS = new Map(LISTE.map((o) => [o.name, o]));

// Ce que tools/list renvoie : calculé une seule fois au chargement.
const DESCRIPTIONS = LISTE.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));

// À attendre avant tools/list et tools/call : charge une fois les enums venant de l'API.
const pret = () => chargerUrgences();

module.exports = { OUTILS, DESCRIPTIONS, valider, pret };
