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
// Partie J2 (J2-45, décision 90 h) :
//   node tools/moteurs/navigateurs.mjs --j2 [--navigateurs chromium] [--journaux j2-detour-g1,…] [--tics N] [--sortie moteurs-j2]
//       une page joue les journaux tests/donnees/j2-* (harnais-j2.js, un fichier à la fois) ; une page neuve, dans un
//       contexte neuf, relit les sauvegardes du milieu de chaque partie ; écrit <sortie>-<navigateur>.json (même forme que
//       node.mjs --j2), à comparer par node tools/moteurs/node.mjs --comparer-j2 …
//
// Un petit serveur local sert le dépôt ; la page importe tools/moteurs/harnais.js et le lieu (lu par fetch dans la page,
// puis passé en objet au harnais), joue le harnais et rend son résultat.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireGraines, lireJournauxJ2, resumeJ2 } from './node.mjs';
import { fusionnerReprises } from './harnais-j2.js';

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
// La page du J2 : les lieux et les journaux lus par fetch, joués un fichier à la fois (la page rend la main entre deux)
const PAGE_J2 = `<!doctype html><meta charset="utf-8"><title>moteurs J2</title><script type="module">
import { jouerJ2, reprendreJ2 } from '/tools/moteurs/harnais-j2.js';
import { sansS1 } from '/tools/moteurs/lieux-s1.js';
const lire = async u => (await fetch(u)).json();
async function charger(noms) {
  const lieux = {};
  for (const n of ['eveil', 'detour', 'contact', 'lampe']) lieux[n] = sansS1(await lire('/src/logique/lieux/' + n + '.json'));  // (les journaux d'avant S1)
  const fichiers = [];
  for (const nom of noms) fichiers.push({ nom, donnees: await lire('/tests/donnees/' + nom + '.json') });
  return { lieux, fichiers };
}
const pause = () => new Promise(r => setTimeout(r, 0));
window.jouerJ2 = async (noms, tics) => {
  const { lieux, fichiers } = await charger(noms), t0 = performance.now(), r = { tics, parties: [], sauvegardes: [] };
  for (const f of fichiers) { const x = jouerJ2(lieux, [f], { tics }); r.parties.push(...x.parties); r.sauvegardes.push(...x.sauvegardes); await pause(); }
  return { ...r, secondes: (performance.now() - t0) / 1000 };
};
window.reprendreJ2 = async (noms, sauvegardes, tics) => {
  const { lieux, fichiers } = await charger(noms), t0 = performance.now(), reprises = [];
  for (const f of fichiers) { reprises.push(...reprendreJ2(lieux, [f], sauvegardes.filter(s => s.cle === f.nom || s.cle.startsWith(f.nom + '/')), { tics }).reprises); await pause(); }
  return { reprises, secondes: (performance.now() - t0) / 1000 };
};
window.harnaisPret = true;
</script>`;

function serveur() {
  const s = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    if (url.pathname === '/moteurs-j2.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(PAGE_J2); return; }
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
  const args = process.argv.slice(2), o = { navigateurs: ['chromium', 'firefox', 'webkit'], graines: [1, 2, 3], tics: 4800, sortie: 'moteurs', canal: null, j2: false, journaux: null };
  for (let a = 0; a < args.length; a++) {
    if (args[a] === '--j2') { o.j2 = true; o.sortie = o.sortie === 'moteurs' ? 'moteurs-j2' : o.sortie; if (o.tics === 4800) o.tics = null; }
    else if (args[a] === '--journaux') o.journaux = args[++a].split(',');
    else if (args[a] === '--navigateurs') o.navigateurs = args[++a].split(',');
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
      if (o.j2) {
        const noms = lireJournauxJ2(o.journaux).map(f => f.nom), tics = o.tics === null ? Infinity : o.tics;
        const page = await navigateur.newPage();
        page.on('pageerror', e => console.error(`${nom} : ${e.message}`));
        await page.goto(`http://127.0.0.1:${port}/moteurs-j2.html`);
        await page.waitForFunction(() => window.harnaisPret === true);
        const j = await page.evaluate(([n, t]) => window.jouerJ2(n, t === null ? Infinity : t), [noms, o.tics]);
        await page.close();
        // la page neuve, dans un contexte neuf : la sauvegarde relue
        const contexte = await navigateur.newContext(), neuve = await contexte.newPage();
        neuve.on('pageerror', e => console.error(`${nom} : ${e.message}`));
        await neuve.goto(`http://127.0.0.1:${port}/moteurs-j2.html`);
        await neuve.waitForFunction(() => window.harnaisPret === true);
        const q = await neuve.evaluate(([n, s, t]) => window.reprendreJ2(n, s, t === null ? Infinity : t), [noms, j.sauvegardes, o.tics]);
        await contexte.close();
        fusionnerReprises(j, q);
        const r = { environnement: `${nom} ${navigateur.version()}`, j2: true, reprise: 'page neuve (contexte neuf)', tics: Number.isFinite(tics) ? tics : null, parties: j.parties, secondes: j.secondes + q.secondes, secondesJeu: j.secondes };
        await writeFile(`${o.sortie}-${nom}.json`, JSON.stringify(r));
        console.log(resumeJ2(r));
        console.log(`${r.environnement} : ${r.parties.length} parties, ${r.secondes.toFixed(1)} s`);
        continue;
      }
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
