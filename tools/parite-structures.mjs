// PLASMODE v2 — parité des structures avec le prototype (cahier des structures, § 5.2).
//
//   node tools/parite-structures.mjs [--graines 7,8,9,10,11] [--secondes 600] [--bruit 0] [--proto /tmp/proto-structures]
//                                    [--reglages prototype|portage] [--regle cle=valeur,…] [--liste indice|corps] [--details]
//
// À chaque passe des structures de la partie de référence du corps porté, `detecter` du prototype reçoit les champs du
// monde porté par un adaptateur de noms (W, H, N ← L, H, N ; alive ← proprio = organisme ; wall ← mur ; food ← réserve
// des cellules de gisement ; D ← D, Qm ← Qm[0] (un nutriment ; même rangement des arêtes : 4·i + E, S, SE, SO) ;
// list, n ← cellules de l'organisme ; t ← tic × dt ; coeur ← cœur ; P.Dmax ← Dmax de l'organisme ; dead absent) et l'on
// compare ce que les deux trouvent : le graphe (nœuds, segments, faces, composantes), les structures visibles des dix
// types communs (nombre par type, empreintes appariées : identiques, ou égales à une cellule près — chaque cellule de
// l'une à au plus une case, en 8-voisinage, d'une cellule de l'autre), et les événements de chaque passe (genre, type,
// identifiant, poids). Empreinte et isthme n'existent pas dans le prototype.
// --reglages prototype (par défaut) : le portage tourne avec les valeurs du prototype là où elles diffèrent (sursis 3,
// pas de démentis ni de nom réservé après la fin, cosinus de la fourche arrondis — steinerCos… du prototype —, 64
// terminaux, tableau de bord recalculé à chaque passe) : les écarts restants viennent du code. --reglages portage :
// valeurs par défaut des deux côtés.
// --liste indice (par défaut) : le prototype reçoit les cellules de l'organisme dans l'ordre des indices, celui dans
// lequel le portage les lit (preparer) ; --liste corps : la liste du corps (org.liste, ordre des naissances), celle que
// lisait le prototype dans son jeu — l'ordre des cellules décide de l'ordre de l'amincissement, donc du tracé exact du
// squelette là où deux tracés sont possibles.
// --regle sursis=10,maxTerminaux=32 : réglages du portage changés en plus (pour attribuer un écart à un réglage).
// --details : les premiers écarts de chaque sorte (graine et tic), puis les structures sans pendant.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { avancer } from '../src/logique/monde.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { sceneJeu } from '../tests/aides-structures.mjs';

const args = process.argv.slice(2), o = { graines: [7, 8, 9, 10, 11], secondes: 600, bruit: 0, proto: '/tmp/proto-structures', reglages: 'prototype', regle: {}, liste: 'indice', details: false };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--details') { o.details = true; continue; }
  const x = args[++a];
  if (v === '--graines') o.graines = x.split(',').map(Number); else if (v === '--secondes') o.secondes = +x; else if (v === '--bruit') o.bruit = +x;
  else if (v === '--proto') o.proto = x; else if (v === '--reglages') o.reglages = x; else if (v === '--liste') o.liste = x;
  else if (v === '--regle') for (const kv of x.split(',')) { const [k, w] = kv.split('='); o.regle[k] = +w; } else throw new Error(`option inconnue ${v}`);
}
const { detecter, DEFAUTS } = await import(pathToFileURL(path.join(path.resolve(o.proto), 'detecter.mjs')).href);
const REGLAGES_PROTOTYPE = { sursis: DEFAUTS.grace, sursisCourt: DEFAUTS.grace, dementis: 0, memoireNom: 0, fourcheCosMin: DEFAUTS.steinerCosMin, fourcheCosMax: DEFAUTS.steinerCosMax, fourcheCosMinBas: DEFAUTS.steinerCosMinBas, maxTerminaux: DEFAUTS.maxTerminaux, tableauPeriode: 1, tableauDerive: 0 };
const TYPES = ['tronc', 'delta', 'boucle', 'pont', 'charniere', 'plexus', 'fragment', 'avancee', 'fourche', 'etoile'];
// lexique unique (consigne 7) : le prototype garde ses noms et ses préfixes ; on les traduit ici dans ceux du portage
const NOM_PORTAGE = { articulation: 'charniere', front: 'avancee', steiner: 'fourche' }, PREFIXE_PORTAGE = { PA: 'CH', FR: 'AV', S: 'FO' };
const nomPortage = t => NOM_PORTAGE[t] || t, idPortage = id => (typeof id === 'string' ? id.replace(/^[A-Z]+/, p => PREFIXE_PORTAGE[p] || p) : id);

