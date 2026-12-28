// PLASMODE v2 — structures du réseau : détecteurs de coupe et d'étoile, sur l'ossature.
//   Pont : liaison de l'ossature dont la coupe isole au moins un gisement du reste de sa composante.
//   Charnière : nœud de l'ossature (extrémité de liaison) dont le retrait sépare les gisements de sa
//   composante en au moins deux groupes non vides. Définition retenue (docs/v2/structures.md) : seuls les nœuds de
//   l'ossature qui terminent une liaison (gisements, carrefours, cœur) sont candidats ; un nœud de passage de degré 2 ne
//   l'est pas, même si son retrait coupe aussi, car il est déjà dans un pont. Le gisement du nœud retiré, s'il en porte
//   un, ne compte pas : on compte les groupes que forment les autres gisements de la composante.
//   Étoile : nœud de l'ossature relié directement (une liaison, sans carrefour) à au moins 3 gisements feuilles.

import { NA, T_PONT, T_CHARNIERE, T_ETOILE, attribut } from './types.js';
import { deposer, empreinteSegment, empreinteNoeud } from './candidats.js';

const EPS = 1e-9;
const P_ISOLE = attribut(T_PONT, 'isole'), P_LONG = attribut(T_PONT, 'longueur'), P_COND = attribut(T_PONT, 'conductance'), P_FLUX = attribut(T_PONT, 'flux'),
  P_DE = attribut(T_PONT, 'de'), P_VERS = attribut(T_PONT, 'vers'), P_PRINC = attribut(T_PONT, 'principal');
const A_GROUPES = attribut(T_CHARNIERE, 'groupes'), A_GIS = attribut(T_CHARNIERE, 'gisement'), A_DEG = attribut(T_CHARNIERE, 'degre'), A_X = attribut(T_CHARNIERE, 'x'),
  A_Y = attribut(T_CHARNIERE, 'y'), A_PRINC = attribut(T_CHARNIERE, 'principal');
const E_BR = attribut(T_ETOILE, 'branches'), E_GIS = attribut(T_ETOILE, 'gisement'), E_X = attribut(T_ETOILE, 'x'), E_Y = attribut(T_ETOILE, 'y');

export function ponts(monde, X) {
  const { lPont, lIsole, lDeb, lSegs, lLen, lRes, lQ, lA, lB, comp } = X;
  for (let k = 0; k < X.nL; k++) {
    if (!lPont[k] || lIsole[k] < 1) continue; const deb = X.cPos;
    for (let j = lDeb[k]; j < lDeb[k + 1]; j++) empreinteSegment(X, lSegs[j]);
    if (X.cPos === deb) { empreinteNoeud(X, lA[k]); empreinteNoeud(X, lB[k]); }
    const c = deposer(X, T_PONT, true, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA;
    A[B + P_ISOLE] = lIsole[k]; A[B + P_LONG] = lLen[k]; A[B + P_COND] = lLen[k] / (lRes[k] > EPS ? lRes[k] : EPS); A[B + P_FLUX] = lQ[k];
    A[B + P_DE] = X.nCell[lA[k]]; A[B + P_VERS] = X.nCell[lB[k]]; A[B + P_PRINC] = comp[lA[k]] === X.principale ? 1 : 0;
  }
}

/** Nombre de groupes de gisements que sépare le retrait du nœud v (0 si v n'est pas une extrémité de liaison). */
export function groupesSepares(X, v) {
  if (!X.bout2[v]) return 0;
  const T = X.compT[X.comp[v]], reste = T - X.sepT[v] - (X.nSite[v] >= 0 ? 1 : 0);
  return X.sepN[v] + (reste > 0 ? 1 : 0);
}
export function charnieres(monde, X) {
  const { nSite, nDeg, comp } = X;
  for (let v = 0; v < X.nN; v++) {
    const groupes = groupesSepares(X, v); if (groupes < 2) continue;
    const deb = X.cPos; empreinteNoeud(X, v);
    const c = deposer(X, T_CHARNIERE, true, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA;
    A[B + A_GROUPES] = groupes; A[B + A_GIS] = nSite[v] >= 0 ? X.gNumero[nSite[v]] : 0; A[B + A_DEG] = nDeg[v]; A[B + A_X] = X.nX[v]; A[B + A_Y] = X.nY[v];
    A[B + A_PRINC] = comp[v] === X.principale ? 1 : 0;
  }
}

export function etoiles(monde, X) {
  const P = X.P, { lA, lB, lDeb, lSegs, nSite, deg2, bout2 } = X, nN = X.nN, nb = X.amasN;        // amasN sert de compteur
  for (let v = 0; v < nN; v++) nb[v] = 0;
  for (let k = 0; k < X.nL; k++) {
    const a = lA[k], b = lB[k]; if (a === b) continue;
    const fa = nSite[a] >= 0 && deg2[a] === 1, fb = nSite[b] >= 0 && deg2[b] === 1;
    if (fb && !fa) nb[a]++; else if (fa && !fb) nb[b]++;
  }
  for (let v = 0; v < nN; v++) {
    if (!bout2[v] || nb[v] < P.etoileBranches) continue; const deb = X.cPos; empreinteNoeud(X, v);
    for (let k = 0; k < X.nL; k++) {
      const a = lA[k], b = lB[k]; if (a === b) continue;
      const fa = nSite[a] >= 0 && deg2[a] === 1, fb = nSite[b] >= 0 && deg2[b] === 1;
      if ((a === v && fb) || (b === v && fa)) for (let j = lDeb[k]; j < lDeb[k + 1]; j++) empreinteSegment(X, lSegs[j]);
    }
    const c = deposer(X, T_ETOILE, true, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA; A[B + E_BR] = nb[v]; A[B + E_GIS] = nSite[v] >= 0 ? X.gNumero[nSite[v]] : 0; A[B + E_X] = X.nX[v]; A[B + E_Y] = X.nY[v];
  }
}
