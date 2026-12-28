// Sonde de la décision 249 (c), 1, du J3 (cahier, § 0.131), lot T2b-19 : « encore 445 S » peut-il se dire en temps ? Le nombre est le sucre qui reste sous les cellules d'Azur (champ 51). Un temps se dit
// si, quand rien ne change, il est vrai à 15 % près. À chaque seconde, l'écran le calculerait de ce qui a fondu dans les `fenetre` dernières secondes ; on le compare à ce qui fond vraiment ensuite.
// « Rien ne change » : même cœur, mêmes flocons, aucune hausse, aucune chute d'un coup (une coupe, un bras perdu) ; une suite dure 20 s au moins après le moment jugé.
//   node tools/sondes/temps-vivres-249.mjs [--graines 1-10] [--plans vivres,trancher,assaut,attendre3] [--json]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { joueurALame } from './recousues-203.mjs';

const FENETRES = [6, 12, 30], SUITE = 20, JUSTE = 0.15;

/** Une partie : { plan, graine, L } ; L : à chaque seconde, [tic, S sous elle, flocons, cœur]. */
export function releverVivres(plan, graine) {
  const J = joueurALame(plan, graine), L = []; let P0 = null;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => { J.voir(v, mondeDe(P0)); if (v.tic % 10 === 0 && v.vivres[3] >= 0) L.push([v.tic, v.vivres[2], v.vivres[3], v.vivres[5]]); } });
  return { plan, graine, etat: p?.etat ?? null, L };
}
export { FENETRES, SUITE, JUSTE };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (n, d) => { const k = process.argv.indexOf(`--${n}`); return k < 0 ? d : process.argv[k + 1]; }, [a, b] = lire('graines', '1-10').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= (b ?? a); g++) console.log(JSON.stringify(releverVivres(plan, g)));
}
