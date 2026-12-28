// Mesure des allocations des étapes de l'observateur (cahier du jalon 2, § 3.10.10 ; lot 0b, tâche 4), lancée par
// tests/observateur.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-observateur.mjs
// La partie de référence (graine 7, joueur à intentions) est jouée 2 000 tics, l'observateur configuré (scalpel, puis
// laborantin) ; puis le relevé du début du tic (effetsDates, étape 3) et les accumulateurs (accumuler, étape 15) sont
// appelés à chaque pas sur ce monde, la cellule de chaque gisement tenu perdant un peu de sol entre les deux (une
// extraction à compter), chauffés 4 000 fois, puis mesurés. Une ligne JSON par groupe : { groupe, appels, ramassages,
// nouveaux, tas } (octets alloués dans l'espace des objets jeunes, la sonde retirée).
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { sceneReference, creerJoueurIntentions } from '../../src/logique/scenes.js';
import { avancer } from '../../src/logique/monde.js';
import { configurerObservateur, effetsDates, accumuler } from '../../src/logique/observateur.js';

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

function monde(donnees, vigilanceDepart) {
  const { monde, org } = sceneReference({ graine: 7 });
  configurerObservateur(monde, donnees, { vigilanceDepart, refLieu: 2000 });
  const j = creerJoueurIntentions(monde, org);
  while (monde.tic < 2000) { j.tic(); avancer(monde); }
  // les cellules du joueur posées sur un gisement : chacune perd un peu de sol à chaque pas
  const sous = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.gisement[i] !== 0) { sous.push(i); monde.reserve[0][i] += 1000; } }
  const cases = Int32Array.from(sous), sol = monde.reserve[0];
  const pas = () => { effetsDates(monde); for (let a = 0; a < cases.length; a++) sol[cases[a]] -= 0.001; accumuler(monde); };
  return pas;
}

const GROUPES = [
  ['scalpel', { type: 'scalpel', annonces: [1799, 3599], prelevements: [3599, 5399], cellules: 3, cicatrice: { rayon: 3, duree: 360 } }, 0],
  ['laborantin', { type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { fu10: 40, duree: 600, octants: 2 } }, 8],
];
for (const [groupe, donnees, vig] of GROUPES) {
  const r = await mesurer(monde(donnees, vig), 4000, 2000);
  console.log(JSON.stringify({ groupe, ...r }));
}
