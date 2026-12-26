// PLASMODE v2 — structures du réseau : détecteurs de lignes.
//   Tronc (classe artère) : chaîne de segments qui se prolongent, longue, qui porte une part du débit puisé.
//   Empreinte : chaîne de cellules dont l'empreinte de veine est forte mais la conductance sous le seuil d'entrée du
//   masque, hors des veines de la passe (ni dans le masque brut, que l'hystérésis garde, ni dans le squelette) — une
//   veine qui a servi, qui maigrit lentement et ne porte plus.
//   Veine en déclin (J2) : segment du squelette d'au moins 8 cellules qui ne porte presque plus rien, d'empreinte faible.

import { NA, T_TRONC, T_EMPREINTE, T_DECLIN, attribut } from './types.js';
import { pousser, deposer, abandonner, empreinteSegment } from './candidats.js';
import { BOUT } from './extraction.js';

const EPS = 1e-9;
const A_LONG = attribut(T_TRONC, 'longueur'), A_FLUX = attribut(T_TRONC, 'flux'), A_PART = attribut(T_TRONC, 'part'), A_COND = attribut(T_TRONC, 'conductance'),
  A_CMOY = attribut(T_TRONC, 'conductanceMoy'), A_LARG = attribut(T_TRONC, 'largeur'), A_SEGS = attribut(T_TRONC, 'segments'), A_DE = attribut(T_TRONC, 'de'), A_VERS = attribut(T_TRONC, 'vers');

// chaîne qui part du segment s0 en entrant par le nœud v0
// chaine ne manie que des entiers (décision 91 b du cahier du jalon 2, J2-43 b, remède des décisions 60 et 66) : appelée
// pour chaque chaîne d'une passe, elle peut rester dans l'interpréteur, et chaque décimal qu'elle calculait y était mis
// en boîte (avant : 1,7 Mo sur 264 passes de la partie de référence quand aucun compilateur ne la compile). Ses sommes
// (longueur, débit, conductance, résistance, largeur, part) vont dans ACC_CHAINE, un tampon du module alloué une fois (la
// simulation n'a qu'un fil), tenues par accumulerSegment, jugées par jugerChaine et écrites par ecrireTronc ; les
// opérations et leur ordre sont ceux d'avant (valeurs identiques au bit près).
const ACC_CHAINE = new Float64Array(6);
function chaine(X, s0, v0, st) {
  const { sA, sB, suivA, suivB, segVu, sLen, sQ, sD, sDs, sLarg } = X, acc = ACC_CHAINE, deb = X.cPos;
  let cur = s0, entree = v0, nseg = 0, vFin = v0;
  remettreChaine(acc);
  for (;;) {
    segVu[cur] = st; accumulerSegment(sLen, sQ, sD, sDs, sLarg, cur, acc); nseg++;
    empreinteSegment(X, cur);
    const w = sA[cur] === entree ? sB[cur] : sA[cur], nx = w === sA[cur] ? suivA[cur] : suivB[cur]; vFin = w;
    if (nx < 0 || segVu[nx] === st) break;
    entree = w; cur = nx;
  }
  const juge = jugerChaine(X.P, X.flux, acc);
  if (juge > 0 && X.cPos > deb) {
    const c = deposer(X, T_TRONC, juge === 2, deb, -1, 0); if (c < 0) return;
    ecrireTronc(X.cA, X.nCell, c, acc, nseg, v0, vFin);
  } else abandonner(X, deb);
}
// (les primitives de chaine : de petites fonctions appelées pour chaque segment ou chaque chaîne, compilées tôt ; elles ne
// lisent pas l'objet de travail, qui change de forme d'un monde à l'autre et désoptimiserait qui le lit)
function remettreChaine(acc) { acc[0] = 0; acc[1] = 0; acc[2] = 0; acc[3] = 0; acc[4] = 0; acc[5] = 0; }
function accumulerSegment(sLen, sQ, sD, sDs, sLarg, cur, acc) {
  const l = sLen[cur], ds = sDs[cur];
  acc[0] += l; acc[1] += l * sQ[cur]; acc[2] += l * sD[cur]; acc[3] += l / (ds > EPS ? ds : EPS); acc[4] += l * sLarg[cur];
}
// 0 : pas un tronc ; 1 : tronc faible ; 2 : tronc fort (la part du débit rangée dans acc[5])
function jugerChaine(P, fluxPuise, acc) {
  const len = acc[0], flux = fluxPuise[0];
  if (flux > EPS) acc[5] = (acc[1] / len) / flux; else acc[5] = 0;
  const part = acc[5];
  if (!(len >= P.troncLongBas && part >= P.troncPartMin)) return 0;
  return len >= P.troncLong && part >= P.troncPart ? 2 : 1;
}
function ecrireTronc(A, nCell, c, acc, nseg, v0, vFin) {
  const b = c * NA, len = acc[0];
  A[b + A_LONG] = len; A[b + A_FLUX] = acc[1] / len; A[b + A_PART] = acc[5]; A[b + A_COND] = len / acc[3]; A[b + A_CMOY] = acc[2] / len;
  A[b + A_LARG] = acc[4] / len; A[b + A_SEGS] = nseg; A[b + A_DE] = nCell[v0]; A[b + A_VERS] = nCell[vFin];
}
export function troncs(monde, X) {
  const P = X.P, nn = X.nN, ns = X.nS, { adjDeb, adjSeg, nSite, nDeg, sA, sB, sD, suivA, suivB, segVu } = X;
  for (let s = 0; s < ns; s++) { suivA[s] = -1; suivB[s] = -1; }
  for (let v = 0; v < nn; v++) {
    if (nSite[v] >= 0 || nDeg[v] < 2) continue; let b1 = -1, b2 = -1, D1 = -1, D2 = -1, D3 = -1;
    for (let k = adjDeb[v]; k < adjDeb[v + 1]; k++) {
      const s = adjSeg[k]; if (sA[s] === sB[s]) continue; const d = sD[s];
      if (d > D1) { D3 = D2; D2 = D1; b2 = b1; D1 = d; b1 = s; } else if (d > D2) { D3 = D2; D2 = d; b2 = s; } else if (d > D3) D3 = d;
    }
    if (b2 < 0) continue; if (nDeg[v] > 2 && (D2 < P.troncProlonge * D1 || D3 > P.troncRival * D2)) continue;
    if (sA[b1] === v) suivA[b1] = b2; else suivB[b1] = b2; if (sA[b2] === v) suivA[b2] = b1; else suivB[b2] = b1;
  }
  // chaînes ouvertes (premier tour : depuis un segment sans suivant d'un côté, entrée par ce côté), puis fermées (second
  // tour : entrée par sA) ; un seul appel de chaine et des conditions lues sans court-circuit : la première chaîne fermée
  // d'une partie ne désoptimise pas troncs (vers le tic 6 700 de la partie de référence, passe des structures comprise)
  const st = ++X.stSeg;
  for (let tour = 0; tour < 2; tour++) for (let s = 0; s < ns; s++) {
    const a = sA[s], b = sB[s], libre = (segVu[s] !== st) & (a !== b), debutA = suivA[s] < 0, debutB = suivB[s] < 0;
    if (!(libre & (tour === 1 ? 1 : debutA | debutB))) continue;
    chaine(X, s, (tour === 0) & !debutA ? b : a, st);
  }
}

