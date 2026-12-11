// PLASMODE v2 — structures du réseau : extraction du graphe des veines d'un organisme (port de extraire.mjs).
// Chaîne : force de veine par cellule → masque à hystérésis temporelle → fermeture 3 × 3 (jamais à travers un mur) →
// ancrage des gisements → pelage du vide → amincissement homotope 8-connexe → élagage des éperons → nœuds (gisements,
// jonctions, bouts) et segments (chaînes compressées : longueur par cordes, conductance, débit, volume, largeur).
// Indices : ceux du monde (i = y·L + x). La maille est bordée de murs : une cellule du masque n'est jamais au bord, ses
// 8 voisines sont dans la maille. Tout tableau est dans le contexte de travail X (travail.js) ; rien n'est alloué.
// Un site est un amas de gisements collés (sites.js) : un seul nœud, quelle que soit la façon dont ses gisements se
// touchent ; il n'y a donc jamais de lien entre deux sites sans cellule entre eux.

import { siteDe } from './sites.js';

export const BOUT = 0, JONCTION = 1, GISEMENT = 2, PASSAGE = 3, ISOLE = 4;
const R2 = 1.4142135623730951, AUCUN = -(1 << 30);

// Tables des 256 voisinages (bits : N, NE, E, SE, S, SO, O, NO).
// SUPPR : 1 si la cellule centrale est supprimable (point simple en topologie (8, 4), et pas un bout).
// DEG, ENT0, ENT1 : degré en adjacence réduite (une diagonale ne compte pas si l'un des deux 4-voisins qu'elle longe est
// présent) et rangs (0..7, ordre N S O E NO NE SO SE) des deux premiers voisins.
export const SUPPR = new Uint8Array(256), DEG = new Uint8Array(256), ENT0 = new Int8Array(256), ENT1 = new Int8Array(256);
(function () {
  const dx = [0, 1, 1, 1, 0, -1, -1, -1], dy = [-1, -1, 0, 1, 1, 1, 0, -1], lab = new Int8Array(8), pile = new Int8Array(16);
  for (let c = 0; c < 256; c++) {
    let B = 0; for (let k = 0; k < 8; k++) if (c >> k & 1) B++;
    lab.fill(-1); let T8 = 0;          // composantes 8-connexes du masque parmi les 8 voisins
    for (let k = 0; k < 8; k++) {
      if (!(c >> k & 1) || lab[k] >= 0) continue; T8++; let sp = 0; pile[sp++] = k; lab[k] = T8;
      while (sp) { const a = pile[--sp]; for (let b = 0; b < 8; b++) if ((c >> b & 1) && lab[b] < 0 && Math.max(Math.abs(dx[a] - dx[b]), Math.abs(dy[a] - dy[b])) <= 1) { lab[b] = T8; pile[sp++] = b; } }
    }
    lab.fill(-1); let T4 = 0;          // composantes 4-connexes du fond parmi les 8 voisins, contenant un 4-voisin du centre
    for (let k = 0; k < 8; k += 2) {
      if ((c >> k & 1) || lab[k] >= 0) continue; T4++; let sp = 0; pile[sp++] = k; lab[k] = T4;
      while (sp) { const a = pile[--sp]; for (let b = 0; b < 8; b++) if (!(c >> b & 1) && lab[b] < 0 && Math.abs(dx[a] - dx[b]) + Math.abs(dy[a] - dy[b]) === 1) { lab[b] = T4; pile[sp++] = b; } }
    }
    SUPPR[c] = (T8 === 1 && T4 === 1 && B >= 2) ? 1 : 0;
    const N = c & 1, NE = c & 2, Ea = c & 4, SE = c & 8, S = c & 16, SO = c & 32, O = c & 64, NO = c & 128;
    const pres = [N, S, O, Ea, NO && !N && !O, NE && !N && !Ea, SO && !S && !O, SE && !S && !Ea]; let n = 0; ENT0[c] = -1; ENT1[c] = -1;
    for (let r = 0; r < 8; r++) if (pres[r]) { if (n === 0) ENT0[c] = r; else if (n === 1) ENT1[c] = r; n++; }
    DEG[c] = n;
  }
})();

