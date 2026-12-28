// PLASMODE v2 — les captures « Montrer au client » de T1 (sprint S1, lot S1-1 ; docs/v2/s1/SPEC.md § 4.3 ; lot S1-1e) : la vraie
// page, dans Chromium sans tête (tools/conteneur.mjs), à 1400 × 966. Une scène par appel :
//   epingles : Éveil, deux Appels posés à la souris, puis l'instant où les deux traits sont pleins ;
//   use      : Le détour, l'automate à l'écran, l'instant où une épingle dit « s'use dans N » ;
//   scalpel  : Le détour, « possible » au tic 0, daté à son annonce, puis la croix du Délié qu'il laisse ;
//   tenu     : Premier contact, l'automate à l'écran jusqu'au siège d'Azur, puis Tenir posé à la souris (touche T) sur le bras au
//              contact, et la feuille de cette épingle ; la riposte d'Azur forcée à × 2 (`riposte10`, une donnée que le lieu livré
//              ne porte pas : 153 ; S1-15) ;
//   gisement : Carmin, la feuille d'une colonie couverte, au toucher ;
//   merci    : Premier contact, l'automate à l'écran : la merci annoncée, la feuille Dévorer / Épargner, la carte de fin ;
//   fin      : la carte de fin du lieu LIEU, joué par l'automate à l'écran, ou laissé seul (requête sans `automate`).
//   SCENE=epingles SORTIE=docs/v2/s1/captures/t1 node tools/conteneur.mjs tools/banc/t1-captures.mjs --images finies --largeur 1400 \
//     --hauteur 966 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=eveil&graine=1&automate=ecran&vitesse=0&dpr=0.5"
// Par capture : <SCENE>-<nn>-<quoi>.png ; <SCENE>-<LIEU>-g<graine>.json : le tic, les textes montrés, les épingles et leur trait
// (observer()), les croix. Aucune durée n'est une mesure (rendu logiciel, sous charge).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Les scènes, le lieu de chacune (null : LIEU de l'environnement). */
export const SCENES = Object.freeze({ epingles: 'eveil', use: 'detour', scalpel: 'detour', tenu: 'contact', gisement: 'carmin', merci: 'contact', fin: null });
/** La riposte forcée de la scène « tenu », en dixièmes : la valeur de S1-15 publiée par S1-1b. */
export const RIPOSTE_FORCEE = 20;
/** Les lieux de la séance ; dans la scène « tenu », Premier contact avec la riposte forcée. */
export function lieuxDeScene(lieux, scene) {
  return scene === 'tenu' ? { ...lieux, contact: { ...lieux.contact, riposte10: RIPOSTE_FORCEE } } : lieux;
}

