#!/usr/bin/env node
/**
 * Making-of : monte un réel vertical (1080×1920, TikTok / Instagram) à partir des news
 * pas encore racontées. Écrit le scénario avec OpenAI, la voix off avec la synthèse vocale
 * OpenAI, rend chaque plan en PNG avec Chrome, assemble le tout avec ffmpeg.
 *
 * Sorties : making-of/reels/<id>/{reel.mp4, cover.png, caption.txt, script.json}
 *           + making-of/reels.json, et la section « Réels à publier » de index.html.
 *
 * Usage :
 *   node making-of/scripts/generate-reel.mjs           # un réel si de nouvelles news existent
 *   node making-of/scripts/generate-reel.mjs --force   # un réel même sans news nouvelle (reprend les dernières)
 *   node making-of/scripts/generate-reel.mjs --no-ai   # sans OpenAI : scénario tiré des news, pas de voix (test local)
 *
 * Variables d'environnement :
 *   OPENAI_API_KEY, OPENAI_MODEL     comme pour les news
 *   OPENAI_TTS_MODEL                 défaut : gpt-4o-mini-tts (repli automatique sur tts-1)
 *   OPENAI_TTS_VOICE                 défaut : ash
 *   NDI_END                          fin de la nuit, pour le compte à rebours (défaut : 2026-12-04T08:00:00+01:00)
 *   CHROME_PATH                      chemin de Chrome si l'auto-détection échoue
 *   FORCE=true                       équivaut à --force
 *   PREVIEW=true                     n'enregistre rien, écrit le réel dans making-of/.preview/ (test local)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadNews, loadReels, renderAll, esc, TYPES } from './generate-news.mjs';

const MAKING_OF = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REELS_JSON = path.join(MAKING_OF, 'reels.json');
const W = 1080, H = 1920, FPS = 30;

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force') || process.env.FORCE === 'true';
const NO_AI = args.has('--no-ai') || !process.env.OPENAI_API_KEY;
const PREVIEW = process.env.PREVIEW === 'true';
const NDI_END = new Date(process.env.NDI_END || '2026-12-04T08:00:00+01:00');

const fail = (msg) => { console.error(`::error::${msg}`); process.exit(1); };
const warn = (msg) => console.warn(`::warning::${msg}`);
const run = (cmd, a) => execFileSync(cmd, a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).toString().trim();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------------ scénario */

const SYSTEM_PROMPT = `Tu es le showrunner du compte TikTok / Instagram d'une équipe qui code toute la nuit pendant la Nuit de l'Info.
Chaque heure, tu écris le script d'un réel vertical de 20 à 35 secondes qui raconte ce qui s'est passé depuis le dernier épisode, à partir des news du carnet de bord.
Règles :
- Les 2 premières secondes décident de tout : ouvre sur une accroche forte (question, aveu, chiffre, rebondissement). Pas de "Bonjour", pas de "Dans cet épisode".
- Ton : feuilleton de la nuit, complice, drôle, un peu dramatique, en français parlé, tutoiement du spectateur. Les échecs sont les meilleurs moments : assume-les avec autodérision.
- Strictement factuel sur le projet : n'invente aucune fonctionnalité, aucun bug, aucun chiffre absent des news.
- Phrases courtes, faciles à dire à voix haute. Pas d'emoji dans les textes à l'écran ni dans la narration.
- Termine sur un cliffhanger qui donne envie de voir le prochain épisode.
Réponds UNIQUEMENT avec un objet JSON :
{
  "title": "titre de l'épisode, 60 caractères max",
  "hook": { "title": "accroche à l'écran, 7 mots max", "narration": "accroche dite, 15 mots max" },
  "slides": [
    { "type": "avancee|echec|correctif|design|documentation|infra|pivot", "title": "8 mots max", "text": "une phrase courte, 15 mots max", "narration": "25 mots max" }
  ],
  "outro": { "title": "cliffhanger à l'écran, 8 mots max", "narration": "20 mots max, finit par un appel à s'abonner" },
  "caption": "légende TikTok/Instagram, 2 à 4 lignes, emoji autorisés ici, avec une question pour faire réagir",
  "hashtags": ["#NuitDeLInfo", "..."]
}
Entre 2 et 4 slides.`;

