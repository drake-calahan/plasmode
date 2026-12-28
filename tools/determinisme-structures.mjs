// PLASMODE v2 — déterminisme des structures (cahier des structures, § 5.3).
//
//   node tools/determinisme-structures.mjs [--graine 7] [--secondes 600] [--bruit 0] [--instantanes 20] [--suite 600]
//
// 1. Deux processus : chacun joue la partie de référence (même graine, même joueur scripté, donc mêmes commandes) et
//    écrit, à chaque seconde (après chaque passe des structures), l'empreinte de l'état des structures (masqueVeine,
//    structEtat, structPistes, structCellules) et les événements « structure » de la seconde ; les deux sorties sont
//    comparées ligne à ligne.
// 2. Instantanés : pendant la même partie, `instantanes` instantanés pris à autant de tics différents (répartis sur la
//    partie, à toutes les phases de la période de 10 tics), chacun restauré dans un monde neuf (créé avec une autre
//    graine, puis restauré) avec un joueur scripté neuf, qui avance `suite` tics. On compare à l'original : à chaque tic
//    les événements « structure », le nombre de cellules et l'état du hasard ; à chaque passe (tous les 10 tics) l'état
//    des structures ; tous les 50 tics et au dernier, l'empreinte complète du monde (empreinteMonde : tous les champs,
//    structures comprises ; la calculer à chaque tic prendrait plusieurs minutes).

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { empreinte } from '../src/logique/alea.js';
import { creerJoueurPrototype } from '../src/logique/scenes.js';
import { sceneJeu } from '../tests/aides-structures.mjs';

const args = process.argv.slice(2), o = { graine: 7, secondes: 600, bruit: 0, instantanes: 20, suite: 600, fils: false };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--fils') { o.fils = true; continue; }
  const x = +args[++a];
  if (v === '--graine') o.graine = x; else if (v === '--secondes') o.secondes = x; else if (v === '--bruit') o.bruit = x;
  else if (v === '--instantanes') o.instantanes = x; else if (v === '--suite') o.suite = x; else throw new Error(`option inconnue ${v}`);
}

const evenementsStructure = monde => JSON.stringify(monde.evenements.filter(e => e.type === 'structure'));
const etatStructures = (monde, org) => empreinte(monde.masqueVeine, org.structEtat, org.structPistes, org.structCellules);

if (o.fils) {
  // un processus : une ligne par seconde
  const { monde, org, joueur } = sceneJeu({ graine: o.graine, bruitLongueur: o.bruit }), lignes = [];
  let evts = [];
  for (let k = 1; k <= o.secondes * 10; k++) {
    joueur.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'structure') evts.push(e);
    monde.evenements.length = 0;
    if (k % 10 === 0) { lignes.push(`${monde.tic} ${etatStructures(monde, org)} ${org.n} ${JSON.stringify(evts)}`); evts = []; }
  }
  process.stdout.write(lignes.join('\n') + '\n');
} else {
  console.log(`déterminisme des structures, partie de référence, graine ${o.graine}, bruitLongueur ${o.bruit}, node ${process.version}`);
  // 1. deux processus
  const lancer = () => execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--fils', '--graine', String(o.graine), '--secondes', String(o.secondes), '--bruit', String(o.bruit)], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n');
  const A = lancer(), B = lancer();
  let diff = -1; for (let k = 0; k < Math.max(A.length, B.length); k++) if (A[k] !== B[k]) { diff = k; break; }
  const nEvt = A.reduce((s, l) => s + JSON.parse(l.slice(l.indexOf('['))).length, 0);
  console.log(`  deux processus : ${A.length} et ${B.length} secondes, ${nEvt} événements « structure » ; ${diff < 0 ? 'sorties identiques à chaque seconde' : `première différence à la seconde ${diff + 1}`}`);

  // 2. instantanés : l'original joue toute la partie une fois, en gardant à chaque tic l'empreinte complète du monde et
  //    les événements « structure », et en prenant les instantanés ; chacun est ensuite restauré dans un monde neuf.
  const T = o.secondes * 10, pas = Math.floor((T - o.suite) / o.instantanes), quand = [];
  for (let k = 0; k < o.instantanes; k++) quand.push(Math.max(1, (k * pas + (pas >> 1)) - ((k * pas + (pas >> 1)) % 10) + (k % 10)));
  const signe = (m, k, fin) => {
    const org2 = m.organismes[1];
    let x = `${org2.n} ${m.alea.etat} ${evenementsStructure(m)}`;
    if (k % 10 === 0) x += ` S${etatStructures(m, org2)}`;
    if (k % 50 === 0 || fin) x += ` M${empreinteMonde(m)}`;
    return x;
  };
  const { monde, joueur } = sceneJeu({ graine: o.graine, bruitLongueur: o.bruit }), trace = [''], photos = new Map(), fins = new Set(quand.map(t => Math.min(T, t + o.suite)));
  for (let k = 1; k <= T; k++) {
    joueur.tic(); avancer(monde); trace.push(signe(monde, k, fins.has(k))); monde.evenements.length = 0;
    if (quand.includes(k)) photos.set(k, instantane(monde));
  }
  let ok = 0, nEv = 0; const echecs = [];
  for (const t of quand) {
    const neuf = sceneJeu({ graine: o.graine + 1000, bruitLongueur: o.bruit }); restaurer(neuf.monde, photos.get(t));
    const j = creerJoueurPrototype(neuf.monde, neuf.monde.organismes[1]); let ecart = -1;
    for (let k = t + 1; k <= Math.min(T, t + o.suite); k++) {
      j.tic(); avancer(neuf.monde);
      nEv += neuf.monde.evenements.filter(e => e.type === 'structure').length;
      const x = signe(neuf.monde, k, fins.has(k)); neuf.monde.evenements.length = 0;
      if (x !== trace[k]) { ecart = k - t; break; }
    }
    if (ecart < 0) ok++; else echecs.push(`instantané du tic ${t} : écart au tic +${ecart}`);
  }
  console.log(`  instantanés pris aux tics ${quand.join(', ')} (phases ${[...new Set(quand.map(t => t % 10))].sort((a, b) => a - b).join(', ')} de la période de 10 tics) ;`);
  console.log(`  restaurés dans des mondes neufs (autre graine, puis restauration) avec un joueur scripté neuf, ${o.suite} tics chacun : ${ok} sur ${quand.length} identiques à l'original (événements, cellules et hasard à chaque tic, état des structures à chaque passe, monde entier tous les 50 tics et au dernier ; ${nEv} événements comparés)${echecs.length ? ' ; ' + echecs.join(' ; ') : ''}`);
}
