// PLASMODE v2 — usage des plafonds des structures (consigne 5 c : chaque plafond dimensionné d'après les mesures).
//
//   node tools/plafonds-structures.mjs [--scenes jeu,obstacle,croissance,gelose,maille] [--graines 7,8,9,10,11]
//                                      [--secondes 600] [--bruit 0]
//
// La passe est refaite avec les fonctions exportées, dans l'ordre exact de passeStructures, pour lire l'usage de chaque
// capacité au moment où il est le plus grand : proto-nœuds et segments à la fin du tracé (avant les fusions), faces,
// candidats et cellules de leurs empreintes après les détecteurs, pistes et cellules de leurs empreintes après le suivi
// (pistes vivantes ; les pistes éteintes, noms réservés, comptées à part), paires de votes (le plus grand des types),
// noyaux du corps érodé assez lourds pour être des parts (isthme), gisements, terminaux du tableau de bord. Scènes : la
// partie de référence (`graines`), la scène avec obstacle (graines 7, 8, 9), la scène de croissance (sceneCroissance :
// jusqu'à plus de 7 000 cellules, 8 000 tics), un disque d'environ 10 000 cellules sur gélose (1 300 tics), les graphes
// maillés du contradicteur aux pas 8, 6 et 5 (100 passes chacun). Le résultat donne le plus grand usage de chaque
// capacité et la scène où il a été vu.

import { avancer, ordre } from '../src/logique/monde.js';
import { preparer, reconnaitre } from '../src/logique/structures/installation.js';
import { balayer, masqueBrut, fermer, ancrer, sections, amincir, elaguer, tracer, assembler } from '../src/logique/structures/extraction.js';
import { tarjan, ossature, faces, corps } from '../src/logique/structures/analyse.js';
import { PARAMETRES } from '../src/logique/structures/parametres.js';
import { E_NPISTES, E_NCELLULES, E_TB, M, NF, P_N, P_ETEINTE } from '../src/logique/structures/etat.js';
import { sceneJeu, sceneObstacle, sceneCroissance, mondeMaille } from '../tests/aides-structures.mjs';
import { sceneGelose } from './perf.mjs';

const args = process.argv.slice(2), o = { scenes: ['jeu', 'obstacle', 'croissance', 'gelose', 'maille'], graines: [7, 8, 9, 10, 11], secondes: 600, bruit: 0 };
for (let a = 0; a < args.length; a++) {
  const v = args[a], x = args[++a];
  if (v === '--scenes') o.scenes = x.split(','); else if (v === '--graines') o.graines = x.split(',').map(Number);
  else if (v === '--secondes') o.secondes = +x; else if (v === '--bruit') o.bruit = +x; else throw new Error(`option inconnue ${v}`);
}

const CAP = ['maxGisements', 'maxNoeuds', 'maxSegments', 'maxFaces', 'maxCandidats', 'cellulesCandidats', 'maxPistes', 'cellulesPistes', 'maxPaires', 'maxNoyaux', 'maxTerminaux'];
const max = Object.fromEntries(CAP.map(c => [c, { v: 0, ou: '' }])), eteintes = { n: 0, c: 0, ou: '' };
const noter = (cap, v, ou) => { if (v > max[cap].v) max[cap] = { v, ou }; };

function passe(monde, ou) {
  const X = monde.travail.structures, orgs = ordre(monde);
  for (let a = 0; a < orgs.length; a++) {
    const org = orgs[a];
    preparer(monde, X, org);
    balayer(monde, X); masqueBrut(monde, X); fermer(monde, X); ancrer(monde, X); sections(monde, X); amincir(monde, X); elaguer(monde, X);
    tracer(monde, X); noter('maxNoeuds', X.nProto + X.debordeNoeuds, ou); noter('maxSegments', X.nS + X.debordeSegments, ou);
    assembler(monde, X); tarjan(X); ossature(X); faces(monde, X); corps(monde, X);
    noter('maxFaces', X.nF + X.debordeFaces, ou); noter('maxGisements', X.nSites + X.sitesIgnores, ou);
    reconnaitre(monde, X, org);
    const S = org.structEtat, Pi = org.structPistes;
    noter('maxCandidats', X.nCand2 + X.debordeCandidats, ou); noter('cellulesCandidats', X.cPos / monde.N, ou);
    // pistes et cellules hors pistes éteintes (noms réservés : au plus la moitié de la table et de la réserve, cédées aux
    // pistes vivantes quand la place manque), comptées à part
    let nv = 0, cv = 0, ne = 0, ce = 0;
    for (let k = 0; k < S[E_NPISTES]; k++) { const n = Pi[k * NF + P_N]; if (Pi[k * NF + P_ETEINTE]) { ne++; ce += n; } else { nv++; cv += n; } }
    noter('maxPistes', nv, ou); noter('cellulesPistes', cv, ou); noter('maxPaires', X.nPaires, ou);
    noter('maxNoyaux', X.nNoyaux, ou); noter('maxTerminaux', Math.max(0, S[E_TB + M.terminaux]) + X.debordeTerminaux, ou);
    if (ne > eteintes.n) eteintes.n = ne, eteintes.ou = ou; if (ce > eteintes.c) eteintes.c = ce;
  }
}
function jouer(s, tics, ou) {
  const { monde, org } = s, joueur = s.joueur || null;
  monde.etapes.find(e => e.nom === 'structures').fonction = m => passe(m, ou);
  for (let k = 0; k < tics; k++) { if (joueur) joueur.tic(); avancer(monde); monde.evenements.length = 0; if (org.n === 0) break; }
}

const a0 = performance.now();
for (const sc of o.scenes) {
  if (sc === 'jeu') for (const g of o.graines) jouer(sceneJeu({ graine: g, bruitLongueur: o.bruit }), o.secondes * 10, `partie de référence, graine ${g}`);
  else if (sc === 'obstacle') for (const g of [7, 8, 9]) jouer(sceneObstacle({ graine: g, bruitLongueur: o.bruit }), o.secondes * 10, `scène avec obstacle, graine ${g}`);
  else if (sc === 'croissance') jouer(sceneCroissance({}), 8000, 'scène de croissance');
  else if (sc === 'gelose') jouer(sceneGelose(56, 'gelose', {}, {}), 1300, 'disque de 10 000 cellules sur gélose');
  else if (sc === 'maille') for (const S of [8, 6, 5]) { const d = mondeMaille({ S }); for (let p = 0; p < 100; p++) { d.monde.tic += 10; d.basculer(40); passe(d.monde, `graphe maillé, pas ${S}`); d.monde.evenements.length = 0; } }
  else throw new Error(`scène inconnue ${sc}`);
}
console.log(`usage des plafonds des structures (${o.scenes.join(', ')} ; bruitLongueur ${o.bruit}), ${((performance.now() - a0) / 1000).toFixed(0)} s`);
for (const c of CAP) {
  const val = PARAMETRES[c][0], u = max[c];
  console.log(`  ${c.padEnd(18)} ${String(val).padStart(6)} ${PARAMETRES[c][1].padEnd(10)} plus grand usage ${(c === 'cellulesCandidats' ? u.v.toFixed(2) : String(u.v)).padStart(7)} (${(100 * u.v / val).toFixed(1)} %) — ${u.ou}`);
}
console.log(`  (pistes éteintes, noms réservés, au plus : ${eteintes.n} pistes — ${eteintes.ou} ; ${eteintes.c} cellules)`);
