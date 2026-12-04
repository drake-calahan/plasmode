// PLASMODE v2 — coût d'un tic (cahier des charges, § 5) : millisecondes par tic (moyenne et pire tic) et itérations du
// solveur, pour des corps d'environ 2 000, 5 000, 8 000, 10 000 et 20 000 cellules, à 1 et 2 nutriments (outil).
//
//   node tools/perf.mjs [--tailles 2000,5000,8000,10000,20000] [--nutriments 1,2] [--essais 3] [--chauffe 300] [--tics 200]
//                       [--param nom=valeur]...   (paramètres de l'organisme, par exemple --param tolerance=0.001)
//
// Scène : un disque plein de cellules nourries (le corps), six gisements dans le disque (nutriments alternés), le cœur
// au centre, aucune intention ; on joue `chauffe` tics (les veines se forment), puis on mesure `tics` tics. La machine
// peut être partagée : chaque mesure garde le meilleur de `essais` essais (la plus petite moyenne, avec son pire tic).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer, boiteRonde } from '../src/logique/scenes.js';

/** Un corps en disque d'environ `cellules` cellules dans une boîte ronde un peu plus grande. */
export function sceneDisque(cellules, K, surcharges = {}) {
  const R = Math.round(Math.sqrt(cellules / Math.PI)), cote = 2 * R + 24, c = cote >> 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine: 11, nutriments: K });
  installerRegles(monde);
  boiteRonde(monde, c, c, R + 10);
  for (let g = 0; g < 6; g++) {
    const a = g * Math.PI / 3, x = Math.round(c + 0.6 * R * Math.cos(a)), y = Math.round(c + 0.6 * R * Math.sin(a));
    poserGisement(monde, { k: g % K, x, y, rayon: 3, quantite: 60, richesse: 1.5, odorat: 6 });
  }
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  semer(monde, org, c, c, R, { phi: 1.2, psi: 1 });
  return { monde, org };
}

function mesurer(cellules, K, o) {
  const { monde, org } = sceneDisque(cellules, K, o.surcharges);
  for (let t = 0; t < o.chauffe; t++) avancer(monde);
  let total = 0, pire = 0, iterations = 0, n0 = org.n;
  for (let t = 0; t < o.tics; t++) {
    const t0 = performance.now(); avancer(monde); const d = performance.now() - t0;
    total += d; if (d > pire) pire = d; iterations += org.etat.iterations;
  }
  return { moyenne: total / o.tics, pire, iterations: iterations / o.tics, n0, n1: org.n };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const args = process.argv.slice(2), o = { tailles: [2000, 5000, 8000, 10000, 20000], nutriments: [1, 2], essais: 3, chauffe: 300, tics: 200, surcharges: {} };
for (let a = 0; a < args.length; a++) {
  const v = args[a], suite = () => args[++a];
  if (v === '--tailles') o.tailles = suite().split(',').map(Number);
  else if (v === '--nutriments') o.nutriments = suite().split(',').map(Number);
  else if (v === '--essais') o.essais = Number(suite());
  else if (v === '--chauffe') o.chauffe = Number(suite());
  else if (v === '--tics') o.tics = Number(suite());
  else if (v === '--param') { const [nom, x] = suite().split('='); o.surcharges[nom] = Number(x); }
  else throw new Error(`perf : option inconnue ${v}`);
}

console.log(`chauffe ${o.chauffe} tics, mesure ${o.tics} tics, meilleur de ${o.essais} essais${Object.keys(o.surcharges).length ? ', paramètres ' + JSON.stringify(o.surcharges) : ''}`);
for (const K of o.nutriments) for (const cellules of o.tailles) {
  let meilleur = null;
  for (let e = 0; e < o.essais; e++) { const r = mesurer(cellules, K, o); if (!meilleur || r.moyenne < meilleur.moyenne) meilleur = r; }
  const r = meilleur;
  console.log(`K=${K}  ~${String(cellules).padStart(5)} cellules (${r.n0} → ${r.n1})  ${r.moyenne.toFixed(3)} ms/tic  pire ${r.pire.toFixed(2)} ms  ` +
    `${r.iterations.toFixed(1)} itérations du solveur par tic (somme sur les nutriments)  ${(r.moyenne / ((r.n0 + r.n1) / 2) * 1000).toFixed(3)} µs/cellule`);
}
}