export default async function banc(a) {
  const env = process.env, SCENE = env.SCENE, LIEU = SCENES[SCENE] ?? env.LIEU, SORTIE = path.resolve(RACINE, env.SORTIE || 'docs/v2/s1/captures/t1'), T0 = Date.now();
  if (!(SCENE in SCENES)) throw new RangeError(`t1-captures : SCENE « ${SCENE} » (${Object.keys(SCENES).join(', ')})`);
  const dire = m => console.error(`[${SCENE} ${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`), attendre = ms => new Promise(r => setTimeout(r, ms));
  const { seanceBanc, graineDeRequete } = await import('./seance-banc.mjs'), { LIEUX_ACTE_I } = await import('../../src/jeu/campagne.js');
  const lireLieu = nom => JSON.parse(readFileSync(path.join(RACINE, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = lieuxDeScene(Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)])), SCENE), L = lieux[LIEU];
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`)), avancer = s => a.eval(`window.__v2.avancer(${s})`);
  const image = () => a.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  const automate = oui => a.eval(`window.__v2.automate(${oui})`);
  const ecran = (x, y) => lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`);
  const touche = async (key, code, vk) => { await a.key('keyDown', key, code, vk); await a.key('keyUp', key, code, vk); };
  const cliquerEn = async p => { await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, 'left'); await a.mouse('mouseReleased', p.x, p.y, 'left'); };
  const graine = graineDeRequete(await lire('location.search')), rapport = { scene: SCENE, lieu: LIEU, graine, riposte10: L.riposte10 ?? null, captures: [], erreurs: [] };
  mkdirSync(SORTIE, { recursive: true });
  const etat = () => lire(`(() => {
    const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', V = window.__v2, o = V.observer(), d = V.dessins(), c = V.controle();
    return { tic: V.info().tic, texte: document.querySelector('.hud').innerText.replace(/\\s+/g, ' ').trim().slice(0, 1600), menace: [...document.querySelectorAll('[data-role=menace]')].filter(vis).map(e => e.innerText.replace(/\\s+/g, ' ').trim())[0] ?? '',
      epingles: o.epingles, croix: d ? d.croix.length : 0, feuille: c.feuille ? c.feuille.genre : null, carte: V.campagne ? V.campagne()?.carte ?? null : null }; })()`);
  let numero = 1;
  async function prendre(quoi, nom) {
    await attendre(600); await image();
    const r = await a.send('Page.captureScreenshot', { format: 'png' }), fichier = `${SCENE}${SCENE === 'fin' ? `-${LIEU}-g${graine}` : ''}-${String(numero++).padStart(2, '0')}-${nom}.png`;
    writeFileSync(path.join(SORTIE, fichier), Buffer.from(r.result.data, 'base64'));
    const e = await etat(); rapport.captures.push({ fichier, quoi, ...e }); dire(`${fichier} (tic ${e.tic})`);
  }
  const depuisCorps = async (x, y, pendant = null) => {
    const c = await lire(`window.__v2.corpsProche(${x}, ${y}, 6)`), p = { x: c.ex, y: c.ey }, q = await ecran(x, y);
    await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, 'left', 1);
    for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 8, y: p.y + (q.y - p.y) * i / 8, button: 'left', buttons: 1 });
    if (pendant) { await image(); await pendant(); }
    await a.mouse('mouseReleased', q.x, q.y, 'left'); await image();
  };
  /** Avance par pas de `pas` s, `max` s au plus, jusqu'à ce que l'expression `ok` rende vrai ; ferme une feuille ouverte seule. */
  async function jusqua(ok, max, pas = 1) {
    for (let t = 0; t < max; t += pas) { if (await lire(ok)) return true; await avancer(pas); if (Math.round(t) % 60 === 0) dire(`tic ${await lire('window.__v2.info().tic')}`); }
    dire(`jamais : ${ok}`); return false;
  }
  await a.eval(seanceBanc({ requete: await lire('location.search'), lieux, lieu: LIEU }).script); await attendre(6000); dire('la page est prête');
  await a.eval(`document.querySelector('[data-role=titre-j2] button[data-nom=commencer], button[data-nom=commencer]')?.click()`); await attendre(800);
  const service = q => `window.__v2.observer().epingles.filter(p => p.service && ${q})`;
  const scenes = {
    async epingles() {
      await automate(false); dire('automate coupé'); await avancer(12); dire('12 s');
      const D = L.depart, G = [...L.gisements].sort((p, q) => Math.hypot(p.x - D.x, p.y - D.y) - Math.hypot(q.x - D.x, q.y - D.y)).filter(g => Math.hypot(g.x - D.x, g.y - D.y) > 8);
      const b = G.find(g => (g.x - D.x) * (G[0].x - D.x) + (g.y - D.y) * (G[0].y - D.y) < 0) ?? G[1];
      await depuisCorps(G[0].x, G[0].y); dire('un Appel'); await avancer(0.2); await depuisCorps(b.x, b.y); dire('deux Appels');
      await jusqua(`${service("p.service.etat === 'plein'")}.length >= 2`, 60, 0.5);
      await avancer(8); await jusqua(`${service("p.service.etat === 'plein'")}.length >= 2`, 20, 0.5);
      await prendre('deux épingles servies en même temps, leurs traits pleins', 'deux-servies');
    },
    async use() {
      if (await jusqua(`${service('p.service.use !== null')}.length > 0`, 590)) await prendre('une épingle qui s\'use, son décompte', 'une-epingle-s-use');
    },
    async scalpel() {
      await prendre('au tic 0, le scalpel « possible »', 'possible');
      if (!await jusqua('/Scalpel dans/.test(document.querySelector("[data-role=menace]")?.innerText ?? "")', 590)) return;
      await avancer(1); await prendre('à son annonce, le scalpel daté', 'date');
      if (await jusqua('window.__v2.dessins().croix.length > 0', 300, 0.5)) await prendre('le coup : un Délié et sa croix', 'delie-croix');
    },
    async tenu() {
      const siege = n => `/\\([${n}]\\/6\\)/.test(document.querySelector("[data-role=objectif]")?.innerText ?? "")`;
      if (!await jusqua(siege('1-6'), 590, 0.5)) return;
      await automate(false); await touche('Escape', 'Escape', 27);
      // deux cellules du corps : l'une à côté d'Azur, l'autre à huit pas au plus ; T pendant le glisser, puis le relâcher
      const bras = await lire(`(() => { const v = window.__v2.vue(), C = [], A = []; for (let y = 0; y < v.H; y++) for (let x = 0; x < v.W; x++) { const o = v.proprio[y * v.W + x]; if (o === 1) C.push([x, y]); else if (o === 2) A.push([x, y]); }
        const de = ([x, y]) => Math.min(...A.map(([u, w]) => Math.hypot(x - u, y - w))), P = C.map(c => [de(c), c]).sort((p, q) => p[0] - q[0])[0][1];
        const Q = C.map(c => [Math.abs(Math.hypot(c[0] - P[0], c[1] - P[1]) - 8), c]).sort((p, q) => p[0] - q[0])[0][1]; return { p: Q, q: P }; })()`);
      const p = await ecran(...bras.p), q = await ecran(...bras.q);
      await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, 'left', 1);
      for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 8, y: p.y + (q.y - p.y) * i / 8, button: 'left', buttons: 1 });
      await touche('t', 'KeyT', 84); await image(); await a.mouse('mouseReleased', q.x, q.y, 'left'); await image();
      await avancer(2); await prendre(`le bras tenu (Tenir posé à la souris, touche T) pendant le siège d'Azur, sa riposte à × ${RIPOSTE_FORCEE / 10}`, 'bras-tenu-riposte');
      const T = (await lire('window.__v2.observer().epingles')).find(e => e.type === 'tenir') ?? null; dire(T ? `Tenir en ${T.x}, ${T.y}` : 'aucun Tenir');
      if (T) { await cliquerEn(await ecran(T.x, T.y)); await attendre(400); await prendre('la feuille de l\'épingle Tenir', 'feuille-tenir'); }
    },
    async gisement() {
      const COL = '(() => { const f = window.__v2.observer().flocons.filter(f => f.numero >= 7 && f.touche)[0], v = window.__v2.vue(); if (!f) return null; let m = null; for (let y = 0; y < v.H; y++) for (let x = 0; x < v.W; x++) { const d = Math.hypot(x - f.x, y - f.y); if (d <= 2.5 && v.proprio[y * v.W + x] === 1 && (m === null || d < m.d)) m = { x, y, d, numero: f.numero }; } return m; })()';
      if (!await jusqua(COL, 300, 3)) return;
      const c = await lire(COL), p = await ecran(c.x, c.y); await automate(false); await touche('Escape', 'Escape', 27); await cliquerEn(p); await image();
      const l = await lire('window.__v2.controle().loupe'); if (l) await cliquerEn({ x: l.cx + (p.x - l.x) * l.facteur, y: l.cy + (p.y - l.y) * l.facteur });
      await prendre('la feuille d\'une colonie couverte, au toucher', 'feuille-gisement');
    },
    async merci() {
      const prete = '/\\([56]\\/6\\)/.test(document.querySelector("[data-role=objectif]")?.innerText ?? "")';
      await jusqua(prete, 590); if (await jusqua('window.__v2.controle().feuille?.genre === "traiter"', 60, 0.1)) await prendre('Azur à merci par le siège, annoncée, et la feuille Dévorer / Épargner ouverte seule', 'merci');
      await finir();
    },
    async fin() { await finir(); },
  };
  async function finir() {
    for (let k = 0; k < 800; k++) { const c = await lire('(() => { const v = window.__v2.campagne(); return v && v.carte && v.carte !== "titre" && !v.enJeu ? v.carte : null; })()'); if (c) break; await avancer(1); }
    await attendre(1500); await prendre('la carte de fin', 'carte-de-fin');
  }
  try { await scenes[SCENE](); } catch (e) { rapport.arret = String(e.message ?? e); dire(rapport.arret); }
  rapport.erreurs = await lire('window.__errs || []');
  writeFileSync(path.join(SORTIE, `${SCENE}-${LIEU}-g${graine}.json`), JSON.stringify(rapport, null, 1));
  return { captures: rapport.captures.length, erreurs: rapport.erreurs.length, arret: rapport.arret ?? null };
}