// Diagonales coupées au coin d'un mur (consigne 4 : le corps fermera les arêtes diagonales au coin d'un mur) : une
// adjacence diagonale entre deux cellules du masque ne compte pas quand l'une des deux cellules de coin est un mur,
// que l'autre n'est pas dans le masque (celui d'avant l'amincissement) et que l'arête qui les joint n'est pas une veine
// (D < seuilBas) — fermée (D = 0) ou de simple tissu. Une veine qui passe au coin (corps actuel) garde son adjacence.
// Quand l'autre cellule de coin est dans le masque, les deux cellules se touchent par elle : la diagonale ne sépare rien
// et n'est pas coupée, pour que l'amincissement reste celui d'un masque sans mur (décision 8 e du directeur : coupée,
// elle gardait le coin d'un cadre de veine et passait la cellule de jonction dans la face, aire 9 au lieu de 8 ; autour
// d'une cellule de mur au milieu d'un cordon, elle gardait l'anneau des huit voisines au lieu du losange que la fusion
// des nœuds proches efface, et le cordon devenait un cycle). Huit bits par cellule du masque (X.coupe, posés par ancrer) :
// 0..3 diagonales centre–coin NE, SE, SO, NO ; 4..7 diagonales entre voisines N–E, E–S, S–O, O–N (coins : le centre et
// NE, SE, SO, NO) — jamais posés : le centre est dans le masque, ces diagonales ne sont donc jamais coupées.
// Tables des voisinages coupés, indice code | coupes << 8 (coupes de 1 à 15 : bits 0..3), calculées au chargement comme
// celles des voisinages sans coupe : SUPPRC, DEGC, ENT0C, ENT1C généralisent SUPPR, DEG, ENT0, ENT1 (une voisine en
// diagonale coupée n'est pas adjacente au centre ; le fond passe par la brèche : ses deux cellules de coin deviennent
// adjacentes). Calculées à la première demande, elles laissaient dans l'amincissement un appel que le moteur n'avait
// jamais vu passer (la chauffe des structures le faisait à ses tout premiers appels, avant que le moteur ne note quoi que
// ce soit) : selon ce qu'il avait recopié dans le code compilé, la partie se désoptimisait au premier voisinage coupé
// inédit (passe 373 de la partie neuve, graine 7) et amincissait sans code compilé pendant 30 passes (docs/v2/
// structures.md, § 10.3).
const NC = 16 * 256, SUPPRC = new Uint8Array(NC), DEGC = new Uint8Array(NC), ENT0C = new Int8Array(NC), ENT1C = new Int8Array(NC);
const TDX = [0, 1, 1, 1, 0, -1, -1, -1], TDY = [-1, -1, 0, 1, 1, 1, 0, -1], TLAB = new Int8Array(8), TPILE = new Int8Array(16);
const BIT_DIAG = [-1, 0, -1, 1, -1, 2, -1, 3];                 // bit de coupe de la diagonale centre–voisine k (k impair)
function paireCoupee(a, b, cp) {                                // diagonale entre voisines a et b (N–E, E–S, S–O, O–N) coupée ?
  const lo = a < b ? a : b, hi = a < b ? b : a;
  if (lo === 0 && hi === 2) return (cp & 16) !== 0; if (lo === 2 && hi === 4) return (cp & 32) !== 0;
  if (lo === 4 && hi === 6) return (cp & 64) !== 0; if (lo === 0 && hi === 6) return (cp & 128) !== 0;
  return false;
}
function calculerC(idx) {
  const c = idx & 255, cp = idx >> 8, adj = k => (c >> k & 1) && (!(k & 1) || !(cp >> BIT_DIAG[k] & 1));
  let B = 0; for (let k = 0; k < 8; k++) if (adj(k)) B++;
  TLAB.fill(-1); let T8 = 0;                                    // composantes du masque (adjacence coupée) qui touchent le centre
  for (let k = 0; k < 8; k++) {
    if (!(c >> k & 1) || TLAB[k] >= 0) continue; let sp = 0, touche = false; TPILE[sp++] = k; TLAB[k] = 1;
    while (sp) {
      const a = TPILE[--sp]; if (adj(a)) touche = true;
      for (let b = 0; b < 8; b++) if ((c >> b & 1) && TLAB[b] < 0 && Math.max(Math.abs(TDX[a] - TDX[b]), Math.abs(TDY[a] - TDY[b])) <= 1 && !paireCoupee(a, b, cp)) { TLAB[b] = 1; TPILE[sp++] = b; }
    }
    if (touche) T8++;
  }
  TLAB.fill(-1); let T4 = 0;                                    // composantes 4-connexes du fond (plus les brèches) qui touchent un 4-voisin
  const fondLie = (a, b) => {
    if (Math.abs(TDX[a] - TDX[b]) + Math.abs(TDY[a] - TDY[b]) === 1) return true;
    const lo = a < b ? a : b, hi = a < b ? b : a;              // coins d'une diagonale centre–coin coupée : N–E (NE), E–S (SE), S–O (SO), O–N (NO)
    return (lo === 0 && hi === 2 && (c & 2) && (cp & 1)) || (lo === 2 && hi === 4 && (c & 8) && (cp & 2)) || (lo === 4 && hi === 6 && (c & 32) && (cp & 4)) || (lo === 0 && hi === 6 && (c & 128) && (cp & 8));
  };
  for (let k = 0; k < 8; k += 2) {
    if ((c >> k & 1) || TLAB[k] >= 0) continue; T4++; let sp = 0; TPILE[sp++] = k; TLAB[k] = 1;
    while (sp) { const a = TPILE[--sp]; for (let b = 0; b < 8; b++) if (!(c >> b & 1) && TLAB[b] < 0 && fondLie(a, b)) { TLAB[b] = 1; TPILE[sp++] = b; } }
  }
  SUPPRC[idx] = (T8 === 1 && T4 === 1 && B >= 2) ? 1 : 0;
  const N = c & 1, Ea = c & 4, S = c & 16, O = c & 64;
  const pres = [N, S, O, Ea, adj(7) && !N && !O, adj(1) && !N && !Ea, adj(5) && !S && !O, adj(3) && !S && !Ea]; let n = 0; ENT0C[idx] = -1; ENT1C[idx] = -1;
  for (let r = 0; r < 8; r++) if (pres[r]) { if (n === 0) ENT0C[idx] = r; else if (n === 1) ENT1C[idx] = r; n++; }
  DEGC[idx] = n;
}
for (let idx = 256; idx < NC; idx++) calculerC(idx);
/** La cellule q du masque est-elle supprimable (point simple, pas un bout), coupes au coin des murs comprises ? */
function simple(X, m, q, L) { const c = code8(m, q, L), k = X.coupe[q]; return k === 0 ? SUPPR[c] : SUPPRC[c | k << 8]; }
// rangs (ordre N S O E NO NE SO SE) → bit de coupe de la diagonale, −1 pour une 4-voisine
const COUPE_RANG = Int8Array.of(-1, -1, -1, -1, 8, 1, 4, 2);
/** Bits de coupe de la cellule q du masque (0 loin des murs). */
function coupesDe(monde, X, q) {
  const mur = monde.mur, L = X.L;
  if (!(mur[q - L] | mur[q + L] | mur[q - 1] | mur[q + 1])) return 0;          // une diagonale coupée a un mur pour coin, une 4-voisine
  const D = monde.D, T = X.Tlo, m = X.m;
  // 4-voisines murs, 4-voisines hors du masque (un mur n'y est jamais) ; tout est lu, sans court-circuit
  const n = mur[q - L] !== 0, e = mur[q + 1] !== 0, s = mur[q + L] !== 0, o = mur[q - 1] !== 0;
  const vn = m[q - L] === 0, ve = m[q + 1] === 0, vs = m[q + L] === 0, vo = m[q - 1] === 0;
  let k = 0;
  k |= ((n & ve) | (e & vn)) & !(D[4 * (q - L + 1) + 3] >= T);                 // NE : arête SO de q − L + 1
  k |= (((e & vs) | (s & ve)) & !(D[4 * q + 2] >= T)) << 1;                     // SE : arête SE de q
  k |= (((s & vo) | (o & vs)) & !(D[4 * q + 3] >= T)) << 2;                     // SO : arête SO de q
  k |= (((o & vn) | (n & vo)) & !(D[4 * (q - L - 1) + 2] >= T)) << 3;           // NO : arête SE de q − L − 1
  return k;
}

/** Code de voisinage (bits N, NE, E, SE, S, SO, O, NO) de la cellule q dans le masque m. */
function code8(m, q, L) {
  return (m[q - L] ? 1 : 0) | (m[q - L + 1] ? 2 : 0) | (m[q + 1] ? 4 : 0) | (m[q + L + 1] ? 8 : 0) | (m[q + L] ? 16 : 0) | (m[q + L - 1] ? 32 : 0) | (m[q - 1] ? 64 : 0) | (m[q - L - 1] ? 128 : 0);
}
/** Grandeur du débit lissé d'une arête : somme des |Qm[k]| (sens : celui du nutriment qui pèse le plus, non utilisé ici). */
export function debit(monde, e) {
  const Qm = monde.Qm, K = monde.K; let q = 0;
  for (let k = 0; k < K; k++) q += Math.abs(Qm[k][e]);   // sans branche sur le signe (un signe jamais vu désoptimisait)
  return q;
}

