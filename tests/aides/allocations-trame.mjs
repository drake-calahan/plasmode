// Mesure des allocations de la lecture de la trame, lancée par les tests dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation tests/aides/allocations-trame.mjs <groupe> [appels]
// Chaque groupe prépare ses appels, les chauffe (l'interpréteur met en boîte les nombres à virgule qu'il manipule ; le
// compilateur optimisant, non), puis mesure. Sortie : une ligne JSON { groupe, appels, ramassages, nouveaux, tas } :
// ramassages du tas pendant la mesure, octets alloués dans l'espace des objets jeunes (ce qu'alloue la sonde retiré, comme
// dans tools/alloc.mjs), croissance du tas.
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './fabrique-trame.mjs';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));
const puits = new Float64Array(1);   // reçoit un résultat de chaque appel, sans nombre mis en boîte

// La boucle de mesure est celle de la chauffe, appelée assez de fois pour être compilée en entier : sinon, la mesure
// entre dans la boucle par l'interpréteur et passe au code compilé en cours de route, ce qui alloue quelques centaines
// d'octets, une fois.
function boucle(pas, n) { for (let a = 0; a < n; a++) pas(); }

async function mesurer(pas, chauffe, appels) {
  for (let r = 0; r < 200; r++) boucle(pas, Math.ceil(chauffe / 200));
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

const GROUPES = {
  // Des lectures en rotation sur les 3 tampons d'une maille d'Éveil (100 000 par défaut), après 3 premières trames et
  // 30 000 lectures.
  async lecteur(appels = 100000) {
    const lecteur = creerLecteur();
    const tampons = [1, 2, 3].map(t => fabriquerTrame({ W: 104, H: 104, tic: 60 * t + 7, delie: { n: t, x: 0.3 + t } }));
    for (const t of tampons) lecteur.lire(t);
    let k = 0;
    const pas = () => {
      const v = lecteur.lire(tampons[k]);
      puits[0] += v.delieX + v.tic + v.phi[0];
      k = k === 2 ? 0 : k + 1;
    };
    return mesurer(pas, 30000, appels);
  },
};

const groupe = process.argv[2];
if (!Object.hasOwn(GROUPES, groupe)) { console.error(`groupe inconnu : ${groupe} (${Object.keys(GROUPES).join(', ')})`); process.exit(2); }
const appels = process.argv[3] === undefined ? undefined : Number(process.argv[3]);
console.log(JSON.stringify({ groupe, ...(await GROUPES[groupe](appels)) }));
