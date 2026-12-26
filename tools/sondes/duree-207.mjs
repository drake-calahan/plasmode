// PLASMODE v2 — décision 207-2 (cahier du J3, § 0.89 ; docs/v2/s1/lot-t2b-2.md) : « Son cœur a encore à manger pour 6 min », « attendre ne suffira pas » :
// ce que l'écran en dit est-il vrai ? Des joueurs qui n'ont qu'un plan (plans-contact.mjs) jouent Premier contact ; la sonde lit la phrase du panneau, seconde après seconde, et ce qui arrive.
// Une ligne JSON par partie : `s`, toutes les PAS secondes où la phrase se dit, [secondes, son état (0 ou 1 ; 2 dans les relevés d'avant : « Trop tard pour l'affamer », ôté), la durée dite en secondes] ; `vide`, les secondes où son cœur n'a plus rien
// sous lui ; `sauts`, celles où ce qu'il a saute (un flocon de plus ou de moins, un bras tranché, on le presse : plus de 5 S d'un tic à l'autre) ; l'issue et sa seconde.
//   node tools/sondes/duree-207.mjs [--plans vivres,attendre] [--graines 1701-1710]
//   node tools/sondes/duree-207.mjs --resumer f.jsonl [g.jsonl …]     les deux bornes : tous, ceux qui agissent, ceux qui attendent, puis plan par plan
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan, PLANS } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau } from '../../src/interface/vivres-azur.js';
import { VI_RESTE, VI_FLOCONS, VI_COEUR, VO_PRESSION } from '../../src/interface/lecteur-trame.js';

const PAS = 5, FIN = 600;
/** La phrase telle qu'elle s'écrit : [état, secondes], ou null quand elle dit autre chose (le siège, la pression, un flocon de plus). */
export function lirePhrase(t) {
  const d = /pour (\d+)\u00a0(s|min)|plus que (\d+)\u00a0(s|min) à manger/.exec(t); if (d === null) return null;
  return [t.endsWith('attendre ne suffira pas.') ? 1 : 0, Number(d[1] ?? d[3]) * ((d[2] ?? d[4]) === 'min' ? 60 : 1)];
}
export function relever(plan, graine, { duree = null } = {}) {
  const s = [], vide = [], sauts = [], S = suivreEcran('contact', { suit: PLANS[plan].suit === true }), V = creerSuiviVivres(), p = { condition: '', progres: 0, alerte: false };
  let flocons = 0, avant = -1;
  const r = partieEcranJ2('contact', graine, { duree, decider: joueurDePlan(plan), suivre: S.suivre, voir: v => {
    S.voir(v); suivreVivres(v, V); const M = v.vivres; if (M[VI_COEUR] < 0) return;
    const t = v.tic / 10, x = M[VI_RESTE];
    if (x === 0 && avant > 0) vide.push(t);
    if (((avant >= 0 && Math.abs(x - avant) > 5) || (x > 0 && (M[VI_FLOCONS] !== flocons || v.voies[VO_PRESSION] > 0))) && !(t - sauts.at(-1) < 1)) sauts.push(t);
    avant = x; flocons = M[VI_FLOCONS];
    if (v.tic % (10 * PAS) !== 0 || x === 0) return;
    p.condition = ''; vivresAuPanneau(v, V, p); const d = lirePhrase(p.condition); if (d !== null) s.push([t, ...d]);
  } });
  return { plan, graine, etat: r.issue.etat, cause: r.issue.cause, fin: r.issue.tic / 10, vide, sauts, s };
}

const mediane = l => (l.length === 0 ? null : l.sort((a, b) => a - b)[l.length >> 1]);
/** Les deux bornes sur des parties relevées. `tard` et `attendre` : la première fois que la phrase se dit dans une partie, « démentie » si son cœur se vide quand même avant 0:00 ; une partie
 * finie avant (gagnée ou perdue autrement) ne dit rien. `instants` : pareil, à chaque relevé. `duree` : l'erreur de la durée dite, quand il se vide sans un saut d'ici là. */
export function resumer(parties) {
  const r = { parties: 0, tard: [0, 0], instants: [0, 0], attendre: [0, 0], restait: [], erreurs: [], parPartie: [], changements: [] };
  for (const p of parties) {
    r.parties++; let vus = 0, change = 0, avant = null; const e = [];
    for (const [t, etat, sec] of p.s) {
      const vide = p.vide.find(x => x > t), su = vide !== undefined || p.fin >= FIN - 1;
      if (avant !== null && avant !== etat) change++; avant = etat;
      if (etat === 2 && su) { r.instants[1]++; if (vide !== undefined) r.instants[0]++; }
      if (etat > 0 && (vus & 1 << etat) === 0) { vus |= 1 << etat; const l = etat === 2 ? r.tard : r.attendre; if (etat === 2) r.restait.push(FIN - t); if (su) { l[1]++; if (vide !== undefined) l[0]++; } }
      if (vide !== undefined && vide - t >= 20 && !p.sauts.some(x => x >= t && x <= vide)) e.push(Math.abs(sec - (vide - t)) / (vide - t));
    }
    r.erreurs.push(...e); if (e.length > 0) r.parPartie.push(mediane(e)); r.changements.push(change);
  }
  const pct = x => (x === null ? null : Math.round(1000 * x) / 10);
  return { parties: r.parties, tard: r.tard, instants: r.instants, restait: mediane(r.restait), attendre: r.attendre, erreur: pct(mediane(r.erreurs)), instantsDuree: r.erreurs.length, erreurParPartie: pct(mediane(r.parPartie)), partiesDuree: r.parPartie.length, changements: mediane(r.changements) };
}
/** Qui agit et qui attend se jugent à part (la règle de 207-2) : ceux qui attendent ne démentent presque jamais une phrase qui décourage, et cachaient les autres. */
export function groupes(l) {
  const attend = p => p.plan.startsWith('attendre'), plans = [...new Set(l.map(p => p.plan))];
  return [['tous', l], ['agissent', l.filter(p => !attend(p))], ['attendent', l.filter(attend)], ...plans.map(plan => [plan, l.filter(p => p.plan === plan)])];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; }, k = process.argv.indexOf('--resumer');
  if (k >= 0) {
    const l = process.argv.slice(k + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))).filter(x => x.plan);
    for (const [plan, q] of groupes(l)) if (q.length > 0) console.log(JSON.stringify({ plan, ...resumer(q) }));
  } else {
    const [a, b = a] = lire('graines', '1701-1702').split('-').map(Number);
    for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(relever(plan, g)));
  }
}
