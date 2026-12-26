// PLASMODE v2 — structures du réseau : détecteurs du corps (et non des veines).
//   Fragment (bouture ou lambeau) : composante du corps sans cœur ni relais (cahier du jalon 1, § 7.4, tâche 11), d'au
//   moins fragmentTaille cellules ; bouture si elle porte une cellule nourrie d'un gisement vivant. Un corps qui ne porte
//   aucun cœur (corps délié, monde dessiné des essais) garde l'ancienne lecture : sa plus grande composante tient lieu de
//   corps, les autres sont des Fragments.
//   Avancée : amas de cellules nées depuis moins de avanceeAge passes ; cap = direction des plus jeunes.
//   Isthme (nouveau) : après une érosion de isthmeErosion cellules (8-connexe ; tout ce qui n'est pas le corps érode, mur,
//   vide ou rival, et l'érosion ne traverse pas un mur), une composante du corps se scinde en parts dont la plus petite
//   pèse au moins isthmePart de la biomasse (isthmePartBas au maintien). Les parts : chaque noyau (composante du corps
//   érodé) d'au moins isthmeNoyau de la biomasse, avec les cellules du corps les plus proches de lui (parcours en largeur
//   depuis tous les noyaux). Un isthme est une frontière entre deux parts dont la coupe sépare la composante ; son
//   empreinte est la bande des cellules érodées de part et d'autre de cette frontière. Une porte étroite remplie par le
//   corps est donc un isthme (si la porte se ferme, le corps est coupé), comme un couloir de même largeur en plein vide.

import { NA, T_FRAGMENT, T_AVANCEE, T_ISTHME, attribut } from './types.js';
import { pousser, deposer, deposerBloc } from './candidats.js';
import { celluleNourrie } from './sites.js';

export const PERIODE = 10;   // tics entre deux passes (la passe des structures a lieu une fois par seconde)

const F_TAILLE = attribut(T_FRAGMENT, 'taille'), F_NOURRI = attribut(T_FRAGMENT, 'nourri'), F_X = attribut(T_FRAGMENT, 'x'), F_Y = attribut(T_FRAGMENT, 'y');
export function fragments(monde, X) {
  const nc = X.nCompCorps, avecCoeur = X.nCompCoeur > 0;
  if (nc === 0 || (avecCoeur && X.nCompCoeur === nc) || (!avecCoeur && nc <= 1)) return;
  const P = X.P, { cellules, cLab, cTaille, fragDeb, fragPos, fragNourri, gVivant, cCoeur } = X, pr = X.corpsPrincipal, gis = monde.gisement;
  let pos = X.cPos;
  for (let c = 0; c < nc; c++) {
    fragNourri[c] = 0;
    const corpsDuCoeur = avecCoeur ? cCoeur[c] === 1 : c === pr;
    if (corpsDuCoeur || cTaille[c] < P.fragmentTailleBas) { fragDeb[c] = -1; continue; }
    fragDeb[c] = pos; fragPos[c] = pos; pos += cTaille[c];
  }
  if (pos > X.cPool.length) { X.debordeCellulesCand++; X.debordeType[T_FRAGMENT] = 1; return; }
  const cPool = X.cPool, A16 = X.cA16, sx16 = X.cSx16, sy16 = X.cSy16; X.cPos = pos;
  for (let a = 0; a < X.nCellules; a++) {
    const i = cellules[a], c = cLab[i]; if (fragDeb[c] < 0) continue;
    cPool[fragPos[c]++] = i;
    const g = gis[i]; if (g > 0 && g <= X.nGisIndex && gVivant[X.siteGis[g]] && celluleNourrie(monde, i, X)) fragNourri[c] = 1;
  }
  for (let c = 0; c < nc; c++) {
    if (fragDeb[c] < 0) continue;
    const k = deposerBloc(X, T_FRAGMENT, cTaille[c] >= P.fragmentTaille, fragDeb[c], cTaille[c], -1, fragNourri[c] ? 0 : 1); if (k < 0) continue;
    const B = k * NA, A = X.cA; A[B + F_TAILLE] = cTaille[c]; A[B + F_NOURRI] = fragNourri[c];
    // la position (décimaux) est copiée par mots de 16 bits, entiers que tout étage du moteur lit sans les mettre en boîte :
    // fragments, compilée avant le premier fragment d'une partie, est rendue à l'interpréteur à ce fragment, et y mettait
    // en boîte ces décimaux (essai R2 « fragments », contre-épreuve du lot 0b du jalon 2, défaut 1)
    const dx = 4 * (B + F_X), dy = 4 * (B + F_Y), s0 = 4 * c;
    for (let r = 0; r < 4; r++) { A16[dx + r] = sx16[s0 + r]; A16[dy + r] = sy16[s0 + r]; }
  }
}

