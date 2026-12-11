// Mesure des allocations de calculerApercus (cahier du jalon 2, § 3.10.13 ; lot 0b, tâche 5), lancée par
// tests/apercus.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-apercus.mjs
// La place de référence (graine 7, joueur scripté de la scène) est jouée 1 200 tics ; puis calculerApercus est appelé sur
// ce monde pour l'organisme 1, chauffé 4 000 fois, puis mesuré 2 000 fois. Une ligne JSON : { appels, ramassages,
// nouveaux, tas } (octets alloués dans l'espace des objets jeunes, la sonde retirée).
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { sceneReference, creerJoueurPrototype } from '../../src/logique/scenes.js';
import { avancer } from '../../src/logique/monde.js';
import { calculerApercus } from '../../src/logique/apercus.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));

function boucle(pas, n) { for (let a = 0; a < n; a++) pas(); }

async function mesurer(pas, chauffe, appels) {
  for (let r = 0; r < 100; r++) boucle(pas, Math.ceil(chauffe / 100));
  for (let a = 0; a < 3000; a++) jeunes();
  if (globalThis.gc) globalThis.gc();
  await pause(20);
  let ramassages = 0;
  const obs = new PerformanceObserver(l => { ramassages += l.getEntries().length; });
  obs.observe({ entryTypes: ['gc'] });
  await pause(20);
  ramassages = 0;
  const h0 = process.memoryUsage().heapUsed, j0 = jeunes();
  boucle(pas, appels);
  const j1 = jeunes(), j2 = jeunes(), h1 = process.memoryUsage().heapUsed;
  await pause(50);
  obs.disconnect();
  return { appels, ramassages, nouveaux: j1 - j0 - (j2 - j1), tas: h1 - h0 };
}

const { monde, org } = sceneReference({ graine: 7 });
const j = creerJoueurPrototype(monde, org);
while (monde.tic < 1200) { j.tic(); avancer(monde); }
const sortie = monde.travail.apercus;
const r = await mesurer(() => calculerApercus(monde, 1, sortie), 4000, 2000);
console.log(JSON.stringify(r));
