// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-1, « né, il se voit ») : l'écran dit-il encore « un reste d'Azur » d'une part qui a repris vie ? Un plan joue Premier contact ;
// à chaque trame où un Appel dit que son bras s'use contre un reste, y a-t-il une cellule grise d'elle à trois cellules au plus des tiennes ? Rend par partie les trames qui le disent
// (`dits`), celles où aucune n'y est depuis plus de douze tics (`faux`), et celles où la dernière vient de tomber (`fin` : le mot tient jusqu'au pas de contact suivant).
//   node tools/sondes/reste-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { estReste } from '../../src/interface/vue-ecran.js';
import { joueurALame } from './recousues-203.mjs';

const PRES = 3, SUITE = 12;
/** Une cellule grise de `org` à trois cellules au plus d'une cellule du joueur. */
function grisePres(v, org) {
  for (let i = 0; i < v.N; i++) {
    if (v.proprio[i] !== org || !estReste(v, i)) continue;
    const x = i % v.W, y = (i - x) / v.W;
    for (let u = Math.max(0, y - PRES); u <= Math.min(v.H - 1, y + PRES); u++) for (let w = Math.max(0, x - PRES); w <= Math.min(v.W - 1, x + PRES); w++) if (v.proprio[u * v.W + w] === 1) return true;
  }
  return false;
}
export function mesurerReste(plan, graine) {
  const J = joueurALame(plan, graine), r = creerRessenti(); let P0, dits = 0, faux = 0, fin = 0, vue = -Infinity; const ou = [];
  partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => {
    J.voir(v, mondeDe(P0)); r.trame(v); const a = r.modele.arrets.find(q => q.cause === 'usure' && q.reste); if (a === undefined) return;
    dits++; if (grisePres(v, a.org)) vue = v.tic; else if (v.tic - vue <= SUITE) fin++; else { faux++; if (ou.length < 5) ou.push(v.tic); }
  } });
  return { plan, graine, dits, faux, fin, ou };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerReste(plan, g)));
}
