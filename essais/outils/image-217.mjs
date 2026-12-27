// T2b-10, critère 217-4 : l'image entière, peinture comprise, et son calcul, dans la vraie page, la version d'avant contre celle d'après, tour à tour.
//   node essais/outils/image-217.mjs <copie d'avant> <copie d'après> <journal.json> <largeur> <hauteur> [--paires 24] [--images 32] [--sansPeau 1] [--main 0|1|2]
// Les deux copies reçoivent le même crochet de banc (rejouerEssai) : les ordres du journal, puis l'arrêt au même tic. Une seule page vit à la fois, l'autre est gelée ;
// l'ordre change d'une paire à l'autre (A B B A). Trois mains : la souris au repos ; la souris qui court en cercles, un point neuf par image ; la Lame armée, le doigt qui
// tire un trait et le promène. `image` : ms par image (32 images de suite, cadence libre) ; `calcul` : ms de JavaScript par image, geste compris.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const [AVANT, APRES, JOURNAL, L, H, ...reste] = process.argv.slice(2), opt = (n, d) => { const i = reste.indexOf('--' + n); return i < 0 ? d : +reste[i + 1]; };
const PAIRES = opt('paires', 24), IMAGES = opt('images', 32), J = JSON.parse(readFileSync(JOURNAL, 'utf8')), larg = +L, haut = +H;
const require = createRequire(process.env.PLAYWRIGHT ?? import.meta.url), { chromium } = require(process.env.PLAYWRIGHT_NOM ?? 'playwright');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CROCHET = `window.__v2 = {
    rejouerEssai(ordres, jusque) { let k = 0; while (vue.tic < jusque) { while (k < ordres.length && ordres[k][0] <= vue.tic + 1) seance.soumettre(ordres[k++][1]); if (jouerTic() < 0) break; fin(); } peau.tic(adaptateur.remplir(vue), true); return vue.tic; },`;
const servir = racine => new Promise(ok => { const s = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (q.method === 'POST' || p === '/__alive') { q.resume(); r.writeHead(204); return r.end(); }
  let d; try { d = readFileSync(path.join(racine, path.normalize(p))); } catch { r.writeHead(404); return r.end('404'); }
  if (p === '/src/jeu/principal.js') { const t = d.toString(), n = t.split('window.__v2 = {').length - 1; if (n !== 1) throw new Error('crochet : ' + n); d = t.replace('window.__v2 = {', CROCHET); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d);
}); s.listen(0, '127.0.0.1', () => ok(s)); });
// avant les scripts de la page : ses images ne partent que sur demande (`__image`, une image native, ses rappels, puis la fin des dessins WebGL), sinon le rendu logiciel prend du retard et la file grandit
// (tools/conteneur.mjs, --images finies) ; hors mesure, quatre par seconde. `__calcul` : le temps passé dans les rappels
const COMPTE = `(() => { let n = 0; const raf = window.requestAnimationFrame.bind(window), file = new Map(), toiles = new Set(), px = new Uint8Array(4), prendre = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (genre, ...o) { const g = prendre.call(this, genre, ...o); if (g && genre === 'webgl2') toiles.add(g); return g; };
  window.__calcul = 0; window.__mesure = false; window.requestAnimationFrame = f => { file.set(++n, f); return n; }; window.cancelAnimationFrame = i => { file.delete(i); };
  window.__image = () => new Promise(ok => raf(t => { const l = [...file.values()]; file.clear(); const a = performance.now(); for (const f of l) try { f(t); } catch (e) { reportError(e); } window.__calcul += performance.now() - a;
    for (const g of toiles) { const f = g.getParameter(g.READ_FRAMEBUFFER_BINDING); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); g.bindFramebuffer(g.READ_FRAMEBUFFER, f); } ok(); }));
  const suite = () => setTimeout(async () => { if (!window.__mesure) await window.__image(); suite(); }, 250); suite(); })()`;
