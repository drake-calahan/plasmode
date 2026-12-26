// PLASMODE v2 — mémoire allouée par la passe des structures (cahier des structures, § 5.4 ; consigne 5 b).
//
//   node tools/alloc-structures.mjs [--scene croissance|gelose|jeu] [--graine 5] [--chauffe 500] [--passes 1400]
//                                   [--quantite 16] [--profil]
//
// La passe est refaite ici avec les fonctions exportées des structures, dans l'ordre exact de passeStructures (préparer,
// les neuf étapes de l'extraction, l'analyse, puis reconnaitre — détecteurs, tableau de bord, suivi, événements), et la
// taille du tas (process.memoryUsage().heapUsed) est relevée autour de chaque étape : la différence est ce que l'étape a
// alloué. Une étape pendant laquelle un ramassage a eu lieu (le tas diminue) n'est pas comptée ; le coût d'un relevé
// (l'objet que rend memoryUsage, mesuré à vide) est déduit. Les événements « structure » sont publiés par le suivi et
// les records du réseau : la ligne « tableau, suivi et événements » est donnée à part pour les passes sans aucun
// événement, ce qui sépare ce que coûtent les événements de ce que coûte le reste.
// --profil : en plus, profil d'échantillonnage du tas (inspector) avec la pile de chaque allocation. Attention : sous ce
// profil, le moteur ne compile pas le code comme d'habitude (des fonctions qui rendent un nombre décimal n'y sont plus
// intégrées à leur appelant et leur résultat est mis en boîte) : il montre des allocations qui n'existent pas sans lui.
// Scène « croissance » (par défaut ; sceneCroissance de tests/aides-structures.mjs) : un corps semé en disque de rayon 24
// (environ 1 800 cellules) au centre d'une nappe de nourriture finie (rayon 45, `quantite` par cellule) ; il pousse
// jusqu'à plus de 7 000 cellules, puis la nappe s'épuise et il meurt (vers 13 500 tics avec les valeurs par défaut). La
// mesure s'arrête à la mort du corps ou après `passes` passes. « gelose » : disque d'environ 2 400 cellules sur
// nourriture inépuisable (tools/perf.mjs) ; « jeu » : la partie de référence (joueur scripté).

import { Session } from 'node:inspector/promises';
import { PerformanceObserver } from 'node:perf_hooks';
import { avancer, ordre } from '../src/logique/monde.js';
import { preparer, reconnaitre } from '../src/logique/structures/installation.js';
import { balayer, masqueBrut, fermer, ancrer, sections, amincir, elaguer, tracer, assembler } from '../src/logique/structures/extraction.js';
import { tarjan, ossature, faces, corps } from '../src/logique/structures/analyse.js';
import { DETECTEURS } from '../src/logique/structures/detecteurs.js';
import { TYPES } from '../src/logique/structures/types.js';
import { sceneJeu, sceneCroissance } from '../tests/aides-structures.mjs';
import { sceneGelose } from './perf.mjs';

const args = process.argv.slice(2), o = { scene: 'croissance', graine: 5, chauffe: 500, passes: 1400, quantite: 16, profil: false };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--profil') { o.profil = true; continue; }
  const x = args[++a];
  if (v === '--scene') o.scene = x; else if (v === '--graine') o.graine = +x; else if (v === '--chauffe') o.chauffe = +x;
  else if (v === '--passes') o.passes = +x; else if (v === '--quantite') o.quantite = +x;
  else throw new Error(`option inconnue ${v}`);
}

const s = o.scene === 'jeu' ? sceneJeu({ graine: o.graine }) : o.scene === 'gelose' ? sceneGelose(28, 'gelose', {}, {}) : sceneCroissance({ graine: o.graine, quantite: o.quantite });
const { monde, org } = s, joueur = s.joueur || null, X = monde.travail.structures;
const tic = () => { if (joueur) joueur.tic(); avancer(monde); monde.evenements.length = 0; };
for (let k = 0; k < o.chauffe; k++) tic();

// ------------------------------------------------------------------------------------------- la passe, étape par étape
const tas = () => process.memoryUsage().heapUsed;
// relevés bruts (b − a) par étape ; le coût d'un relevé est celui de l'étape vide, mesurée dans la passe (même code chaud)
const VIDE = '(relevé à vide)';
const ETAPES = [[VIDE, () => {}], ['preparer', (m, org2) => preparer(m, X, org2)], ...[balayer, masqueBrut, fermer, ancrer, sections, amincir, elaguer, tracer, assembler].map(f => [f.name, m => f(m, X)]),
  ['tarjan', () => tarjan(X)], ['ossature', () => ossature(X)], ['faces', m => faces(m, X)], ['corps', m => corps(m, X)]];