// bilan global
const B = { passes: 0, graphe: { nN: 0, nS: 0, nF: 0, nComp: 0 }, ecartsGraphe: { nN: [], nS: [], nF: [], nComp: [] }, types: {}, evP: 0, evQ: 0, evEgaux: 0, evNouveaux: { empreinte: 0, isthme: 0 }, passesEvEgales: 0, passesEv: 0, genres: {}, details: [] };
for (const t of TYPES) B.types[t] = { proto: 0, portage: 0, passesEgales: 0, paires: 0, identiques: 0, aUnePres: 0, seulsProto: 0, seulsPortage: 0 };
let graineCourante = 0;
// structures sans pendant, regroupées par graine et identifiant : nombre de passes, premier et dernier tic
const seules = new Map(), seule = (cote, type, id, tic) => { const k = `${cote} | graine ${graineCourante} | ${type} ${id}`, v = seules.get(k); if (v) { v.n++; v.fin = tic; } else seules.set(k, { n: 1, debut: tic, fin: tic }); };
const noter = (cle, txt) => { if (!o.details) return; const n = B.details.filter(d => d[0] === cle).length; if (n < 10) B.details.push([cle, `graine ${graineCourante}, ${txt}`]); };
// un événement « classe » du prototype ne porte pas le type de sa structure (le portage, si) : on le lit dans le préfixe
const PREFIXES = { T: 'tronc', D: 'delta', B: 'boucle', P: 'pont', PA: 'articulation', PX: 'plexus', F: 'fragment', FR: 'front', S: 'steiner', E: 'etoile' };
const typeProto = e => nomPortage(e.type || (e.id ? PREFIXES[/^[A-Z]+/.exec(e.id)[0]] : null) || '-');