const R_TAILLE = attribut(T_AVANCEE, 'taille'), R_RYTHME = attribut(T_AVANCEE, 'rythme'), R_X = attribut(T_AVANCEE, 'x'), R_Y = attribut(T_AVANCEE, 'y'),
  R_DX = attribut(T_AVANCEE, 'dx'), R_DY = attribut(T_AVANCEE, 'dy'), R_CAP = attribut(T_AVANCEE, 'cap');
// cap en 8 directions (codes de types.js : CAPS) ; tan 22,5° = 0,41421356. Toutes les comparaisons sont faites à chaque
// appel et le code est lu dans une table : une direction qu'une partie prend pour la première fois ne désoptimise rien.
// Rang dans CAP8 : secteur (0 horizontal, 1 vertical, 2 diagonal) × 4 + (dy ≤ 0) × 2 + (dx ≤ 0).
const CAP8 = Int8Array.of(1, 2, 1, 2, 3, 3, 4, 4, 5, 6, 7, 8);
// (le cap, CAP8, est calculé dans avancees même : une fonction à part, appelée trop peu pendant la chauffe pour que le
// moteur l'intègre, recevait ses deux nombres décimaux mis en boîte à chaque appel)
// Moyennes de coordonnées : les deux entiers de chaque quotient passent par un tableau de décimaux (X.quot) avant la
// division, qui ne voit donc jamais que des décimaux. Une division faite sur les entiers mêmes, qui ne rendait que des
// entiers dans la chauffe (une colonne de cellules), désoptimisait avancees à la première moyenne à virgule d'une partie
// (« lost precision » : au tic 3 000 de l'exploration graine 8 après un appel) ; une petite fonction de division commune
// n'était intégrée au code compilé que si la chauffe l'avait vue assez appelée au moment où le moteur compilait (d'une
// exécution à l'autre) : sinon chaque quotient rendu était mis en boîte (deux sur trois parties neuves sans rien, 1,5 Kio
// sur les 300 premières passes et 32 octets par passe ensuite dans la troisième ; cahier du jalon 1, § 7.4, lot 0b,
// tâche 12). Mêmes valeurs au bit près : un entier de moins de 2^53 tient tel quel dans un décimal.
// Une cellule est jeune si elle est née depuis moins de avanceeAge passes, après la première passe de l'organisme ; elle
// est « de cette passe » si elle est née depuis la passe précédente. Amas : liaisons par les arêtes vivantes (D > 0).
export function avancees(monde, X) {
  const P = X.P, { cellules, tampon, vis, pile, vDecal, aDecal, L } = X, n = X.nCellules, ne = monde.ne, D = monde.D, T = X.tic, t0 = X.premiereTic;
  const age = P.avanceeAge * PERIODE, st = ++X.stTampon; let nj = 0;
  for (let a = 0; a < n; a++) { const i = cellules[a], b = ne[i]; if (T - b < age && b > t0) { tampon[i] = st; nj++; } }
  if (nj < P.avanceeTailleBas) return;
  const sv = ++X.stVis, duree = P.avanceeAge * PERIODE * monde.dt;
  for (let a = 0; a < n; a++) {
    const i0 = cellules[a]; if (tampon[i0] !== st || vis[i0] === sv) continue;
    const deb = X.cPos; let sp = 0, nb = 0, sx = 0, sy = 0, nx = 0, ny = 0, nn = 0, ox = 0, oy = 0, on = 0; vis[i0] = sv; pile[sp++] = i0;
    while (sp) {
      const i = pile[--sp], x = i % L, y = (i / L) | 0; pousser(X, i); nb++; sx += x; sy += y;
      if (T - ne[i] < PERIODE) { nx += x; ny += y; nn++; } else { ox += x; oy += y; on++; }
      for (let d = 0; d < 8; d++) { if (!(D[4 * i + aDecal[d]] > 0)) continue; const j = i + vDecal[d]; if (tampon[j] === st && vis[j] !== sv) { vis[j] = sv; pile[sp++] = j; } }
    }
    // amas trop petit : abandonné (écritures faites à chaque fois : le premier petit amas d'une partie ne désoptimise pas
    // avancees, au tic 0 de la partie de référence)
    const petit = nb < P.avanceeTailleBas; X.cPos = petit ? deb : X.cPos; X.cPleine = petit ? false : X.cPleine; if (petit) continue;
    const Q = X.quot; Q[0] = nx; Q[1] = nn; Q[2] = ox; Q[3] = on; Q[4] = ny; Q[5] = oy; Q[6] = sx; Q[7] = sy; Q[8] = nb;
    let dx = 0, dy = 0; if (nn && on) { dx = Q[0] / Q[1] - Q[2] / Q[3]; dy = Q[4] / Q[1] - Q[5] / Q[3]; const l = Math.sqrt(dx * dx + dy * dy); if (l > 0) { dx /= l; dy /= l; } }
    const c = deposer(X, T_AVANCEE, nb >= P.avanceeTaille, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA; A[B + R_TAILLE] = nb; A[B + R_RYTHME] = nb / duree; A[B + R_X] = Q[6] / Q[8]; A[B + R_Y] = Q[7] / Q[8];
    const ax = Math.abs(dx), ay = Math.abs(dy), t = 0.41421356, h = ay <= t * ax, v = ax <= t * ay, nul = (dx === 0) & (dy === 0);
    const r = (h ? 0 : v ? 4 : 8) + (dy > 0 ? 0 : 2) + (dx > 0 ? 0 : 1);
    A[B + R_DX] = dx + 0; A[B + R_DY] = dy + 0; A[B + R_CAP] = nul ? 0 : CAP8[r];
  }
}

const I_PART = attribut(T_ISTHME, 'part'), I_MASSE = attribut(T_ISTHME, 'masse'), I_LARG = attribut(T_ISTHME, 'largeur'), I_X = attribut(T_ISTHME, 'x'), I_Y = attribut(T_ISTHME, 'y');
// Les étapes sont des fonctions à part (voir lignes.js, empreintes : boucles chaudes et chemins rares séparés).
// isthmes, appelée une fois par passe, ne lit que des entiers (décision 60 du cahier du jalon 2) : sans code compilé, elle
// mettait en boîte la biomasse lue (16 octets à chaque passe) ; elle lit le drapeau entier biomasseVive (analyse.js).
export function isthmes(monde, X) {
  const n = X.nCellules; if (n === 0 || X.biomasseVive === 0) return;
  if (eroder(monde, X) >= n) return;                         // tout est érodé : aucun noyau
  const nSig = noyaux(monde, X);
  if (nSig >= 2) partsIsthme(monde, X, nSig);
}
// 1. érosion : erod = 1, 2… (couche où la cellule disparaît), 0 pour le noyau ; file des couches dans pile ; rend le nombre
//    de cellules érodées. Première couche : les cellules dont une des 8 voisines n'est pas le corps (mur, vide ou rival :
//    le mur érode comme le vide). Couches suivantes : les voisines (8-connexes) de la couche précédente, par le corps
//    seulement ; l'érosion n'entre donc jamais dans un mur, et ne le traverse pas en diagonale à son coin (une cellule qui
//    touche le coin d'un mur par un côté est déjà dans la première couche).
function eroder(monde, X) {
  const P = X.P, n = X.nCellules, { cellules, erod, pile, vDecal } = X, proprio = monde.proprio, id = X.id;
  let nq = 0;
  for (let a = 0; a < n; a++) erod[cellules[a]] = 0;
  for (let a = 0; a < n; a++) {
    const i = cellules[a];
    for (let d = 0; d < 8; d++) if (proprio[i + vDecal[d]] !== id) { erod[i] = 1; pile[nq++] = i; break; }
  }
  let h = 0;
  for (let k = 2; k <= P.isthmeErosion; k++) {
    const fin = nq;
    for (; h < fin; h++) {
      const i = pile[h];
      for (let d = 0; d < 8; d++) { const j = i + vDecal[d]; if (proprio[j] === id && erod[j] === 0) { erod[j] = k; pile[nq++] = j; } }
    }
  }
  return nq;
}
// 2. noyaux : composantes du corps érodé (arêtes vivantes) ; ceux d'au moins isthmeNoyau de la biomasse sont des parts.
//    nMasse[k] devient −1 − r pour le noyau k retenu comme part r (dans l'ordre des noyaux), 0 sinon ; rend le nombre de
//    parts. Le tri se fait dans la boucle des noyaux (et non dans une boucle à part sur nMasse) : une fonction appelée une
//    fois par passe n'est jamais optimisée par le moteur, qui y mettrait en boîte la masse lue de chaque noyau.
//    noyaux ne lit ni ne calcule aucun décimal (décision 60 du cahier du jalon 2, contre-épreuve du lot corps) : sans code
//    compilé, l'interpréteur mettait en boîte le seuil des parts calculé à son début (48 octets à chaque passe), puis,
//    sans même la boucle compilée, chaque masse sommée et chaque arête lue. La lecture d'une arête (areteVive) et la somme
//    de la masse du noyau avec sa comparaison au seuil (ajouterMasseNoyau, X.masseNoyau préalloué) sont des fonctions
//    appelées pour chaque cellule, compilées dès les premières passes, qui ne rendent que des entiers ; même somme, dans
//    le même ordre, et même comparaison que mk >= isthmeNoyau × biomasse.
function noyaux(monde, X) {
  const n = X.nCellules, { cellules, erod, noyau, pile, vDecal, aDecal, nMasse } = X, proprio = monde.proprio, D = monde.D, m = monde.m, id = X.id;
  const MN = X.P.maxNoyaux, masse = X.masseNoyau;
  for (let a = 0; a < n; a++) noyau[cellules[a]] = -1;
  let nNoy = 0, nSig = 0, debord = 0;
  for (let a = 0; a < n; a++) {
    const i0 = cellules[a]; if (erod[i0] !== 0 || noyau[i0] !== -1) continue;
    const k = nNoy++; let sp = 0, lourd = 0; noyau[i0] = k; pile[sp++] = i0; masse[0] = 0;
    while (sp) {
      const i = pile[--sp]; lourd = ajouterMasseNoyau(X, m, i);
      for (let d = 0; d < 8; d++) { if (areteVive(D, 4 * i + aDecal[d]) === 0) continue; const j = i + vDecal[d]; if (erod[j] === 0 && noyau[j] === -1 && proprio[j] === id) { noyau[j] = k; pile[sp++] = j; } }
    }
    nMasse[k] = lourd === 1 ? (nSig < MN ? -1 - nSig++ : (debord++, 0)) : 0;
  }
  if (debord) { X.debordeNoyaux += debord; X.debordeType[T_ISTHME] = 1; }
  X.nNoyaux = nSig + debord;                                   // noyaux assez lourds (retenus ou non), pour la mesure des plafonds
  return nSig;
}
// 1 si l'arête e est vivante (D > 0), 0 sinon
function areteVive(D, e) { return D[e] > 0 ? 1 : 0; }
// ajoute la masse de la cellule i à celle du noyau en cours (X.masseNoyau[0]) ; 1 si elle atteint le seuil des parts
// (isthmeNoyau × biomasse), 0 sinon
function ajouterMasseNoyau(X, m, i) {
  const s = X.masseNoyau[0] + m[i]; X.masseNoyau[0] = s;
  return s >= X.P.isthmeNoyau * X.biomasse ? 1 : 0;
}
// Parts, frontières et isthmes quand il y a au moins deux noyaux retenus : une fonction à part, pour que le code
// optimisé de l'érosion et des noyaux (à chaque passe) ne contienne pas ce chemin rare.
function partsIsthme(monde, X, nSig) {
  const P = X.P, n = X.nCellules, masse = X.biomasse;
  const { cellules, erod, noyau, region, pile, vDecal, aDecal, nMasse, noyauMasse, regionMasse, noyauComp, cLab, pairesNoyaux, regVu, regPile, L } = X;
  const proprio = monde.proprio, D = monde.D, m = monde.m, id = X.id;
  // au moins deux parts dans une même composante ?
  for (let r = 0; r < nSig; r++) { noyauComp[r] = -1; noyauMasse[r] = 0; regionMasse[r] = 0; }
  for (let a = 0; a < n; a++) { const i = cellules[a], k = noyau[i]; if (k >= 0 && nMasse[k] < 0) { const r = -1 - nMasse[k]; if (noyauComp[r] < 0) noyauComp[r] = cLab[i]; } }
  let deux = false;
  for (let r = 1; r < nSig && !deux; r++) for (let q = 0; q < r; q++) if (noyauComp[q] === noyauComp[r]) { deux = true; break; }
  if (!deux) return;
  // 3. parts : parcours en largeur depuis toutes les cellules des noyaux retenus (dans l'ordre des indices)
  let qt = 0, qh = 0;
  for (let a = 0; a < n; a++) {
    const i = cellules[a], k = noyau[i]; region[i] = -1;
    if (k >= 0 && nMasse[k] < 0) { region[i] = -1 - nMasse[k]; pile[qt++] = i; }
  }
  while (qh < qt) {
    const i = pile[qh++], r = region[i];
    for (let d = 0; d < 8; d++) { if (!(D[4 * i + aDecal[d]] > 0)) continue; const j = i + vDecal[d]; if (region[j] === -1 && proprio[j] === id) { region[j] = r; pile[qt++] = j; } }
  }
  // cellules d'une composante sans noyau retenu : jamais atteintes (region reste −1)
  for (let a = 0; a < n; a++) { const i = cellules[a], r = region[i]; if (r >= 0) regionMasse[r] += m[i]; }
  // 4. frontières entre parts (paires r < r2), dans l'ordre des cellules
  let np = 0; const PMAX = pairesNoyaux.length >> 1;
  for (let a = 0; a < n; a++) {
    const i = cellules[a], r = region[i]; if (r < 0) continue;
    for (let d = 0; d < 8; d++) {
      if (!(D[4 * i + aDecal[d]] > 0)) continue; const r2 = region[i + vDecal[d]]; if (r2 <= r) continue;
      let p = 0; for (; p < np; p++) if (pairesNoyaux[2 * p] === r && pairesNoyaux[2 * p + 1] === r2) break;
      if (p === np) { if (np < PMAX) { pairesNoyaux[2 * np] = r; pairesNoyaux[2 * np + 1] = r2; np++; } else { X.debordeNoyaux++; X.debordeType[T_ISTHME] = 1; } }
    }
  }
  // 5. chaque frontière qui coupe le graphe des parts de sa composante : la plus petite des deux moitiés
  for (let p = 0; p < np; p++) {
    const A0 = pairesNoyaux[2 * p], B0 = pairesNoyaux[2 * p + 1], comp = noyauComp[A0];
    for (let r = 0; r < nSig; r++) regVu[r] = 0;
    let sp = 0, cote = 0, total = 0, coupe = true; regPile[sp++] = A0; regVu[A0] = 1;
    while (sp) {
      const r = regPile[--sp]; cote += regionMasse[r];
      for (let q = 0; q < np; q++) {
        if (q === p) continue; const u = pairesNoyaux[2 * q], v = pairesNoyaux[2 * q + 1], w = u === r ? v : v === r ? u : -1;
        if (w < 0 || regVu[w]) continue; if (w === B0) { coupe = false; sp = 0; break; } regVu[w] = 1; regPile[sp++] = w;
      }
    }
    if (!coupe) continue;
    for (let r = 0; r < nSig; r++) if (noyauComp[r] === comp) total += regionMasse[r];
    const petit = cote < total - cote ? cote : total - cote, part = petit / masse;
    if (part < P.isthmePartBas) continue;
    // empreinte : cellules érodées de A0 qui touchent B0, et de B0 qui touchent A0 ; largeur du passage : le plus petit des
    // deux côtés (dans un couloir, les deux côtés ont sa largeur ; à une porte, la frontière s'évase d'un côté)
    const deb = X.cPos; let nb = 0, nA = 0, sx = 0, sy = 0;
    for (let a = 0; a < n; a++) {
      const i = cellules[a], r = region[i]; if ((r !== A0 && r !== B0) || erod[i] === 0) continue; const autre = r === A0 ? B0 : A0;
      for (let d = 0; d < 8; d++) { if (!(D[4 * i + aDecal[d]] > 0)) continue; if (region[i + vDecal[d]] === autre) { pousser(X, i); nb++; if (r === A0) nA++; sx += i % L; sy += (i / L) | 0; break; } }
    }
    const aucune = nb === 0; X.cPos = aucune ? deb : X.cPos; X.cPleine = aucune ? false : X.cPleine; if (aucune) continue;   // (sans appel rare)
    const c = deposer(X, T_ISTHME, part >= P.isthmePart, deb, -1, 0); if (c < 0) continue;
    const B = c * NA, A = X.cA, Q = X.quot; Q[6] = sx; Q[7] = sy; Q[8] = nb;
    A[B + I_PART] = part; A[B + I_MASSE] = petit; A[B + I_LARG] = nA < nb - nA ? nA : nb - nA; A[B + I_X] = Q[6] / Q[8]; A[B + I_Y] = Q[7] / Q[8];
  }
}
