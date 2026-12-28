// Décision 275 du cahier du J3 (§ 0.157, lot T2b-30) : une erreur du jeu ne fige plus la partie sans un mot. La vraie page, aux quatre tailles, à la souris et au doigt ; l'erreur est provoquée par le serveur de la
// sonde, qui ajoute un crochet à trois fichiers qu'il sert (le tic, le dessin, la reprise) : rien de tout cela n'est dans le jeu.
//   node tools/sondes/butee-275.mjs [--tailles 1400x966,390x844] [--cas seule,tic,dessin,revient,reprise,sans] [--sortie <dossier des images>]
// Une ligne JSON par cas et par taille ; code 1 si un point manque.
//   seule    une erreur au tic 215, une fois : la partie continue, rien à l'écran, la console la dit ; l'enregistrement du tic 200 reste jusqu'à dix secondes de jeu sans erreur
//   tic      la même erreur à chaque rappel du tic 246 : le panneau, le temps arrêté, le détail copié, [Reprendre à 7:40] rend la partie d'avant l'erreur
//   dessin   chaque image lève une erreur : le même panneau ; [Titre], où [Continuer] attend
//   revient  après la reprise, l'erreur revient : [Recommencer le lieu] passe en premier, et recommence
//   reprise  la partie gardée ne se rouvre pas : le panneau, sans [Reprendre]
//   sans     rien n'est gardé : le panneau le dit
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), args = process.argv.slice(2), opt = (n, d) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : d; };
const TAILLES = opt('tailles', '1400x966,823x707,390x844,360x740').split(',').map(t => t.split('x').map(Number)), CAS = opt('cas', 'seule,tic,dessin,revient,reprise,sans').split(','), SORTIE = opt('sortie', null);
let require = createRequire(import.meta.url);
try { require.resolve('playwright'); } catch { require = createRequire(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim() + '/'); }
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const CROCHETS = {
  '/src/logique/monde.js': [/(export function avancer\(monde[^)]*\) \{)/, "$1 globalThis.__essai?.('tic', monde.tic);"],
  '/src/render.js': [/(\n {2}drawPeau\([^)]*\) \{)/, "$1 globalThis.__essai?.('dessin', 0);"],
  '/src/jeu/partie.js': [/(export function restaurerPartie\([^{]*\{[^}]*\} = \{\}\) \{)/, "$1 globalThis.__essai?.('reprise', 0);"],
};
const serveur = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(racine, p);
  if (!f.startsWith(racine) || !existsSync(f) || statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; }
  r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.setHeader('Cache-Control', 'no-store');
  const c = CROCHETS[p]; if (c === undefined) { r.end(readFileSync(f)); return; }
  const t = readFileSync(f, 'utf8'), u = t.replace(c[0], c[1]); if (u === t) { r.statusCode = 500; r.end(); console.error(`sonde : pas de crochet dans ${p}`); process.exitCode = 1; return; }
  r.end(u);
});
await new Promise(r => serveur.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${serveur.address().port}/`;
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
// les réglages de l'erreur vivent dans la mémoire locale, sous une clé que le jeu ignore : ils passent un rechargement
const DEDANS = () => {
  const lire = () => { try { return JSON.parse(localStorage.getItem('essai') ?? 'null'); } catch { return null; } };
  window.__essai = (ou, tic) => { const e = lire(); if (e === null || e.ou !== ou || !(tic >= (e.tic ?? 0)) || e.fois <= 0) return; e.fois--; localStorage.setItem('essai', JSON.stringify(e)); throw new TypeError(`erreur d'essai (${ou})`); };
  if (sessionStorage.getItem('essai.sans') === '1') Object.defineProperty(window, 'indexedDB', { value: undefined });
  // une image n'est demandée qu'une fois la précédente dessinée (le rendu logiciel prend du retard) ; une image qui lève une erreur n'arrête pas les suivantes, comme dans un navigateur
  let n = 0; const file = new Map(); let demandee = false;
  const image = () => { demandee = false; const l = [...file.values()]; file.clear(); for (const f of l) try { f(performance.now()); } catch (e) { reportError(e); } };
  window.requestAnimationFrame = f => { file.set(++n, f); if (!demandee) { demandee = true; setTimeout(image, 60); } return n; };
};
const horloge = t => { const s = Math.floor(t / 10); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, FIN = 4800;   // (l'Éveil dure huit minutes)
let rate = 0;
for (const [l, h] of TAILLES) for (const cas of CAS) {
  const doigt = l < 500, ctx = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: doigt, isMobile: false, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(DEDANS);
  const page = await ctx.newPage(), dits = [], points = []; page.on('console', m => { if (m.type() === 'error') dits.push(m.text()); });
  const point = (nom, ok, vu) => { points.push([nom, !!ok, ok ? undefined : vu]); if (!ok) rate++; };
  const js = (f, a) => page.evaluate(f, a), tic = () => js(() => window.__v2.vue().tic), pret = () => page.waitForFunction(() => window.__v2 && typeof window.__v2.vue === 'function', null, { timeout: 120000, polling: 200 });
  const attendre = async (f, a, ms = 25000) => { try { await page.waitForFunction(f, a, { timeout: ms, polling: 100 }); return true; } catch { return false; } };
  const garde = () => js(() => JSON.parse(localStorage.getItem('plasmode.v2.sauvegarde.acte1') ?? 'null')?.tic ?? null);
  const toucher = async sel => { const b = await page.locator(sel).first().boundingBox({ timeout: 4000 }).catch(() => null); if (b === null) return false; const x = b.x + b.width / 2, y = b.y + b.height / 2; if (doigt) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); return true; };
  const panneau = () => js(() => {
    const p = document.querySelector('[data-role="butee"]'); if (p === null) return null;
    const vu = e => { const r = e.getBoundingClientRect(); return { mot: e.textContent, nom: e.getAttribute('data-nom'), x: r.x, y: r.y, l: r.width, h: r.height, corps: parseFloat(getComputedStyle(e).fontSize) }; };
    return { titre: p.querySelector('h2').textContent, texte: [...p.querySelectorAll('p')].map(e => e.textContent), boutons: [...p.querySelectorAll('button')].map(vu), lignes: [...p.querySelectorAll('h2, p')].map(vu), deborde: p.scrollHeight > p.clientHeight, foyer: document.activeElement?.getAttribute('data-nom') ?? null, dessus: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[data-role="butee"]') === p };
  });
  const photo = async n => { if (SORTIE !== null) { mkdirSync(SORTIE, { recursive: true }); writeFileSync(path.join(SORTIE, `${l}-${n}.png`), await page.screenshot()); } };
  const aller = async (suite = '') => { await page.goto(`${url}?mute&dpr=0.35${doigt ? '&touch' : '&pc'}${suite}`); await pret(); };
  const commencer = async jusque => {
    await aller(); await toucher('button[data-nom="commencer"]'); await attendre(() => window.__v2.campagne().enJeu); await js(n => { window.__v2.avancer(n); }, jusque / 10); await attendre(t => JSON.parse(localStorage.getItem('plasmode.v2.sauvegarde.acte1') ?? 'null')?.tic === t, jusque - jusque % 100, 8000);
  };
  const essai = (ou, t, fois = 1e9) => js(e => localStorage.setItem('essai', JSON.stringify(e)), { ou, tic: t, fois });
  const ouvert = () => attendre(() => document.querySelector('[data-role="butee"]') !== null);
  const juger = (p, titre, texte, boutons) => {
    point('le panneau s\'ouvre', p !== null, null); if (p === null) return;
    point('son titre', p.titre === titre, p.titre); point('son texte', JSON.stringify(p.texte) === JSON.stringify(texte), p.texte);
    point('ses boutons, dans l\'ordre', JSON.stringify(p.boutons.map(b => b.mot)) === JSON.stringify(boutons), p.boutons.map(b => b.mot));
    point('tout tient dans l\'écran, sans défiler', !p.deborde && [...p.boutons, ...p.lignes].every(b => b.x >= 8 && b.y >= 8 && b.x + b.l <= l - 8 && b.y + b.h <= h - 8), p);
    point('un doigt touche chaque bouton', p.boutons.every(b => b.h >= 47.5 && b.l >= 96), p.boutons); point('chaque texte se lit', [...p.boutons, ...p.lignes].every(b => b.corps >= 14), p.lignes);
    point('il est par-dessus le jeu', p.dessus, p.dessus); point('le premier bouton a le foyer', p.foyer === p.boutons[0].nom, p.foyer);
  };
  const TITRE = 'Le jeu a buté sur une erreur', REPRENDRE = `Reprendre à ${horloge(FIN - 200)}`, RECOMMENCER = 'Recommencer le lieu', COPIER = 'Copier le détail';
  try {
    if (cas === 'sans') { await aller(); await js(() => sessionStorage.setItem('essai.sans', '1')); }
    if (cas !== 'sans') await commencer(230); else { await aller(); await toucher('button[data-nom="commencer"]'); await attendre(() => window.__v2.campagne().enJeu); await js(() => { window.__v2.avancer(23); }); }
    if (cas === 'seule') {
      await essai('tic', 235, 1); point('la partie continue', await attendre(() => window.__v2.vue().tic >= 240), await tic());
      point('rien à l\'écran', (await panneau()) === null, await panneau()); point('la console le dit, avec le lieu, la graine et le tic', dits.some(t => /eveil/.test(t) && /graine \d+/.test(t) && /tic 235/.test(t)), dits);
      await js(() => { window.__v2.avancer(8); }); await page.waitForTimeout(1500); point('elle ne s\'enregistre pas par-dessus celle d\'avant (tic 300)', (await garde()) === 200, await garde());
      await js(() => { window.__v2.avancer(9); }); point('puis, dix secondes sans erreur, elle s\'enregistre (tic 400)', await attendre(() => JSON.parse(localStorage.getItem('plasmode.v2.sauvegarde.acte1')).tic === 400, null, 8000), await garde());
    }
    if (cas === 'tic' || cas === 'revient') {
      await essai('tic', 246); point('le panneau vient tout seul', await ouvert(), null); await photo(cas); const p = await panneau(), t = await tic();
      juger(p, TITRE, [`Ta partie est gardée jusqu'à ${horloge(FIN - 200)}.`], [REPRENDRE, RECOMMENCER, 'Titre', COPIER]);
      await page.waitForTimeout(1500); point('le temps est arrêté', (await tic()) === t, await tic());
      if (cas === 'tic' && p !== null) {
        await toucher('[data-role="butee"] [data-nom="copier"]'); await page.waitForTimeout(400); const d = await js(() => navigator.clipboard.readText()).catch(e => String(e)); point('le détail copié', /^PLASMODE /.test(d) && /lieu : eveil/.test(d) && /graine : \d+/.test(d) && /tic : 246/.test(d) && /erreur : TypeError: erreur d'essai \(tic\)/.test(d) && /src\/logique\/monde\.js:\d+/.test(d), d);
        point('rien de l\'appareil', !/http|127\.0|Mozilla|Chrom|Linux|\/home/i.test(d), d); point('le bouton dit que c\'est copié', (await panneau()).boutons.at(-1).mot === 'Copié', (await panneau()).boutons.at(-1)); await photo('copie');
        await js(() => localStorage.removeItem('essai'));
      }
      await toucher('[data-role="butee"] [data-nom="reprendre"]'); await page.waitForTimeout(800); await pret();
      if (cas === 'tic') { const a = await tic(); point('la partie reprend là où elle était gardée', a >= 200 && a < 235, a); point('et elle avance', await attendre(() => window.__v2.vue().tic >= 250), await tic()); point('sans panneau', (await panneau()) === null, await panneau()); }
      else {
        point('l\'erreur revenue, le panneau aussi', await ouvert(), null); await photo('revenue'); juger(await panneau(), TITRE, ['L\'erreur est revenue au même endroit.'], [RECOMMENCER, REPRENDRE, 'Titre', COPIER]);
        await js(() => localStorage.removeItem('essai')); await toucher('[data-role="butee"] [data-nom="recommencer"]'); await page.waitForTimeout(800); await pret(); const c = await js(() => ({ ...window.__v2.campagne(), tic: window.__v2.vue().tic }));
        point('le lieu recommence', c.enJeu && c.lieu === 'eveil' && c.tic < 60, c); point('sans panneau', (await panneau()) === null, await panneau());
      }
    }
    if (cas === 'dessin') {
      await essai('dessin', 0); point('le panneau vient tout seul', await ouvert(), null); await photo(cas); juger(await panneau(), TITRE, [`Ta partie est gardée jusqu'à ${horloge(FIN - 200)}.`], [REPRENDRE, RECOMMENCER, 'Titre', COPIER]);
      await js(() => localStorage.removeItem('essai')); await toucher('[data-role="butee"] [data-nom="titre"]'); await page.waitForTimeout(800); await pret(); point('la carte de titre, et [Continuer]', await attendre(() => [...document.querySelectorAll('button[data-nom="continuer"]')].some(b => b.getClientRects().length > 0), null, 8000), null);
    }
    if (cas === 'reprise') {
      await essai('reprise', 0); await aller(); await toucher('button[data-nom="continuer"]'); point('le panneau vient tout seul', await ouvert(), null); await photo(cas);
      juger(await panneau(), TITRE, ['Ta partie gardée ne se rouvre pas.'], [RECOMMENCER, 'Titre', COPIER]);
      await toucher('[data-role="butee"] [data-nom="recommencer"]'); await page.waitForTimeout(800); await pret(); const c = await js(() => ({ ...window.__v2.campagne(), tic: window.__v2.vue().tic })); point('le lieu recommence', c.enJeu && c.lieu === 'eveil' && c.tic < 60, c);
    }
    if (cas === 'sans') { await essai('tic', 246); point('le panneau vient tout seul', await ouvert(), null); await photo(cas); juger(await panneau(), TITRE, ['Ta partie n\'a pas été gardée.'], [RECOMMENCER, 'Titre', COPIER]); }
  } catch (e) { point('le cas va au bout', false, String(e.message).slice(0, 300)); }
  console.log(JSON.stringify({ taille: `${l}x${h}`, doigt, cas, ok: points.every(p => p[1]), rates: points.filter(p => !p[1]).map(p => [p[0], p[2]]), points: points.length }));
  await ctx.close();
}
await nav.close(); serveur.close(); if (rate > 0) process.exitCode = 1;