const E_LONG = attribut(T_EMPREINTE, 'longueur'), E_EMP = attribut(T_EMPREINTE, 'empreinte'), E_COND = attribut(T_EMPREINTE, 'conductance'),
  E_X = attribut(T_EMPREINTE, 'x'), E_Y = attribut(T_EMPREINTE, 'y');

// Empreinte : une cellule de l'organisme est qualifiée si la plus forte empreinte de ses arêtes vaut au moins
// empreinteSeuil et si sa plus forte conductance est sous le seuil d'entrée du masque ; une chaîne est une composante
// 8-connexe de cellules qualifiées (sans passer en diagonale au coin d'un mur), d'au moins empreinteLong cellules
// (empreinteLongBas au maintien).
// La boucle des cellules et la recherche des chaînes (chemin rare) sont deux fonctions à part : le moteur JavaScript
// compile une boucle chaude en cours d'exécution (OSR) et garde ce code ; un chemin qui n'avait jamais servi y est
// compilé en sortie vers l'interpréteur, et cette sortie se répète à chaque passe qui l'emprunte.
export function empreintes(monde, X) {
  const st = ++X.stTampon, nq = qualifierEmpreinte(monde, X, st);
  if (nq >= X.P.empreinteLongBas) chainesEmpreinte(monde, X, st);
}
// cellules qualifiées : empreinte de veine ≥ empreinteSeuil, conductance sous le seuil d'entrée du masque, et hors des
// veines de la passe — ni dans le masque brut (une veine que l'hystérésis garde porte encore), ni dans le squelette
// (une cellule ajoutée par la fermeture entre deux brins du cordon) : une empreinte ne partage jamais une cellule avec
// un tronc, un pont ou une boucle observés
// La boucle des cellules ne manie que des entiers (décision 60 du cahier du jalon 2) : appelée une fois par passe, elle
// peut n'avoir que son code compilé en cours d'exécution (OSR), et chaque appel fait alors son début dans l'interpréteur ;
// les décimaux des arêtes sont lus par qualifierCellule, appelée pour chaque cellule (avant : 288 octets par passe, ceux
// de la première cellule, mis en boîte).
function qualifierEmpreinte(monde, X, st) {
  const { cellules, qual, m } = X, n = X.nCellules, mv = monde.masqueVeine;
  let nq = 0;
  for (let a = 0; a < n; a++) {
    const i = cellules[a]; if (mv[i] !== 0 || m[i] !== 0) continue;
    if (qualifierCellule(monde, X, i) !== 0) { qual[i] = st; nq++; }
  }
  return nq;
}
// 1 si la cellule i est qualifiée (sa plus forte empreinte et sa plus forte conductance rangées dans imx et smx), 0 sinon
function qualifierCellule(monde, X, i) {
  const aDecal = X.aDecal, D = monde.D, emp = monde.empreinte;
  let im = 0, sm = 0;
  for (let d = 0; d < 8; d++) { const e = 4 * i + aDecal[d], v = emp[e], dv = D[e]; if (v > im) im = v; if (dv > sm) sm = dv; }
  if (im >= X.P.empreinteSeuil && sm < X.Thi) { X.imx[i] = im; X.smx[i] = sm; return 1; }
  return 0;
}
// composantes 8-connexes des cellules qualifiées (tampon st)
function chainesEmpreinte(monde, X, st) {
  const P = X.P, { cellules, qual, imx, smx, pile, vDecal, dOx, dOy } = X, n = X.nCellules, mur = monde.mur, L = X.L;
  const vis = X.vis, sv = ++X.stVis;
  for (let a = 0; a < n; a++) {
    const i0 = cellules[a]; if (qual[i0] !== st || vis[i0] === sv) continue;
    const deb = X.cPos; let sp = 0, nb = 0, se = 0, sc = 0, sx = 0, sy = 0; vis[i0] = sv; pile[sp++] = i0;
    while (sp) {
      const i = pile[--sp]; pousser(X, i); nb++; se += imx[i]; sc += smx[i]; sx += i % L; sy += (i / L) | 0;
      for (let d = 0; d < 8; d++) {
        const j = i + vDecal[d]; if (qual[j] !== st || vis[j] === sv) continue;
        if ((d >= 4) & ((mur[i + dOx[d]] | mur[i + dOy[d]]) !== 0)) continue;          // pas de diagonale au coin d'un mur
        vis[j] = sv; pile[sp++] = j;
      }
    }
    // chaîne trop courte : abandonnée (écritures faites à chaque fois : la première chaîne courte d'une partie ne
    // désoptimise pas chainesEmpreinte, vers le tic 4 400 de la partie de référence, passe des structures comprise)
    const courte = nb < P.empreinteLongBas; X.cPos = courte ? deb : X.cPos; X.cPleine = courte ? false : X.cPleine; if (courte) continue;
    const c = deposer(X, T_EMPREINTE, nb >= P.empreinteLong, deb, -1, 0); if (c < 0) continue;
    const b = c * NA, A = X.cA; A[b + E_LONG] = nb; A[b + E_EMP] = se / nb; A[b + E_COND] = sc / nb; A[b + E_X] = sx / nb; A[b + E_Y] = sy / nb;
  }
}

