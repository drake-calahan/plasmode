// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4) : quand le compte du sucre d'Azur remonte, la condition du panneau dit-elle vrai ? Un plan joue Premier contact ; le panneau
// se calcule à chaque trame (vivres-azur.js), et chaque mot est relu dans le monde : les cellules du corps de son cœur qui ont du sucre sous elles, et les flocons qui le portent.
//   sucre      « Azur a plus de sucre » (207-2, en temps ; avant : « Azur couvre plus de sucre : encore N S ») : depuis moins de six secondes, dix S de plus d'une trame à l'autre sous ses cellules, sur les mêmes flocons, et il en reste plus qu'avant cette hausse ;
//   retrouve   « Un flocon retrouvé » : un flocon de plus, et il l'avait déjà nourri ;   deplus   « Un flocon de plus » : il ne l'avait jamais nourri ;
//   muettes    les hausses de dix S ou plus, d'une trame à l'autre, que le panneau ne dit pas (`compte` : un compte court, qui se dit d'abord ; `memeDuree` : la durée dite n'a pas monté, 207-2).
//   node tools/sondes/verite-sucre-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau } from '../../src/interface/vivres-azur.js';
import { joueurALame } from './recousues-203.mjs';

const AZUR = 2;

/** Une partie : { plan, graine, dits: { mot: trames }, debuts: { mot: fois }, muettes, memeDuree, compte, faux }. */
export function mesurerSucre(plan, graine) {
  const J = joueurALame(plan, graine), s = creerSuiviVivres(), dits = {}, debuts = {}, faux = [], nourris = new Set(); let P0 = null, avant = null, gain = { t: -Infinity, connus: false }, montee = { t: -Infinity, base: 0 }, mot0 = '', muettes = 0, compte = 0, memeDuree = 0;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); const az = m.organismes[AZUR]; if (az === undefined || !(v.vivres[5] >= 0)) return;
    const q = { condition: '', progres: 0, alerte: false }, dite = s.dite; suivreVivres(v, s); vivresAuPanneau(v, s, q); const mot = /plus de sucre|^Un flocon/.test(q.condition) ? q.condition.replaceAll('\u00a0', ' ').replace(/\d+/g, 'N') : '';
    const c = az.etat.coeurs[v.vivres[5]].cellule, lab = m.corps[c], fl = new Set(); let n = 0, S = 0;
    for (let k = 0; k < az.n; k++) { const i = az.liste[k]; if (m.gisement[i] === 0 || (lab !== 0 && m.corps[i] !== 0 && m.corps[i] !== lab)) continue; const r = m.reserve.reduce((a, R) => a + R[i], 0); if (r > 0) { n++; S += r; fl.add(m.gisement[i]); } }
    const x = { t: v.tic, n, S, fl, c: v.vivres[5] }, hausse = avant !== null && Math.ceil(S) - Math.ceil(avant.S) >= 10, neufs = avant === null ? [] : [...fl].filter(f => !avant.fl.has(f));
    if (avant !== null && neufs.length > 0) gain = { t: v.tic, connus: neufs.every(f => nourris.has(f)) };
    if (hausse && neufs.length === 0) montee = { t: v.tic, base: avant.S };
    if (mot !== '') {
      dits[mot] = (dits[mot] ?? 0) + 1; const dire = z => { if (faux.length < 20) faux.push([v.tic, q.condition, z]); };
      if (mot !== mot0) debuts[mot] = (debuts[mot] ?? 0) + 1;
      if (/plus de sucre/.test(mot) && !(v.tic - montee.t < 60 && S > montee.base)) dire([montee.t, montee.base, S]);
      // (le mot d'un flocon dure six secondes ; un compte qui courait l'a pu cacher au début)
      if (/flocon/.test(mot) && (v.tic - gain.t >= 60 || /retrouvé/.test(mot) !== gain.connus)) dire([gain.t, gain.connus]);
      if (Math.abs(v.vivres[2] - Math.ceil(S)) > 1) dire(S);   // (207-2 : le nombre dit est une durée ; ce que la trame porte reste vrai)
    }
    if (hausse && avant.fl.size > 0 && mot === '') { if (v.voies[0] > 0) compte++; else if (s.dite <= dite) memeDuree++; else muettes++; }
    for (const f of fl) nourris.add(f); avant = x; mot0 = mot;
  } });
  return { plan, graine, issue: p.issue.etat, dits, debuts, muettes, memeDuree, compte, faux };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerSucre(plan, g)));
}
