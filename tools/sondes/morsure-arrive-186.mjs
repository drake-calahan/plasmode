// Sonde de la décision 186, point (c) (cahier du J3, § 0.68, critère 186-2 ; docs/v2/s1/lot-s1-2f.md ; sa fumée : tests/sondes-s2f.test.mjs) : une Morsure posée
// hors de portée dit « Ton corps y arrive : elle mordra d'ici 15 s » dès 0,30 S annoncés. Mord-elle ?
//   node tools/sondes/morsure-arrive-186.mjs [--graines 1-20] [--points 4] [--max 0] [--duree 150] [--json]
// Des parties de Premier contact jouées par la politique d'écran (partieEcranJ2) : tous les PAS tics à partir de DEBUT, une cellule d'Azur que le joueur a révélée, tirée
// au sort parmi celles que l'écran dit hors de portée (portee-morsure.js : « loin » ou « presque ») et à PORTEE cellules au plus de son corps. Pour chacune :
// `annonce`, le S que l'aperçu de la page dit qu'elle prendra ; `dit`, ses mots, « arrive » ou « loin » (ordre-164.mjs, annoncer : le fantôme de la page) ;
// `S`, ce qu'elle prend vraiment en `duree` tics dans une copie de la partie où Azur décide, contre la même copie sans elle (ordre-164.mjs, essayer) ; aucun autre
// ordre du joueur entre-temps. Au plus `--points` promesses par partie ; `--max` (0 : sans borne) arrête la mesure à ce nombre de promesses.
// Au résumé : `promesses` et `tenues` (le critère : 9 sur 10) ; `loin`, et `loinQuiMordent`, celles qui mordent quand l'écran a dit « Trop loin ».
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, mondeDe } from '../../src/jeu/partie.js';
import { defautPortee } from '../../src/interface/portee-morsure.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { annoncer, essayer, trameDe } from './ordre-164.mjs';
import { tirage } from './viser-163.mjs';

const AZUR = 2, PAS = 60, DEBUT = 300, PORTEE = 10, ESSAIS = 8;
/** Une cellule d'Azur révélée, hors de portée, tirée au sort : { x, y, defaut, pres } ; null si ESSAIS tirages n'en trouvent pas. */
function tirer(m, alea) {
  const vue = trameDe(m), R = m.organismes[1].revele, l = [], a = [];
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1) a.push(i); else if (m.proprio[i] === AZUR && R[i] === 1) l.push(i);
  for (let k = 0; k < ESSAIS && l.length > 0; k++) {
    const i = l[Math.floor(alea() * l.length)], x = i % m.L, y = (i - x) / m.L;
    let pres = Infinity; for (const j of a) pres = Math.min(pres, Math.hypot(j % m.L - x, Math.floor(j / m.L) - y));
    if (pres > PORTEE) continue;
    const defaut = defautPortee(vue, { type: 'mordre', cible: AZUR, x, y });
    if (defaut === 'loin' || defaut === 'presque') return { x, y, defaut, pres: +pres.toFixed(1) };
  }
  return null;
}
/** Les Morsures hors de portée de la partie d'écran de la graine `graine`, jusqu'à `points` promesses. */
export function horsDePortee(graine, { points = 4, duree = 150, fin = null, vu = null } = {}) {
  const alea = tirage(1860 + graine), lignes = [], Q = creerPartie(lireLieu('contact'), { graine }); avancerPartie(Q, 1);
  let promesses = 0;
  partieEcranJ2('contact', graine, { duree: fin, suivre: P => {
    const m = mondeDe(P); if (m.tic < DEBUT || m.tic % PAS !== 0 || promesses >= points) return;
    const o = tirer(m, alea); if (o === null) return;
    const c = { type: 'mordre', cible: AZUR, x: o.x, y: o.y }, l = { graine, tic: m.tic, cible: [o.x, o.y], defaut: o.defaut, pres: o.pres, ...annoncer(Q, P, c) };
    if (l.dit === 'arrive' || l.dit === 'loin') l.S = essayer(P, c, duree);
    if (l.dit === 'arrive') promesses++;
    lignes.push(l); vu?.(l);
  } });
  return lignes;
}
/** Le résumé : promesses tenues, et ce que « Trop loin » a dit à tort. */
export function resumer(l) {
  const p = l.filter(o => o.dit === 'arrive'), n = l.filter(o => o.dit === 'loin');
  return { resume: true, morsures: l.length, promesses: p.length, tenues: p.filter(o => o.S > 0).length, loin: n.length, loinQuiMordent: n.filter(o => o.S > 0).length, autres: l.length - p.length - n.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; }, json = args.includes('--json');
  const [a, b] = opt('--graines', '1-20').split('-').map(Number), points = Number(opt('--points', 4)), max = Number(opt('--max', 0)), duree = Number(opt('--duree', 150)), l = [];
  if (![a, b ?? a, points, duree].every(n => Number.isInteger(n) && n > 0) || !Number.isInteger(max)) { console.error('usage : node tools/sondes/morsure-arrive-186.mjs [--graines 1-20] [--points 4] [--max 0] [--duree 150] [--json]'); process.exit(2); }
  for (let g = a; g <= (b ?? a) && !(max > 0 && resumer(l).promesses >= max); g++) for (const o of horsDePortee(g, { points, duree })) { l.push(o); if (json) console.log(JSON.stringify(o)); }
  console.log(JSON.stringify(resumer(l)));
}