// Entités voisines d'une cellule du squelette, en adjacence réduite. Une entité est une cellule (indice ≥ 0) ou un
// site ancré (−1 − s ; une cellule à 2 est toujours celle d'un site ancré, dont le gisement est dans l'index). Chemin
// lent, seulement au contact d'un site ; ailleurs les tables DEG/ENT0/ENT1 suffisent.
function entites(monde, X, q) {
  const m = X.m, L = X.L, ent = X.ent, oEnt = X.oEnt, gis = monde.gisement, siteGis = X.siteGis, cp = X.coupe[q]; let n = 0;
  for (let k = 0; k < 8; k++) {
    const r = q + oEnt[k], v = m[r]; if (!v) continue;
    if (k >= 4) { const dy = k < 6 ? -L : L, dx = (k & 1) ? 1 : -1; if (m[q + dy] || m[q + dx] || (cp & COUPE_RANG[k])) continue; }
    if (v === 2) { const g = -1 - siteGis[gis[r]]; let a = 0; for (; a < n; a++) if (ent[a] === g) break; if (a === n) ent[n++] = g; } else ent[n++] = r;
  }
  return n;
}
function majDeg(monde, X, q) {
  const m = X.m, L = X.L, a = m[q - L], b = m[q - L + 1], c = m[q + 1], d = m[q + L + 1], e = m[q + L], f = m[q + L - 1], g = m[q - 1], h = m[q - L - 1];
  // les deux voisines sont lues et additionnées quel que soit le degré (rang absent, −1, ramené à 7 par & 7 ; la valeur
  // n'est alors pas gardée) : un degré 2 qu'une partie rencontre pour la première fois au bord d'une coupe ne désoptimise
  // pas majDeg (il le faisait vers le tic 3 900 de la partie de référence, passe des structures comprise)
  if ((a | b | c | d | e | f | g | h) & 2) { const n = entites(monde, X, q), ent = X.ent, e0 = ent[0], e1 = ent[1]; X.deg[q] = n; X.ent0[q] = n > 0 ? e0 : AUCUN; X.ent1[q] = n > 1 ? e1 : AUCUN; return n; }
  const code = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0) | (e ? 16 : 0) | (f ? 32 : 0) | (g ? 64 : 0) | (h ? 128 : 0), cp = X.coupe[q], oEnt = X.oEnt;
  if (cp !== 0) {
    const idx = code | cp << 8, n = DEGC[idx], e0 = q + oEnt[ENT0C[idx] & 7], e1 = q + oEnt[ENT1C[idx] & 7];
    X.deg[q] = n; X.ent0[q] = n > 0 ? e0 : AUCUN; X.ent1[q] = n > 1 ? e1 : AUCUN; return n;
  }
  const n = DEG[code], e0 = q + oEnt[ENT0[code] & 7], e1 = q + oEnt[ENT1[code] & 7];
  X.deg[q] = n; X.ent0[q] = n > 0 ? e0 : AUCUN; X.ent1[q] = n > 1 ? e1 : AUCUN; return n;
}

// ---------------------------------------------------------------------------------------------------------------------
// 1. Balayage des cellules de l'organisme : force de veine (plus forte conductance incidente, si ≥ seuilBas), débit puisé.
export function balayer(monde, X) {
  const id = X.id, { s, cand, m, Lmask, cellules } = X, D = monde.D, proprio = monde.proprio, Tlo = X.Tlo, n = X.nCellules;
  for (let k = 0; k < X.nMask; k++) m[Lmask[k]] = 0;          // efface le masque de la passe précédente (de n'importe quel organisme)
  X.nMask = 0;
  // les quatre arêtes portées par la cellule (vers E, S, SE, SO) dans une boucle : un seul chemin de code pour les quatre
  // directions (voir lignes.js, empreintes : un chemin qui sert pour la première fois tard coûte cher au moteur)
  let nc = 0; const oA = X.oA;
  for (let a = 0; a < n; a++) {
    const i = cellules[a], e = 4 * i;
    for (let k = 0; k < 4; k++) {
      const dk = D[e + k]; if (!(dk >= Tlo)) continue;
      const q = i + oA[k]; if (proprio[q] !== id) continue;
      if (s[i] === 0) cand[nc++] = i; if (dk > s[i]) s[i] = dk; if (s[q] === 0) cand[nc++] = q; if (dk > s[q]) s[q] = dk;
    }
  }
  X.nCand = nc;
  const flux = fluxSortant(monde, X); X.fluxTotal = flux; X.flux[0] = flux;   // (et pour tableau, décision 66)
}
// Débit puisé : somme des |débit| des arêtes qui sortent des sites vivants touchés (d'une cellule de l'organisme du
// site vers une cellule hors du site : une arête entre deux gisements collés est intérieure). Une arête vers une cellule
// morte vaut 0.
function fluxSortant(monde, X) {
  const { siteDeb, siteCells, gVivant, gTouche, vDecal, aDecal, siteGis } = X, gis = monde.gisement, proprio = monde.proprio, id = X.id, nIdx = X.nGisIndex; let flux = 0;
  for (let s = 0; s < X.nSites; s++) {
    if (!gVivant[s] || !gTouche[s]) continue;
    for (let k = siteDeb[s]; k < siteDeb[s + 1]; k++) {
      const c = siteCells[k]; if (proprio[c] !== id) continue;
      for (let r = 0; r < 8; r++) { const d = ORDRE_ARETES[r], h = gis[c + vDecal[d]]; if (h > 0 && h <= nIdx && siteGis[h] === s) continue; flux += debit(monde, 4 * c + aDecal[d]); }
    }
  }
  return flux;
}

// 2. Masque brut : hystérésis temporelle (entrée ≥ seuilHaut, maintien ≥ seuilBas si la cellule était dans le masque
//    brut à la passe précédente). monde.masqueVeine reçoit le masque brut de cette passe pour chaque cellule de l'organisme.
export function masqueBrut(monde, X) {
  const { m, s, cand, Lraw, cellules } = X, mv = monde.masqueVeine, nc = X.nCand, Thi = X.Thi; let nraw = 0;
  for (let k = 0; k < nc; k++) { const p = cand[k]; if (s[p] >= Thi || mv[p] === 1) { m[p] = 1; Lraw[nraw++] = p; } }
  for (let k = 0; k < nc; k++) s[cand[k]] = 0;
  for (let a = 0; a < X.nCellules; a++) { const i = cellules[a]; mv[i] = m[i]; }
  X.nRaw = nraw;
}

// 3. Fermeture 3 × 3 (dilatation puis érosion ; jamais sur un mur ni sur une cellule d'un autre organisme, qui est un
//    obstacle comme un mur) : soude les brins parallèles d'un même cordon et bouche les petits trous.
export function fermer(monde, X) {
  const { m, dil, Lraw, Ldil, Lmask, Lajout, L, o8 } = X, mur = monde.mur, proprio = monde.proprio, id = X.id, nraw = X.nRaw, L1 = L + 1, L0 = L - 1; let nmask = 0, najout = 0;
  if (X.P.fermeture) {
    let ndil = 0;
    for (let k = 0; k < nraw; k++) {
      const p = Lraw[k]; let q; if (!dil[p]) { dil[p] = 1; Ldil[ndil++] = p; }
      for (let d = 0; d < 8; d++) { q = p + o8[d]; if (!dil[q] && !mur[q] && (proprio[q] === 0 || proprio[q] === id)) { dil[q] = 1; Ldil[ndil++] = q; } }
    }
    for (let k = 0; k < ndil; k++) {
      const q = Ldil[k]; if (m[q]) { Lmask[nmask++] = q; continue; }
      if (dil[q - L1] && dil[q - L] && dil[q - L0] && dil[q - 1] && dil[q + 1] && dil[q + L0] && dil[q + L] && dil[q + L1]) { Lmask[nmask++] = q; Lajout[najout++] = q; }
    }
    for (let k = 0; k < najout; k++) m[Lajout[k]] = 1;
    for (let k = 0; k < ndil; k++) dil[Ldil[k]] = 0;
  } else for (let k = 0; k < nraw; k++) Lmask[nmask++] = Lraw[k];
  X.nMask = nmask; X.nAjouts = najout;
}

