// PLASMODE v2 — diagnostic de symétrie de duelMiroir avec deux rivales sauvages (cahier du jalon 2, § 7.4, tâche 6 ; lot R).
// Aide à J2-03 (que le lot L mesure) : l'écart à l'état miroir après T tics, publié sans seuil. Les deux organismes sont des
// rivales de la souche sauvage (drapeau rivale ; l'organisme 1 n'est pas joué par le joueur) ; à chaque pouls, l'écart :
// cellules dont l'état discret (organisme permuté, tissu, front) diffère de celui de leur image (119 − x, y), plus grand
// écart de m, φ_S et s entre une cellule et son image, cellules de chaque organisme.
//   node tools/symetrie.mjs [--b 0.15] [--T 600] [--graine 1] [--sans-bruit] [--tolerance 1e-12] [--sans-taches]
import { avancer } from '../src/logique/monde.js';
import { sceneDuelMiroir } from '../src/logique/scenes.js';

const args = process.argv.slice(2), o = { b: 0.15, T: 600, graine: 1, sansBruit: false, tolerance: null, sansTaches: false };
for (let a = 0; a < args.length; a++) {
  const v = args[a], suite = () => args[++a];
  if (v === '--b') o.b = Number(suite()); else if (v === '--T') o.T = Number(suite()); else if (v === '--graine') o.graine = Number(suite());
  else if (v === '--sans-bruit') o.sansBruit = true; else if (v === '--tolerance') o.tolerance = Number(suite());
  else if (v === '--sans-taches') o.sansTaches = true; else throw new Error(`symetrie : option inconnue ${v}`);
}
const surcharges = {};
if (o.sansBruit) surcharges.wBruit = 0;
if (o.tolerance !== null) surcharges.tolerance = o.tolerance;
// (souche2: 1 — lot R1 du J3 : la souche 3, sans règle propre au J2, est Carmin et a ses poids ; les deux rivales restent
// sauvages, comme l'annonce l'en-tête)
const { monde, orgs } = sceneDuelMiroir({ graine: o.graine, bruitLongueur: o.b, regles: { structures: false }, surcharges, souche2: 1 });
for (const g of orgs) { g.joueur = false; g.etatJ2.rivale = true; }
if (o.sansTaches) for (let g = 0; g < monde.etatJ2.sansTache.length; g++) monde.etatJ2.sansTache[g] = 1;

function ecart() {
  const L = monde.L, perm = p => (p === 1 ? 2 : p === 2 ? 1 : p);
  let discret = 0, flottant = 0;
  for (let y = 0; y < monde.H; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x, j = y * L + (L - 1 - x);
    if (perm(monde.proprio[i]) !== monde.proprio[j] || monde.tissu[i] !== monde.tissu[j] || monde.front[i] !== monde.front[j]) discret++;
    for (const f of [monde.m, monde.phi[0], monde.sat]) flottant = Math.max(flottant, Math.abs(f[i] - f[j]));
  }
  return { tic: monde.tic, discret, flottant, n1: orgs[0].n, n2: orgs[1].n };
}
const suite = [], premier = { discret: -1, flottant: -1 };
for (let t = 0; t < o.T; t++) {
  avancer(monde);
  const e = ecart();
  if (premier.discret < 0 && e.discret > 0) premier.discret = e.tic;
  if (premier.flottant < 0 && e.flottant > 1e-9) premier.flottant = e.tic;
  if (monde.tic % 60 === 0) suite.push(e);
}
console.log(JSON.stringify({ diagnostic: 'symétrie de duelMiroir, deux rivales sauvages', ...o, premierTicDiscret: premier.discret, premierTicFlottant: premier.flottant, fin: ecart(), parPouls: suite }));