function comparerPasse(monde, org, E, res, evQ, stamp, st) {
  const X = monde.travail.structures, L = monde.L;
  B.passes++;
  // graphe
  for (const [k, vp, vq] of [['nN', E.nN, X.nN], ['nS', E.nS, X.nS], ['nF', E.nF, X.nF], ['nComp', E.nComp, X.nComp]]) {
    if (vp === vq) B.graphe[k]++; else { B.ecartsGraphe[k].push(vq - vp); noter('graphe ' + k, `tic ${monde.tic} : ${k} prototype ${vp}, portage ${vq}`); }
  }
  // structures visibles
  const nq = lireStructures(monde, org, comparerPasse.sortie || (comparerPasse.sortie = []));
  const q = comparerPasse.sortie.slice(0, nq), p = res.structures;
  for (const t of TYPES) {
    const A = p.filter(s => nomPortage(s.type) === t), Q = q.filter(s => s.type === t), bt = B.types[t];
    bt.proto += A.length; bt.portage += Q.length; if (A.length === Q.length) bt.passesEgales++;
    else noter('nombre ' + t, `tic ${monde.tic} : ${A.length} dans le prototype (${A.map(s => s.id).join(' ')}), ${Q.length} dans le portage (${Q.map(s => s.id).join(' ')})`);
    // appariement glouton par cellules communes
    const pris = new Set();
    for (const a of A) {
      st.v++; for (let k = 0; k < a.nCellules; k++) stamp[a.cellules[k]] = st.v;
      let best = -1, bc = 0;
      for (let j = 0; j < Q.length; j++) { if (pris.has(j)) continue; let c = 0; const s = Q[j]; for (let k = 0; k < s.nCellules; k++) if (stamp[s.cellules[k]] === st.v) c++; if (c > bc) { bc = c; best = j; } }
      if (best < 0) { bt.seulsProto++; seule('prototype', t, a.id, monde.tic); noter('seul prototype ' + t, `tic ${monde.tic} : ${a.id} (${a.nCellules} cellules) sans pendant dans le portage`); continue; }
      pris.add(best); bt.paires++;
      const s = Q[best], egal = (a.nCellules === s.nCellules && bc === a.nCellules);
      if (egal) { bt.identiques++; bt.aUnePres++; continue; }
      // à une cellule près, dans les deux sens
      const dedans = (u, v) => { st.v++; for (let k = 0; k < v.nCellules; k++) { const c = v.cellules[k]; for (let dy = -L; dy <= L; dy += L) for (let dx = -1; dx <= 1; dx++) stamp[c + dy + dx] = st.v; } for (let k = 0; k < u.nCellules; k++) if (stamp[u.cellules[k]] !== st.v) return false; return true; };
      if (dedans(a, s) && dedans(s, a)) bt.aUnePres++;
      else noter('empreinte ' + t, `tic ${monde.tic} : ${a.id} (${a.nCellules} cellules) contre ${s.id} (${s.nCellules}), ${bc} communes`);
    }
    bt.seulsPortage += Q.length - pris.size;
    for (let j = 0; j < Q.length; j++) if (!pris.has(j)) seule('portage', t, Q[j].id, monde.tic);
  }
  // événements de la passe
  // les événements des deux types nouveaux (empreinte, isthme) sont comptés à part
  const evP = res.evenements.map(e => `${e.genre}|${typeProto(e)}|${idPortage(e.id)}|${e.poids}`).sort(), evQs = [];
  for (const e of evQ) { if (e.structure === 'empreinte' || e.structure === 'isthme') B.evNouveaux[e.structure]++; else evQs.push(`${e.genre}|${e.structure || '-'}|${e.id}|${e.poids}`); }
  evQs.sort();
  B.evP += evP.length; B.evQ += evQs.length;
  if (evP.length || evQs.length) { B.passesEv++; if (evP.join() === evQs.join()) B.passesEvEgales++; else noter('événements', `tic ${monde.tic} : prototype [${evP.join(', ')}], portage [${evQs.join(', ')}]`); }
  const reste = evQs.slice(); for (const e of evP) { const k = reste.indexOf(e); if (k >= 0) { reste.splice(k, 1); B.evEgaux++; } }
  for (const e of evP) { const g = e.split('|')[0]; (B.genres[g] ||= [0, 0])[0]++; } for (const e of evQs) { const g = e.split('|')[0]; (B.genres[g] ||= [0, 0])[1]++; }
}

