// PLASMODE v2 — le fil de la logique sous Node (lot C4 du J3, partie 1 § 5.5). Deux usages du même fichier :
// - dans le Worker que crée filNode (marqué par workerData.filLogique) : il installe src/jeu/fil-logique.js sur le port parent ;
// - importé depuis le fil principal : `filNode()` est la fabrique du fil pour src/jeu/portail.js (ouvrirPortail({ fabrique:
//   filNode })), comme filNavigateur au navigateur. Sert aux essais (tests/fil-logique.test.mjs) et aux mesures
//   (tools/perf.mjs --fil, J3-14 c).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

/** La fabrique du fil sous Node : un Worker sur ce fichier, enveloppé en { envoyer, ecouter, erreur, fermer }. */
export function filNode() {
  const w = new Worker(new URL(import.meta.url), { workerData: { filLogique: true } });
  return {
    envoyer: (m, t) => w.postMessage(m, t),
    ecouter: f => w.on('message', f),
    erreur: f => { w.on('error', e => f(e && e.message ? e.message : String(e))); w.on('messageerror', () => f('message illisible')); },
    fermer: () => w.terminate(),
  };
}

// (le marqueur workerData : importé depuis un autre Worker, celui des essais de tools/tests-fil.mjs par exemple, ce
// fichier ne doit pas s'installer sur le port de ce Worker-là, qui resterait ouvert)
if (!isMainThread && parentPort !== null && workerData !== null && typeof workerData === 'object' && workerData.filLogique === true) {
  const { installerFil } = await import('../src/jeu/fil-logique.js');
  installerFil({ envoyer: (m, t) => parentPort.postMessage(m, t), ecouter: f => parentPort.on('message', f) });
}