// 4. Ancrage des sites vivants touchés par le masque : tout le site devient un nœud plein (m = 2), jamais aminci.
//    Pelage : une cellule ajoutée par la fermeture hors du tissu de l'organisme n'est gardée que si ses quatre voisines
//    (N, S, O, E) sont dans le masque ; retirée, elle expose ses voisines ajoutées.
export function ancrer(monde, X) {
  const { m, Lmask, Lajout, gListe, gMarque, gVivant, siteDeb, siteCells, o4, pile, L } = X, proprio = monde.proprio, id = X.id, st = X.stPasse;
  let nmask = X.nMask, ngl = 0;
  for (let k = 0; k < nmask; k++) { const g = siteDe(monde, X, Lmask[k]); if (g >= 0 && gVivant[g] && gMarque[g] !== st) { gMarque[g] = st; gListe[ngl++] = g; } }
  for (let a = 0; a < ngl; a++) { const g = gListe[a]; for (let k = siteDeb[g]; k < siteDeb[g + 1]; k++) { const p = siteCells[k]; if (!m[p]) Lmask[nmask++] = p; m[p] = 2; } }
  X.nMask = nmask; X.nSitesGraphe = ngl;
  let npele = 0; const najout = X.nAjouts;
  if (X.P.pelage && najout) {
    let sp = 0;
    for (let k = 0; k < najout; k++) { const q = Lajout[k]; if (m[q] === 1 && proprio[q] !== id && !(m[q - L] && m[q + L] && m[q - 1] && m[q + 1])) pile[sp++] = q; }
    while (sp) {
      const q = pile[--sp]; if (m[q] !== 1) continue; m[q] = 0; npele++;
      for (let d = 0; d < 4; d++) { const r = q + o4[d]; if (m[r] === 1 && proprio[r] !== id) pile[sp++] = r; }
    }
  }
  X.nPeles = npele;
  X.coeurMasque = X.coeur >= 0 && m[X.coeur] !== 0;
  const coupe = X.coupe; for (let k = 0; k < nmask; k++) { const q = Lmask[k]; if (m[q]) coupe[q] = coupesDe(monde, X, q); }
}

// 5. Sections : chaque cellule du masque apporte à la cellule du squelette qui l'absorbera la demi-somme de ses
//    conductances de veine (arêtes ≥ seuilBas), des débits de ces arêtes et de leur volume L·√D ; les arêtes de simple
//    tissu (< seuilBas) sont comptées à part (là où le squelette traverse du tissu sans veine).
//    X5[5q] conductance, +1 débit, +2 volume, +3 cellules absorbées (largeur), +4 conductance du tissu.
//    Une cellule du masque qui n'est pas à l'organisme (fermeture sur du vide, site hors du corps) n'apporte qu'elle-même.
export function sections(monde, X) {
  const D = monde.D, demi = monde.demiLongueur, proprio = monde.proprio, id = X.id, { m, par, X5, Lmask, aDecal } = X, nmask = X.nMask, Tlo = X.Tlo;
  const un = monde.K === 1, qm0 = monde.Qm[0];
  for (let k = 0; k < nmask; k++) {
    const q = Lmask[k]; if (!m[q]) continue; const b = 5 * q; par[q] = q;
    let cd = 0, cq = 0, cv = 0, cf = 0;
    if (proprio[q] === id) for (let r = 0; r < 8; r++) {
      const e = 4 * q + aDecal[ORDRE_ARETES[r]], d = D[e];
      if (d >= Tlo) { cd += d; if (un) cq += Math.abs(qm0[e]); else cq += debit(monde, e); cv += 2 * demi[e] * Math.sqrt(d); } else cf += d;
    }
    X5[b] = 0.5 * cd; X5[b + 1] = 0.5 * cq; X5[b + 2] = 0.5 * cv; X5[b + 3] = 1; X5[b + 4] = 0.5 * cf;
  }
}
// ordre de lecture des 8 arêtes d'une cellule (directions du monde) : celui du prototype, E, S, SE, SO puis O, N, NO, NE
const ORDRE_ARETES = Int32Array.of(0, 2, 4, 6, 1, 3, 5, 7);

// 6. Amincissement homotope 8-connexe, couche par couche (sous-passes N, S, O, E). Seules les cellules supprimables sont
//    suivies ; une cellule supprimée lègue sa section à une voisine restée dans le masque.
export function amincir(monde, X) {
  const { m, par, X5, Lmask, o4, o8, C, sup, tampon, L, coupe } = X, nmask = X.nMask, L1 = L + 1, L0 = L - 1; let A = X.act, B = X.act2, na = 0;
  for (let k = 0; k < nmask; k++) { const q = Lmask[k]; if (m[q] !== 1) continue; if (simple(X, m, q, L)) A[na++] = q; }
  while (na > 0) {
    let nsup = 0;
    for (let d = 0; d < 4; d++) {
      const od = o4[d]; let ncd = 0;
      for (let k = 0; k < na; k++) { const q = A[k]; if (m[q] !== 1 || m[q + od]) continue; if (simple(X, m, q, L)) C[ncd++] = q; }
      for (let k = 0; k < ncd; k++) {
        const q = C[k], c = code8(m, q, L);
        if (!simple(X, m, q, L)) continue;
        const ro = q - od, rl = q + o8[LEG[c | coupe[q] << 8]], r = m[ro] ? ro : rl;   // la voisine opposée, sinon le légataire
        const bq = 5 * q, br = 5 * r;
        m[q] = 0; par[q] = r; X5[br] += X5[bq]; X5[br + 1] += X5[bq + 1]; X5[br + 2] += X5[bq + 2]; X5[br + 3] += X5[bq + 3]; X5[br + 4] += X5[bq + 4]; sup[nsup++] = q;
      }
    }
    if (nsup === 0) break;
    const st = ++X.stTampon; let nb = 0;
    for (let k = 0; k < nsup; k++) {
      const q0 = sup[k];
      for (let d = 0; d < 8; d++) { const q = q0 + o8[d]; if (m[q] !== 1 || tampon[q] === st) continue; tampon[q] = st; if (simple(X, m, q, L)) B[nb++] = q; }
    }
    const T = A; A = B; B = T; na = nb;
  }
  // le cœur : cellule du squelette qui a absorbé la cellule du cœur (−1 si le cœur n'est pas dans une veine) ; la remontée
  // lit `par` au moins une fois, même quand la cellule du cœur est restée (chemin rare : voir LEG ci-dessous)
  let coeurSq = -1, coeurSite = -1;
  if (X.coeurMasque) {
    let r = X.coeur;
    do { coeurSq = r; r = par[coeurSq]; } while (m[coeurSq] === 0);
    if (m[coeurSq] === 2) { coeurSite = siteDe(monde, X, coeurSq); coeurSq = -1; }
  }
  X.coeurSq = coeurSq; X.coeurSite = coeurSite;
}