function timeContext(now = new Date()) {
  const clock = now.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const left = (NDI_END - now) / 3_600_000;
  const remaining = left > 0 ? (left >= 1 ? `plus que ${Math.floor(left)} h ${String(Math.round((left % 1) * 60)).padStart(2, '0')}` : `plus que ${Math.round(left * 60)} min`) : 'la nuit est finie';
  return { clock, remaining, left };
}

function buildUserPrompt(fresh, previous, episode, time) {
  const list = fresh.map((n) => `- [${TYPES[n.type]}] ${n.title}\n  ${n.summary}\n  ${n.body.join(' ')}${n.highlights.length ? `\n  Points clés : ${n.highlights.join(' ; ')}` : ''}${n.next ? `\n  Suite prévue : ${n.next}` : ''}${n.failedRuns?.length ? `\n  Workflows en échec : ${n.failedRuns.length}` : ''}\n  Par : ${[...new Set(n.commits.map((c) => c.author))].join(', ')}`).join('\n');
  const prev = previous.map((r) => `- Épisode ${r.episode} : ${r.title}`).join('\n') || '(aucun : c\'est le pilote)';
  return `Épisode ${episode}. Il est ${time.clock} à Paris, ${time.remaining} avant la fin de la Nuit de l'Info.

## Ce qui s'est passé depuis le dernier épisode
${list}

## Épisodes précédents
${prev}`;
}

async function writeScriptAI(userPrompt) {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt }] }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status} : ${(await res.text()).slice(0, 300)}`);
  const out = JSON.parse((await res.json()).choices[0].message.content);
  const str = (v, n) => String(v || '').trim().slice(0, n);
  const slides = (Array.isArray(out.slides) ? out.slides : []).slice(0, 4).map((s) => ({
    type: TYPES[s.type] ? s.type : 'avancee', title: str(s.title, 80), text: str(s.text, 140), narration: str(s.narration, 220),
  })).filter((s) => s.title);
  if (!slides.length || !out.hook?.title) throw new Error('Scénario incomplet.');
  return {
    title: str(out.title, 80), model,
    hook: { title: str(out.hook.title, 60), narration: str(out.hook.narration, 140) },
    slides,
    outro: { title: str(out.outro?.title, 80) || 'Suite au prochain épisode', narration: str(out.outro?.narration, 200) },
    caption: str(out.caption, 600),
    hashtags: (Array.isArray(out.hashtags) ? out.hashtags : []).map((h) => `#${String(h).replace(/^#+/, '').replace(/\s+/g, '')}`).filter((h) => h.length > 1).slice(0, 8),
  };
}

function writeScriptLocal(fresh) {
  const latest = fresh[fresh.length - 1];
  return {
    title: latest.title, model: 'sans IA',
    hook: { title: latest.title, narration: latest.title },
    slides: fresh.slice(-4).map((n) => ({ type: n.type, title: n.title, text: n.summary, narration: n.summary })),
    outro: { title: latest.next || 'Suite au prochain épisode', narration: latest.next || 'Suite au prochain épisode.' },
    caption: `${latest.title}\nLa suite de notre Nuit de l'Info, épisode après épisode.`,
    hashtags: ['#NuitDeLInfo', '#MakingOf', '#dev'],
  };
}

/* --------------------------------------------------------------------- voix off */

async function tts(text, file) {
  const voice = process.env.OPENAI_TTS_VOICE || 'ash';
  const models = [process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts', 'tts-1'];
  for (const model of [...new Set(models)]) {
    const body = { model, voice, input: text, response_format: 'mp3' };
    if (model.startsWith('gpt-')) body.instructions = 'Narrateur de série documentaire sur TikTok : énergique, complice, rythme rapide, pointe d\'humour, français de France.';
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) { fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); return model; }
    warn(`Synthèse vocale ${model} refusée (${res.status}) : ${(await res.text()).slice(0, 200)}`);
  }
  return null;
}

const probeDuration = (file) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));

/* ------------------------------------------------------------------------- plans */

