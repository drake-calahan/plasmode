// PLASMODE v2 — structures du réseau : détecteurs de carrefours.
//   Plexus : carrefour (jonction d'au moins plexusBranches segments épais) ou amas (au moins plexusAmas jonctions reliées
//   par des segments d'au plus plexusLien cellules, dans un rayon de plexusRayon).
//   Fourche : jonction de degré 3 hors gisement, trois branches d'au moins fourcheLong cellules, dont les
//   angles deux à deux sont tous proches de 120° — testés par leur cosinus, jamais par une fonction trigonométrique.

import { NA, T_PLEXUS, T_FOURCHE, attribut } from './types.js';
import { JONCTION } from './extraction.js';
import { deposer, empreinteSegment, empreinteNoeud } from './candidats.js';

const EPS = 1e-9;
const X_JONC = attribut(T_PLEXUS, 'jonctions'), X_BR = attribut(T_PLEXUS, 'branches'), X_X = attribut(T_PLEXUS, 'x'), X_Y = attribut(T_PLEXUS, 'y');
const S_X = attribut(T_FOURCHE, 'x'), S_Y = attribut(T_FOURCHE, 'y'), S_CMIN = attribut(T_FOURCHE, 'cosMin'), S_CMAX = attribut(T_FOURCHE, 'cosMax');
const CARREFOUR = 0, AMAS = 1;

// racine par demi-compression des chemins (chaque nœud pointe vers son grand-parent) ; les lectures et l'écriture sont
// faites dès le premier tour, racine comprise (uf[r] = r ne change rien) : la première union d'une partie ne désoptimise
// pas le détecteur, la chauffe n'en faisant aucune
function racine(uf, x) { let r = x; for (;;) { const p = uf[r], q = uf[p]; uf[r] = q; if (p === r) return r; r = q; } }

export function plexus(monde, X) {
  const P = X.P, nn = X.nN, ns = X.nS, { adjDeb, adjSeg, nType, sA, sB, sD, sLen, ufN, amasN, nX, nY } = X;
  for (let v = 0; v < nn; v++) { ufN[v] = v; amasN[v] = 0; }
  // amas : union des jonctions reliées par un segment court. Toutes les comparaisons sont faites pour chaque segment, et
  // l'union écrite sans branche (ufN[rb] = rb ne change rien : rb est une racine) : le premier amas d'une partie ne
  // désoptimise pas le détecteur (la chauffe n'a qu'un carrefour) ; la compression des chemins ne change aucune racine.
  for (let s = 0; s < ns; s++) {
    const a = sA[s], b = sB[s], lie = (a !== b) & (sLen[s] <= P.plexusLien) & (nType[a] === JONCTION) & (nType[b] === JONCTION);
    const ra = racine(ufN, a), rb = racine(ufN, b); ufN[rb] = (lie & (ra !== rb)) !== 0 ? ra : rb;
  }
  for (let v = 0; v < nn; v++) if (nType[v] === JONCTION) amasN[racine(ufN, v)]++;
  for (let v = 0; v < nn; v++) {
    if (nType[v] !== JONCTION) continue; const r = racine(ufN, v);
    if (r === v && amasN[v] >= P.plexusAmasBas) {                        // amas
      const deb = X.cPos; let sx = 0, sy = 0, branches = 0, r2 = 0;
      for (let u = 0; u < nn; u++) if (nType[u] === JONCTION && racine(ufN, u) === v) { empreinteNoeud(X, u); sx += nX[u]; sy += nY[u]; }
      sx /= amasN[v]; sy /= amasN[v];
      for (let u = 0; u < nn; u++) if (nType[u] === JONCTION && racine(ufN, u) === v) { const dx = nX[u] - sx, dy = nY[u] - sy; if (dx * dx + dy * dy > r2) r2 = dx * dx + dy * dy; }
      // amas étiré le long d'une veine : abandonné (écrit sans appel, pour qu'un premier amas étiré ne désoptimise pas)
      const etire = r2 > P.plexusRayon * P.plexusRayon; X.cPos = etire ? deb : X.cPos; X.cPleine = etire ? false : X.cPleine; amasN[v] = etire ? 0 : amasN[v];
      if (etire) continue;
      for (let s = 0; s < ns; s++) {
        const a = sA[s], b = sB[s]; if (a === b) continue;
        const ia = nType[a] === JONCTION && racine(ufN, a) === v, ib = nType[b] === JONCTION && racine(ufN, b) === v;
        if (ia && ib) empreinteSegment(X, s); else if (ia || ib) branches++;
      }
      const c = deposer(X, T_PLEXUS, amasN[v] >= P.plexusAmas, deb, -1, AMAS); if (c < 0) continue;
      const B = c * NA, A = X.cA; A[B + X_JONC] = amasN[v]; A[B + X_BR] = branches; A[B + X_X] = sx; A[B + X_Y] = sy;
      continue;
    }
    if (amasN[r] >= P.plexusAmasBas) continue;                          // déjà compté dans un amas
    let ep = 0, epBas = 0;
    for (let k = adjDeb[v]; k < adjDeb[v + 1]; k++) { const s = adjSeg[k]; if (sA[s] === sB[s]) continue; if (sD[s] >= X.epais) ep++; if (sD[s] >= X.epaisBas) epBas++; }
    if (epBas >= P.plexusBranches) {
      const deb = X.cPos; empreinteNoeud(X, v);
      const c = deposer(X, T_PLEXUS, ep >= P.plexusBranches, deb, -1, CARREFOUR); if (c < 0) continue;
      const B = c * NA, A = X.cA; A[B + X_JONC] = 1; A[B + X_BR] = epBas; A[B + X_X] = nX[v]; A[B + X_Y] = nY[v];
    }
  }
}