// Légataire : la voisine qui reçoit la section d'une cellule supprimée quand la voisine opposée à la sous-passe manque (et
// dans reamincir) ; la première voisine du masque, 4-voisines d'abord (N, S, O, E, puis NO, NE, SO, SE), jamais par une
// diagonale coupée au coin d'un mur, sauf s'il n'y a qu'elles. Son rang dans o8, pour chaque voisinage et chaque jeu de
// coupes (indice code | coupes << 8), est calculé au chargement et lu à chaque cellule supprimée. Ce chemin, comme la
// remontée du cœur à une cellule supprimée, n'était pris pendant la chauffe qu'à deux passes de la mort de chacun de ses
// deux mondes (10e et 16e) : quand le moteur compilait amincir avant la mort du premier monde et n'installait ce code
// qu'après, il en sortait à la mort du second, à la fin de la chauffe, et la partie amincissait sans code compilé pendant
// 170 passes (environ une partie neuve sur dix, au hasard des compilations en tâche de fond ; docs § 10.3).
const LEG = new Int8Array(NC);
for (let idx = 0; idx < NC; idx++) {
  const c = idx & 255, cp = idx >> 8;
  LEG[idx] = (c & 1) ? 0 : (c & 16) ? 4 : (c & 64) ? 6 : (c & 4) ? 2
    : ((c & 128) && !(cp & 8)) ? 7 : ((c & 2) && !(cp & 1)) ? 1 : ((c & 32) && !(cp & 4)) ? 5 : ((c & 8) && !(cp & 2)) ? 3
    : (c & 128) ? 7 : (c & 2) ? 1 : (c & 32) ? 5 : 3;
}

// 7. Squelette, degrés en adjacence réduite, élagage des éperons et des brins isolés trop courts.
export function elaguer(monde, X) {
  const P = X.P, { m, K, deg, ent0, ent1, noeud, chemin, Lmask } = X, nmask = X.nMask, coeurSq = X.coeurSq; let nK = 0;
  for (let k = 0; k < nmask; k++) { const q = Lmask[k]; if (m[q]) { K[nK++] = q; noeud[q] = -1; if (m[q] === 1) majDeg(monde, X, q); } }
  const Lsp = Math.min(P.eperon, 60), Liso = Math.min(P.brinIsole, 60), lim = Math.max(Lsp, Liso);
  for (let tour = 0; tour < 2; tour++) {
    let nb = 0;
    for (let k = 0; k < nK; k++) {
      const t = K[k]; if (m[t] !== 1 || t === coeurSq) continue;
      const isolee = deg[t] === 0; m[t] = isolee ? 0 : m[t]; if (isolee) continue;      // cellule isolée (écrite à chaque fois : aucun chemin rare)
      if (deg[t] !== 1) continue;
      let nch = 0, prev = t, cur = ent0[t]; chemin[nch++] = t;
      while (cur >= 0 && deg[cur] === 2 && cur !== coeurSq && nch < lim) { chemin[nch++] = cur; const nx = ent0[cur] === prev ? ent1[cur] : ent0[cur]; prev = cur; cur = nx; }
      // éperon attaché à un site, une jonction ou au cœur, ou brin isolé (l'autre bout de degré 1) : lectures, comparaisons
      // et écritures faites à chaque fois, sans court-circuit (le premier brin isolé coupé d'une partie ne désoptimise pas
      // elaguer ; cahier du jalon 1, § 7.4, lot 0b, tâche 12)
      const cc = cur < 0 ? 0 : cur, dc = deg[cc], attache = (cur < 0) | (dc >= 3) | (cur === coeurSq), autreBout = (attache === 0) & (dc === 1);
      const courtE = nch < Lsp, courtI = nch + 1 < Liso, couper = attache ? courtE : autreBout ? courtI : false;
      if (!couper) continue;
      for (let a = 0; a < nch; a++) { m[chemin[a]] = 0; deg[chemin[a]] = 0; }
      m[cc] = autreBout ? 0 : m[cc]; deg[cc] = autreBout ? 0 : deg[cc];
      if (!autreBout && cur >= 0) majDeg(monde, X, cur);
      for (let a = 0; a < nch; a++) reamincir(monde, X, chemin[a]);
      if (!autreBout && cur >= 0) reamincir(monde, X, cur);
      nb++;
    }
    if (!nb) break;
  }
  let w = 0; for (let k = 0; k < nK; k++) { const q = K[k]; if (m[q]) K[w++] = q; }
  X.nK = w;
}

// Une coupe peut rendre simples des cellules voisines de l'éperon retiré ou de sa cellule d'attache (coin d'escalier,
// petite boucle sans aire collée à un site) : on les amincit à leur tour, avec la règle de legs d'amincir(), pour que le
// squelette reste mince — sans quoi une boucle sans aire compterait comme un cycle sans face. La pile ne contient
// jamais deux fois la même cellule (marque tampon) ; le cœur n'est jamais retiré ; un bout (une seule voisine) non plus.
function reamincir(monde, X, q0) {
  const { m, deg, par, X5, o8, C, tampon, L } = X, coeurSq = X.coeurSq, L1 = L + 1, L0 = L - 1, st = ++X.stTampon; let sp = 0;
  if (m[q0] === 1) { tampon[q0] = st; C[sp++] = q0; }
  for (let d = 0; d < 8; d++) { const n = q0 + o8[d]; if (m[n] === 1 && tampon[n] !== st) { tampon[n] = st; C[sp++] = n; } }
  while (sp > 0) {
    const q = C[--sp]; tampon[q] = 0;
    if (m[q] !== 1 || q === coeurSq) continue;
    const c = code8(m, q, L); if (!simple(X, m, q, L)) continue;
    const r = q + o8[LEG[c | X.coupe[q] << 8]];
    const bq = 5 * q, br = 5 * r;
    m[q] = 0; deg[q] = 0; par[q] = r; X5[br] += X5[bq]; X5[br + 1] += X5[bq + 1]; X5[br + 2] += X5[bq + 2]; X5[br + 3] += X5[bq + 3]; X5[br + 4] += X5[bq + 4];
    for (let d = 0; d < 8; d++) { const n = q + o8[d]; if (m[n] !== 1) continue; majDeg(monde, X, n); if (tampon[n] !== st) { tampon[n] = st; C[sp++] = n; } }
  }
}

