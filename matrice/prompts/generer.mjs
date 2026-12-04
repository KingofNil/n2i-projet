// Génère les étapes et les prompts IA de chaque tâche dans matrice/tasks.json.
// Usage : node matrice/prompts/generer.mjs
// Source : matrice/prompts/etapes.mjs (v1) et etapes-v2.mjs (v2, données réelles). Les jetons {slug} et {prenom} sont remplacés par la matrice
// selon la personne qui a pris le rôle (premier arrivé, premier servi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const FICHIER = path.join(ici, '..', 'tasks.json');
const charger = async (nom) => (await import(pathToFileURL(path.join(ici, nom)).href + '?t=' + Date.now())).default;
const ETAPES = { ...(await charger('etapes.mjs')), ...(await charger('etapes-v2.mjs')) };
const DEPOT = 'https://github.com/KingofNil/n2i-projet';
const MATRICE = 'http://83.228.210.76:8420';
const d = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
const role = (code) => d.roles.find((r) => r.code === code);
const liste = (l) => l.map((x) => '- ' + x).join('\n');

const CONTEXTE = `Projet : « Assistant de l'explorateur », Nuit de l'Info 2026, équipe 120F (B1 EPSI Lille).
Une appli web MOBILE (420 px de large au maximum) pour un explorateur seul 121 jours dans le désert du Namib (+47 °C). Elle l'aide à rester concentré et en sécurité, même épuisé : check-lists, cockpit (météo, alertes, carte, parcours), contrôle de vigilance, suivi par un QG.
Technique : un seul serveur Node sans dépendance (node app/server.js → http://localhost:8080) qui sert le site (app/public/), l'API JSON (/api, contrat figé dans contracts/api.md, données de test dans data/mock/), une version texte pour curl et un serveur MCP (/mcp). Front en HTML, CSS et JS natifs, sans framework ni build.
Couleurs : la page porte data-biome sur <html> (desert, montagne, jungle, banquise, ocean, savane), posé par app/public/js/app.js. On n'écrit JAMAIS de couleur en dur : seulement var(--encre), var(--surface), var(--fond), var(--alerte).
V2 (vendredi, depuis 04:00) : l'appli passe aux données réelles, partout dans le monde. Lis la partie « v2 — données réelles » de contracts/api.md.
- La position est la même pour toute l'appli : await N2I.position() (mode démo « Me placer à… », sinon GPS, sinon dernière position, sinon Sossusvlei). Pour une route qui dépend du lieu : await N2I.apiIci('/api/meteo') ajoute lat et lon tout seul.
- Les services extérieurs (Open-Meteo, Valhalla, Nominatim, Overpass) ne sont appelés QUE par le serveur, par app/api/externe.js (cache, délai, une requête à la fois). Jamais depuis le navigateur. Si un service ne répond pas, la route se replie sur le mock et renvoie "source": "mock".
- Chaque route v2 vit dans son module : app/api/meteo.js et secours.js (R5), trajet.js, plan.js et biome.js (R6). app/api/index.js ne fait qu'aiguiller : personne ne le modifie.
- Barre du bas : Accueil · Trajet (/plan/) · Météo · Sac · Routine (/taches/). Un bouton SOS flottant est sur toutes les pages (appui de 2 s : /urgence/?sos=1). Tout cela est déjà posé par app/public/js/app.js.
- Nous sommes 5 (Timothé R1, Jules R2, Arthur C. R3, Arthur P. R5, Maixent R6). Chaque tâche a ses fichiers : personne n'attend personne.`;

