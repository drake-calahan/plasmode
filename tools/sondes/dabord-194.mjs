// Sonde de la décision 194 (f) du J3 (cahier § 0.76) : [D'abord] ralentit-il vraiment l'autre bras ? Un joueur à un plan (plans-contact.mjs) joue Premier contact ;
// à un tic sur 300, s'il a deux épingles qui attirent ou plus, deux copies du monde (la jumelle) jouent les mêmes 120 tics : sans rien, et avec [D'abord] sur l'une
// d'elles. Une ligne JSON par essai : pour chaque autre épingle, les pointes servies vers elle (org.serviesEpingles, la règle) au pouls d'avant (`avant`), puis au second
// pouls après l'ordre, `sans` et `avec` lui.
//   node tools/sondes/dabord-194.mjs [--graines 1-10] [--plans attendre3,vivres]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerJumelle, copierDans, creerJumelle, mondeDe } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { joueurDePlan } from './plans-contact.mjs';

const CASES = 6, POULS = 60, attirent = new Set([1, 2, 4]);   // Prendre, Explorer, Route (OR_ORDRE, trame-format.js) : celles qui font pousser à coup sûr
/** Les pointes servies au dernier pouls, par numéro d'épingle. */
function servies(monde) {
  const o = monde.organismes[1], l = o.etat.intentions, t = o.serviesEpingles, larg = t.length / CASES, r = {};
  l.forEach((e, k) => { if (!attirent.has(e.type)) return; let s = 0; for (let c = 0; c < CASES; c++) s += t[larg * c + k + 1]; r[e.n] = s; });
  return r;
}
export function mesurerDabord(plan, graine, { pas = 300, depuis = 300, fin = null } = {}) {
  let J = null; const l = [];
  partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), suivre: P => {
    const m = mondeDe(P), o = m.organismes[1];
    if (m.tic < depuis || m.tic % pas !== 0 || o.epingleDabord[0] !== 0) return;
    const avant = servies(m), nums = Object.keys(avant).map(Number);
    if (nums.length < 2) return;
    J ??= creerJumelle(P);
    const jouer = c => { copierDans(J, P); if (c !== null) soumettre(J.monde, c); avancerJumelle(J, 2 * POULS); return servies(J.monde); }, sans = jouer(null);
    for (const cible of nums) {
      const avec = jouer({ type: 'prioriser', org: 1, epingle: cible });
      l.push({ plan, graine, tic: m.tic, cible, autres: nums.filter(n => n !== cible).map(n => ({ n, avant: avant[n], sans: sans[n] ?? null, avec: avec[n] ?? null })) });
    }
  } });
  return l;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-10').split('-').map(Number);
  for (const plan of lire('plans', 'attendre3,vivres').split(',')) for (let g = a; g <= b; g++) for (const r of mesurerDabord(plan, g)) console.log(JSON.stringify(r));
}