const a0 = performance.now();
for (const graine of o.graines) {
  graineCourante = graine;
  const regles = { structures: { ...(o.reglages === 'prototype' ? REGLAGES_PROTOTYPE : {}), ...o.regle } };
  const { monde, org, joueur } = sceneJeu({ graine, bruitLongueur: o.bruit, regles });
  const N = monde.N, M = { W: monde.L, H: monde.H, N, alive: new Uint8Array(N), wall: monde.mur, food: new Float64Array(N), D: monde.D, Qm: monde.Qm[0], list: org.liste, n: 0, t: 0, coeur: -1, P: { Dmax: org.P.Dmax } };
  const stamp = new Int32Array(N), st = { v: 0 }; let E = null;
  const etape = monde.etapes.find(e => e.nom === 'structures'), f = etape.fonction;
  etape.fonction = m => {
    const e0 = m.evenements.length; f(m);
    const evQ = m.evenements.slice(e0).filter(e => e.type === 'structure');
    // adaptateur : le monde porté vu par le prototype
    const proprio = m.proprio, id = org.id, gis = m.gisement, res0 = m.reserve[0], X = m.travail.structures;
    for (let i = 0; i < N; i++) { M.alive[i] = proprio[i] === id ? 1 : 0; M.food[i] = gis[i] > 0 ? res0[i] : 0; }
    if (o.liste === 'corps') { M.n = org.n; M.list = org.liste; } else { M.n = X.nCellules; M.list = X.cellules; }
    M.t = m.tic * m.dt; M.coeur = celluleCoeur(org);
    const res = detecter(M, E); E = res.etat;
    comparerPasse(m, org, E, res, evQ, stamp, st);
  };
  for (let k = 0; k < o.secondes * 10; k++) { joueur.tic(); avancer(monde); monde.evenements.length = 0; }
}

const pc = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '–';
console.log(`parité des structures avec le prototype (${o.proto}), partie de référence, graines ${o.graines.join(', ')}, ${o.secondes} s, bruitLongueur ${o.bruit}, cellules dans l'ordre ${o.liste === 'corps' ? 'de la liste du corps' : 'des indices'}, réglages ${o.reglages}${o.reglages === 'prototype' ? ' ' + JSON.stringify(REGLAGES_PROTOTYPE) : ''}${Object.keys(o.regle).length ? ', changés : ' + JSON.stringify(o.regle) : ''} ; ${((performance.now() - a0) / 1000).toFixed(0)} s`);
console.log(`  ${B.passes} passes comparées`);
console.log(`  graphe, passes identiques : nœuds ${pc(B.graphe.nN, B.passes)}, segments ${pc(B.graphe.nS, B.passes)}, faces ${pc(B.graphe.nF, B.passes)}, composantes ${pc(B.graphe.nComp, B.passes)}` +
  ` ; écarts (portage − prototype) : ${Object.entries(B.ecartsGraphe).map(([k, a]) => `${k} ${a.length ? `${a.length} passes, de ${Math.min(...a)} à ${Math.max(...a)}` : 'aucun'}`).join(', ')}`);
console.log('  structures visibles (prototype / portage) : type, passes au même nombre, présences cumulées, paires appariées dont identiques et à une cellule près, sans pendant');
for (const t of TYPES) { const b = B.types[t]; console.log(`    ${t.padEnd(13)} ${pc(b.passesEgales, B.passes).padStart(7)}  ${String(b.proto).padStart(5)} / ${String(b.portage).padEnd(5)}  paires ${String(b.paires).padStart(5)}, identiques ${pc(b.identiques, b.paires).padStart(7)}, à une cellule près ${pc(b.aUnePres, b.paires).padStart(7)} ; seules : prototype ${b.seulsProto}, portage ${b.seulsPortage}`); }
console.log(`  événements : prototype ${B.evP}, portage ${B.evQ}, en commun (genre, type, identifiant, poids) ${B.evEgaux} ; passes avec événements ${B.passesEv}, dont identiques ${pc(B.passesEvEgales, B.passesEv)} ; par genre (prototype / portage) : ${Object.entries(B.genres).map(([g, [a, b]]) => `${g} ${a} / ${b}`).join(', ')} ; à part, événements des types nouveaux du portage : empreinte ${B.evNouveaux.empreinte}, isthme ${B.evNouveaux.isthme}`);
if (o.details) {
  for (const [cle, txt] of B.details) console.log(`    [${cle}] ${txt}`);
  console.log('  structures sans pendant (seule dans | graine | structure : passes, tics) :');
  for (const [k, v] of [...seules].sort((a, b) => b[1].n - a[1].n)) console.log(`    ${k} : ${v.n} passes, tics ${v.debut} à ${v.fin}`);
}
