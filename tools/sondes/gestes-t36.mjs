// PLASMODE v2 — lot T3-6, décision 256 (b) 3 : entre 3:00 et l'examen, quels gestes du joueur changent la suite, et combien de temps passe sans un seul ? (docs/v2/s1/lot-t3-6.md)
//
//   nice -n 10 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/gestes-t36.mjs <a-b|a,b,…> [--places A,A+garde,…] [--jeu <jeu>] [--temoin]
//
// La partie se joue une fois ; son journal se rejoue ensuite sans un geste, un par un (un geste : les ordres d'un même tic), et tout le reste tel quel. Le geste compte si, sans lui, le stock à l'examen baisse
// de 5 P ou si la partie gagnée se perd. Rejoué en entier, le journal rend la partie jouée (`rejoue` = `stock`, `tombes` = 0) : les épingles y gardent leur numéro. Un geste ôté décale les numéros : une épingle
// se reconnaît alors à sa place (une case près) et à sa naissance (un pouls près : [Remplacer] pose la sienne un pouls après l'ordre) ; un ordre qui vise une épingle qui n'est pas née tombe avec elle.
// `blanc` : [stock, tenu, ordres tombés] de la partie reprise au premier geste après 3:00 sans rien ôter, la même encore. `--temoin` : ces deux reprises seules.
// Une ligne par partie : place, graine, gagne, stock, gestes : [[tic, ordres, P perdus sans lui, 1 s'il fait perdre la partie, ordres tombés avec lui]], trou : le plus long moment sans geste qui compte, en secondes, et son début.
import { pathToFileURL } from 'node:url';
import { avancerPartie, choisirCarte, creerPartie, etatPartie, evenements, instantanePartie, journal, mondeDe, restaurerPartie, soumettreJoueur } from '../../src/jeu/partie.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { populationColonie } from '../../src/logique/retenue.js';
import * as T34 from './carmin-t34.mjs';
import { placeDe } from './carmin-t36.mjs';

export const DEBUT = 1800, BAISSE = 5;
const POULS = 60;

/** Le plus long moment sans geste qui compte, de `debut` à `fin` : [secondes, son premier tic]. */
export function plusLongTrou(tics, debut, fin) {
  let a = debut, trou = [0, debut]; for (const t of [...tics.filter(q => q >= debut && q < fin), fin]) { if (t - a > trou[0]) trou = [t - a, a]; a = t; }
  return [trou[0] / 10, trou[1]];
}
// (l'état à l'examen : le stock que l'objectif compte, et s'il est tenu ; perdue faute de stock, la partie garde son compte ; perdue autrement, elle vaut 0)
const lire = (P, but) => { const m = mondeDe(P), o = m.organismes[1], e = etatPartie(P), s = o && o.n > 0 && (e.etat !== 'perdu' || e.cause === 'stockInsuffisant') ? stockCompte(m, o, T34.P_) : 0, n = [T34.C1, T34.C2].map(c => populationColonie(m, c + 1)); return { stock: s, gagne: s >= but && Math.min(...n) >= 60 ? 1 : 0 }; };
const epingles = P => mondeDe(P).organismes[1]?.etat.intentions ?? [], numero = P => mondeDe(P).organismes[1]?.etat.numeroIntention ?? 0;
/** Joue le journal J depuis P jusqu'à la fin de la partie. `nees` : [numéro, tic, x, y] de chaque épingle du journal entier. Sans `sans`, il les note ; avec `sans`, le geste de ce tic ne se joue pas et les
 *  ordres suivants retrouvent leur épingle dans `nees`. `voir(P, tic)` avant chaque geste. Rend le stock, s'il est tenu, et les ordres tombés faute d'épingle. */