// --sansPeau 1 : les dessins WebGL ne font rien (le corps et le fond, que ce lot ne touche pas, prennent plus d'une seconde par image sans carte graphique) : restent le calcul, les toiles de la carte et leur peinture
const SANS = `(() => { for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; })()`;
const nav = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--no-sandbox'] });
const T0 = Date.now(), noter = (...x) => console.error(((Date.now() - T0) / 1000).toFixed(1), ...x), dormir = ms => new Promise(r => setTimeout(r, ms));
async function ouvrir(racine, nom) {
  const s = await servir(racine), cx = await nav.newContext({ viewport: { width: larg, height: haut }, deviceScaleFactor: 1 }), page = await cx.newPage(), fautes = [];
  page.on('pageerror', e => fautes.push(String(e.message))); page.on('console', m => { if (m.type() === 'error') fautes.push(m.text()); });
  await page.addInitScript(COMPTE); if (opt('sansPeau', 0) === 1) await page.addInitScript(SANS);
  await page.goto(`http://127.0.0.1:${s.address().port}/index.html?mute&banc&campagne=1&lieu=contact&graine=${J.graine}&vitesse=0&dpr=1`, { waitUntil: 'load' });
  const { seanceBanc } = await import(pathToFileURL(path.resolve(racine, 'tools/banc/seance-banc.mjs')).href), { LIEUX_ACTE_I } = await import(pathToFileURL(path.resolve(racine, 'src/jeu/campagne.js')).href);
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, JSON.parse(readFileSync(path.join(racine, 'src/logique/lieux', n + '.json'), 'utf8'))]));
  const requete = await page.evaluate('location.search');
  await page.evaluate(seanceBanc({ requete, lieux, lieu: 'contact' }).script).catch(() => {});
  noter(nom, 'séance posée'); for (let k = 0; k < 200; k++) { await dormir(500); try { if (await page.evaluate('!!(window.__v2 && window.__v2.rejouerEssai)')) break; } catch { /* la page se recharge */ } }
  noter(nom, 'page prête'); await page.evaluate(`document.querySelector('button[data-nom=commencer]')?.click()`); await dormir(1000);
  const tic = await page.evaluate(`window.__v2.rejouerEssai(${JSON.stringify(J.ordres)}, ${J.tic})`), etat = await page.evaluate('window.__v2.empreinte()');
  const cdp = await cx.newCDPSession(page), P = { nom, page, cdp, fautes, serveur: s, tic, etat };
  noter(nom, 'tic', tic); await dormir(500);
  return P;
}
const geler = (P, oui) => P.cdp.send('Page.setWebLifecycleState', { state: oui ? 'frozen' : 'active' });
// un tour, dans la page : 6 images pour rien, puis IMAGES images
const TOUR = `async (main, n, cx, cy, r) => {
  const c = document.getElementById('c'), v = window.__v2, ev = (type, x, y, boutons, genre) => c.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, pointerType: genre, button: type === 'pointermove' ? -1 : 0, buttons: boutons, bubbles: true, isPrimary: true }));
  const image = window.__image, genre = main === 'lame' ? 'touch' : 'mouse', bouton = () => [...document.querySelectorAll('button')].find(b => b.getClientRects().length && /lame/i.test((b.getAttribute('data-nom') || '') + (b.getAttribute('data-bouton') || '')));
  window.__mesure = true;
  if (main === 'lame' && !v.controle().lame) { bouton()?.click(); await image(); await image(); }
  if (main !== 'lame' && v.controle().lame) { bouton()?.click(); await image(); await image(); }
  if (main === 'repos') ev('pointerleave', 0, 0, 0, genre);
  if (main === 'lame') { ev('pointerdown', cx - r, cy - r, 1, genre); await image(); }
  let t0 = 0, c0 = 0, g = 0;
  for (let k = -6; k < n; k++) {
    if (k === 0) { t0 = performance.now(); c0 = window.__calcul; g = 0; }
    const a = performance.now(), w = (k + 6) * 2 * Math.PI / 38;
    if (main === 'survol') ev('pointermove', cx + r * Math.cos(w), cy + r * Math.sin(w), 0, genre);
    if (main === 'lame') ev('pointermove', cx + 0.6 * r * Math.cos(w), cy + 0.6 * r * Math.sin(w), 1, genre);
    g += performance.now() - a; await image();
  }
  const t = performance.now(), e = v.controle(), vu = { lame: !!e.lame, fantome: e.fantome ? e.fantome.type : null, ruban: !!e.ruban };
  const out = { image: (t - t0) / n, calcul: (window.__calcul - c0 + g) / n, vu };
  if (main === 'lame') ev('pointercancel', cx, cy, 0, genre);
  window.__mesure = false; return out;
}`;
const compter = P => P.page.evaluate('(() => { const c = {}; for (const p of window.__v2.vue().proprio) c[p] = (c[p] ?? 0) + 1; return c; })()');
const A = await ouvrir(AVANT, 'avant'), B = await ouvrir(APRES, 'après');
console.log(JSON.stringify({ taille: [larg, haut], graine: J.graine, tics: [A.tic, B.tic], memeEtat: A.etat === B.etat, sansPeau: opt('sansPeau', 0), cellules: [await compter(A), await compter(B)] }));
const m = await A.page.evaluate(`(() => { const p = window.__v2.versEcran(${J.trait[2] + 0.5}, ${J.trait[3] + 0.5}), q = window.__v2.camera(); return { x: p.x, y: p.y, r: 10 * q.echelle }; })()`);
await geler(A, true); await geler(B, true);
const med = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2; }, f = x => +x.toFixed(3);
const MAINS = ['repos', 'survol', 'lame'].filter((n, k) => opt('main', k) === k);
for (const main of MAINS) {
  const l = [];
  for (let k = 0; k < PAIRES; k++) {
    const o = {};
    for (const P of k % 2 ? [B, A] : [A, B]) { await geler(P, false); await P.page.bringToFront(); o[P.nom] = await P.page.evaluate(`(${TOUR})(${JSON.stringify(main)}, ${IMAGES}, ${m.x}, ${m.y}, ${m.r})`); await geler(P, true); }
    l.push(o); if (k < 2) noter(main, k, JSON.stringify(o)); if (k === 0) console.log(JSON.stringify({ main, vu: [o.avant.vu, o['après'].vu] }));
  }
  const r = k => { const q = l.map(o => o['après'][k] / o.avant[k]); return { avant: f(med(l.map(o => o.avant[k]))), apres: f(med(l.map(o => o['après'][k]))), rapport: f(med(q)), de: f(Math.min(...q)), a: f(Math.max(...q)) }; };
  console.log(JSON.stringify({ main, paires: l.length, images: IMAGES, image: r('image'), calcul: r('calcul') }));
}
console.log(JSON.stringify({ fautes: [A.fautes.slice(0, 3), B.fautes.slice(0, 3)] }));
await nav.close(); A.serveur.close(); B.serveur.close();
