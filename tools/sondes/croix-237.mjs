// Décisions 237 (b) et suite du J3 (cahier, § 0.119), lot T2b-15 : les croix de rupture que l'écran montre, contre le monde ; les quatre plans de Premier contact, joués sans navigateur.
//
//   nice -n 10 node tools/sondes/croix-237.mjs [--plans assaut,trancher,vivres,attendre3] [--graines 1-10] [--json]
//   node tools/sondes/croix-237.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies en un résumé
//
// Une ligne par croix du ressenti (`ruptures`) : son genre, son tic (`t0`), combien de tics elle est restée (`dure`), et combien elle a menti (`perimee`) : plus aucune part détachée n'est celle qu'elle a
// séparée. La part se suit d'un tic à l'autre : elle est celle qui a une cellule en commun avec elle au tic d'avant ; recousue ou morte, il n'y en a plus. Le juge lit le monde, jamais la trame.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, JOUEUR } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDePlan } from './arret-183.mjs';
import { PLANS_204 } from './carte-204.mjs';

/** Les cellules du joueur reliées à aucun de ses premiers cœurs, à plat : `part[i]`, le rang de sa part, − 1 sinon. */
export function detachees(m) {
  const { L, N, mur, proprio } = m, part = new Int32Array(N).fill(-1), vu = new Uint8Array(N), clos = i => mur[i] !== 0 || (proprio[i] !== 0 && proprio[i] !== JOUEUR), file = [];
  const repandre = (d, rang) => {
    file.length = 0; file.push(d); vu[d] = 1;
    for (let k = 0; k < file.length; k++) { const i = file[k], x = i % L; part[i] = rang; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dx + dy * L; if (x + dx < 0 || x + dx >= L || j < 0 || j >= N || vu[j] || mur[j] !== 0 || proprio[j] !== JOUEUR || (dx !== 0 && dy !== 0 && (clos(i + dx) || clos(i + dy * L)))) continue; vu[j] = 1; file.push(j); } }
  };
  for (const c of m.organismes[JOUEUR].etat.coeurs) if (c.cellule >= 0 && c.provisoire !== 1 && proprio[c.cellule] === JOUEUR && !vu[c.cellule]) repandre(c.cellule, -1);
  let n = 0; for (let i = 0; i < N; i++) if (proprio[i] === JOUEUR && !vu[i]) repandre(i, n++);
  return { part, n };
}
const GENRES = [['boucle', /un chemin de moins/], ['passage', /^Passage fermé/], ['relier', /^Passage perdu/], ['rivale', /est morte? ici/], ['coeur', /^Ton cœur est mort/], ['rupture', /./]];
/** Une partie, jusqu'au tic `fin` s'il est donné. */
export async function mesurerCroix(plan, graine, fin = Infinity) {
  const P = creerPartie(lireLieu('contact'), { graine, journal: await journalDePlan(plan, graine) }), lecteur = creerLecteur(), R = creerRessenti(), vues = new Map(), croix = []; let tics = 0, avec = 0;
  while (tics < fin && avancerPartie(P, 1) !== 0) {
    const t = prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer), m = mondeDe(P); R.trame(v); tics++; if (R.modele.ruptures.length > 0) avec++;
    if (R.modele.ruptures.length > 0 && m.tic === v.tic + 1) {
      const { part } = detachees(m);
      for (const o of R.modele.ruptures) {
        const cle = `${o.x},${o.y},${o.t0}`; let q = vues.get(cle);
        if (q === undefined) {
          vues.set(cle, q = { genre: GENRES.find(([, r]) => r.test(o.texte))[0], x: o.x, y: o.y, t0: o.t0, dure: 0, perimee: 0, des: -1, n: 0, cellules: null }); croix.push(q);
          // la part qu'elle a séparée : celles à deux cases d'elle
          const pres = new Set(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = (o.y + dy) * m.L + o.x + dx; if (o.x + dx >= 0 && o.x + dx < m.L && i >= 0 && i < m.N && part[i] >= 0) pres.add(part[i]); }
          q.cellules = new Set(); for (let i = 0; i < m.N; i++) if (pres.has(part[i])) q.cellules.add(i); q.n = q.cellules.size;
        } else if (q.cellules.size > 0) { const suite = new Set(); for (const i of q.cellules) if (part[i] >= 0) suite.add(part[i]); q.cellules.clear(); if (suite.size > 0) for (let i = 0; i < m.N; i++) if (suite.has(part[i])) q.cellules.add(i); }
        q.dure++; if (q.cellules.size === 0) { q.perimee++; if (q.des < 0) q.des = v.tic - q.t0; }
      }
    }
    rendreTrame(P, t.buffer);
  }
  return { plan, graine, tics, avec, croix: croix.map(({ cellules, ...q }) => q) };
}
const quantile = (L, q) => (L.length === 0 ? null : L[Math.min(L.length - 1, Math.floor(q * L.length))]);
export function resumerCroix(L) {
  const G = {}; for (const p of L) for (const q of p.croix) { const g = G[q.genre] ??= { croix: 0, tics: 0, perimees: 0, ticsPerimes: 0, durees: [] }; g.croix++; g.tics += q.dure; if (q.perimee > 0) { g.perimees++; g.ticsPerimes += q.perimee; g.durees.push(q.perimee); } }
  const tous = Object.values(G).reduce((a, g) => ({ croix: a.croix + g.croix, tics: a.tics + g.tics, perimees: a.perimees + g.perimees, ticsPerimes: a.ticsPerimes + g.ticsPerimes, durees: [...a.durees, ...g.durees] }), { croix: 0, tics: 0, perimees: 0, ticsPerimes: 0, durees: [] });
  const dire = g => { const D = g.durees.sort((a, b) => a - b); return { croix: g.croix, secondes: Math.round(g.tics / 10), perimees: g.perimees, secondesPerimees: Math.round(g.ticsPerimes / 10), part: Math.round(1000 * g.ticsPerimes / Math.max(1, g.tics)) / 10, mediane: (quantile(D, 0.5) ?? 0) / 10, p95: (quantile(D, 0.95) ?? 0) / 10, pire: (D.at(-1) ?? 0) / 10 }; };
  return { parties: L.length, secondes: Math.round(L.reduce((a, p) => a + p.tics, 0) / 10), avec: Math.round(L.reduce((a, p) => a + p.avec, 0) / 10), toutes: dire(tous), genres: Object.fromEntries(Object.entries(G).map(([k, g]) => [k, dire(g)])) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir');
  if (r >= 0) { console.log(JSON.stringify(resumerCroix(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l)))), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number), L = [];
  for (const plan of opt('plans', PLANS_204.join(',')).split(',')) for (let g = a; g <= b; g++) { const q = await mesurerCroix(plan, g); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); }
  if (!args.includes('--json')) console.log(JSON.stringify(resumerCroix(L), null, 1));
}
