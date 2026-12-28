// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4), refaite par la décision 253 (d) : l'Objectif dit combien de flocons nourrissent le cœur d'Azur ; dit-il vrai ? Un plan joue Premier
// contact ; le panneau se calcule à chaque trame (vivres-azur.js), et chaque phrase est relue dans le monde : les flocons qui ont du sucre sous le corps de son cœur.
//   le compte  « Son cœur mange sur N flocons. », « Un seul flocon nourrit son cœur. », « Il ne lui reste qu'un flocon. » : N est entre le moins et le plus de flocons qu'elle a eus ces trois dernières secondes (un flocon n'est dit perdu qu'après trois secondes) ;
//              (260 d) quand il a de quoi manger jusqu'à la fin, la même chose : « Elle en a N, assez jusqu'à 0:00. », « Il ne lui reste qu'un flocon, il durera. », ou, si elle n'en a jamais eu qu'un, « Un seul lui suffit jusqu'à 0:00. » ;
//   nouveau    « Son cœur mange de nouveau » : un flocon le nourrit, et juste avant aucun ;   deplus   « Son cœur a un flocon de plus » : il en avait déjà un (décision 244).
//   Avant 253 (d), la même sonde relisait « Azur couvre plus de sucre » et les S de chaque phrase : l'Objectif ne dit plus de sucre (relevé d'alors : docs/v2/s1/releves/t2b5-verite.jsonl).
//   node tools/sondes/verite-sucre-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau, PERTE_SURE } from '../../src/interface/vivres-azur.js';
import { joueurALame } from './recousues-203.mjs';

const AZUR = 2;

/** Une partie : { plan, graine, dits: { mot: trames }, justes, faux, exemples }. */
export function mesurerCompte(plan, graine) {
  const J = joueurALame(plan, graine), s = creerSuiviVivres(), dits = {}, exemples = [], passe = []; let P0 = null, avant = null, gain = { t: -Infinity, rien: false }, justes = 0, faux = 0;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); const az = m.organismes[AZUR]; if (az === undefined || !(v.vivres[5] >= 0)) return;
    const q = { condition: '', progres: 0, alerte: false }; suivreVivres(v, s); vivresAuPanneau(v, s, q); const mot = q.condition.replaceAll('\u00a0', ' ').replace(/^Prive-la de flocons, 6 s de suite. /, '');
    const c = az.etat.coeurs[v.vivres[5]].cellule, lab = m.corps[c], fl = new Set();
    for (let k = 0; k < az.n; k++) { const i = az.liste[k]; if (m.gisement[i] === 0 || (lab !== 0 && m.corps[i] !== 0 && m.corps[i] !== lab)) continue; if (m.reserve.reduce((a, R) => a + R[i], 0) > 0) fl.add(m.gisement[i]); }
    if (avant !== null && [...fl].some(f => !avant.has(f))) gain = { t: v.tic, rien: avant.size === 0 };
    passe.push([v.tic, fl]); while (passe[0][0] < v.tic - PERTE_SURE - 1) passe.shift();
    if (mot !== '') {
      const cle = mot.replace(/\d+/g, 'N'), tous = new Set(passe.flatMap(([, f]) => [...f])), moins = Math.min(...passe.map(([, f]) => f.size)); let vrai = true;
      if (/reste qu'un|seul flocon|[Uu]n seul lui suffit|mange sur|[Ee]lle en a \d|flocon de plus/.test(mot)) { const n = /qu'un|seul flocon|un seul lui/i.test(mot) ? 1 : +(mot.match(/\d+(?= flocons| en tout)|(?<=elle en a )\d+/i)?.[0] ?? NaN); vrai = n >= moins && n <= tous.size; }
      else if (!/de nouveau/.test(mot)) vrai = false;   // une phrase que la sonde ne connaît pas n'est pas relue : elle compte comme fausse
      if (/de plus|de nouveau/.test(mot)) vrai = vrai && v.tic - gain.t < 60 && /de nouveau/.test(mot) === gain.rien;
      dits[cle] = (dits[cle] ?? 0) + 1; if (vrai) justes++; else { faux++; if (exemples.length < 12) exemples.push([v.tic, mot, moins, tous.size]); }
    }
    avant = fl;
  } });
  return { plan, graine, issue: p.issue.etat, dits, justes, faux, exemples };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerCompte(plan, g)));
}
