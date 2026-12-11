// Mesure des allocations d'une décision de rivale (cahier du jalon 2, § 8 : aucune allocation dans un tic hors des
// événements ; contre-épreuve du lot R, D9r), lancée par tests/rivale.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-rivale.mjs
// La scène des Ponts de rivale.test.mjs (structures à jour, 9 Ponts du joueur, coupes candidates). Les lignes de
// télégraphe d'Azur sont toutes prises par des Poussées d'échéance lointaine : la décision calcule tous ses candidats
// (Appels, Morsure, coupes étrangères à travers les Ponts vus, Rétracter, cran), écrit sa feuille, et ne publie aucun
// événement (la coupe choisie ne trouve pas de ligne libre). Chauffée 6 000 fois, mesurée 1 000 fois. Une ligne JSON :
// { appels, ramassages, nouveaux, tas, genre, evenements } (nouveaux : octets alloués dans l'espace des objets jeunes,
// la sonde retirée). (Chauffe portée de 3 000 à 6 000 décisions : après 3 000, une seule allocation de 2 448 octets,
// une fois, entre la 3 200e et la 4 000e décision — une compilation tardive — puis plus rien sur 3 000 décisions.)
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerMonde, arete, VX, VY } from '../../src/logique/monde.js';
import { passeStructures } from '../../src/logique/structures/index.js';
import { installerRegles } from '../../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../../src/logique/corps.js';
import { poserGisement } from '../../src/logique/sol.js';
import { GENRES_INTENTION as G } from '../../src/logique/trame-format.js';
import { deciderRivale } from '../../src/logique/rivales/rivale.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));

const monde = creerMonde({ largeur: 110, hauteur: 64, graine: 1, nutriments: 2, notions: null });
installerRegles(monde, { structures: {} });
const J = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { Dmax: 400 } }), A = creerCorps(monde, { nom: 'azur' });
A.etatJ2.souche = 2; A.etatJ2.rivale = true;
const L = monde.L;
const vivant = (org, x, y) => { const i = y * L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; };
const lier = (a, b, D) => { const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0); for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = 1; return; } };
const veine = (x0, y0, x1, y1, D) => { let p = -1; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const i = vivant(J, Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n)); if (p >= 0 && p !== i) lier(p, i, D); p = i; } };
for (let y = 4; y <= 18; y++) for (let x = 8; x <= 30; x++) vivant(J, x, y);
const c = nouveauCoeur(monde.K); c.cellule = 11 * L + 19; J.etat.coeurs.push(c);
veine(19, 11, 19, 22, 200); veine(19, 22, 95, 22, 200);
for (let b = 0; b < 9; b++) {
  const x = 24 + 8 * b; veine(x, 22, x, 35, 60);
  poserGisement(monde, { k: 0, x, y: 37, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(J, x + dx, 37 + dy);
}
for (let y = 40; y <= 52; y++) for (let x = 10; x <= 100; x++) vivant(A, x, y);
for (let y = 34; y <= 39; y++) for (let x = 10; x <= 100; x++) if (monde.proprio[y * L + x] === 0) monde.territoire[y * L + x] = A.id;
for (let k = 0; k < 40; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
// toutes les lignes de télégraphe prises par des Poussées lointaines : aucune ne vient à échéance, aucune ligne libre
const T = A.etatJ2.telegraphes;
for (let a = 0; a < T.length; a++) { T[a].genre = G.poussee; T[a].cible = 1000 + a; T[a].tEffet = 1e9; }
const s = new Int32Array(8);
let d = 0, evenements = 0;
const pas = () => { monde.tic = 4 + 10 * (d++ % 1000); deciderRivale(monde, A.id, s); evenements += monde.evenements.length; monde.evenements.length = 0; };

for (let r = 0; r < 60; r++) for (let a = 0; a < 100; a++) pas();
for (let a = 0; a < 3000; a++) jeunes();
globalThis.gc?.();
await pause(20);
let ramassages = 0;
const obs = new PerformanceObserver(l => { ramassages += l.getEntries().length; });
obs.observe({ entryTypes: ['gc'] });
await pause(20);
ramassages = 0; evenements = 0;
const APPELS = 1000;
const h0 = process.memoryUsage().heapUsed, j0 = jeunes();
for (let a = 0; a < APPELS; a++) pas();
const j1 = jeunes(), j2 = jeunes(), h1 = process.memoryUsage().heapUsed;
await pause(50);
obs.disconnect();
console.log(JSON.stringify({ appels: APPELS, ramassages, nouveaux: j1 - j0 - (j2 - j1), tas: h1 - h0, genre: A.etatJ2.feuille.genre, U: A.etatJ2.feuille.U, evenements }));
