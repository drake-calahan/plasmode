// PLASMODE v2 — décision 257 (d) du cahier du J3 (§ 0.139), lot T2b-20 : tout bras se rétracte. Deux preuves, par des parties entières jouées à l'écran :
// - `--retire rien` : la partie du plan ou de la politique du lieu, sans un retrait de plus. Son empreinte se compare, à l'octet, à celle du code d'avant (tools/sondes/retrait-257.mjs --comparer) ;
// - `--retire tout` : la même, et à chaque pouls il rentre tout son corps, de trois pas du cœur jusqu'aux bouts ; `--retire sec` : à chaque pouls, le plus long bras qui ne porte aucun flocon à manger, touché
//   là où il commence à n'en plus porter. Rentrer ne doit pas donner de sucre : il ne gagne pas plus souvent que `rien`.
//
//   nice node tools/sondes/retrait-257.mjs [--lieu contact] [--plan vivres] [--graines 4461-4470] [--retire rien|tout|sec] [--fin N]     une ligne JSON par partie
//   node tools/sondes/retrait-257.mjs --comparer avant.jsonl apres.jsonl          combien d'empreintes diffèrent ; code 1 s'il y en a
//   node tools/sondes/retrait-257.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import * as branche from '../../src/logique/branche.js';   // (entier : le code d'avant 257 n'a pas brancheVive, et ne sert qu'à `--retire rien`)

const POULS = 60;
/** Où il touche son corps à ce pouls : la première cellule de chaque part de son corps, à trois pas de son cœur. */
export function partout(monde, org) {
  const pas = branche.pasDuCoeur(monde, org).slice(), l = [], pris = new Uint8Array(monde.N);
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if (pas[i] !== branche.RAYON_COEUR + 1 || pris[i] !== 0) continue; l.push(i);
    const file = [i]; pris[i] = 1; for (let q = 0; q < file.length; q++) for (let d = 0; d < 8; d++) { const j = file[q] + monde.voisin[d]; if (monde.proprio[j] === org.id && pas[j] > branche.RAYON_COEUR && pris[j] === 0) { pris[j] = 1; file.push(j); } }
  }
  return l;
}
/** Le plus long bras qui ne porte aucun flocon où il reste à manger : la cellule où il commence, ou null. Un toucher sur sept cellules suffit à le trouver. */
export function leSec(monde, org) {
  const G = monde.etat.gisements; let mieux = null, long = 0;
  for (let a = 0; a < org.n; a += 7) {
    const c = org.liste[a], n = branche.brancheMorte(monde, org, c) || branche.brancheVive(monde, org, c), l = monde.travail.branche.cellules; if (n <= long) continue;
    let mange = false; for (let b = 0; b < n; b++) { const g = monde.gisement[l[b]]; if (g !== 0 && G[g].reste > 0) mange = true; if (monde.rendue[l[b]] !== 0) mange = true; }
    if (!mange) { mieux = c; long = n; }
  }
  return mieux;
}
export function jouer(plan, graine, { lieu = 'contact', retire = 'rien', fin = null } = {}) {
  let touchers = 0;
  const suivre = retire === 'rien' ? null : P => {
    const M = mondeDe(P), org = M.organismes[1]; if (M.tic % POULS !== 0 || org === undefined || org.n < 10) return;
    const ou = retire === 'tout' ? partout(M, org) : [leSec(M, org)].filter(i => i !== null);
    for (const i of ou) { touchers++; soumettreJoueur(P, { type: 'rendre', x: i % M.L, y: Math.floor(i / M.L) }); }
  };
  const r = partieEcranJ2(lieu, graine, { duree: fin, suivre, ...(plan === null ? null : { decider: joueurDePlan(plan) }) });
  return { lieu, plan: plan ?? 'lieu', graine, retire, etat: r.issue.etat, cause: r.issue.cause, tic: r.issue.tic, touchers, soumises: r.soumises, cellules: r.cellules, empreinte: r.empreinte };
}
const lire = f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)), cle = l => `${l.lieu} ${l.plan} ${l.graine} ${l.retire}`;
export function comparer(avant, apres) {
  const A = new Map(avant.map(l => [cle(l), l])), r = { parties: 0, seules: 0, pareilles: 0, differentes: [], rendent: 0 };
  for (const l of apres) { const a = A.get(cle(l)); if (a === undefined) { r.seules++; continue; } r.parties++; if ((l.soumises?.rendre ?? 0) > 0) r.rendent++; if (a.empreinte === l.empreinte && a.tic === l.tic) r.pareilles++; else r.differentes.push(cle(l)); }
  return r;
}
export function resumer(lignes) {
  const g = {}; for (const l of lignes) { const q = g[`${l.lieu} ${l.plan} ${l.retire}`] ??= { parties: 0, gagnees: 0, touchers: 0, tics: [] }; q.parties++; if (l.etat === 'gagne') { q.gagnees++; q.tics.push(l.tic); } q.touchers += l.touchers; }
  for (const q of Object.values(g)) { q.tics.sort((a, b) => a - b); q.ticMedian = q.tics[q.tics.length >> 1] ?? null; delete q.tics; }
  return g;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf(`--${n}`); return i < 0 ? d : a[i + 1]; };
  if (a[0] === '--comparer') { const r = comparer(lire(a[1]), lire(a[2])); console.log(JSON.stringify(r)); if (r.differentes.length > 0 || r.parties === 0) process.exitCode = 1; }
  else if (a[0] === '--resumer') console.log(JSON.stringify(resumer(a.slice(1).flatMap(lire)), null, 1));
  else {
    const [g0, g1] = opt('graines', '4461-4462').split('-').map(Number), lieu = opt('lieu', 'contact'), plan = opt('plan', lieu === 'contact' ? 'vivres' : 'lieu');
    for (let g = g0; g <= (g1 ?? g0); g++) console.log(JSON.stringify(jouer(plan === 'lieu' ? null : plan, g, { lieu, retire: opt('retire', 'rien'), fin: opt('fin', null) === null ? null : +opt('fin') })));
  }
}
