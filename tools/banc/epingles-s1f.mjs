// PLASMODE v2 — les captures du lot S1-1f (décision 154 c et d ; docs/v2/s1/lot-s1-1f.md) : la vraie page, dans Chromium sans
// tête (tools/conteneur.mjs). Un lieu sans automate : le corps au repos (la ligne d'état), puis trois Appels du joueur, l'un sur
// un flocon, les autres au sol, à l'image qui suit le geste (ils attendent leur tic) et une seconde plus tard. Trois tailles.
//   LIEU=contact CAPTURES=dossier SORTIE=releve.json node tools/conteneur.mjs tools/banc/epingles-s1f.mjs --largeur 1400 \
//     --hauteur 966 --requete "mute&touch&banc&campagne=1&lieu=contact&graine=1&vitesse=0&dpr=0.5"
// Le relevé : par instant et par taille, la ligne d'état affichée et les épingles de la trame. Aucune durée n'est mesurée.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TAILLES = Object.freeze([[1400, 966], [823, 707], [369, 905]]);
export const INSTANTS = Object.freeze(['repos', 'attente', 'poses']);
/** Les cibles : le flocon voisin du départ, puis deux points de sol, chacun à 8 à 20 cellules du départ (x, y) d'un lieu. */
export function cibles(lieu) {
  const { x, y } = lieu.depart, d = g => Math.hypot(g.x - x, g.y - y), g = lieu.gisements.filter(g => d(g) > 4).sort((a, b) => d(a) - d(b))[0];
  return [[g.x, g.y], [x + 14, y + 8], [x + 12, y - 9]];
}

export default async function banc(a) {
  const env = process.env, T0 = Date.now(), dire = m => console.error(`[${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`), LIEU = env.LIEU, { seanceBanc } = await import('./seance-banc.mjs'), { LIEUX_ACTE_I } = await import('../../src/jeu/campagne.js');
  const lireLieu = nom => JSON.parse(readFileSync(path.join(RACINE, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)])), releves = [];
  const attendre = ms => new Promise(r => setTimeout(r, ms)), lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const image = () => a.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  await a.eval(seanceBanc({ requete: await lire('location.search'), lieux, lieu: LIEU }).script);
  await attendre(5000);
  async function relever(instant) {
    dire(instant);
    for (const [l, h] of TAILLES) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false });
      await attendre(300); await image(); await image();
      const etat = await lire(`[...document.querySelectorAll('[data-role=economie-etat], [data-role=refus]')].filter(e => e.getClientRects().length > 0).map(e => e.innerText.trim()).filter(Boolean)`);
      releves.push({ lieu: LIEU, instant, taille: `${l} × ${h}`, tic: await lire('window.__v2.info().tic'), etat, epingles: await lire('window.__v2.epingles().map(p => [p.numero, p.x, p.y])') });
      if (env.CAPTURES) {
        mkdirSync(env.CAPTURES, { recursive: true });
        const c = await a.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(path.join(env.CAPTURES, `${LIEU}-${instant}-${l}.png`), Buffer.from(c.result.data, 'base64'));
      }
    }
    await a.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 966, deviceScaleFactor: 1, mobile: false }); await attendre(300); await image();
  }
  await a.eval(`document.querySelector('[data-role=titre-j2] button[data-nom=commencer], button[data-nom=commencer]')?.click()`); await attendre(600);
  await a.eval('window.__v2.automate(false)'); await a.eval('window.__v2.avancer(10)'); await image();
  await relever('repos');
  const poser = async ([x, y]) => {
    const p = await lire(`(() => { const c = window.__v2.corpsProche(${x}, ${y}, 6); return { x: c.ex, y: c.ey }; })()`), q = await lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`);
    await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y, 'left', 1);
    for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 8, y: p.y + (q.y - p.y) * i / 8, button: 'left', buttons: 1 });
    await a.mouse('mouseReleased', q.x, q.y, 'left'); await image();
  };
  for (const c of cibles(lieux[LIEU]).slice(0, Math.max(1, Number(lieux[LIEU].jetonsJoueur ?? 2)))) await poser(c);
  await relever('attente');
  await a.eval('window.__v2.avancer(1)'); await image();
  await relever('poses');
  writeFileSync(env.SORTIE, JSON.stringify(releves, null, 1));
  return { releves: releves.length };
}
