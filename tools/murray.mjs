// PLASMODE v2 — J2-22 Murray (cahier du jalon 2, § 7.3, tâche 7 ; § 5, J2-22).
//
//   nice -n 19 node tools/murray.mjs [--graines 1-20] [--cran 2] [--tic 3000]
//
// Parties du Franc de J2-16 au tic 3 000 (premier passage du lot 0b : joueur scripté de la place de référence, option
// cran, publié sans valeur de verdict ; § 0.6, décision 22). Jonctions de degré 3 du graphe du squelette de l'organisme 1
// dont les trois branches ont D ≥ 72 (D : la conductance moyenne du segment, sD) ; r = D^(1/4) ; α vérifie
// r0^α = r1^α + r2^α, r0 la plus grosse branche, par dichotomie entre 1 et 6 ; par graine, la médiane des α.
// Choix (au directeur) : un nœud de gisement n'est pas une jonction ; un nœud dont un segment revient sur lui-même est
// exclu ; une jonction sans changement de signe de r0^α − r1^α − r2^α sur [1, 6] n'a pas d'α et est comptée à part
// (« exclues »).
// Le graphe est extrait sur le monde du tic, avec un travail des structures à part, un état et un masque d'hystérésis
// copiés : la partie n'en est pas touchée.

import { pathToFileURL } from 'node:url';
import { creerTravail } from '../src/logique/structures/travail.js';
import { preparer } from '../src/logique/structures/installation.js';
import { extraire } from '../src/logique/structures/extraction.js';

export const MURRAY = Object.freeze({ dMin: 72, alphaMin: 1, alphaMax: 6, iterations: 200 });

/** α de Murray pour trois branches de conductances D (dans tout ordre), ou null sans changement de signe sur [1, 6]. */
export function alphaMurray(Da, Db, Dc) {
  const r = [Da, Db, Dc].map(d => Math.pow(d, 0.25)).sort((a, b) => b - a), [r0, r1, r2] = r;
  const f = a => Math.pow(r0, a) - Math.pow(r1, a) - Math.pow(r2, a);
  let lo = MURRAY.alphaMin, hi = MURRAY.alphaMax, flo = f(lo), fhi = f(hi);
  if (!(flo * fhi < 0)) return flo === 0 ? lo : fhi === 0 ? hi : null;
  for (let k = 0; k < MURRAY.iterations && hi - lo > 1e-13; k++) {
    const m = (lo + hi) / 2, fm = f(m);
    if (fm === 0) return m;
    if (flo * fm < 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; }
  }
  return (lo + hi) / 2;
}

/**
 * Les jonctions de Murray d'un graphe du squelette (champs nN, nS, nDeg, nSite, sA, sB, sD du travail des structures) :
 * { jonctions (retenues), alphas, exclues (retenues sans α) }.
 */
export function jonctionsMurray(X, dMin = MURRAY.dMin) {
  const branches = new Map(), boucle = new Set();
  for (let k = 0; k < X.nS; k++) {
    const a = X.sA[k], b = X.sB[k];
    if (a === b) { boucle.add(a); continue; }
    for (const v of [a, b]) { let l = branches.get(v); if (!l) branches.set(v, l = []); l.push(X.sD[k]); }
  }
  const alphas = []; let jonctions = 0, exclues = 0;
  for (let v = 0; v < X.nN; v++) {
    if (X.nDeg[v] !== 3 || X.nSite[v] >= 0 || boucle.has(v)) continue;
    const l = branches.get(v);
    if (!l || l.length !== 3 || l.some(d => !(d >= dMin))) continue;
    jonctions++;
    const a = alphaMurray(l[0], l[1], l[2]);
    if (a === null) exclues++; else alphas.push(a);
  }
  return { jonctions, alphas, exclues };
}

export const mediane = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Murray sur le monde, organisme `org`, au tic courant, sans toucher la partie : { jonctions, alphas, exclues, mediane }. */
export function murrayMonde(monde, org) {
  const X0 = monde.travail.structures, X = creerTravail(monde, X0.P);
  const orgM = { id: org.id, P: org.P, etat: org.etat, structEtat: Float64Array.from(org.structEtat) };
  const mv = monde.masqueVeine; monde.masqueVeine = Uint8Array.from(mv);
  try { preparer(monde, X, orgM); extraire(monde, X); } finally { monde.masqueVeine = mv; }
  const r = jonctionsMurray(X);
  return { ...r, mediane: mediane(r.alphas) };
}

// ---------------------------------------------------------------- ligne de commande

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { jouer } = await import('./arene.mjs');
  const { mondeDe } = await import('../src/jeu/partie.js');
  const o = { graines: [1, 20], cran: 2, tic: 3000 };
  for (let a = 2; a < process.argv.length; a++) {
    const v = process.argv[a];
    if (v === '--graines') { const [x, y] = process.argv[++a].split('-').map(Number); o.graines = [x, y ?? x]; }
    else if (v === '--cran') o.cran = Number(process.argv[++a]);
    else if (v === '--tic') o.tic = Number(process.argv[++a]);
    else throw new Error(`murray : option inconnue ${v}`);
  }
  const medianes = [];
  for (let g = o.graines[0]; g <= o.graines[1]; g++) {
    const { P, temps } = jouer({ source: { scene: 'reference', joueur: true, cran: o.cran }, graine: g, duree: o.tic });
    const m = mondeDe(P), r = murrayMonde(m, m.organismes[1]);
    if (r.mediane !== null) medianes.push(r.mediane);
    console.log(JSON.stringify({ critere: 'J2-22', graine: g, cran: o.cran, tic: m.tic, jonctions: r.jonctions, exclues: r.exclues, alphas: r.alphas, mediane: r.mediane, temps }));
  }
  console.log(JSON.stringify({ resume: { critere: 'J2-22', graines: o.graines, avecAlpha: medianes.length, medianeDesGraines: mediane(medianes) } }));
}