// Longueur d'un lien direct entre une cellule-nœud et un site, laissée à calculer : elle est la distance de la cellule au
// centre du site, calculée par sectionSegment (un nombre décimal rendu par une fonction est mis en boîte quand elle n'est
// pas fondue dans son appelante : auCentre, appelée par tracer, allouait 16 octets par lien quand elle était compilée
// avant tracer ; essai R2 « tracer », contre-épreuve du lot 0b du jalon 2, défaut 1).
const AU_CENTRE = -1;
// Marche le long des cellules de degré 2 depuis le proto-nœud A0 (entité entA, vue depuis la première cellule q0).
// Longueur : somme de cordes entre points d'appui pris toutes les CORDE cellules (et aux deux bouts).
const CORDE = 4;
function marcher(monde, X, A0, entA, q0) {
  const ns = X.nS; if (ns >= X.CS) { X.debordeSegments++; return; }
  const { ent0, ent1, deg, noeud, vis, segCells, gX, gY } = X, L = X.L, stv = X.stVis, coeurSq = X.coeurSq; let pos = X.nSegCells;
  let ax, ay; if (entA >= 0) { ax = entA % L; ay = (entA / L) | 0; } else { ax = gX[-entA - 1]; ay = gY[-entA - 1]; }
  let prev = entA, cur = q0, len = 0, cnt = 0, Bn = -1, bx = 0, by = 0; X.scDeb[ns] = pos;
  for (;;) {
    vis[cur] = stv; segCells[pos++] = cur;
    if (++cnt === CORDE) { const x = cur % L, y = (cur / L) | 0; len += Math.sqrt((x - ax) * (x - ax) + (y - ay) * (y - ay)); ax = x; ay = y; cnt = 0; }
    const nx = ent0[cur] === prev ? ent1[cur] : ent0[cur];
    if (nx === AUCUN) break;                                                  // pas de suite : bout sans nœud (capacité débordée)
    if (nx < 0) { Bn = X.gNoeud[-nx - 1]; bx = gX[-nx - 1]; by = gY[-nx - 1]; break; }
    if (noeud[nx] >= 0 || vis[nx] === stv) { Bn = noeud[nx] >= 0 ? noeud[nx] : A0; bx = nx % L; by = (nx / L) | 0; break; }      // nœud, ou (sécurité) boucle refermée
    if (deg[nx] !== 2 || nx === coeurSq) break;                               // proto-nœud resté sans nœud (capacité débordée)
    prev = cur; cur = nx;
  }
  len += Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
  X.nSegCells = pos;
  if (Bn < 0) return;                     // l'autre bout n'a pas de nœud (capacité des nœuds débordée) : segment abandonné
  X.scFin[ns] = pos; X.sA[ns] = A0; X.sB[ns] = Bn; X.sLen[ns] = len; X.nS = ns + 1;
}

// 8. Proto-nœuds : un par site ancré, un par cellule de degré ≠ 2 (ou cœur).
// 9. Segments : marche le long des cellules de degré 2 entre deux proto-nœuds ; liens directs entre nœuds voisins.
export function tracer(monde, X) {
  const { m, K, deg, ent0, ent1, noeud, pnCell, pnSite, uf, gListe, gNoeud, vis, ent, L } = X, nK = X.nK, CN = X.CN, coeurSq = X.coeurSq, ngl = X.nSitesGraphe;
  let np = 0;
  for (let a = 0; a < ngl; a++) { const g = gListe[a]; if (np >= CN) { X.debordeNoeuds++; break; } gNoeud[g] = np; pnCell[np] = -1; pnSite[np] = g; uf[np] = np; np++; }
  for (let k = 0; k < nK; k++) {
    const q = K[k]; if (m[q] === 2) continue;
    if (deg[q] !== 2 || q === coeurSq) { if (np >= CN) { X.debordeNoeuds++; break; } noeud[q] = np; pnCell[np] = q; pnSite[np] = -1; uf[np] = np; np++; }
  }
  const stv = ++X.stVis; X.nS = 0; X.nSegCells = 0;
  for (let k = 0; k < nK; k++) {
    const q = K[k]; if (m[q] !== 1 || noeud[q] >= 0 || vis[q] === stv) continue;      // cellule de degré 2 non tracée
    const a = ent0[q], b = ent1[q];
    if (a < 0) { if (gNoeud[-a - 1] >= 0) marcher(monde, X, gNoeud[-a - 1], a, q); }
    else if (noeud[a] >= 0) marcher(monde, X, noeud[a], a, q);
    else if (b < 0) { if (gNoeud[-b - 1] >= 0) marcher(monde, X, gNoeud[-b - 1], b, q); }
    else if (noeud[b] >= 0) marcher(monde, X, noeud[b], b, q);
  }
  for (let k = 0; k < nK; k++) {
    const q = K[k]; if (m[q] !== 1 || noeud[q] >= 0 || vis[q] === stv) continue;      // anneau sans nœud : pseudo-nœud
    if (np >= CN) { X.debordeNoeuds++; break; }
    noeud[q] = np; pnCell[np] = q; pnSite[np] = -1; uf[np] = np; np++; vis[q] = stv; marcher(monde, X, noeud[q], q, ent0[q]);
  }
  // liens directs (aucune cellule intermédiaire) : nœud–nœud voisins, nœud–site
  let ns = X.nS; const pos = X.nSegCells, { scDeb, scFin, sA, sB, sLen } = X;
  for (let a = 0; a < np; a++) {
    const q = pnCell[a]; if (q < 0) continue;
    const ne2 = entites(monde, X, q);
    for (let b = 0; b < ne2; b++) {
      // voisine nœud ou site : les deux lectures et les comparaisons sont faites à chaque fois (un lien direct entre deux
      // nœuds voisins qu'une partie rencontre pour la première fois ne désoptimise pas tracer : vers le tic 1 000 de la
      // partie de référence, passe des structures comprise)
      const x = ent[b], site = x < 0, g = site ? -x - 1 : 0, nx = site ? -1 : noeud[x], dd = x - q, droit = (dd === 1) | (dd === L);
      let Bn = -1, len = 1;
      if (site) { Bn = gNoeud[g]; len = AU_CENTRE; } else if ((nx >= 0) & (x > q)) { Bn = nx; len = droit ? 1 : R2; }
      if (Bn < 0) continue; if (ns >= X.CS) { X.debordeSegments++; break; }
      scDeb[ns] = pos; scFin[ns] = pos; sA[ns] = a; sB[ns] = Bn; sLen[ns] = len; ns++;
    }
  }
  X.nS = ns; X.nProto = np;
}

function trouver(uf, x) { while (uf[x] !== x) { uf[x] = uf[uf[x]]; x = uf[x]; } return x; }

