#!/usr/bin/env node
/**
 * Making-of : génère une "news" du projet à partir des derniers changements Git,
 * rédigée par l'API OpenAI, puis met à jour news.json, news/*.md, index.html et README.md.
 *
 * Usage :
 *   node making-of/scripts/generate-news.mjs            # génère une news (OPENAI_API_KEY requis)
 *   node making-of/scripts/generate-news.mjs --dry-run  # affiche le contexte envoyé à l'IA, n'écrit rien
 *   node making-of/scripts/generate-news.mjs --render   # régénère seulement index.html + README.md
 *
 * Variables d'environnement :
 *   OPENAI_API_KEY  clé API OpenAI (fournie par le secret GitHub API_OPENAI_KEY)
 *   OPENAI_MODEL    modèle (fourni par le secret GitHub API_OPENAI_MODEL, défaut : gpt-4o-mini)
 *   RANGE           plage git explicite, ex. "abc123..def456" (sinon déduite de l'événement GitHub)
 *   GITHUB_TOKEN    (optionnel) pour lire les workflows en échec
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAKING_OF = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NEWS_DIR = path.join(MAKING_OF, 'news');
const NEWS_JSON = path.join(MAKING_OF, 'news.json');
const INDEX_HTML = path.join(MAKING_OF, 'index.html');
const README = path.join(MAKING_OF, 'README.md');
const REELS_JSON = path.join(MAKING_OF, 'reels.json');

const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const ZERO_SHA = /^0+$/;
const MAX_DIFF_CHARS = 14000;
const PATHSPEC = ['--', '.', ':(exclude)making-of', ':(exclude)**/package-lock.json', ':(exclude)**/*.lock'];

export const TYPES = {
  avancee: 'Avancée',
  echec: 'Échec',
  correctif: 'Correctif',
  design: 'Design',
  documentation: 'Documentation',
  infra: 'Infra',
  pivot: 'Pivot',
};

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const RENDER_ONLY = args.has('--render');

/* ----------------------------------------------------------------------------- utils */

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const gitOk = (...a) => { try { git(...a); return true; } catch { return false; } };
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'news';
const fail = (msg) => { console.error(`::error::${msg}`); process.exit(1); };

export function loadNews() {
  try { return JSON.parse(fs.readFileSync(NEWS_JSON, 'utf8')); } catch { return []; }
}

function repoInfo() {
  if (process.env.GITHUB_REPOSITORY) {
    return { slug: process.env.GITHUB_REPOSITORY, url: `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${process.env.GITHUB_REPOSITORY}` };
  }
  try {
    const remote = git('remote', 'get-url', 'origin');
    const m = remote.match(/github\.com[:/](.+?)(\.git)?$/);
    if (m) return { slug: m[1], url: `https://github.com/${m[1]}` };
  } catch { /* pas de remote */ }
  return { slug: '', url: '' };
}

/* --------------------------------------------------------------------- contexte git */

function resolveRange() {
  if (process.env.RANGE) {
    const [base, head = 'HEAD'] = process.env.RANGE.split('..');
    return { base, head };
  }
  let event = {};
  if (process.env.GITHUB_EVENT_PATH && fs.existsSync(process.env.GITHUB_EVENT_PATH)) {
    event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  }
  const head = event.after && !ZERO_SHA.test(event.after) ? event.after : git('rev-parse', 'HEAD');
  if (event.before && !ZERO_SHA.test(event.before) && gitOk('cat-file', '-e', `${event.before}^{commit}`)) {
    return { base: event.before, head };
  }
  // Nouvelle branche / premier push / lancement manuel : on remonte de N commits.
  const n = Math.max(1, event.commits?.length || 1);
  return gitOk('rev-parse', '--verify', `${head}~${n}`) ? { base: `${head}~${n}`, head } : { base: EMPTY_TREE, head };
}

function collectCommits({ base, head }) {
  const range = base === EMPTY_TREE ? [head] : [`${base}..${head}`];
  const raw = git('log', '--no-merges', '--format=%H%x1f%an%x1f%aI%x1f%s%x1f%b%x1e', ...range, ...PATHSPEC);
  return raw.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => {
    const [sha, author, date, subject, body] = r.split('\x1f');
    return { sha, short: sha.slice(0, 7), author, date, subject, body: (body || '').trim() };
  });
}