function rejouer(P, J, fin, but, { sans = -1, nees = [], voir = null } = {}) {
  const t0 = mondeDe(P).tic, noms = new Map(), anciennes = numero(P); let k = 0, tombes = 0; while (k < J.length && J[k].tic < t0) k++;
  while (mondeDe(P).tic <= fin) {
    const t = mondeDe(P).tic, avant = numero(P); if (voir !== null && k < J.length && J[k].tic === t) voir(P, t);
    for (; k < J.length && J[k].tic === t; k++) {
      if (t === sans) continue; const c = { ...J[k].commande }; delete c.org; if (c.type === 'pioche') { choisirCarte(P, { carte: c.carte }); continue; } // (la pioche de fin de lieu met la partie en pause)
      if (sans >= 0 && c.epingle !== undefined && c.epingle > anciennes) { const n = noms.get(c.epingle); if (n === undefined) { tombes++; continue; } c.epingle = n; }
      if (sans < 0 && c.epingle !== undefined && !nees.some(q => q[0] === c.epingle)) tombes++;
      soumettreJoueur(P, c);
    }
    if (avancerPartie(P, 1) === 0) break; evenements(P);
    if (numero(P) > avant) for (const e of epingles(P)) if (e.n > avant) {
      if (sans < 0) { nees.push([e.n, t, e.x, e.y]); continue; }
      let q = null; for (const w of nees) if (w[0] > anciennes && !noms.has(w[0]) && Math.abs(w[1] - t) <= POULS && Math.abs(w[2] - e.x) <= 1 && Math.abs(w[3] - e.y) <= 1 && (q === null || Math.abs(w[1] - t) < Math.abs(q[1] - t))) q = w;
      if (q !== null) noms.set(q[0], e.n);
    }
    if (etatPartie(P).etat !== 'enCours') break;
  }
  return { ...lire(P, but), tombes };
}
const dixieme = v => Math.round(10 * v) / 10;
/** Les gestes d'une partie, chacun ôté à son tour (ou, `temoin`, le journal entier seul). */
export function gestesDe(place, jeu, graine, temoinSeul = false) {
  const p = placeDe(place); process.env.PLACES = JSON.stringify(p); let partie = null; const but = p.but ?? 100;
  T34.jouer('ecran', 'course', graine, { jeu, voirChaque: P => { partie = P; } });
  const J = journal(partie), lieu = T34.lieuDe('course'), fin = lieu.objectif.a, vrai = lire(partie, but), nees = [], points = [];
  const temoin = rejouer(creerPartie(lieu, { graine }), J, fin, but, { nees, voir: (P, t) => { if (t >= DEBUT && (!temoinSeul || points.length === 0)) points.push([t, instantanePartie(P)]); } });
  const b = points.length > 0 ? rejouer(restaurerPartie(lieu, points[0][1]), J, fin, but, { sans: 0, nees }) : temoin;
  const base = { place, jeu, graine, gagne: vrai.gagne, stock: dixieme(vrai.stock), rejoue: dixieme(temoin.stock), rejoueGagne: temoin.gagne, tombes: temoin.tombes, blanc: [dixieme(b.stock), b.gagne, b.tombes] }; if (temoinSeul) return base;
  const gestes = points.map(([t, I]) => {
    const r = rejouer(restaurerPartie(lieu, I), J, fin, but, { sans: t, nees }), types = J.filter(q => q.tic === t).map(q => q.commande.type);
    return [t, types.join('+'), dixieme(temoin.stock - r.stock), temoin.gagne === 1 && r.gagne === 0 ? 1 : 0, r.tombes];
  });
  return { ...base, gestes, trou: plusLongTrou(gestes.filter(q => q[2] >= BAISSE || q[3] === 1).map(q => q[0]), DEBUT, fin) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), graines = g !== null ? Array.from({ length: Number(g[2]) - Number(g[1]) + 1 }, (_, k) => Number(g[1]) + k) : /^\d+(,\d+)*$/.test(A[0] ?? '') ? A[0].split(',').map(Number) : null, places = opt('--places', 'A').split(','), jeu = opt('--jeu', 'sud-phrase-relais-t78-d30-l66-pare-coud-fuit-juste-s90-relie-va-tranche');
  if (graines === null || globalThis.T34 === undefined || places.some(p => placeDe(p) === null) || T34.jeuDe(jeu) === null) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/gestes-t36.mjs <a-b|a,b,…> [--places A,…] [--jeu <jeu>] [--temoin]'); process.exit(2); }
  for (const k of graines) for (const p of places) console.log(JSON.stringify(gestesDe(p, jeu, k, A.includes('--temoin'))));
}
