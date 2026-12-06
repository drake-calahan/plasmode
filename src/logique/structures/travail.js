// PLASMODE v2 — structures du réseau : les tableaux de travail, créés une fois à l'installation et partagés par tous
// les organismes. Rien n'y passe d'une passe à la suivante : chaque passe d'un organisme les remplit avant de les lire
// (les tampons « st » ne servent qu'à éviter des remises à zéro : un tampon neuf ne peut égaler aucun tampon ancien).
// Seuls les caches déduits des murs et des gisements (index des gisements, distances entre gisements) survivent d'une
// passe à l'autre ; ils sont refaits quand les murs (leur empreinte) ou les gisements changent, et après
// une restauration.

import { creerDistances } from '../distances.js';
import { VX, VY } from '../monde.js';
import { NA, NT } from './types.js';

export function creerTravail(monde, P) {
  const { L, H, N } = monde, I = n => new Int32Array(n), F = n => new Float64Array(n), U = n => new Uint8Array(n);
  const CN = P.maxNoeuds, CS = P.maxSegments, CF = P.maxFaces, G = P.maxGisements, T = P.maxTerminaux, CC = P.maxCandidats, TP = P.maxPistes;
  const X = {
    P, L, H, N, CN, CS, CF, G, T, CC, TP,
    // voisinage : 8 directions dans l'ordre des bits des tables (N, NE, E, SE, S, SO, O, NO), 4 directions (N, S, O, E),
    // et l'ordre des entités (N, S, O, E, NO, NE, SO, SE)
    o8: Int32Array.of(-L, -L + 1, 1, L + 1, L, L - 1, -1, -L - 1),
    o4: Int32Array.of(-L, L, -1, 1),
    oA: Int32Array.of(1, L, L + 1, L - 1),        // voisine au bout de l'arête 4·i + k (E, S, SE, SO)
    oEnt: Int32Array.of(-L, L, -1, 1, -L - 1, -L + 1, L - 1, L + 1),
    // arêtes des 8 voisines (ordre du monde : E, O, S, N, SE, NO, SO, NE) : arête = 4·i + aDecal[d] ; voisine = i + vDecal[d]
    vDecal: Int32Array.from(monde.voisin), aDecal: Int32Array.from(monde.voisin, (v, d) => (d & 1 ? 4 * v : 0) + (d >> 1)),
    // les deux 4-voisines que longe la diagonale d (d ≥ 4) : i + dOx[d] et i + dOy[d]
    dOx: Int32Array.from(VX), dOy: Int32Array.from(VY, v => v * L),
    // organisme en cours
    id: 0, passe: 0, tic: 0, Thi: 0, Tlo: 0, epais: 0, epaisBas: 0, nCellules: 0, biomasse: 0, coeur: -1, premiereTic: -1,
    // débordements de la passe en cours (recopiés dans l'état de l'organisme à la fin de sa passe) ; debordeType[t] = 1 :
    // une capacité a débordé pour le type t, le suivi n'annonce rien de neuf pour lui à cette passe
    debordeNoeuds: 0, debordeSegments: 0, debordeFaces: 0, debordeCandidats: 0, debordeCellulesCand: 0, debordeNoyaux: 0,
    debordePistes: 0, debordeCellulesPistes: 0, debordePaires: 0, debordeTerminaux: 0, debordeType: new Uint8Array(NT), sitesDebordeOrg: 0, npAvant: 0,
    cellules: I(N),                     // cellules de l'organisme, par indice croissant
    // tampons (compteurs monotones : jamais remis à zéro, même après une restauration)
    stTampon: 0, stVis: 0, stSeg: 0, stCarte: 0, stPasse: 0,
    // --- extraction (espace des cellules) ---
    s: F(N), cand: I(N), nCand: 0,
    m: U(N), dil: U(N), Lraw: I(N), nRaw: 0, Ldil: I(N), Lmask: I(N), nMask: 0, Lajout: I(N), nAjouts: 0, nPeles: 0,
    par: I(N), X5: F(5 * N), act: I(N), act2: I(N), C: I(N), sup: I(N), tampon: I(N),
    deg: U(N), ent0: I(N), ent1: I(N), noeud: I(N).fill(-1), vis: I(N), K: I(N), nK: 0, pile: I(Math.max(N, 64)), ent: I(8), chemin: I(64),
    segCells: I(N), nSegCells: 0, zone: U(N),
    coeurMasque: false, coeurSq: -1, coeurSite: -1, noeudCoeur: -1, fluxTotal: 0, nSitesGraphe: 0,
    // --- gisements (sites) : index déduit de monde.gisement, refait quand le nombre de gisements ou les murs changent ---
    sitesVersion: -1, nSites: 0, sitesIgnores: 0, siteDeb: I(G + 1), siteCells: I(N), gX: F(G), gY: F(G), gRayon: F(G), gTaille: I(G),
    coupe: U(N), gVivant: U(G), gTouche: U(G), gNoeud: I(G).fill(-1), gMarque: I(G), gListe: I(G), gLien: I(G), lienDe: I(G), stLien: 0,
    // distances entre gisements (arbre couvrant minimal) : −1 = pas encore calculée ; refaites avec les murs et les gisements
    dGeo: new Float32Array(G * G).fill(-1), dLibre: new Int8Array(G * G).fill(-1), dGeoMurs: 0, dGeoValide: false, mursEmpreinte: 0, distances: creerDistances(L, H), sourceGeo: I(1),
    // --- graphe : proto-nœuds, nœuds, segments ---
    pnCell: I(CN), pnSite: I(CN), uf: I(CN), pnId: I(CN), nProto: 0,
    nN: 0, nX: F(CN), nY: F(CN), nType: U(CN), nSite: I(CN), nDeg: I(CN), nCell: I(CN), nVol: F(CN), nNb: I(CN),
    nS: 0, nsSite0: 0, nsSite1: 0, sLienD: F(CS), sLienQ: F(CS), sA: I(CS), sB: I(CS), sLen: F(CS), sD: F(CS), sDs: F(CS), sQ: F(CS), sLarg: F(CS), sVol: F(CS), scDeb: I(CS), scFin: I(CS),
    adjDeb: I(CN + 1), adjSeg: I(2 * CS), adjAutre: I(2 * CS),
    // --- analyse ---
    comp: I(CN), disc: I(CN), low: I(CN), parSeg: I(CN), it: I(CN), pileT: I(CN), cnt: I(CN), sepN: I(CN), sepT: I(CN),
    pont: U(CS), pontBas: I(CS), compT: I(CN), compLen: F(CN), compVol: F(CN), compN: I(CN), compS: I(CN), nComp: 0, principale: -1,
    deg2: I(CN), horsOss: U(CN), segHors: U(CS), bout2: U(CN), file: I(CN),
    lienDe: I(CS), nL: 0, lA: I(CS), lB: I(CS), lLen: F(CS), lRes: F(CS), lQ: F(CS), lVol: F(CS), lPont: U(CS), lIsole: I(CS), lDeb: I(CS + 1), lSegs: I(CS),
    // faces : étiquettes par cellule (0 non vue, −1 extérieur, 1..CF faces)
    face: I(N), nF: 0, fAire: I(CF + 2), fMur: I(CF + 2), fFood: I(CF + 2), fCorps: I(CF + 2), fRival: I(CF + 2), fVide: I(CF + 2), fSx: F(CF + 2), fSy: F(CF + 2),
    fDeb: I(CF + 2), fSegs: I(2 * CS), fPos: I(CF + 2), sF1: I(CS), sF2: I(CS),
    // composantes du corps (liaisons par les arêtes vivantes, D > 0)
    cLab: I(N), nCompCorps: 0, corpsPrincipal: -1, cTaille: I(N), cSx: F(N), cSy: F(N),
    // --- détecteurs ---
    suivA: I(CS), suivB: I(CS), segVu: I(CS), ufN: I(CN), amasN: I(CN), ux: F(3), uy: F(3),
    fragDeb: I(N), fragPos: I(N), fragNourri: U(N),
    qual: I(N), imx: F(N), smx: F(N),                       // empreinte : tampon des cellules qualifiées, empreinte et conductance maximales
    erod: U(N), noyau: I(N), region: I(N), nMasse: F(N),    // isthme : couche d'érosion (1, 2 ; 0 : noyau), noyau, part, masse de chaque noyau
    noyauMasse: F(P.maxNoyaux + 1), regionMasse: F(P.maxNoyaux + 1), noyauComp: I(P.maxNoyaux + 1), noyauCellule: I(P.maxNoyaux + 1),
    pairesNoyaux: I(2 * 4 * P.maxNoyaux), regVu: U(P.maxNoyaux + 1), regPile: I(P.maxNoyaux + 1),
    // --- tableau de bord ---
    oIdx: I(CN), oNoeud: I(CN), oDeb: I(CN + 1), oLien: I(2 * CS), oAutre: I(2 * CS), oPos: I(CN),
    hk: F(2 * CS + 16), hv: I(2 * CS + 16), dist: F(CN), dlen: F(CN), regle: U(CN), cible: I(CN),
    dRes: F(T * T), dLen: F(T * T), dArbre: F(T * T), term: I(T), termSite: I(T), dCoeurRes: F(T), primD: F(T), primP: I(T), primVu: U(T),
    // --- candidats d'une passe ---
    nCand2: 0, nPaires: 0, nNoyaux: 0, cType: I(CC), cFort: U(CC), cDeb: I(CC), cN: I(CC), cCle: I(CC), cClasse: I(CC), cPris: U(CC), cA: F(CC * NA),
    cPool: I(Math.max(16, Math.ceil(P.cellulesCandidats * N))), cPos: 0, cPleine: false,
    // --- suivi ---
    carteSt: I(N), carteVal: I(N), votes: I(TP + 1), votants: I(TP + 1), paires: I(3 * P.maxPaires), poolNeuf: I(P.cellulesPistes), listeType: I(TP),
  };
  return X;
}