const V_LONG = attribut(T_DECLIN, 'longueur'), V_PART = attribut(T_DECLIN, 'part'), V_IMP = attribut(T_DECLIN, 'imp'),
  V_X = attribut(T_DECLIN, 'x'), V_Y = attribut(T_DECLIN, 'y');

// Veine en déclin (cahier du jalon 2, § 3.10.12) : un segment du squelette (chaîne entre deux nœuds) d'au moins
// declinLong cellules, dont la part du flux de l'organisme — Σ|Qm| (tous nutriments) des arêtes entre ses cellules
// consécutives, sur Σ|Qm| de toutes les arêtes de l'organisme — est sous declinPart, et dont l'empreinte de veine (imp)
// moyenne de ses cellules est sous declinImp (imp d'une cellule : la plus forte empreinte de ses arêtes, comme pour
// l'Empreinte ; le cahier compte l'imp par cellule, « imp ≥ 0,5 sur au moins 8 cellules ») : observation forte. Le type, bref, est annoncé à sa `confirme`-ième
// observation forte consécutive — « pendant 3 passes » (suivi.js : une observation faible, ou une absence, remet le
// compte d'une piste non annoncée à zéro). Au maintien, une observation faible suffit (declinLongBas, declinPartBas,
// declinImpBas : le cahier ne fixe pas de seuils de maintien ; sans eux, une veine annoncée dont la part oscille autour
// de 2 % sortait et revenait sans cesse). Les cellules comptées sont celles du segment, et ses bouts quand ce
// sont des cellules voisines de sa première ou de sa dernière cellule (le nœud d'une jonction ou d'un bout ; le centre
// d'un gisement, plus loin, n'y entre pas).
export function declins(monde, X) {
  const P = X.P, ns = X.nS, { cellules, scDeb, scFin, segCells, sA, sB, nCell, nSite, nType, gVivant } = X, n = X.nCellules, Qm = monde.Qm, K = Qm.length;
  let total = 0;
  for (let a = 0; a < n; a++) { const e = 4 * cellules[a]; for (let k = 0; k < K; k++) { const q = Qm[k]; total += Math.abs(q[e]) + Math.abs(q[e + 1]) + Math.abs(q[e + 2]) + Math.abs(q[e + 3]); } }
  if (!(total > EPS)) return;
  const seuilQ = P.declinPart * total, seuilQb = P.declinPartBas * total, L = X.L;
  for (let s = 0; s < ns; s++) {
    const c0 = scDeb[s], c1 = scFin[s]; if (c1 <= c0) continue;
    // un rayon d'un gisement vivant (segment d'un bout à ce gisement) n'est pas une veine : il est au gisement (delta)
    const ga = nSite[sA[s]], gb = nSite[sB[s]], rayon = (nType[sA[s]] === BOUT && gb >= 0 && gVivant[gb] !== 0) || (nType[sB[s]] === BOUT && ga >= 0 && gVivant[ga] !== 0);
    if (rayon) continue;
    const ia = nCell[sA[s]], ib = nCell[sB[s]], premiere = segCells[c0], derniere = segCells[c1 - 1];
    const bA = areteEntre(monde, X, ia, premiere), bB = areteEntre(monde, X, derniere, ib);
    const nb = c1 - c0 + (bA >= 0 ? 1 : 0) + (bB >= 0 && ib !== ia ? 1 : 0);
    if (nb < P.declinLongBas) continue;
    let q = 0, imp = 0, na = 0, sx = 0, sy = 0;
    for (let c = c0; c < c1; c++) { const i = segCells[c]; sx += i % L; sy += (i / L) | 0; imp += impCellule(monde, X, i); }
    imp += (bA >= 0 ? impCellule(monde, X, ia) : 0) + (bB >= 0 && ib !== ia ? impCellule(monde, X, ib) : 0);
    for (let c = c0 - 1; c < c1; c++) {
      const e = c < c0 ? bA : c + 1 < c1 ? areteEntre(monde, X, segCells[c], segCells[c + 1]) : bB; if (e < 0) continue;
      for (let k = 0; k < K; k++) q += Math.abs(Qm[k][e]);
      na++;
    }
    if (na === 0 || !(q < seuilQb) || !(imp < P.declinImpBas * nb)) continue;
    const fort = nb >= P.declinLong && q < seuilQ && imp < P.declinImp * nb;
    const deb = X.cPos;
    if (bA >= 0) pousser(X, ia);
    empreinteSegment(X, s);
    if (bB >= 0 && ib !== ia) pousser(X, ib);
    const c = deposer(X, T_DECLIN, fort, deb, -1, 0); if (c < 0) continue;
    const b = c * NA, A = X.cA; A[b + V_LONG] = nb; A[b + V_PART] = q / total; A[b + V_IMP] = imp / nb; A[b + V_X] = sx / (c1 - c0); A[b + V_Y] = sy / (c1 - c0);
  }
}
// l'imp d'une cellule : la plus forte empreinte de veine de ses arêtes (comme pour l'Empreinte, qualifierEmpreinte)
function impCellule(monde, X, i) {
  const emp = monde.empreinte, a = X.aDecal; let im = 0;
  for (let d = 0; d < 8; d++) { const v = emp[4 * i + a[d]]; im = v > im ? v : im; }
  return im;
}
// l'arête entre deux cellules voisines i et j (−1 si elles ne sont pas voisines)
function areteEntre(monde, X, i, j) {
  const v = X.vDecal, a = X.aDecal, dif = j - i;
  for (let d = 0; d < 8; d++) if (v[d] === dif) return 4 * i + a[d];
  return -1;
}
