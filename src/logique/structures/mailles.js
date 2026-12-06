// PLASMODE v2 — structures du réseau : détecteur de boucle (classe anneau).
// Une boucle est une face du graphe (région close par le squelette) d'aire au moins boucleAire (boucleAireBas au
// maintien) ; son empreinte est faite des segments de son bord. Anneau : la face enferme au moins anneauMurs cellules de
// mur (un obstacle), ou une cellule nourrie d'un gisement, ou au moins anneauVide cellules dont la moitié sont vides, ou
// dont la moitié sont le corps d'un autre organisme (un rival, compté à part du vide).

import { NA, T_BOUCLE, attribut } from './types.js';
import { deposer, abandonner, empreinteSegment } from './candidats.js';

const A_AIRE = attribut(T_BOUCLE, 'aire'), A_PER = attribut(T_BOUCLE, 'perimetre'), A_ENF = attribut(T_BOUCLE, 'enferme'), A_MURS = attribut(T_BOUCLE, 'murs'),
  A_NOUR = attribut(T_BOUCLE, 'nourriture'), A_TISSU = attribut(T_BOUCLE, 'tissu'), A_VIDE = attribut(T_BOUCLE, 'vide'), A_X = attribut(T_BOUCLE, 'x'),
  A_Y = attribut(T_BOUCLE, 'y'), A_SEGS = attribut(T_BOUCLE, 'segments'), A_RIVAL = attribut(T_BOUCLE, 'rival');
// enferme : 0 tissu, 1 obstacle, 2 gisement, 3 vide, 4 rival (types.js : ENFERME)

export function boucles(monde, X) {
  const P = X.P, { fDeb, fSegs, fAire, fMur, fFood, fCorps, fRival, fVide, sLen } = X;
  for (let f = 1; f <= X.nF; f++) {
    const a = fDeb[f], b = fDeb[f + 1]; if (b === a || fAire[f] < P.boucleAireBas) continue;
    const deb = X.cPos; let per = 0;
    for (let k = a; k < b; k++) { per += sLen[fSegs[k]]; empreinteSegment(X, fSegs[k]); }
    if (X.cPos === deb) { abandonner(X, deb); continue; }
    let enferme = 0;
    if (fMur[f] >= P.anneauMurs) enferme = 1; else if (fFood[f] > 0) enferme = 2; else if (fAire[f] >= P.anneauVide && 2 * fVide[f] >= fAire[f]) enferme = 3;
    else if (fAire[f] >= P.anneauVide && 2 * fRival[f] >= fAire[f]) enferme = 4;
    const c = deposer(X, T_BOUCLE, fAire[f] >= P.boucleAire, deb, -1, enferme > 0 ? 1 : 0); if (c < 0) continue;
    const B = c * NA, A = X.cA;
    A[B + A_AIRE] = fAire[f]; A[B + A_PER] = per; A[B + A_ENF] = enferme; A[B + A_MURS] = fMur[f]; A[B + A_NOUR] = fFood[f];
    A[B + A_TISSU] = fCorps[f]; A[B + A_VIDE] = fVide[f]; A[B + A_X] = X.fSx[f]; A[B + A_Y] = X.fSy[f]; A[B + A_SEGS] = b - a; A[B + A_RIVAL] = fRival[f];
  }
}
