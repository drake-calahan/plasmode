// Mesure des allocations de copierDans (partie.js, cahier du jalon 2, § 3.3), lancée par tests/jumelle.test.mjs dans un
// processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-jumelle.mjs [appels]
// La partie : la scène contact (deux organismes), 300 tics. copierDans(jumelle, partie) est chauffé 4 000 fois, puis
// mesuré. Sortie : une ligne JSON { appels, ramassages, nouveaux, tas } (octets alloués dans l'espace des objets jeunes,
// la sonde retirée).
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, creerJumelle, copierDans } from '../../src/jeu/partie.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));

const appels = Number(process.argv[2] ?? 200);
const P = creerPartie({ scene: 'contact' }, { graine: 1 });
avancerPartie(P, 300, { auDela: true });
const J = creerJumelle(P);
const pas = () => copierDans(J, P);
for (let a = 0; a < 4000; a++) pas();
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
console.log(JSON.stringify({ appels, ramassages, nouveaux: j1 - j0 - (j2 - j1), tas: h1 - h0 }));
