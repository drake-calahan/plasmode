// PLASMODE v2 — lot T3-6, décision 256 (b) 3 : entre 3:00 et l'examen, quels gestes du joueur changent la suite, et combien de temps passe sans un seul ? (docs/v2/s1/lot-t3-6.md)
//
//   nice -n 10 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/gestes-t36.mjs <a-b> [--places A,A+garde,…] [--jeu <jeu>]
//
// La partie se joue une fois ; son journal se rejoue ensuite sans un geste, un par un (un geste : les ordres d'un même tic), et tout le reste tel quel. Le geste compte si, sans lui, le stock à l'examen baisse
// de 5 P ou si la partie gagnée se perd. Les ordres suivants gardent leur épingle : un ordre qui vise une épingle née du geste ôté tombe avec lui, les autres suivent la leur sous son nouveau numéro.
// Une ligne par partie : place, graine, gagne, stock, gestes : [[tic, ordres, P perdus sans lui, 1 s'il fait perdre la partie]], trou : le plus long moment sans geste qui compte, en secondes, et son début.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, evenements, instantanePartie, journal, mondeDe, restaurerPartie, soumettreJoueur } from '../../src/jeu/partie.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { populationColonie } from '../../src/logique/retenue.js';
import * as T34 from './carmin-t34.mjs';
import { placeDe } from './carmin-t36.mjs';

export const DEBUT = 1800, BAISSE = 5;
const CREENT = new Set(['appeler', 'relier', 'route', 'tenir']);

/** Le plus long moment sans geste qui compte, de `debut` à `fin` : [secondes, son premier tic]. */
export function plusLongTrou(tics, debut, fin) {
  let a = debut, trou = [0, debut]; for (const t of [...tics.filter(q => q >= debut && q < fin), fin]) { if (t - a > trou[0]) trou = [t - a, a]; a = t; }
  return [trou[0] / 10, trou[1]];
}
// (l'état à l'examen : le stock que l'objectif compte, et s'il est tenu)
const lire = (P, but) => { const m = mondeDe(P), o = m.organismes[1], s = o && o.n > 0 && etatPartie(P).etat !== 'perdu' || etatPartie(P).cause === 'objectif' ? stockCompte(m, o, T34.P_) : 0, n = [T34.C1, T34.C2].map(c => populationColonie(m, c + 1)); return { stock: s, gagne: s >= but && Math.min(...n) >= 60 ? 1 : 0 }; };
const epingles = P => mondeDe(P).organismes[1]?.etat.intentions ?? [];
/** Joue le journal J depuis P jusqu'à l'examen, sans le geste du tic `sans` ; `noms` : le numéro de chaque épingle du journal dans cette partie-ci. `voir(P, tic)` avant chaque geste. */
function rejouer(P, J, fin, but, { sans = -1, noms = new Map(), nees = new Map(), voir = null } = {}) {
  let k = 0; const t0 = mondeDe(P).tic; while (k < J.length && J[k].tic < t0) k++;
  while (mondeDe(P).tic < fin) {
    const t = mondeDe(P).tic; if (voir !== null && k < J.length && J[k].tic === t) voir(P, t);
    const avant = mondeDe(P).organismes[1]?.etat.numeroIntention ?? 0, faits = [];
    for (; k < J.length && J[k].tic === t; k++) {
      if (t === sans) continue; const c = { ...J[k].commande }; delete c.org;
      if (c.epingle !== undefined) { const n = noms.get(c.epingle); if (n === undefined) continue; c.epingle = n; }
      soumettreJoueur(P, c); if (CREENT.has(c.type) || c.type === 'remplacer') faits.push(k);
    }
    if (avancerPartie(P, 1) === 0) break; evenements(P);
    // (les épingles nées à ce tic, dans l'ordre des ordres : la même place, un numéro plus grand)
    if (faits.length > 0) { const n = epingles(P).filter(e => e.n > avant).sort((a, b) => a.n - b.n); let q = 0; for (const f of faits) { const c = J[f].commande, e = n.findIndex((x, r) => r >= q && (c.x === undefined || (Math.abs(x.x - c.x) <= 1 && Math.abs(x.y - c.y) <= 1))); if (e >= 0) { q = e + 1; if (sans < 0) nees.set(f, n[e].n); if (nees.has(f)) noms.set(nees.get(f), n[e].n); } } }
    if (etatPartie(P).etat !== 'enCours') break;
  }
  return lire(P, but);
}
/** Les gestes d'une partie, chacun ôté à son tour. */
export function gestesDe(place, jeu, graine) {
  const p = placeDe(place); process.env.PLACES = JSON.stringify(p); let partie = null; const but = p.but ?? 100;
  T34.jouer('ecran', 'course', graine, { jeu, voirChaque: P => { partie = P; } });
  const J = journal(partie), lieu = T34.lieuDe('course'), fin = lieu.objectif.a, vrai = lire(partie, but), nees = new Map(), points = [];
  const temoin = rejouer(creerPartie(lieu, { graine }), J, fin, but, { nees, voir: (P, t) => { if (t >= DEBUT) points.push([t, instantanePartie(P)]); } });
  const gestes = points.map(([t, I]) => {
    // (les épingles nées avant ce tic gardent leur numéro)
    const noms = new Map(); for (const [k, n] of nees) if (J[k].tic < t) noms.set(n, n);
    const r = rejouer(restaurerPartie(lieu, I), J, fin, but, { sans: t, noms, nees }), types = J.filter(q => q.tic === t).map(q => q.commande.type);
    return [t, types.join('+'), Math.round(10 * (temoin.stock - r.stock)) / 10, temoin.gagne === 1 && r.gagne === 0 ? 1 : 0];
  });
  return { place, jeu, graine, gagne: vrai.gagne, stock: Math.round(10 * vrai.stock) / 10, rejoue: Math.round(10 * temoin.stock) / 10, gestes, trou: plusLongTrou(gestes.filter(q => q[2] >= BAISSE || q[3] === 1).map(q => q[0]), DEBUT, fin) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), places = opt('--places', 'A').split(','), jeu = opt('--jeu', 'sud-phrase-relais-t78-d30-l66-pare-coud-fuit-juste-s90-relie-va-tranche');
  if (g === null || globalThis.T34 === undefined || places.some(p => placeDe(p) === null) || T34.jeuDe(jeu) === null) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/gestes-t36.mjs <a-b> [--places A,…] [--jeu <jeu>]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const p of places) console.log(JSON.stringify(gestesDe(p, jeu, k)));
}
