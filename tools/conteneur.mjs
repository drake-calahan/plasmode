// Banc sans carte graphique : joue un essai de tools/banc/ comme tools/banc.ps1, mais dans Chromium sans tête et en rendu
// logiciel (SwiftShader), là où il n'y a pas de carte graphique (machine de travail sans écran, intégration continue).
//   node tools/conteneur.mjs tools/banc/peau-regard.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   options : --page (défaut : index.html)  --requete (défaut : mute)  --largeur 1280  --hauteur 720  --attente 1500 (ms)
//             --images libres (défaut) ou finies (aussi : la variable IMAGES, pour les bancs qui lancent ce fichier) : une image
//             n'est demandée qu'une fois la précédente vraiment dessinée. Sans cela, le rendu logiciel prend du retard sur les images
//             demandées, sa file grandit et chaque évaluation attend des dizaines de secondes (S1-1f § 11 ; S1-1e) : les dessins
//             sont les mêmes, il y en a moins par seconde.
// Avec « touch » dans la requête, l'api touche pour de vrai (décision 240 c) : click et mouse posent un doigt, move ne survole rien, et trois gestes s'y ajoutent, appuiLong, glisser et pincer.
// Le script reçoit la même api que sous tools/cdp.mjs (send, sleep, eval, shot, mouse, move, click, key, wheel). Les captures
// vont dans shots/, celles que la page envoie à /__shot/ aussi (server.js les range).
// Ce qui se voit est fidèle (mêmes shaders, mêmes textures, même logique) ; les durées ne le sont pas : un rendu logiciel ne dit
// rien du coût sur une vraie carte graphique. Les mesures de coût et de cadence se font au banc du PC (tools/banc.ps1).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFile, readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { setPriority } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
// priorité la plus basse (le navigateur l'hérite) : un rendu logiciel occupe tous les cœurs, il ne doit pas fausser les mesures
// de temps que d'autres travaux font sur la même machine
try { setPriority(19); } catch { /* sans droit de changer la priorité : tant pis */ }
// Chromium remonte lui-même la priorité de certains fils (le compositeur passe à -8) : chaque seconde, tous les fils de tous
// les processus descendants repassent à 19
function rabaisser() {
  let enfants;
  try {
    const parents = new Map();
    for (const d of readdirSync('/proc')) {
      if (!/^\d+$/.test(d)) continue;
      try { const st = readFileSync(`/proc/${d}/stat`, 'utf8'); parents.set(+d, +st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { /* processus fini */ }
    }
    enfants = new Set([process.pid]);
    for (let change = true; change;) { change = false; for (const [p, pp] of parents) if (!enfants.has(p) && enfants.has(pp)) { enfants.add(p); change = true; } }
    enfants.delete(process.pid);
  } catch { return; }   // pas de /proc : rien à faire
  for (const p of enfants) {
    let fils = [];
    try { fils = readdirSync(`/proc/${p}/task`); } catch { continue; }
    for (const t of fils) try { setPriority(+t, 19); } catch { /* fil fini */ }
  }
}
const surveillance = setInterval(rabaisser, 1000);
surveillance.unref();
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = { page: '', requete: 'mute', largeur: '1280', hauteur: '720', attente: '1500', images: process.env.IMAGES || 'libres' };
let script = null;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const cle = a.slice(2);
    if (!(cle in options) || i + 1 >= argv.length) { console.error(`option inconnue ou sans valeur : ${a}`); process.exit(2); }
    options[cle] = argv[++i];
  } else if (!script) script = a;
  else { console.error(`argument en trop : ${a}`); process.exit(2); }
}
if (!script) { console.error('usage : node tools/conteneur.mjs <script.mjs> [--page v2.html] [--requete "mute&touch"] [--largeur 823] [--hauteur 707] [--images finies]'); process.exit(2); }
const DOIGT = /(^|&)touch(&|$)/.test(options.requete);   // (décision 240 c) la page se dit au doigt : l'outil touche, il ne clique plus
const largeur = Number(options.largeur), hauteur = Number(options.hauteur), attente = Number(options.attente);
if (!(largeur > 0 && hauteur > 0 && attente >= 0)) { console.error('largeur, hauteur et attente : des nombres positifs'); process.exit(2); }
if (options.images !== 'libres' && options.images !== 'finies') { console.error('images : libres ou finies'); process.exit(2); }
// dans la page, avant ses scripts : les rappels d'une image, puis la lecture d'un pixel de chaque toile WebGL (elle attend la fin des
// dessins), puis seulement l'image suivante
const IMAGES_FINIES = `(() => {
  let n = 0, demandee = false; const file = new Map(), toiles = new Set(), px = new Uint8Array(4), prendre = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (genre, ...o) { const g = prendre.call(this, genre, ...o); if (g && genre === 'webgl2') toiles.add(g); return g; };
  function image() {
    demandee = false; const l = [...file.values()]; file.clear(); const t = performance.now();
    for (const f of l) try { f(t); } catch (e) { reportError(e); }
    for (const g of toiles) { const f = g.getParameter(g.READ_FRAMEBUFFER_BINDING); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); g.bindFramebuffer(g.READ_FRAMEBUFFER, f); }
  }
  window.requestAnimationFrame = f => { file.set(++n, f); if (!demandee) { demandee = true; setTimeout(image, 16); } return n; };
  window.cancelAnimationFrame = i => { file.delete(i); };
})()`;

