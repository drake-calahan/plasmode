// Mesure des allocations de copierEtat dans un lieu du J2 (cahier du jalon 2, § 3.8, J2-46), lancée par
// tests/sauvegarde-j2.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-sauvegarde-j2.mjs <lieu> [appels]
// La partie : le lieu, graine 1, son journal enregistré (tests/donnees/j2-<lieu>-g1.json ; Éveil : j1-01-g1.json), 300
// tics. copierEtat est chauffé 4 000 fois dans deux tampons en alternance (les écrivains compilés de creux.js ne lisent
// les nombres à virgule sans boîte qu'une fois optimisés), puis mesuré. Sortie : une ligne JSON { lieu, appels,
// ramassages, nouveaux, tas, tailles } ; tailles : tailleEtat au tic 0, au tic 300, et au tic 0 d'une autre graine (7).
import v8 from 'node:v8';
import { readFileSync } from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, copierEtat, tailleEtat } from '../../src/jeu/partie.js';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));
const puits = new Float64Array(1);

const nom = process.argv[2] ?? 'detour', appels = Number(process.argv[3] ?? 200);
const lieu = sansS1(JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')));   // (journaux d'avant S1)
const fichier = nom === 'eveil' ? '../donnees/j1-01-g1.json' : `../donnees/j2-${nom}-g1.json`;
const journal = JSON.parse(readFileSync(new URL(fichier, import.meta.url), 'utf8')).journal;

const P = creerPartie(lieu, { graine: 1, journal });
const taille0 = tailleEtat(P);
avancerPartie(P, 300, { auDela: true });
const taille300 = tailleEtat(P), tailleAutre = tailleEtat(creerPartie(lieu, { graine: 7 }));
const t = [new ArrayBuffer(taille300), new ArrayBuffer(taille300)];
let k = 0;
const pas = () => { puits[0] += copierEtat(P, t[k]); k = 1 - k; };
for (let r = 0; r < 100; r++) for (let a = 0; a < 40; a++) pas();
for (let a = 0; a < 3000; a++) jeunes();
if (globalThis.gc) globalThis.gc();
await pause(20);
let ramassages = 0;
const obs = new PerformanceObserver(l => { ramassages += l.getEntries().length; });
obs.observe({ entryTypes: ['gc'] });
await pause(20);
ramassages = 0;
const h0 = process.memoryUsage().heapUsed, j0 = jeunes();
for (let a = 0; a < appels; a++) pas();
const j1 = jeunes(), j2 = jeunes(), h1 = process.memoryUsage().heapUsed;
await pause(50);
obs.disconnect();
console.log(JSON.stringify({ lieu: nom, appels, ramassages, nouveaux: j1 - j0 - (j2 - j1), tas: h1 - h0, tailles: [taille0, taille300, tailleAutre] }));
