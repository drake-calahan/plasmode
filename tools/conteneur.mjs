// Banc sans carte graphique : joue un essai de tools/banc/ comme tools/banc.ps1, mais dans Chromium sans tête et en rendu
// logiciel (SwiftShader), là où il n'y a pas de carte graphique (machine de travail sans écran, intégration continue).
//   node tools/conteneur.mjs tools/banc/peau-regard.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   options : --page (défaut : index.html)  --requete (défaut : mute)  --largeur 1280  --hauteur 720  --attente 1500 (ms)
// Le script reçoit la même api que sous tools/cdp.mjs (send, sleep, eval, shot, mouse, move, click, key, wheel). Les captures
// vont dans shots/, celles que la page envoie à /__shot/ aussi (server.js les range).
// Ce qui se voit est fidèle (mêmes shaders, mêmes textures, même logique) ; les durées ne le sont pas : un rendu logiciel ne dit
// rien du coût sur une vraie carte graphique. Les mesures de coût et de cadence se font au banc du PC (tools/banc.ps1).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import path from 'node:path';

const require = createRequire(import.meta.url);
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = { page: '', requete: 'mute', largeur: '1280', hauteur: '720', attente: '1500' };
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
if (!script) { console.error('usage : node tools/conteneur.mjs <script.mjs> [--page v2.html] [--requete "mute&touch"] [--largeur 823] [--hauteur 707]'); process.exit(2); }
const largeur = Number(options.largeur), hauteur = Number(options.hauteur), attente = Number(options.attente);
if (!(largeur > 0 && hauteur > 0 && attente >= 0)) { console.error('largeur, hauteur et attente : des nombres positifs'); process.exit(2); }

// un port libre pour le serveur du jeu
const port = await new Promise((ok, ko) => {
  const s = createServer();
  s.once('error', ko);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
});
const serveur = spawn(process.execPath, [path.join(racine, 'server.js')], { cwd: racine, env: { ...process.env, PLASMODE_PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, ko) => {
  const minuterie = setTimeout(() => ko(new Error('le serveur du jeu ne répond pas')), 10000);
  serveur.stdout.on('data', d => { if (String(d).includes('PLASMODE sur')) { clearTimeout(minuterie); ok(); } });
  serveur.once('exit', c => { clearTimeout(minuterie); ko(new Error(`le serveur du jeu s'est arrêté (code ${c})`)); });
});

const { chromium } = require('playwright');
const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let code = 0;
try {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 });
  const page = await contexte.newPage();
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
  const mod = await import(pathToFileURL(path.resolve(script)).href);
  try { const out = await mod.default(api); if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out)); }
  catch (e) { console.error('ERREUR', e.message); code = 1; }
} finally {
  await navigateur.close();
  serveur.kill();
}
process.exitCode = code;