const LECTURES = {
  ui: ['CONTRIBUTING.md', 'contracts/api.md', 'app/public/css/charte.css', 'app/public/js/app.js (N2I.api, N2I.apiIci, N2I.position, N2I.demo, N2I.esc, N2I.setBiome, N2I.profil : lis le commentaire du haut)', 'docs/design/charte-graphique-biomes.html (sections Composants, Ton, Accessibilité, L\'écran annoté)'],
  back: ['CONTRIBUTING.md', 'contracts/api.md', 'app/server.js'],
  doc: ['CONTRIBUTING.md'],
  outil: ['CONTRIBUTING.md'],
};
const CONTRAINTES = {
  ui: `- Mobile d'abord : 420 px de large au maximum, vérifié à 390 px (outils de développement, mode téléphone).
- Aucun framework, aucune bibliothèque, aucun build : HTML, CSS et JS natifs, le plus léger possible (défi « Prends tes ailes » : 300 Mo de mémoire au maximum).
- Composants de la charte uniquement : .entete, .chiffre, .carte, .alerte, .bouton, .bouton-2, .pastille, .liste, .champ, .case. Aplats et filets fins, jamais d'ombre ni de contour épais. Rayon 12 px.
- Accessibilité : texte de 16 px minimum, cibles tactiles de 48 px minimum (64 px pour l'action principale), labels visibles, focus visible.
- Jamais la couleur seule : chaque état a une icône ET un mot.
- Textes : vouvoiement, 10 mots maximum par phrase, d'abord ce qui se passe, puis quoi faire (« Il fait 47 °C. Restez à l'ombre. »).
- Tout texte venant des données passe par N2I.esc() avant innerHTML. Les appels API passent par N2I.api() ; l'erreur réseau affiche un message clair, l'écran ne plante jamais.
- V2 : le navigateur n'appelle AUCUN service extérieur (ni météo, ni carte, ni police en ligne) : seulement notre /api. Une route qui dépend du lieu se lit avec N2I.apiIci(). Un champ v2 absent (vieux cache, repli) ne doit rien casser.`,
  back: `- Node 18 ou plus, zéro dépendance (modules node: seulement), aucun build.
- Ne change JAMAIS le format des réponses décrit dans contracts/api.md : le front et le MCP codent contre lui.
- Valide toutes les entrées ; en cas d'erreur, réponds 400 avec { "erreur": "Phrase courte." } (vouvoiement, 10 mots max.).
- Sobre en mémoire et en CPU (défis « Prends tes ailes » et GreenSkill) : pas de relecture de fichier à chaque requête, pas de boucle inutile.
- Aucun secret dans le code ni dans les logs.
- V2 : tout appel à un service extérieur passe par ctx.externe.appel(url, { ttl_s }) (cache, délai, une requête à la fois) ; jamais de fetch direct, jamais de clé, jamais de donnée personnelle dans l'URL. Chaque appel est dans un try/catch : en cas d'échec, la route répond avec le mock et "source": "mock".
- V2 : tu ne modifies que TON module. app/api/index.js (aiguillage) et app/api/externe.js sont gelés. Ta fonction reçoit (paramètres, ctx) et renvoie [code HTTP, réponse].`,
  doc: `- Markdown simple, en français, vouvoiement, phrases courtes.
- N'invente rien : appuie-toi sur les fichiers du dépôt et sur ce que je te dis.`,
  outil: `- Zéro dépendance, aucun build. Fins de ligne LF pour les scripts shell.
- Messages en français, vouvoiement, phrases courtes : ce qui se passe, puis quoi faire.
- Aucun secret dans le code ni dans les logs.`,
};

function fin(sid, branche) {
  return `## Pour finir (obligatoire)
Vérifie que tu es sur la branche ${branche} (crée-la depuis main sinon : git checkout main && git pull --rebase && git checkout -b ${branche}). Committe UNIQUEMENT les fichiers autorisés avec le message "[${sid}] <résumé>", fais git pull --rebase origin main puis git push -u origin ${branche}. Ne merge pas.`;
}

// Fichiers communs gelés, sauf ceux que la tâche a justement le droit de modifier.
const GELES = ['app/server.js', 'app/public/css/charte.css', 'app/public/js/app.js', 'app/api/index.js', 'app/api/externe.js', 'contracts/', 'data/mock/'];
const geles = (t) => GELES.filter((g) => !t.files.some((f) => g === f || (f.endsWith('/') && g.startsWith(f)))).map((g) => 'ni ' + g).join(', ');