function slideHTML(s, { episode, index, total, time }) {
  const dots = Array.from({ length: total }, (_, i) => `<i class="${i === index ? 'on' : ''}"></i>`).join('');
  let main;
  if (s.kind === 'hook') {
    main = `<div class="clock">${esc(time.clock)}</div><div class="left">${esc(time.remaining)}</div><h1 class="xl">${esc(s.title)}</h1>`;
  } else if (s.kind === 'outro') {
    main = `<p class="kicker">Au prochain épisode</p><h1>${esc(s.title)}</h1><p class="cta">Abonne-toi pour la suite</p>`;
  } else {
    main = `<p class="kicker">${esc(TYPES[s.type] || 'Avancée')}</p><h1>${esc(s.title)}</h1>${s.text ? `<p class="text">${esc(s.text)}</p>` : ''}`;
  }
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,800&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{--bg:#383100;--ink:#FFD0AA;--acc:#ff9a52;background:var(--bg);color:var(--ink);font-family:"Atkinson Hyperlegible",sans-serif;position:relative}
body.echec{--bg:#8C3F00;--acc:#383100}
body.hook,body.outro{--bg:#FFD0AA;--ink:#383100;--acc:#8C3F00}
body::before{content:"";position:absolute;right:-260px;top:-260px;width:820px;height:820px;border-radius:50%;background:var(--acc);opacity:.16}
body::after{content:"";position:absolute;left:-200px;bottom:240px;width:520px;height:520px;border-radius:50%;border:40px solid var(--acc);opacity:.12}
.top{position:absolute;top:120px;left:80px;right:180px;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:34px;letter-spacing:.06em;text-transform:uppercase}
.ep{background:var(--ink);color:var(--bg);border-radius:14px;padding:6px 18px}
.dots{position:absolute;top:210px;left:80px;display:flex;gap:12px}.dots i{width:56px;height:8px;border-radius:4px;background:var(--ink);opacity:.25}.dots i.on{opacity:1}
.main{position:absolute;left:80px;right:180px;top:330px;bottom:720px;display:flex;flex-direction:column;justify-content:center;gap:36px}
h1{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:112px;line-height:1;text-wrap:balance;letter-spacing:-.01em}
h1.xl{font-size:132px}
.kicker{align-self:flex-start;background:var(--acc);color:var(--bg);font-weight:700;font-size:40px;border-radius:16px;padding:8px 24px;text-transform:uppercase;letter-spacing:.05em}
body.echec .kicker{color:#FFD0AA}
.text{font-size:50px;line-height:1.3;max-width:20ch}
.clock{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:220px;line-height:.9;color:var(--acc)}
.left{font-size:44px;font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.cta{font-size:48px;font-weight:700;border:5px solid var(--ink);border-radius:999px;padding:16px 40px;align-self:flex-start}
.sub{position:absolute;left:80px;right:180px;bottom:400px;min-height:240px;display:flex;align-items:flex-end}
.sub p{background:rgba(0,0,0,.55);color:#fff;font-size:44px;line-height:1.3;font-weight:700;padding:18px 26px;border-radius:18px;text-wrap:balance}
</style></head>
<body class="${s.kind === 'slide' ? s.type : s.kind}">
<div class="top"><span>Making-of · Nuit de l'Info</span><span class="ep">Ép. ${episode}</span></div>
<div class="dots">${dots}</div>
<div class="main">${main}</div>
${s.narration && s.narration !== s.title && s.narration !== s.text ? `<div class="sub"><p>${esc(s.narration)}</p></div>` : ''}
</body></html>`;
}

async function launchChrome() {
  let chromium;
  try { ({ chromium } = await import('playwright-core')); } catch { fail('playwright-core manquant : lancez "npm i --no-save playwright-core".'); }
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  for (const channel of ['chrome', 'msedge', 'chromium']) {
    try { return await chromium.launch({ channel }); } catch { /* suivant */ }
  }
  fail('Aucun Chrome trouvé : définissez CHROME_PATH.');
}

/* -------------------------------------------------------------------- montage */

function renderClip(png, audio, duration, out) {
  const frames = Math.round(duration * FPS);
  const fade = 0.25;
  const vf = [
    `scale=${W * 2}:${H * 2}`,
    `zoompan=z='1+0.05*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS}`,
    `fade=t=in:st=0:d=${fade}`,
    `fade=t=out:st=${(duration - fade).toFixed(2)}:d=${fade}`,
    'format=yuv420p',
  ].join(',');
  const audioIn = audio ? ['-i', audio] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'];
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, ...audioIn,
    '-vf', vf, '-af', `apad,atrim=0:${duration.toFixed(2)}`, '-t', duration.toFixed(2),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2', out]);
}

/* ------------------------------------------------------------------------- main */

async function main() {
  const news = loadNews();
  const reels = loadReels();
  if (!news.length) { console.log('Aucune news : pas de réel.'); return; }

  const used = new Set(reels.flatMap((r) => r.newsIds));
  let fresh = news.filter((n) => !used.has(n.id));
  if (!fresh.length) {
    if (!FORCE) { console.log('Rien de neuf depuis le dernier réel.'); return; }
    fresh = news.slice(0, 3);
  }
  fresh = fresh.slice(0, 6).reverse(); // ordre chronologique pour raconter

  const episode = (reels[0]?.episode || 0) + 1;
  const time = timeContext();
  let script;
  if (NO_AI) {
    script = writeScriptLocal(fresh);
  } else {
    try { script = await writeScriptAI(buildUserPrompt(fresh, reels.slice(0, 5), episode, time)); }
    catch (e) { warn(`Scénario IA impossible (${e.message}) : repli sur les news brutes.`); script = writeScriptLocal(fresh); }
  }

  const shots = [
    { kind: 'hook', ...script.hook },
    ...script.slides.map((s) => ({ kind: 'slide', ...s })),
    { kind: 'outro', ...script.outro },
  ];

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  let ttsModel = null;
  for (const [i, s] of shots.entries()) {
    const file = path.join(tmp, `voice-${i}.mp3`);
    if (!NO_AI && s.narration && ttsModel !== false) {
      const m = await tts(s.narration, file);
      if (m) { ttsModel = m; s.audio = file; } else ttsModel = false;
    }
    const words = `${s.title} ${s.narration || s.text || ''}`.split(/\s+/).length;
    s.duration = s.audio ? probeDuration(file) + 0.6 : clamp(words / 2.8 + 1, 2.5, 6);
  }
  if (!NO_AI && !ttsModel) warn('Pas de voix off : le réel sera muet (ajoutez une musique dans TikTok).');

  const browser = await launchChrome();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  for (const [i, s] of shots.entries()) {
    await page.setContent(slideHTML(s, { episode, index: i, total: shots.length, time }), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    s.png = path.join(tmp, `shot-${i}.png`);
    await page.screenshot({ path: s.png });
  }
  await browser.close();

  const list = [];
  for (const [i, s] of shots.entries()) {
    const clip = path.join(tmp, `clip-${i}.mp4`);
    renderClip(s.png, s.audio, s.duration, clip);
    list.push(`file '${clip.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`);
  }
  fs.writeFileSync(path.join(tmp, 'list.txt'), list.join('\n'));

  const date = new Date().toISOString();
  const id = `${date.slice(0, 13).replace(/[:T]/g, '-')}h-episode-${String(episode).padStart(2, '0')}`;
  const outDir = PREVIEW ? path.join(MAKING_OF, '.preview') : path.join(MAKING_OF, 'reels', id);
  fs.mkdirSync(outDir, { recursive: true });
  const mp4 = path.join(outDir, 'reel.mp4');
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', mp4]);
  fs.copyFileSync(shots[0].png, path.join(outDir, 'cover.png'));

  const caption = `${script.caption}\n\n${script.hashtags.join(' ')}`.trim();
  fs.writeFileSync(path.join(outDir, 'caption.txt'), caption + '\n');
  const duration = probeDuration(mp4);
  fs.writeFileSync(path.join(outDir, 'script.json'), JSON.stringify({ ...script, shots: shots.map(({ png, audio, ...s }) => s), ttsModel }, null, 2) + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });

  if (PREVIEW) { console.log(`Aperçu : ${mp4} (${duration.toFixed(1)} s)`); return; }

  reels.unshift({ id, episode, date, title: script.title, caption, duration, newsIds: fresh.map((n) => n.id), model: script.model, ttsModel: ttsModel || null });
  fs.writeFileSync(REELS_JSON, JSON.stringify(reels, null, 2) + '\n');
  renderAll(news);
  console.log(`Réel publié : épisode ${episode}, « ${script.title} » (${duration.toFixed(1)} s)`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Réel · épisode ${episode} : ${script.title}\n\n${Math.round(duration)} s · à publier sur TikTok / Instagram\n\n\`\`\`\n${caption}\n\`\`\`\n`);
  }
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `reel_dir=making-of/reels/${id}\nreel_id=${id}\n`);
}

main().catch((e) => fail(e.stack || String(e)));
