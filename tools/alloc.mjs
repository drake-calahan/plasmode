// PLASMODE v2 — allocations du tic (consigne 10 b), mesurées et non cherchées au grep.
//
//   node --expose-gc tools/alloc.mjs [--scene gelose|reseau|partie] [--rayon 35] [--graine 1] [--chauffe 2000] [--tics 2000]
//
// Scènes de tools/perf.mjs : « gelose » (disque de rayon R posé sur un gisement inépuisable ; au rayon 35, de 5 000 à
// 5 400 cellules entre les tics 2 000 et 4 000, avec des naissances au bord et des morts dans le tissu inutile) ou
// « réseau » (le disque nourri par 12 grains sur un anneau, qui se résorbe pendant que les pointes poussent), ou la
// partie de référence avec son joueur scripté (« partie », environ 1 000 cellules).
// Après la chauffe, deux mesures de `tics` tics chacune :
//   1. sans rien d'autre : nombre de ramassages du tas (PerformanceObserver « gc ») et croissance du tas ; pendant une
//      boucle synchrone, seul le tic peut allouer, donc déclencher un ramassage ;
//   2. avec le profil d'échantillonnage du tas de V8 (module inspector, objets ramassés compris) : octets alloués
//      pendant le tic (hors du joueur scripté), par tic et par fonction.
// Cible : aucun ramassage, rien d'alloué pendant le tic.
// Sur une machine chargée, ajouter --no-concurrent-recompilation (ce que fait tests/tic.test.mjs) : le compilateur
// optimisant tourne sinon dans un fil d'arrière-plan qui peut prendre du retard, et le code encore interprété alloue.

import { Session } from 'node:inspector/promises';
import { PerformanceObserver } from 'node:perf_hooks';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { sceneGelose } from './perf.mjs';

const pause = ms => new Promise(r => setTimeout(r, ms));

/** Ramassages du tas et croissance du tas pendant `tics` appels de `pas` (après un ramassage complet si --expose-gc). */
export async function compterRamassages(pas, tics) {
  if (globalThis.gc) globalThis.gc();
  await pause(20);
  let ramassages = 0;
  const obs = new PerformanceObserver(liste => { ramassages += liste.getEntries().length; });
  obs.observe({ entryTypes: ['gc'] });
  await pause(20);
  ramassages = 0;
  const h0 = process.memoryUsage().heapUsed;
  for (let t = 0; t < tics; t++) pas();
  const h1 = process.memoryUsage().heapUsed;
  await pause(50);   // laisse arriver les entrées « gc » en attente
  obs.disconnect();
  return { ramassages, tas: h1 - h0 };
}

/**
 * Octets alloués pendant `tics` appels de `pas` (profil d'échantillonnage de V8) : pendant le tic (sous `pas`, hors du
 * joueur scripté `joueur`), par tout src/logique/ et par tout le processus ; le tic, par fonction.
 */
export async function echantillonner(pas, tics, intervalle = 64) {
  const session = new Session(); session.connect();
  await session.post('HeapProfiler.startSampling', { samplingInterval: intervalle, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  for (let t = 0; t < tics; t++) pas();
  const { profile } = await session.post('HeapProfiler.stopSampling');
  session.disconnect();
  // le tic : tout ce qu'appelle la fonction `pas`, sauf le joueur scripté (fonction `joueur`, ou sa méthode `tic` quand
  // `joueur` est incorporée à `pas` par l'optimiseur) ; avancer() peut aussi être incorporée et manquer à la pile
  const parFonction = new Map(); let tic = 0, logique = 0, total = 0;
  (function parcourir(noeud, dansTic) {
    const f = noeud.callFrame, taille = noeud.selfSize, ici = f.url.includes('/src/logique/');
    const joueur = f.functionName === 'joueur' || (f.functionName === 'tic' && f.url.endsWith('/scenes.js'));
    const sous = joueur ? false : dansTic || f.functionName === 'pas';
    total += taille;
    if (ici) logique += taille;
    if (sous) {
      tic += taille;
      const cle = `${f.functionName || '(anonyme)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`;
      parFonction.set(cle, (parFonction.get(cle) || 0) + taille);
    }
    for (const enfant of noeud.children) parcourir(enfant, sous);
  })(profile.head, false);
  return { tic, logique, total, parFonction: [...parFonction].sort((a, b) => b[1] - a[1]) };
}

if (process.argv[1] && process.argv[1].endsWith('alloc.mjs')) {
  const args = process.argv.slice(2), o = { scene: 'gelose', rayon: 35, graine: 1, chauffe: 2000, tics: 2000 };
  for (let a = 0; a < args.length; a++) {
    const v = args[a], cle = v.replace(/^--/, '');
    if (!(cle in o)) throw new Error(`alloc : option inconnue ${v}`);
    o[cle] = cle === 'scene' ? args[++a] : Number(args[++a]);
  }
  const { monde, org } = o.scene === 'partie' ? sceneReference({ graine: o.graine }) : sceneGelose(o.rayon, o.scene);
  const j = o.scene === 'partie' ? creerJoueurPrototype(monde, org) : { tic() {} };
  function joueur() { j.tic(); }
  for (let t = 0; t < o.chauffe; t++) { joueur(); avancer(monde); }
  let nMin = org.n, nMax = org.n;
  function pas() { joueur(); avancer(monde); if (org.n < nMin) nMin = org.n; if (org.n > nMax) nMax = org.n; }
  const nees0 = org.etat.nees, mortes0 = org.etat.mortes;
  const r = await compterRamassages(pas, o.tics);
  const nees1 = org.etat.nees, mortes1 = org.etat.mortes;
  const e = await echantillonner(pas, o.tics);
  console.log(`scène ${o.scene}${o.scene === 'partie' ? ' (graine ' + o.graine + ')' : ' de rayon ' + o.rayon} ; après ${o.chauffe} tics de chauffe, deux fois ${o.tics} tics : ` +
    `de ${nMin} à ${nMax} cellules ; mesure 1 : ${nees1 - nees0} naissances, ${mortes1 - mortes0} morts ; ` +
    `mesure 2 : ${org.etat.nees - nees1} naissances, ${org.etat.mortes - mortes1} morts`);
  console.log(`1. ramassages du tas : ${r.ramassages} ; tas : ${r.tas >= 0 ? '+' : ''}${r.tas} octets${globalThis.gc ? '' : ' (sans --expose-gc : un ramassage commencé pendant la chauffe peut finir dans la mesure)'}`);
  console.log(`2. alloué pendant le tic : ${(e.tic / o.tics).toFixed(1)} octets par tic (${e.tic} octets échantillonnés) ; par tout src/logique/ (joueur scripté compris) : ${(e.logique / o.tics).toFixed(1)} ; par tout le processus, profil compris : ${(e.total / o.tics).toFixed(1)}`);
  for (const [cle, taille] of e.parFonction.slice(0, 8)) console.log(`  ${(taille / o.tics).toFixed(1).padStart(8)} o/tic  ${cle}`);
}