// Les calculs décimaux de l'assemblage sont faits par élément (proto-nœud, nœud, segment) dans les fonctions qui suivent :
// appelées des centaines de fois par passe, elles sont compilées dès les premières passes et le restent ; assembler,
// appelée une fois par passe, ne manie que des entiers, et ne met donc rien en boîte sur le tas quand le moteur la
// désoptimise (un nombre décimal lu ou calculé hors du code compilé est mis en boîte).
// Proto-nœud de cellule q fusionné dans le nœud r : position (somme), nombre, matière.
function ajouterAuNoeud(X, r, q) { const L = X.L; X.nX[r] += q % L; X.nY[r] += (q / L) | 0; X.nNb[r]++; X.nVol[r] += X.X5[5 * q + 2]; }
// Nœud v, de site g (−1 : aucun) : un site est au centre du gisement et porte la matière de ses cellules ; un autre
// nœud est au barycentre de ses proto-nœuds.
function fixerNoeud(X, v, g) {
  const { nX, nY, nVol, X5, gX, gY, siteDeb, siteCells } = X;
  if (g >= 0) {
    nX[v] = gX[g]; nY[v] = gY[g]; X.gNoeud[g] = v; let vol = nVol[v];
    for (let k = siteDeb[g]; k < siteDeb[g + 1]; k++) vol += X5[5 * siteCells[k] + 2];
    nVol[v] = vol; X.nCell[v] = X.gCentre[g];
  } else { nX[v] /= X.nNb[v]; nY[v] /= X.nNb[v]; }
}
// Matière des cellules d0..d1 d'un segment retiré, versée au nœud a, et ces cellules chaînées à celles du nœud.
// Le corps de la boucle est fait au moins une fois (sans effet si le segment n'a aucune cellule : il ajoute 0, et chaîne
// dans la case N, qui ne sert pas) : un segment interne qui porte des cellules, qu'une partie rencontre pour la première
// fois, ne désoptimise pas assembler (vers le tic 600 de la partie de référence ; cahier du jalon 1, § 7.4, lot 0b,
// tâche 12).
function verser(X, a, d0, d1) {
  const { nVol, X5, segCells, ncTete, ncSuiv } = X, N = X.N; let c = d0;
  do {
    const dedans = c < d1, q = segCells[dedans ? c : 0], v = X5[5 * q + 2]; nVol[a] += dedans ? v : 0;
    ncSuiv[dedans ? q : N] = ncTete[a]; ncTete[a] = dedans ? q : ncTete[a]; c++;
  } while (c < d1);
}
// Attributs du segment k rangé à la place w (extrémités pa, pb devenues a, b ; cellules d0..d1) : section moyenne,
// conductance harmonique, débit, largeur, volume, longueur prolongée jusqu'au centre d'un site.
// Sans branche : les deux voies (cellules du segment, ou à défaut celles des nœuds) et les deux prolongements sont
// calculés pour chaque segment, puis choisis. Un premier segment dont aucune cellule n'a de section, rencontré tard dans
// une partie (scène disque graine 1, vers le tic 6 400), désoptimisait la fonction (« Insufficient type feedback for
// generic keyed access ») ; interprétée, elle mettait en boîte 42 Kio par passe (correction 3 du lot A).
// (Exportée pour ses essais unitaires : tests/section-segment.test.mjs.)
// sectionSegment ne manie que des entiers (décision 91 b du cahier du jalon 2, J2-43 b, remède des décisions 60 et 66) :
// interprétée (avant : 12 Mo sur 264 passes de la partie de référence quand aucun compilateur ne la compile), chaque
// décimal qu'elle calculait était mis en boîte. Les sommes des cellules vont dans ACC_SECTION, un tampon du module alloué
// une fois (section, inverse des sections, débit, largeur, volume, puis la section de repli Tlo ; la simulation n'a qu'un
// fil), tenues par ajouterSection pour chaque cellule ; ecrireSection et longueurSegment écrivent les attributs. Les expressions et leur ordre sont ceux d'avant (valeurs identiques au bit près).
const ACC_SECTION = new Float64Array(6);
export function sectionSegment(X, k, w, pa, pb, a, b, d0, d1) {
  const { segCells, X5 } = X, acc = ACC_SECTION;
  let nh = 0; const nb = d1 - d0;
  acc[0] = 0; acc[1] = 0; acc[2] = 0; acc[3] = 0; acc[4] = 0;
  // section d'une cellule du squelette : sa conductance de veine ; à défaut (tissu sans veine, poche bouchée par la
  // fermeture), celle du tissu ; une cellule sans aucune conductance est sautée
  for (let c = d0; c < d1; c++) nh += ajouterSection(X5, 5 * segCells[c], acc);
  poserRepli(X, acc);
  ecrireSection(X.pnCell, X5, X.sD, X.sDs, X.sQ, X.sLarg, X.sVol, w, pa, pb, nh, nb, acc);
  longueurSegment(X, k, w, pa, pb, a, b);
}
// (les primitives de sectionSegment : appelées pour chaque cellule ou chaque segment, compilées tôt) ; 1 si la cellule a
// une section, 0 sinon
function ajouterSection(X5, o, acc) {
  const xv0 = X5[o], xt = X5[o + 4], x = xv0 > 0 ? xv0 : xt, a1 = x > 0 ? 1 : 0;
  acc[0] += x; acc[1] += 1 / (a1 === 1 ? x : 1) * a1; acc[2] += X5[o + 1]; acc[4] += X5[o + 2]; acc[3] += X5[o + 3];
  return a1;
}
// acc[5] = Tlo, la section de repli d'un segment sans section ni aux cellules ni aux nœuds
function poserRepli(X, acc) { acc[5] = X.Tlo; }
// (ecrireSection ne lit que des tableaux : l'objet de travail change de forme d'un monde à l'autre, et la fonction qui le
// lit est désoptimisée au premier appel avec le monde suivant ; ecrireSection, sans boucle, n'était pas recompilée avant la
// fin de la partie de mesure, et interprétée elle mettait ses décimaux en boîte : 294 octets par tic au détour)
function ecrireSection(pnCell, X5, sD, sDs, sQ, sLarg, sVol, w, pa, pb, nh, nb, acc) {
  const Tlo = acc[5], xd = acc[0], xi = acc[1], xq = acc[2], xl = acc[3], xv = acc[4];
  // à défaut (lien direct, ou segment dont aucune cellule n'a de section) : celle des cellules des nœuds
  const qa = pnCell[pa], qb = pnCell[pb], ia = 5 * (qa >= 0 ? qa : 0), ib = 5 * (qb >= 0 ? qb : 0);
  const da = X5[ia], qda = X5[ia + 1], db = X5[ib], qdb = X5[ib + 1];
  const oa = (qa >= 0) & (da > 0), ob = (qb >= 0) & (db > 0), c2 = oa + ob, c2v = c2 > 0 ? c2 : 1;
  let yd = 0, yq = 0; yd += oa === 1 ? da : 0; yq += oa === 1 ? qda : 0; yd += ob === 1 ? db : 0; yq += ob === 1 ? qdb : 0;
  const ydm = yd / c2v, yqm = yq / c2v, repli = c2 > 0 ? ydm : Tlo, repliQ = c2 > 0 ? yqm : 0;
  const hv = nh / (nh > 0 ? xi : 1), ds = nh > 0 ? hv : repli;
  const nbv = nb > 0 ? nb : 1, mD = xd / nbv, mQ = xq / nbv, mL = xl / nbv, avec = nb > 0, vide = nb === 0;
  sDs[w] = ds;
  sD[w] = avec ? mD : vide ? ds : sD[w]; sQ[w] = avec ? mQ : vide ? repliQ : sQ[w]; sLarg[w] = avec ? mL : vide ? 1 : sLarg[w];
  sVol[w] = xv;
}
function longueurSegment(X, k, w, pa, pb, a, b) {
  const { pnCell, pnSite, nSite, sLen, gX, gY } = X, L = X.L;
  // un lien direct de tracer entre une cellule-nœud (pa) et un site (pb) a pour longueur la distance de la cellule au
  // centre du site (AU_CENTRE : calculée ici, toujours, puis choisie)
  const l0 = sLen[k], gc = pnSite[pb], gcv = gc >= 0 ? gc : 0, qc = pnCell[pa], qcv = qc >= 0 ? qc : 0;
  const dxc = qcv % L - gX[gcv], dyc = ((qcv / L) | 0) - gY[gcv], lc = Math.sqrt(dxc * dxc + dyc * dyc);
  // un bout arrêté sur une cellule-nœud fusionnée dans un site est prolongé jusqu'au centre du site (écrit ici : une
  // fonction qui rend un nombre décimal le met en boîte quand elle n'est pas fondue dans son appelante)
  let len = l0 === AU_CENTRE ? lc : l0;
  const ga = nSite[a], gb = nSite[b], gav = ga >= 0 ? ga : 0, gbv = gb >= 0 ? gb : 0;
  const pa2 = pnCell[pa], pb2 = pnCell[pb], dxa = pa2 % L - gX[gav], dya = ((pa2 / L) | 0) - gY[gav];
  const dxb = pb2 % L - gX[gbv], dyb = ((pb2 / L) | 0) - gY[gbv];
  const la = Math.sqrt(dxa * dxa + dya * dya), lb = Math.sqrt(dxb * dxb + dyb * dyb);
  len += (ga >= 0) & (pnSite[pa] < 0) ? la : 0; len += (gb >= 0) & (pnSite[pb] < 0) ? lb : 0;
  sLen[w] = len;
}

