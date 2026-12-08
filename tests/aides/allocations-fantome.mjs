// Mesure des allocations de lancerFantome (src/jeu/fantome.js, cahier du jalon 2, § 3.3 et § 6.3), lancée par
// tests/fantome.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-fantome.mjs [appels]
// La partie : la scène duelMiroir, un Appel de chaque organisme vers le centre, 600 tics. lancerFantome(partie, null,
// { mode : 'complet' }) puis annulerFantome sont chauffés 4 000 fois (comme copierDans dans tests/aides/allocations-jumelle.mjs), puis mesurés (la copie dans la jumelle, l'effet
// direct et la région, sans commande : une commande est un événement, qui alloue). Sortie : une ligne JSON { appels,
// ramassages, nouveaux, tas }.
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, soumettreJoueur, soumettreAutomate } from '../../src/jeu/partie.js';
import { lancerFantome, annulerFantome } from '../../src/jeu/fantome.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));

const appels = Number(process.argv[2] ?? 200);
const P = creerPartie({ scene: 'duelMiroir' }, { graine: 1 });
soumettreJoueur(P, { type: 'appeler', x: 59, y: 59 });
soumettreAutomate(P, 2, { type: 'appeler', x: 60, y: 59 });
avancerPartie(P, 600, { auDela: true });
const options = { mode: 'complet' };
const pas = () => annulerFantome(lancerFantome(P, null, options));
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
