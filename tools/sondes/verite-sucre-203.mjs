// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4) : quand le compte du sucre d'Azur remonte, la condition du panneau dit-elle vrai ? Un plan joue Premier contact ; le panneau
// se calcule à chaque trame (vivres-azur.js), et chaque mot est relu dans le monde : les cellules du corps de son cœur qui ont du sucre sous elles, et les flocons qui le portent.
//   sucre      « Azur couvre plus de sucre » : depuis moins de six secondes, dix S de plus d'une trame à l'autre sous ses cellules, sur les mêmes flocons, et il en reste plus qu'avant cette hausse ;
//   nouveau    « Son cœur mange de nouveau » : un flocon le nourrit, et juste avant aucun ;   deplus   « Son cœur a un flocon de plus » : il en avait déjà un (décision 244 ; avant, « Un flocon retrouvé » : il l'avait déjà nourri) ;
//   muettes    les hausses de dix S ou plus, d'une trame à l'autre, que le panneau ne dit pas (`compte` : un compte court, qui se dit d'abord).
//   node tools/sondes/verite-sucre-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau } from '../../src/interface/vivres-azur.js';
import { joueurALame } from './recousues-203.mjs';

const AZUR = 2;

/** Une partie : { plan, graine, dits: { mot: trames }, debuts: { mot: fois }, muettes, compte, faux }. */
export function mesurerSucre(plan, graine) {
  const J = joueurALame(plan, graine), s = creerSuiviVivres(), dits = {}, debuts = {}, faux = []; let P0 = null, avant = null, gain = { t: -Infinity, rien: false }, montee = { t: -Infinity, base: 0 }, mot0 = '', muettes = 0, compte = 0;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); const az = m.organismes[AZUR]; if (az === undefined || !(v.vivres[5] >= 0)) return;
    const q = { condition: '', progres: 0, alerte: false }; suivreVivres(v, s); vivresAuPanneau(v, s, q); const mot = q.condition.replaceAll('\u00a0', ' ').replace(/\d+/g, 'N');
    const c = az.etat.coeurs[v.vivres[5]].cellule, lab = m.corps[c], fl = new Set(); let n = 0, S = 0;
    for (let k = 0; k < az.n; k++) { const i = az.liste[k]; if (m.gisement[i] === 0 || (lab !== 0 && m.corps[i] !== 0 && m.corps[i] !== lab)) continue; const r = m.reserve.reduce((a, R) => a + R[i], 0); if (r > 0) { n++; S += r; fl.add(m.gisement[i]); } }
    const x = { t: v.tic, n, S, fl, c: v.vivres[5] }, hausse = avant !== null && Math.ceil(S) - Math.ceil(avant.S) >= 10, neufs = avant === null ? [] : [...fl].filter(f => !avant.fl.has(f));
    if (avant !== null && neufs.length > 0) gain = { t: v.tic, rien: avant.fl.size === 0 };
    if (hausse && neufs.length === 0) montee = { t: v.tic, base: avant.S };
    if (mot !== '') {
      dits[mot] = (dits[mot] ?? 0) + 1; const dire = z => { if (faux.length < 20) faux.push([v.tic, q.condition, z]); };
      if (mot !== mot0) debuts[mot] = (debuts[mot] ?? 0) + 1;
      if (/sucre/.test(mot) && !(v.tic - montee.t < 60 && S > montee.base)) dire([montee.t, montee.base, S]);
      // (le mot d'un flocon dure six secondes ; un compte qui courait l'a pu cacher au début)
      if (/flocon|de nouveau/.test(mot) && (v.tic - gain.t >= 60 || /de nouveau/.test(mot) !== gain.rien)) dire([gain.t, gain.rien]);
      if (Math.abs(+q.condition.match(/(\d+)\u00a0S/)[1] - Math.ceil(S)) > 1) dire(S);
    }
    if (hausse && avant.fl.size > 0 && mot === '') { if (v.voies[0] > 0) compte++; else muettes++; }
    avant = x; mot0 = mot;
  } });
  return { plan, graine, issue: p.issue.etat, dits, debuts, muettes, compte, faux };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerSucre(plan, g)));
}