function promptEtape(t, spec, i, n, [titre, faire, critere]) {
  const r = role(t.owner);
  const sid = t.id + '.' + (i + 1);
  const qui = r ? `Je suis {prenom}, rôle ${r.code} · ${r.nom}.` : 'Je suis {prenom} et je prends cette tâche bonus.';
  const lire = [...LECTURES[spec.type], ...(spec.lire || [])];
  return `Tu es mon binôme de code pour la Nuit de l'Info. Lis ce prompt en entier avant d'agir.

## Contexte
${CONTEXTE}
${qui}
Tâche ${t.id} : ${t.title}.
Étape ${sid} (${i + 1} sur ${n}) : ${titre}.
À merger dans main avant ${heure(t.merge_by)}.

## À lire avant d'écrire (ne modifie aucun de ces fichiers)
${liste(lire)}
- les fichiers déjà présents dans les emplacements autorisés ci-dessous

## Fichiers autorisés (liste exacte)
${liste(t.files)}
Tu n'as le droit de créer ou de modifier AUCUN autre fichier : ${geles(t)}, ni le travail des autres rôles. Si un changement ailleurs te semble nécessaire, arrête-toi et explique-moi pourquoi au lieu de le faire.

## Ce qu'il faut produire
${liste(faire)}

## Contraintes
${CONTRAINTES[spec.type]}

## Vérifier que c'est fini
${critere}
Dis-moi précisément comment tu l'as vérifié (commande, URL, ce qu'on voit). Si tu ne peux pas vérifier toi-même, donne-moi les gestes à faire.

${fin(sid, t.branch)}`;
}

function promptMerge(t, sid) {
  const titre = `[${t.id}] ${t.title}`;
  return `Tu es mon binôme de code pour la Nuit de l'Info (équipe 120F, appli « Assistant de l'explorateur »). Lis ce prompt en entier avant d'agir.

## Objectif
Merger la tâche ${t.id} (${t.title}) dans main, avant ${heure(t.merge_by)}. Étape ${sid}.

## 1. Vérifier que la tâche est finie
Critère : ${t.done_when}
Vérifie-le (ou dis-moi comment le vérifier). Si ce n'est pas vrai, arrête-toi et dis-moi ce qui manque.

## 2. Mettre la branche à jour
git checkout ${t.branch} && git pull --rebase origin main && git push --force-with-lease
(Si le rebase signale un conflit, arrête-toi : voir l'étape 5.)

## 3. Vérifier les fichiers touchés
git diff --name-only origin/main...HEAD
Chaque fichier doit être dans cette liste :
${liste(t.files)}
Sinon, arrête-toi et dis-moi lesquels sont en trop. Ne les committe pas sur main.

## 4. Ouvrir et merger la Pull Request
gh pr create --base main --head ${t.branch} --title "${titre.replace(/"/g, '\\"')}" --body "Tâche ${t.id}. Critère : ${t.done_when.replace(/"/g, '\\"')}"
(Si une PR existe déjà pour cette branche, réutilise-la : gh pr view ${t.branch}.)
Si elle est mergeable : gh pr merge ${t.branch} --merge --delete-branch
Le titre de la PR DOIT commencer par [${t.id}] : c'est lui qui valide la tâche dans la matrice.

## 5. S'il y a un conflit
Ne force rien sur main. Explique-moi en 3 phrases quel fichier coince et pourquoi.
Si c'est un de mes fichiers : git merge origin/main sur ma branche, garde les deux versions utiles, committe "[${t.id}] résout le conflit avec main", pousse, puis reprends l'étape 4.
Si c'est le fichier d'un autre rôle : je ne le corrige pas, je préviens R1 (intégration).

## Sans gh
Si gh n'est pas installé ou pas connecté (gh auth status), donne-moi ce lien : ${DEPOT}/compare/main...${t.branch}?expand=1
Puis les clics : « Create pull request » (titre : ${titre}), « Merge pull request » avec « Create a merge commit », « Confirm merge ».

Ne pousse jamais directement sur main.`;
}

