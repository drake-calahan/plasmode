// Sonde de la décision 194 (f) du J3 (cahier § 0.76) : [D'abord] ralentit-il vraiment l'autre bras ? Un joueur à un plan (plans-contact.mjs) joue Premier contact ;
// à un tic sur 300, s'il a deux épingles qui attirent ou plus, deux copies du monde (la jumelle) jouent les mêmes 120 tics : sans rien, et avec [D'abord] sur l'une
// d'elles. Une ligne JSON par essai : pour chaque autre épingle, les pointes servies vers elle (org.serviesEpingles, la règle) au pouls d'avant (`avant`), puis au second
// pouls après l'ordre, `sans` et `avec` lui. `--neuve` : un Appel tout neuf passe d'abord (la bulle « Prendre d'abord », « Explorer d'abord »), vers chaque flocon
// révélé et vers trois points de sol nu, là où la règle l'accepte ; `cible` dit alors où, et `tot` les pointes du premier pouls.
//   node tools/sondes/dabord-194.mjs [--graines 1-10] [--plans attendre3,vivres] [--neuve]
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
export function mesurerDabord(plan, graine, { pas = 300, depuis = 300, fin = null, neuve = false } = {}) {
  let J = null; const l = [];
  partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), suivre: P => {
    const m = mondeDe(P), o = m.organismes[1];
    if (m.tic < depuis || m.tic % pas !== 0 || o.epingleDabord[0] !== 0) return;
    const avant = servies(m), nums = Object.keys(avant).map(Number);
    if (nums.length < (neuve ? 1 : 2)) return;
    J ??= creerJumelle(P);
    const jouer = c => { copierDans(J, P); if (c !== null) soumettre(J.monde, c); avancerJumelle(J, 2 * POULS); return servies(J.monde); }, sans = jouer(null);
    const autresQue = (cible, avec) => nums.filter(n => n !== cible).map(n => ({ n, avant: avant[n], sans: sans[n] ?? null, avec: avec[n] ?? null }));
    if (neuve) {
      const lieux = [], L = m.L;
      for (let g = 1; g < m.etat.gisements.length; g++) { const f = m.etat.gisements[g]; if (f.reste > 0 && o.revele[Math.round(f.y) * L + Math.round(f.x)] === 1) lieux.push({ x: Math.round(f.x), y: Math.round(f.y), typeAppel: 'gisement' }); }
      for (let i = (m.tic * 7) % 211, k = 0; i < m.N && k < 3; i += 1373) if (o.revele[i] === 1 && m.mur[i] === 0 && m.proprio[i] === 0 && m.gisement[i] === 0) { lieux.push({ x: i % L, y: (i - i % L) / L, typeAppel: 'etendue' }); k++; }
      for (const c of lieux) {
        copierDans(J, P); soumettre(J.monde, { type: 'appeler', org: 1, ...c }); avancerJumelle(J, 1);
        const pose = J.monde.organismes[1].etat.intentions.find(e => !o.etat.intentions.some(a => a.n === e.n)); if (pose === undefined) continue;
        soumettre(J.monde, { type: 'prioriser', org: 1, epingle: pose.n }); avancerJumelle(J, POULS - 1); const tot = servies(J.monde); avancerJumelle(J, POULS);
        l.push({ plan, graine, tic: m.tic, neuve: c.typeAppel, cible: [c.x, c.y], servie: servies(J.monde)[pose.n] ?? null, autres: autresQue(0, servies(J.monde)).map(a => ({ ...a, tot: tot[a.n] ?? null })) });
      }
      return;
    }
    for (const cible of nums) {
      const avec = jouer({ type: 'prioriser', org: 1, epingle: cible });
      l.push({ plan, graine, tic: m.tic, cible, autres: autresQue(cible, avec) });
    }
  } });
  return l;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-10').split('-').map(Number);
  for (const plan of lire('plans', 'attendre3,vivres').split(',')) for (let g = a; g <= b; g++) for (const r of mesurerDabord(plan, g, { neuve: process.argv.includes('--neuve') })) console.log(JSON.stringify(r));
}