// 10. Fusion des proto-nœuds reliés par un segment court (jamais deux sites, jamais un bout), nœuds et segments
//     définitifs avec leurs attributs de section, listes d'adjacence. Les cellules de chaque nœud (ses proto-nœuds et
//     ses segments internes) sont chaînées (ncTete, ncSuiv) : les démentis les lisent toutes (cahier du jalon 1, § 7.4,
//     restes du contrôle des structures).
export function assembler(monde, X) {
  const { deg, pnCell, pnSite, uf, pnId, nX, nY, nType, nSite, nDeg, nCell, nVol, nNb, sA, sB, scDeb, scFin, noeud, ncTete, ncSuiv } = X;
  const np = X.nProto, coeurSq = X.coeurSq, coeurSite = X.coeurSite, Lfus = X.P.fusion; let ns = X.nS;
  for (let k = 0; k < ns; k++) {
    if (scFin[k] - scDeb[k] > Lfus) continue; let a = trouver(uf, sA[k]), b = trouver(uf, sB[k]); if (a === b) continue;
    const ca = pnCell[sA[k]], cb = pnCell[sB[k]], da = deg[ca < 0 ? 0 : ca], db = deg[cb < 0 ? 0 : cb];         // lus sans court-circuit
    if (((ca >= 0) & (da === 1) & (ca !== coeurSq)) | ((cb >= 0) & (db === 1) & (cb !== coeurSq))) continue;         // un bout reste un bout
    const sa = pnSite[a] >= 0, sb = pnSite[b] >= 0, inf = b < a;    // comparaisons faites à chaque fois (aucune branche apprise à demi)
    if (sa && sb) continue;
    if (sb || (!sa && inf)) { const t = a; a = b; b = t; }                                                              // racine : le site, sinon le plus petit indice
    uf[b] = a;
  }
  // nœuds définitifs
  let nn = 0;
  for (let a = 0; a < np; a++) if (uf[a] === a) { pnId[a] = nn; nX[nn] = 0; nY[nn] = 0; nNb[nn] = 0; nDeg[nn] = 0; nVol[nn] = 0; nSite[nn] = pnSite[a]; nCell[nn] = pnCell[a]; ncTete[nn] = -1; nn++; }
  for (let a = 0; a < np; a++) {
    const r = pnId[trouver(uf, a)]; pnId[a] = r; const q = pnCell[a];
    if (q >= 0) { ajouterAuNoeud(X, r, q); if (q === coeurSq || nCell[r] < 0) nCell[r] = q; ncSuiv[q] = ncTete[r]; ncTete[r] = q; }
  }
  X.noeudCoeur = -1;
  for (let v = 0; v < nn; v++) { const g = nSite[v]; fixerNoeud(X, v, g); if (g >= 0 && g === coeurSite) X.noeudCoeur = v; }
  if (coeurSq >= 0 && noeud[coeurSq] >= 0) X.noeudCoeur = pnId[noeud[coeurSq]];
  // segments définitifs : on retire ceux qui sont internes à un nœud fusionné ; attributs de section
  let w = 0;
  for (let k = 0; k < ns; k++) {
    const pa = sA[k], pb = sB[k], a = pnId[pa], b = pnId[pb], d0 = scDeb[k], d1 = scFin[k];
    if (a === b && d1 - d0 <= Lfus) { verser(X, a, d0, d1); continue; }
    sectionSegment(X, k, w, pa, pb, a, b, d0, d1);
    sA[w] = a; sB[w] = b; scDeb[w] = d0; scFin[w] = d1; nDeg[a]++; nDeg[b]++; w++;
  }
  ns = w; X.nS = ns; X.nN = nn;
  for (let v = 0; v < nn; v++) nType[v] = nSite[v] >= 0 ? GISEMENT : nDeg[v] === 1 ? BOUT : nDeg[v] >= 3 ? JONCTION : nDeg[v] === 2 ? PASSAGE : ISOLE;
  // listes d'adjacence (CSR) : pour chaque nœud, ses segments et le nœud à l'autre bout (une boucle y figure deux fois)
  const { adjDeb, adjSeg, adjAutre } = X; let acc = 0;
  for (let v = 0; v < nn; v++) { adjDeb[v] = acc; acc += nDeg[v]; nNb[v] = adjDeb[v]; } adjDeb[nn] = acc;
  for (let k = 0; k < ns; k++) { const a = sA[k], b = sB[k]; adjSeg[nNb[a]] = k; adjAutre[nNb[a]++] = b; adjSeg[nNb[b]] = k; adjAutre[nNb[b]++] = a; }
}

/** Toute l'extraction, dans l'ordre (les étapes sont exportées une à une pour les essais). */
export function extraire(monde, X) {
  balayer(monde, X); masqueBrut(monde, X); fermer(monde, X); ancrer(monde, X); sections(monde, X);
  amincir(monde, X); elaguer(monde, X); tracer(monde, X); assembler(monde, X);
}