function prompt0(r) {
  const taches = d.taches.filter((t) => t.owner === r.code).sort((a, b) => a.order - b.order);
  return `Tu vas m'aider toute la nuit sur le projet de l'équipe 120F (Nuit de l'Info 2026, du jeudi 3 décembre 2026 au vendredi 4 à 08:01). Garde ces règles pour toute la session.

## Le projet
${CONTEXTE}
Sujet national (2018, Stéphane Lévin) : l'assistance numérique d'un explorateur en conditions extrêmes. Trois axes : check-list et planification ; cockpit portable (position, itinéraire, météo, alertes orage, serpent, coup de chaleur) ; télé-assistance (vérifier qu'il reste vigilant et actif, remonter au QG).
Défis de l'équipe : curl-moi ça (version terminal 80 colonnes), GreenSkill (skill IA anti-code gourmand), IA qu'à demander (serveur MCP), Making-of (journal automatique), Prends tes ailes (300 Mo de mémoire max.).

## Moi
Je suis {prenom}, rôle ${r.code} · ${r.nom}. ${r.resume}
Ma page de suivi : ${MATRICE}/p/{slug} (elle avance toute seule avec mes commits).
Mes tâches, dans l'ordre :
${taches.map((t) => `- ${t.id} · ${t.title} — branche ${t.branch} — avant ${heure(t.merge_by)}`).join('\n')}

## La règle d'or
Une tâche = une branche. L'ID entre crochets dans chaque commit. On ne touche qu'à ses fichiers. On merge avant l'heure indiquée.

## Conventions
- Branche : exactement celle indiquée, créée depuis main à jour.
- Commit : "[R3-02.1] résumé court en français" (le sous-ID de l'étape). Ces messages sont racontés par l'IA du making-of : clairs et sincères.
- Avant chaque push : git pull --rebase origin main. Jamais de push direct sur main : on passe par une Pull Request dont le titre commence par l'ID de la tâche.
- On ne modifie QUE les fichiers autorisés de la tâche. Fichiers communs gelés (app/server.js, app/public/css/charte.css, app/public/js/app.js, app/api/index.js, app/api/externe.js, contracts/, data/mock/) : on demande à Jules (R0).
- Le dossier making-of/ et .github/workflows/making-of*.yml ne se touchent pas.
- Aucun secret (clé, jeton, mot de passe) dans le code, les commits ou les logs.

## Comment travailler avec moi
- Réponds en français, simplement. Avant de modifier un fichier, dis lequel et pourquoi.
- Je vais te coller un prompt par étape. Fais exactement l'étape, rien de plus.
- Si tu bloques plus de 10 minutes, dis-le-moi avec ce qui manque.

Pour commencer : lis CONTRIBUTING.md et contracts/api.md, vérifie que node app/server.js démarre, puis réponds « Prêt » avec un résumé de mes tâches en 5 lignes.`;
}

let nEtapes = 0;
for (const t of d.taches) {
  const spec = ETAPES[t.id];
  if (!spec) { delete t.steps; continue; }
  const n = spec.etapes.length + 1;
  t.steps = spec.etapes.map((e, i) => ({ id: t.id + '.' + (i + 1), title: e[0], done_when: e[2], prompt: promptEtape(t, spec, i, n, e) }));
  const sid = t.id + '.' + n;
  t.steps.push({ id: sid, title: 'Ouvrir la Pull Request et merger dans main', merge: true, done_when: 'La PR « [' + t.id + '] … » est mergée : la tâche passe « Validée ».', prompt: promptMerge(t, sid) });
  nEtapes += n;
}
for (const r of d.roles) if (r.code !== 'R0') r.prompt0 = prompt0(r);

// Les prompts vont dans prompts.json (gros) ; tasks.json garde la structure (léger, éditable à la main).
const prompts = { genere_le: new Date().toISOString(), etapes: {}, demarrage: {} };
for (const t of d.taches) for (const st of t.steps || []) { prompts.etapes[st.id] = st.prompt; delete st.prompt; }
for (const r of d.roles) if (r.prompt0) { prompts.demarrage[r.code] = r.prompt0; delete r.prompt0; }
fs.writeFileSync(path.join(ici, 'prompts.json'), JSON.stringify(prompts, null, 1) + '\n');
fs.writeFileSync(FICHIER, JSON.stringify(d, null, 2) + '\n');
const manquantes = d.taches.filter((t) => t.code !== 'R0' && t.owner !== 'R0' && !t.steps).map((t) => t.id);
console.log(`${nEtapes} étapes générées pour ${d.taches.filter((t) => t.steps).length} tâches.` + (manquantes.length ? ' Sans étapes : ' + manquantes.join(', ') : ''));