// le serveur du jeu : celui de server.js (fichiers du dépôt, captures envoyées à /__shot/), sans son arrêt automatique (il
// s'arrête 45 s après le dernier signe de la page, ce qu'un long essai en rendu logiciel peut dépasser)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const serveur = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/__alive') { res.writeHead(204); return res.end(); }
  if (req.method === 'POST' && p.startsWith('/__shot/')) {
    const name = p.slice(8).replace(/[^a-zA-Z0-9_-]/g, ''), morceaux = [];
    req.on('data', c => morceaux.push(c));
    req.on('end', () => { mkdirSync(path.join(racine, 'shots'), { recursive: true }); writeFileSync(path.join(racine, 'shots', name + '.jpg'), Buffer.concat(morceaux)); res.writeHead(200); res.end('ok'); });
    return;
  }
  if (req.method === 'POST') { req.resume(); res.writeHead(204); return res.end(); }
  if (p === '/') p = '/index.html';
  const fichier = path.normalize(path.join(racine, p));
  if (!fichier.startsWith(racine + path.sep)) { res.writeHead(403); return res.end(); }
  readFile(fichier, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});
const port = await new Promise((ok, ko) => { serveur.once('error', ko); serveur.listen(0, '127.0.0.1', () => ok(serveur.address().port)); });

const { chromium } = require('playwright');
const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let code = 0;
try {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, hasTouch: DOIGT });
  const page = await contexte.newPage();
  if (options.images === 'finies') await page.addInitScript(IMAGES_FINIES);
  await page.goto(`http://127.0.0.1:${port}/${options.page}?${options.requete}`, { waitUntil: 'load' });
  await page.waitForTimeout(attente);
  const session = await contexte.newCDPSession(page);
  // même forme de réponse que tools/cdp.mjs : { result: <résultat de la commande> }
  const send = async (method, params = {}) => ({ result: await session.send(method, params) });
  const api = {
    send,
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
      return r.result.result.value;
    },
    async shot(name, quality = 88, clip = null) {
      const r = await send('Page.captureScreenshot', clip ? { format: 'jpeg', quality, clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: clip[4] || 1 } } : { format: 'jpeg', quality });
      mkdirSync(path.join(racine, 'shots'), { recursive: true });
      writeFileSync(path.join(racine, 'shots', name + '.jpg'), Buffer.from(r.result.data, 'base64'));
      return name;
    },
    mouse: (type, x, y, button = 'left', buttons = 1) => send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' ? 0 : buttons, clickCount: 1 }),
    move: (x, y, buttons = 0) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: buttons ? 'left' : 'none', buttons }),
    async click(x, y) { await api.move(x, y); await api.mouse('mousePressed', x, y); await api.mouse('mouseReleased', x, y); },
    key: (type, key, code, vk) => send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }),
    wheel: (x, y, dy) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }),
  };
  if (DOIGT) {
    // (décision 240 c, lot T2b-17) de vrais touchers (Input.dispatchTouchEvent) : un doigt ne survole pas, il se pose, glisse, se lève. Avant, la page au doigt recevait des événements de souris :
    // ni l'appui long, ni le glisser de la vue, ni le pincement n'avaient jamais été essayés comme un joueur les fait
    const touchers = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, radiusX: 6, radiusY: 6, force: 1, id: id + 1 })) });
    const mener = async (de, a, pas, duree) => { for (let k = 1; k <= pas; k++) { await touchers('touchMove', de.map((p, j) => [p[0] + (a[j][0] - p[0]) * k / pas, p[1] + (a[j][1] - p[1]) * k / pas])); await api.sleep(duree / pas); } };
    api.mouse = (type, x, y) => (type === 'mousePressed' ? touchers('touchStart', [[x, y]]) : type === 'mouseReleased' ? touchers('touchEnd', []) : touchers('touchMove', [[x, y]]));
    api.move = async (x, y, boutons = 0) => { if (boutons) await touchers('touchMove', [[x, y]]); };
    api.click = async (x, y) => { await touchers('touchStart', [[x, y]]); await api.sleep(70); await touchers('touchEnd', []); };
    /** Un appui tenu `duree` ms ; `pendant` se joue le doigt encore posé (ce que l'écran montre alors), et rend sa valeur. */
    api.appuiLong = async (x, y, duree = 700, pendant = null) => { await touchers('touchStart', [[x, y]]); await api.sleep(duree); const vu = pendant === null ? undefined : await pendant(); await touchers('touchEnd', []); return vu; };
    api.glisser = async (x0, y0, x1, y1, { pas = 12, duree = 300 } = {}) => { await touchers('touchStart', [[x0, y0]]); await mener([[x0, y0]], [[x1, y1]], pas, duree); await touchers('touchEnd', []); };
    /** Deux doigts autour de (x, y), de `de` à `a` px l'un de l'autre. */
    api.pincer = async (x, y, de, a, { pas = 12, duree = 300 } = {}) => { const deux = e => [[x - e / 2, y], [x + e / 2, y]]; await touchers('touchStart', deux(de)); await mener(deux(de), deux(a), pas, duree); await touchers('touchEnd', []); };
  }
  const mod = await import(pathToFileURL(path.resolve(script)).href);
  try { const out = await mod.default(api); if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out)); }
  catch (e) { console.error('ERREUR', e.message); code = 1; }
} finally {
  clearInterval(surveillance);
  await navigateur.close();
  serveur.close();
}
process.exitCode = code;
