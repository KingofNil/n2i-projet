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
];

const OUTILS = new Map(LISTE.map((o) => [o.name, o]));

// Ce que tools/list renvoie : calculé une seule fois au chargement.
const DESCRIPTIONS = LISTE.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));

module.exports = { OUTILS, DESCRIPTIONS, valider };