export function fourches(monde, X) {
  const P = X.P, { adjDeb, adjSeg, nType, nDeg, nX, nY, sA, sB, sLen, segCells, scDeb, scFin, L } = X, ux = X.ux, uy = X.uy;
  for (let v = 0; v < X.nN; v++) {
    if (nType[v] !== JONCTION || nDeg[v] !== 3) continue; let ok = true, nb = 0;
    for (let k = adjDeb[v]; k < adjDeb[v + 1] && ok; k++) {
      const s = adjSeg[k]; if (sA[s] === sB[s] || sLen[s] < P.fourcheLong) { ok = false; break; }
      const nc = scFin[s] - scDeb[s]; let x, y;                      // direction : vers la cellule à 5 pas du nœud le long de la branche (ou l'autre bout)
      if (nc > 0) { const pas = Math.min(4, nc - 1), c = sA[s] === v ? scDeb[s] + pas : scFin[s] - 1 - pas, i = segCells[c]; x = i % L; y = (i / L) | 0; }
      else { const w = sA[s] === v ? sB[s] : sA[s]; x = nX[w]; y = nY[w]; }
      const dx = x - nX[v], dy = y - nY[v], l = Math.sqrt(dx * dx + dy * dy); if (l < EPS) { ok = false; break; }
      ux[nb] = dx / l; uy[nb] = dy / l; nb++;
    }
    if (!ok || nb !== 3) continue;
    const c01 = ux[0] * ux[1] + uy[0] * uy[1], c12 = ux[1] * ux[2] + uy[1] * uy[2], c02 = ux[0] * ux[2] + uy[0] * uy[2];
    const lo = Math.min(c01, c12, c02), hi = Math.max(c01, c12, c02);
    if (lo < P.fourcheCosMinBas || hi > P.fourcheCosMaxBas) continue;
    const deb = X.cPos; empreinteNoeud(X, v);
    const c = deposer(X, T_FOURCHE, lo >= P.fourcheCosMin && hi <= P.fourcheCosMax, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA; A[B + S_X] = nX[v]; A[B + S_Y] = nY[v]; A[B + S_CMIN] = lo; A[B + S_CMAX] = hi;
  }
}