function collectDiff({ base, head }) {
  const shortstat = git('diff', '--shortstat', base, head, ...PATHSPEC);
  const stat = git('diff', '--stat=120', base, head, ...PATHSPEC);
  let diff = git('diff', '--unified=2', '--no-color', base, head, ...PATHSPEC);
  const truncated = diff.length > MAX_DIFF_CHARS;
  if (truncated) diff = diff.slice(0, MAX_DIFF_CHARS) + '\n[… diff tronqué …]';
  const num = (re) => Number(shortstat.match(re)?.[1] || 0);
  return {
    stat, diff, truncated,
    stats: { files: num(/(\d+) files? changed/), insertions: num(/(\d+) insertions?/), deletions: num(/(\d+) deletions?/) },
  };
}

async function collectFailedRuns(repo, since) {
  const token = process.env.GITHUB_TOKEN;
  if (!token || !repo.slug) return [];
  try {
    const res = await fetch(`https://api.github.com/repos/${repo.slug}/actions/runs?status=failure&per_page=10`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return [];
    const { workflow_runs = [] } = await res.json();
    return workflow_runs
      .filter((r) => !since || new Date(r.created_at) > new Date(since))
      .map((r) => ({ name: r.name, branch: r.head_branch, commit: r.head_sha?.slice(0, 7), title: r.display_title, url: r.html_url, date: r.created_at }));
  } catch { return []; }
}

/* ------------------------------------------------------------------------------- IA */

const SYSTEM_PROMPT = `Tu es le reporter du "making-of" d'un projet d'équipe (Nuit de l'Info).
Tu écris en français des news courtes, vivantes et honnêtes sur l'avancement du projet, à partir des commits et du diff.
Règles :
- Raconte ce qui a changé et pourquoi c'est important, pour un lecteur non technique comme pour l'équipe.
- Sois factuel : n'invente aucune fonctionnalité absente du diff. Si c'est flou, dis-le simplement.
- Assume les échecs : commits de revert, correctifs en urgence, workflows en échec, fonctionnalités retirées → raconte-les sans les cacher, avec bienveillance.
- Ton : carnet de bord, calme et net, une pointe d'humour possible, pas de superlatifs marketing, pas d'emoji.
- Continuité : tiens compte des news précédentes pour éviter les répétitions et faire le lien ("après l'échec d'hier…").
Réponds UNIQUEMENT avec un objet JSON :
{
  "type": "avancee" | "echec" | "correctif" | "design" | "documentation" | "infra" | "pivot",
  "title": "titre accrocheur, 70 caractères max",
  "summary": "une phrase de chapô, 200 caractères max",
  "body": ["paragraphe 1", "paragraphe 2 (optionnel)", "paragraphe 3 (optionnel)"],
  "highlights": ["point clé court", "..."],
  "next": "ce qui semble être la prochaine étape, ou chaîne vide"
}`;

function buildUserPrompt(ctx) {
  const commits = ctx.commits.map((c) => `- ${c.short} (${c.author}, ${c.date}) ${c.subject}${c.body ? `\n    ${c.body.replace(/\n/g, '\n    ')}` : ''}`).join('\n');
  const previous = ctx.previous.map((n) => `- [${n.date.slice(0, 10)}] (${n.type}) ${n.title} — ${n.summary}`).join('\n') || '(aucune, c\'est la première news)';
  const failed = ctx.failedRuns.map((r) => `- ${r.name} sur ${r.branch} (${r.commit}) : ${r.title}`).join('\n') || '(aucun)';
  return `Branche : ${ctx.branch}
Statistiques : ${ctx.stats.files} fichier(s), +${ctx.stats.insertions} / -${ctx.stats.deletions}

## Commits
${commits}

## Workflows GitHub en échec depuis la dernière news
${failed}

## News précédentes (les plus récentes d'abord)
${previous}

## Fichiers modifiés
${ctx.stat}

## Diff${ctx.truncated ? ' (tronqué)' : ''}
${ctx.diff}`;
}

async function askOpenAI(userPrompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) fail('Clé OpenAI manquante : ajoutez le secret API_OPENAI_KEY dans Settings > Secrets and variables > Actions.');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) fail(`OpenAI a répondu ${res.status} : ${(await res.text()).slice(0, 500)}`);
  const data = await res.json();
  let out;
  try { out = JSON.parse(data.choices[0].message.content); } catch { fail('Réponse OpenAI illisible (JSON invalide).'); }
  return {
    type: TYPES[out.type] ? out.type : 'avancee',
    title: String(out.title || 'Du nouveau dans le projet').slice(0, 120),
    summary: String(out.summary || '').slice(0, 300),
    body: (Array.isArray(out.body) ? out.body : [out.body]).filter(Boolean).map(String).slice(0, 5),
    highlights: (Array.isArray(out.highlights) ? out.highlights : []).filter(Boolean).map(String).slice(0, 6),
    next: String(out.next || ''),
    model,
  };
}

