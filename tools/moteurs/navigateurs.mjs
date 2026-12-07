// PLASMODE v2 — lanceur navigateurs du harnais des moteurs (J1-05a) : Chromium (V8), Firefox (SpiderMonkey) et WebKit
// (JavaScriptCore), pilotés par Playwright. Playwright n'est pas une dépendance du dépôt : le workflow moteurs.yml
// l'installe à part (npx playwright install --with-deps), et cet outil le charge à l'exécution.
//
//   node tools/moteurs/navigateurs.mjs [--navigateurs chromium,firefox,webkit] [--graines 1-3] [--tics 4800] [--sortie moteurs]
//       écrit <sortie>-<navigateur>.json pour chaque navigateur (même forme que tools/moteurs/node.mjs), à comparer par
//       node tools/moteurs/node.mjs --comparer …
//   --canal chrome : Chromium remplacé par le Chrome installé (canal Playwright), quand les navigateurs de Playwright ne
//   sont pas installés ; PLAYWRIGHT_MODULE=/chemin/vers/playwright : un Playwright installé hors du dépôt.
//
// Un petit serveur local sert le dépôt ; la page importe tools/moteurs/harnais.js et le lieu (lu par fetch dans la page,
// puis passé en objet au harnais), joue le harnais et rend son résultat.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireGraines } from './node.mjs';

const RACINE = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const PAGE = `<!doctype html><meta charset="utf-8"><title>moteurs</title><script type="module">
import { harnais } from '/tools/moteurs/harnais.js';
window.jouerHarnais = async (graines, tics) => {
  const lieu = await (await fetch('/src/logique/lieux/eveil.json')).json();
  const t0 = performance.now(), r = harnais(lieu, { graines, tics });
  return { ...r, secondes: (performance.now() - t0) / 1000 };
};
window.harnaisPret = true;
</script>`;

function serveur() {
  const s = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    if (url.pathname === '/moteurs.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(PAGE); return; }
    const chemin = path.resolve(RACINE, '.' + decodeURIComponent(url.pathname));
    if (!chemin.startsWith(RACINE + path.sep)) { res.writeHead(403); res.end(); return; }
    try {
      const corps = await readFile(chemin);
      res.writeHead(200, { 'content-type': TYPES[path.extname(chemin)] || 'application/octet-stream' });
      res.end(corps);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), o = { navigateurs: ['chromium', 'firefox', 'webkit'], graines: [1, 2, 3], tics: 4800, sortie: 'moteurs', canal: null };
  for (let a = 0; a < args.length; a++) {
    if (args[a] === '--navigateurs') o.navigateurs = args[++a].split(',');
    else if (args[a] === '--graines') o.graines = lireGraines(args[++a]);
    else if (args[a] === '--tics') o.tics = Number(args[++a]);
    else if (args[a] === '--sortie') o.sortie = args[++a];
    else if (args[a] === '--canal') o.canal = args[++a];
    else throw new Error(`moteurs : option inconnue ${args[a]}`);
  }
  let playwright;
  try { playwright = await import(process.env.PLAYWRIGHT_MODULE ? path.join(process.env.PLAYWRIGHT_MODULE, 'index.mjs') : 'playwright'); } catch { console.error('moteurs : Playwright absent (npm install --no-save playwright ; npx playwright install --with-deps)'); process.exit(2); }
  const s = await serveur(), port = s.address().port;
  let echec = false;
  for (const nom of o.navigateurs) {
    const navigateur = await playwright[nom].launch(nom === 'chromium' && o.canal ? { channel: o.canal } : {});
    try {
      const page = await navigateur.newPage();
      page.on('pageerror', e => console.error(`${nom} : ${e.message}`));
      await page.goto(`http://127.0.0.1:${port}/moteurs.html`);
      await page.waitForFunction(() => window.harnaisPret === true);
      const r = await page.evaluate(([g, t]) => window.jouerHarnais(g, t), [o.graines, o.tics]);
      r.environnement = `${nom} ${navigateur.version()}`;
      await writeFile(`${o.sortie}-${nom}.json`, JSON.stringify(r));
      console.log(`${r.environnement} : ${r.parties.map(p => `graine ${p.graine} ${p.empreintes.length} s, chargements ${p.chargementsIdentiques ? 'identiques' : 'DIFFÉRENTS'}`).join(' ; ')} (${r.secondes.toFixed(1)} s)`);
    } catch (e) { echec = true; console.error(`${nom} : ${e.message}`); }
    finally { await navigateur.close(); }
  }
  s.close();
  process.exit(echec ? 1 : 0);
}