const brut = new Map(), comptes = new Map(), ajouter = (nom, r) => { brut.set(nom, (brut.get(nom) || 0) + r); comptes.set(nom, (comptes.get(nom) || 0) + 1); };
// les détecteurs sont appelés par reconnaitre dans l'ordre du registre : on enveloppe les entrées du registre
let rDet = 0, gcDet = false;
for (let k = 0; k < DETECTEURS.length; k++) {
  const f = DETECTEURS[k], nom = 'détecteur ' + TYPES[k].nom;
  DETECTEURS[k] = (m, x) => { const a = tas(); f(m, x); const b = tas(); if (b < a) gcDet = true; else { rDet += b - a; if (mesure) ajouter(nom, b - a); } };
}
const TSE = 'tableau, suivi et événements';
let mesure = false, passes = 0, evenements = 0, avecGC = 0; const sansEvt = [];
const etape = monde.etapes.find(e => e.nom === 'structures');
etape.fonction = m => {
  const orgs = ordre(m), e0 = m.evenements.length;
  for (let a = 0; a < orgs.length; a++) {
    const org2 = orgs[a];
    for (const [nom, f] of ETAPES) { const x = tas(); f(m, org2); const y = tas(); if (!mesure) continue; if (y < x) avecGC++; else ajouter(nom, y - x); }
    rDet = 0; gcDet = false; const x = tas(); reconnaitre(m, X, org2); const y = tas();
    if (!mesure) continue;
    if (y < x || gcDet) { avecGC++; continue; }
    // y − x = un relevé + deux relevés par détecteur + détecteurs + reste ; rDet = un relevé par détecteur + détecteurs
    const r = y - x - rDet; ajouter(TSE, r);
    let ne = 0; for (let k = e0; k < m.evenements.length; k++) if (m.evenements[k].type === 'structure') ne++;
    if (ne === 0) sansEvt.push(r);
  }
  if (mesure) { passes++; for (let k = e0; k < m.evenements.length; k++) if (m.evenements[k].type === 'structure') evenements++; }
};

const gcs = []; const obs = new PerformanceObserver(l => { for (const e of l.getEntries()) gcs.push(e.duration); }); obs.observe({ entryTypes: ['gc'] });
let session = null;
if (o.profil) {
  session = new Session(); session.connect(); await session.post('HeapProfiler.enable');
  await session.post('HeapProfiler.startSampling', { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
}
mesure = true; let nmax = 0, nmin = Infinity; const n0 = org.n;
while (passes < o.passes) { tic(); if (org.n > nmax) nmax = org.n; if (org.n < nmin) nmin = org.n; if (org.n === 0) break; }
mesure = false;
let profil = null;
if (session) { profil = (await session.post('HeapProfiler.stopSampling')).profile; session.disconnect(); }
await new Promise(r => setTimeout(r, 50)); obs.disconnect();

// ------------------------------------------------------------------------------------------- résultats
const vide = brut.get(VIDE) / comptes.get(VIDE), nd = DETECTEURS.length;
const net = nom => brut.get(nom) / comptes.get(nom) - (nom === TSE ? (nd + 1) * vide : vide);     // octets par passe
const noms = [...brut.keys()].filter(k => k !== VIDE), total = noms.reduce((acc, k) => acc + net(k), 0);
const tseSans = sansEvt.length ? sansEvt.reduce((a, b) => a + b, 0) / sansEvt.length - (nd + 1) * vide : NaN;
console.log(`allocation de la passe des structures, scène ${o.scene} (graine ${o.graine}${o.scene === 'croissance' ? `, nappe ${o.quantite} par cellule` : ''}), node ${process.version}`);
console.log(`  ${passes} passes mesurées après ${o.chauffe} tics de chauffe ; cellules ${n0} au début, ${nmax} au plus, ${nmin} au moins, ${org.n} à la fin${org.n === 0 ? ' (mort)' : ''} ; ${evenements} événements « structure »`);
console.log(`  coût d'un relevé du tas (étape vide, déduit) : ${vide.toFixed(0)} octets ; relevés non comptés (ramassage pendant l'étape) : ${avecGC} ; ramassages pendant la mesure : ${gcs.length}`);
console.log(`  toute la passe : ${total.toFixed(0)} octets par passe en moyenne ; hors tableau, suivi et événements : ${(total - net(TSE)).toFixed(0)} ; tableau, suivi et événements : ${net(TSE).toFixed(0)}, dont ${tseSans.toFixed(0)} dans les ${sansEvt.length} passes sans événement`);
console.log('  par étape (octets par passe, moyenne sur les passes comptées) :');
console.log('    ' + noms.map(k => [k, net(k)]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
if (profil) {
  const par = new Map();
  (function parcourir(n, dansPasse) {
    const p = dansPasse || n.callFrame.functionName.endsWith('fonction') || n.callFrame.functionName === 'passeStructures';   // « etape.fonction » : la passe refaite ci-dessus
    if (n.selfSize && p) { const k = n.callFrame.functionName || '(anonyme)'; par.set(k, (par.get(k) || 0) + n.selfSize); }
    for (const c of n.children) parcourir(c, p);
  })(profil.head, false);
  console.log('  profil d\'échantillonnage (perturbe la compilation, voir plus haut), octets par passe sous la passe : ' + [...par].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${(v / Math.max(1, passes)).toFixed(0)}`).join(', '));
}
