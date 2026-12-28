// La mise à jour du site, dans un vrai navigateur (décision 159 a ; règles : src/jeu/mise-a-jour.js, tools/sw.modele.js) : un
// joueur est venu quand le site A était en ligne, le site B est publié, il revient. Quelle version joue-t-il ?
//   PLASMODE_APERCU=1 node tools/construire.mjs   (dans deux copies du dépôt, puis dist/web de chacune)
//   node tools/sondes/mise-a-jour.mjs <dist/web de A> <dist/web de B> [regarder | commencer] [ms de réponse du serveur]
// « regarder » : il laisse la carte de titre ; « commencer » : il touche [Commencer] dès qu'elle est là. Le serveur marque la
// version dans la page (window.__essai) ; le rendu est ralenti à une image par 1,5 s (la machine n'a pas de carte graphique).
// Sort en erreur si, au bout de l'essai, la page joue encore A.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const [A, B, scenario = 'regarder', delai = '0'] = process.argv.slice(2);
if (!A || !B) { console.error('usage : node tools/sondes/mise-a-jour.mjs <site A> <site B> [regarder | commencer] [délai]'); process.exit(2); }
let require = createRequire(import.meta.url);
try { require.resolve('playwright'); } catch { require = createRequire(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim() + '/'); }
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let site = A;
const serveur = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(site, p), nom = site === A ? 'A' : 'B';
  setTimeout(() => {
    if (!existsSync(f) || statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; }
    r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.setHeader('Cache-Control', 'no-store');
    r.end(p === '/src/jeu/principal.js' ? `window.__essai = '${nom}';\n` + readFileSync(f, 'utf8') : readFileSync(f));
  }, Number(delai));
});
// 127.0.0.2 : un contexte sûr (le service worker y vit) que la page ne prend pas pour le poste local
await new Promise(r => serveur.listen(0, '127.0.0.2', r));
const url = `http://127.0.0.2:${serveur.address().port}/?mute&dpr=0.4`, attente = { timeout: 300000, polling: 500 };
const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 640, height: 480 } });
await ctx.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1500); });
const prete = p => p.waitForFunction(() => window.__v2, null, attente);

let page = await ctx.newPage(); await page.goto(url); await prete(page);
await page.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active) && !r.installing && !!navigator.serviceWorker.controller; }, null, attente);
console.log('première visite :', await page.evaluate(() => window.__essai)); await page.close();

site = B; page = await ctx.newPage();
let chargements = 0; page.on('load', () => { chargements++; });
const t0 = Date.now(), dire = async quoi => {
  const e = await page.evaluate(() => ({ version: window.__essai, texte: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) })).catch(() => ({ version: '(la page se recharge)', texte: '' }));
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s, ${quoi} : version ${e.version}, ${chargements} chargement(s)${/nouvelle version/.test(e.texte) ? ', la page dit qu\'elle se charge' : ''}`); return e;
};
await page.goto(url); await prete(page); await dire('la page est prête');
// (le bouton peut manquer un instant : la page se recharge déjà, ou elle dit qu'elle va le faire ; il est touché dès qu'il est là)
if (scenario === 'commencer') {
  const touche = await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Commencer' && x.offsetParent !== null); if (!b) return false; b.click(); return window.__essai; }, null, { timeout: 60000, polling: 100 }).then(h => h.jsonValue(), () => null).catch(() => null);
  await dire(touche === null ? 'aucun [Commencer] à toucher' : `[Commencer] touché dans la version ${touche}`);
}
const fin = await page.waitForFunction(() => window.__essai === 'B' && window.__v2, null, { timeout: 120000, polling: 500 }).then(() => true, () => false);
const e = await dire('à la fin');
await nav.close(); serveur.close();
console.log(fin && e.version === 'B' ? 'tenu : il joue la nouvelle version' : 'manqué : il joue encore l\'ancienne version');
process.exit(fin && e.version === 'B' ? 0 : 1);
