// Mesure des allocations de copierEtat et de l'écriture de la trame (partie.js, trame.js), lancée par les tests dans un
// processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-partie.mjs <groupe> [appels]
// Groupes : copier (copierEtat sur une partie d'Éveil de 600 tics, dans deux tampons en alternance), trame (ecrireTrame
// sur la même partie). Chaque groupe chauffe ses appels, puis mesure. copierEtat chauffe 4 000 appels : les écrivains
// compilés de l'état simple (creux.js) ne lisent les nombres à virgule sans boîte qu'une fois optimisés par TurboFan, qui
// attend 3 000 appels d'une fonction (--invocation-count-for-turbofan de Node 22) ; avant, chaque copie alloue (≈ 3 Kio). Sortie : une ligne JSON { groupe, appels,
// ramassages, nouveaux, tas } (octets alloués dans l'espace des objets jeunes, la sonde retirée).
// Groupe partie : la partie d'Éveil du journal j1-01-g1 (graine 1) jouée tic par tic jusqu'au tic 2 200 (sa victoire tombe au tic 1 450, la suite est jouée au-delà, comme le permet la carte de fin) sans tampon de
// trame ; à partir du tic 1 000, les octets jeunes de chaque tic (un tic où l'espace jeune a été ramassé, à delta négatif,
// est compté à part). Sortie { groupe, tics, ramasses, gros (tics à plus de 64 Kio : [tic, octets]), pire, issue }.
import v8 from 'node:v8';
import { readFileSync } from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, soumettreJoueur, copierEtat, tailleEtat, mondeDe, etatPartie } from '../../src/jeu/partie.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../../src/logique/trame.js';
import { tailleTrame } from '../../src/logique/trame-format.js';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));
const puits = new Float64Array(1);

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

function partieEveil() {
  const lieu = JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  const P = creerPartie(lieu, { graine: 1 });
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' });
  avancerPartie(P, 600);
  return P;
}

const GROUPES = {
  async partie() {
    const lieu = JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
    const journal = JSON.parse(readFileSync(new URL('../donnees/j1-01-g1.json', import.meta.url), 'utf8')).journal;
    const P = creerPartie(sansS1(lieu), { graine: 1, journal }), monde = mondeDe(P);   // (journal d'avant S1)
    avancerPartie(P, 1000, { auDela: true });
    if (globalThis.gc) globalThis.gc();
    const gros = []; let tics = 0, ramasses = 0, pire = 0;
    while (monde.tic < 2200) {
      const tic = monde.tic, j0 = jeunes();
      avancerPartie(P, 1, { auDela: true });
      const d = jeunes() - j0; tics++;
      if (d < 0) { ramasses++; continue; }
      if (d > pire) pire = d;
      if (d > 65536) gros.push([tic, d]);
    }
    return { tics, ramasses, gros, pire, issue: etatPartie(P) };
  },
  async copier(appels = 200) {
    const P = partieEveil(), t = [new ArrayBuffer(tailleEtat(P)), new ArrayBuffer(tailleEtat(P))];
    let k = 0;
    const pas = () => { puits[0] += copierEtat(P, t[k]); k = 1 - k; };
    return mesurer(pas, 4000, appels);
  },
  async trame(appels = 2000) {
    const P = partieEveil(), monde = mondeDe(P), t = [0, 1, 2].map(() => new ArrayBuffer(tailleTrame(monde.L, monde.H)));
    const E = creerEcrivain(monde, t);
    let k = 0;
    const pas = () => { const n = ecrireTrame(E, k); validerEvenements(E, n); puits[0] += n; k = k === 2 ? 0 : k + 1; };
    return mesurer(pas, 4000, appels);
  },
};

const [groupe, appels] = process.argv.slice(2);
const r = await GROUPES[groupe](appels ? Number(appels) : undefined);
console.log(JSON.stringify({ groupe, ...r }));