/* ---------------------------------------------------------------------------- rendu */

function newsToMarkdown(n) {
  const lines = [
    '---',
    `title: ${JSON.stringify(n.title)}`,
    `date: ${n.date}`,
    `type: ${n.type}`,
    `branch: ${n.branch}`,
    `commits: [${n.commits.map((c) => c.short).join(', ')}]`,
    '---',
    '',
    `# ${n.title}`,
    '',
    `> **${TYPES[n.type]}** · ${new Date(n.date).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} · branche \`${n.branch}\``,
    '',
    `*${n.summary}*`,
    '',
    ...n.body.flatMap((p) => [p, '']),
  ];
  if (n.highlights.length) lines.push('## En bref', '', ...n.highlights.map((h) => `- ${h}`), '');
  if (n.next) lines.push('## Et ensuite ?', '', n.next, '');
  if (n.failedRuns?.length) lines.push('## Workflows en échec', '', ...n.failedRuns.map((r) => `- [${r.name}](${r.url}) sur \`${r.branch}\``), '');
  lines.push('## Commits', '', ...n.commits.map((c) => `- ${c.url ? `[\`${c.short}\`](${c.url})` : `\`${c.short}\``} ${c.subject} — ${c.author}`), '');
  lines.push(`<sub>+${n.stats.insertions} / -${n.stats.deletions} sur ${n.stats.files} fichier(s) · rédigé par ${n.model}</sub>`, '');
  return lines.join('\n');
}

function renderReels(reels) {
  if (!reels.length) return '';
  const fmt = (d) => new Date(d).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
  const cards = reels.map((r) => `
  <article class="reel" id="${esc(r.id)}">
    <video src="reels/${esc(r.id)}/reel.mp4" poster="reels/${esc(r.id)}/cover.png" controls preload="none" playsinline></video>
    <div class="rinfo">
      <p class="meta"><span class="tag">Épisode ${r.episode}</span><time datetime="${r.date}">${fmt(r.date)}</time><span>${r.duration ? `${Math.round(r.duration)} s` : ''}</span></p>
      <h3>${esc(r.title)}</h3>
      <label>Légende TikTok / Insta<textarea readonly rows="6">${esc(r.caption)}</textarea></label>
      <p class="ract"><button type="button" class="copy">Copier la légende</button> <a href="reels/${esc(r.id)}/reel.mp4" download>Télécharger la vidéo</a> <a href="reels/${esc(r.id)}/cover.png" download>Couverture</a></p>
    </div>
  </article>`).join('');
  return `<section class="reels" aria-labelledby="reels-h"><div class="in">
  <h2 id="reels-h">Réels à publier</h2>
  <p>Un réel est monté automatiquement chaque heure à partir des dernières news. Téléchargez, copiez la légende, publiez sur TikTok et Instagram.</p>${cards}
</div></section>`;
}

function renderIndex(news, reels = []) {
  const fmt = (d) => new Date(d).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
  const counts = Object.keys(TYPES).map((t) => [t, news.filter((n) => n.type === t).length]).filter(([, c]) => c);
  const filters = counts.map(([t, c]) => `<button type="button" data-filter="${t}" aria-pressed="false">${TYPES[t]} <span>${c}</span></button>`).join('');
  const items = news.map((n) => `
<article class="news t-${n.type}" data-type="${n.type}" id="${esc(n.id)}">
  <div class="meta"><span class="tag">${TYPES[n.type]}</span><time datetime="${n.date}">${fmt(n.date)}</time><span>branche <code>${esc(n.branch)}</code></span></div>
  <h2><a href="#${esc(n.id)}">${esc(n.title)}</a></h2>
  <p class="chapo">${esc(n.summary)}</p>
  ${n.body.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}
  ${n.highlights.length ? `<ul class="hl">${n.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
  ${n.next ? `<p class="next"><strong>Et ensuite ?</strong> ${esc(n.next)}</p>` : ''}
  ${n.failedRuns?.length ? `<p class="fail"><strong>Workflows en échec :</strong> ${n.failedRuns.map((r) => `<a href="${esc(r.url)}">${esc(r.name)}</a>`).join(', ')}</p>` : ''}
  <details><summary>${n.commits.length} commit(s) · +${n.stats.insertions} / −${n.stats.deletions}</summary>
    <ul>${n.commits.map((c) => `<li>${c.url ? `<a href="${esc(c.url)}"><code>${c.short}</code></a>` : `<code>${c.short}</code>`} ${esc(c.subject)} <small>— ${esc(c.author)}</small></li>`).join('')}</ul>
  </details>
</article>`).join('\n');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Making-of · Journal du projet</title>
<!-- Fichier généré automatiquement par making-of/scripts/generate-news.mjs : ne pas éditer à la main. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,800&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--olive:#383100;--rouille:#8C3F00;--sable:#FFD0AA;
 --bg:light-dark(#F5F5F5,#1b1800);--ink:light-dark(#383100,#FFD0AA);--surf:light-dark(#FFD0AA,#2a2500);
 --line:light-dark(rgb(56 49 0/.2),rgb(255 208 170/.2));--acc:light-dark(#8C3F00,#ff9a52)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Atkinson Hyperlegible",system-ui,sans-serif}
h1,h2{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:800;line-height:1.05;margin:0;text-wrap:balance}
a{color:inherit}:focus-visible{outline:4px solid var(--acc);outline-offset:3px}
header.cover{background:var(--olive);color:var(--sable);padding:clamp(40px,7vw,96px) max(5vw,16px) 40px}
.in{max-width:820px;margin:0 auto}
.cover h1{font-size:clamp(44px,8vw,96px)}
.cover p{max-width:44ch;font-size:clamp(17px,2vw,20px);margin:16px 0 0}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:28px}
.filters button{font:inherit;font-size:14px;background:transparent;color:var(--sable);border:1.5px solid var(--sable);border-radius:999px;padding:6px 14px;cursor:pointer}
.filters button[aria-pressed=true]{background:var(--sable);color:var(--olive)}
.filters span{opacity:.7}
main{padding:24px max(5vw,16px) 80px}
.news{border-left:1.5px solid var(--line);padding:28px 0 28px 28px;position:relative}
.news::before{content:"";position:absolute;left:-7px;top:36px;width:12px;height:12px;border-radius:50%;background:var(--ink)}
.news.t-echec::before{background:var(--acc)}
.news h2{font-size:clamp(26px,3.5vw,34px);margin:10px 0}.news h2 a{text-decoration:none}
.news p{margin:0 0 12px;max-width:68ch}.chapo{font-size:19px;font-weight:700}
.meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;align-items:center;opacity:.9}
.tag{background:var(--surf);border-radius:8px;padding:2px 10px;font-weight:700}
.t-echec .tag{background:var(--acc);color:var(--bg)}
.hl{margin:4px 0 14px;padding-left:20px}.next{border-top:1px solid var(--line);padding-top:12px}
.fail{color:var(--acc)}
details{font-size:14px;margin-top:8px}summary{cursor:pointer}details ul{padding-left:20px}
code{font-size:.9em;overflow-wrap:anywhere}
.empty{padding:48px 0;font-size:19px}
.reels{background:var(--surf);padding:32px max(5vw,16px)}.reels>.in>h2{font-size:clamp(28px,4vw,40px)}
.reel{display:grid;grid-template-columns:minmax(0,240px) 1fr;gap:24px;padding:24px 0;border-bottom:1px solid var(--line)}
.reel video{width:100%;aspect-ratio:9/16;background:var(--olive);border-radius:12px}
.reel h3{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:24px;margin:8px 0 12px}
.reel label{display:block;font-size:14px;font-weight:700}
.reel textarea{display:block;width:100%;margin-top:6px;font:15px/1.5 inherit;font-family:inherit;padding:10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);resize:vertical}
.ract{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:12px}
.ract button{font:inherit;font-weight:700;background:var(--olive);color:var(--sable);border:0;border-radius:999px;padding:8px 18px;cursor:pointer}
@media (max-width:600px){.reel{grid-template-columns:1fr}.reel video{max-width:280px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<header class="cover"><div class="in">
  <h1>Making-of</h1>
  <p>Le carnet de bord du projet, écrit par une IA à chaque changement poussé sur GitHub : avancées, échecs, correctifs et virages.</p>
  ${filters ? `<div class="filters" role="group" aria-label="Filtrer par type">${filters}</div>` : ''}
</div></header>
${renderReels(reels)}
<main><div class="in">
${items || '<p class="empty">Aucune news pour l\'instant. La première arrivera au prochain push.</p>'}
</div></main>
<script>
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{
  const on=b.getAttribute('aria-pressed')!=='true';
  document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed','false'));
  b.setAttribute('aria-pressed',String(on));
  document.querySelectorAll('.news').forEach(n=>n.hidden=on&&n.dataset.type!==b.dataset.filter);
}));
document.querySelectorAll('.reel .copy').forEach(b=>b.addEventListener('click',async()=>{
  const t=b.closest('.reel').querySelector('textarea');
  try{await navigator.clipboard.writeText(t.value)}catch{t.select();document.execCommand('copy')}
  b.textContent='Copié !';setTimeout(()=>b.textContent='Copier la légende',1500);
}));
</script>
</body>
</html>
`;
}

function renderReadmeSection(readme, news) {
  const list = news.slice(0, 15).map((n) => `- **${n.date.slice(0, 10)}** · ${TYPES[n.type]} · [${n.title}](news/${n.id}.md)`).join('\n') || '_Aucune news pour l\'instant._';
  const block = `<!-- NEWS:START -->\n${list}\n<!-- NEWS:END -->`;
  return /<!-- NEWS:START -->[\s\S]*<!-- NEWS:END -->/.test(readme)
    ? readme.replace(/<!-- NEWS:START -->[\s\S]*<!-- NEWS:END -->/, block)
    : `${readme.trimEnd()}\n\n## Dernières news\n\n${block}\n`;
}

export function loadReels() {
  try { return JSON.parse(fs.readFileSync(REELS_JSON, 'utf8')); } catch { return []; }
}

export function renderAll(news = loadNews()) {
  fs.writeFileSync(INDEX_HTML, renderIndex(news, loadReels()));
  if (fs.existsSync(README)) fs.writeFileSync(README, renderReadmeSection(fs.readFileSync(README, 'utf8'), news));
}

/* ----------------------------------------------------------------------------- main */

async function main() {
  const news = loadNews();
  if (RENDER_ONLY) { renderAll(news); console.log('Rendu régénéré.'); return; }

  const repo = repoInfo();
  const range = resolveRange();
  const commits = collectCommits(range);
  if (!commits.length) { console.log('Aucun changement hors making-of/ : pas de news.'); return; }
  // Évite les doublons si le workflow est relancé sur les mêmes commits.
  const known = new Set(news.flatMap((n) => n.commits.map((c) => c.sha)));
  if (commits.every((c) => known.has(c.sha))) { console.log('Ces commits ont déjà leur news.'); return; }

  const { stat, diff, truncated, stats } = collectDiff(range);
  const branch = process.env.GITHUB_REF_NAME || git('rev-parse', '--abbrev-ref', 'HEAD');
  const failedRuns = await collectFailedRuns(repo, news[0]?.date);
  const ctx = { branch, commits, stat, diff, truncated, stats, failedRuns, previous: news.slice(0, 5) };
  const userPrompt = buildUserPrompt(ctx);

  if (DRY_RUN) { console.log(`--- SYSTEM ---\n${SYSTEM_PROMPT}\n\n--- USER ---\n${userPrompt}`); return; }

  const ai = await askOpenAI(userPrompt);
  const date = new Date().toISOString();
  const entry = {
    id: `${date.slice(0, 16).replace(/[:T]/g, '-')}-${slugify(ai.title)}`,
    date, branch, ...ai, stats, failedRuns,
    commits: commits.map((c) => ({ sha: c.sha, short: c.short, subject: c.subject, author: c.author, url: repo.url ? `${repo.url}/commit/${c.sha}` : '' })),
  };

  fs.mkdirSync(NEWS_DIR, { recursive: true });
  fs.writeFileSync(path.join(NEWS_DIR, `${entry.id}.md`), newsToMarkdown(entry));
  news.unshift(entry);
  fs.writeFileSync(NEWS_JSON, JSON.stringify(news, null, 2) + '\n');
  renderAll(news);
  console.log(`News publiée : [${TYPES[entry.type]}] ${entry.title}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Making-of : ${entry.title}\n\n**${TYPES[entry.type]}** · ${entry.summary}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((e) => fail(e.stack || String(e)));
}
