// PLASMODE v2 — structures du réseau : les structures visibles du joueur (organisme 1) dans l'ordre de la Sélection, et
// le rang par cellule de la première qui la couvre (cahier du jalon 1, § 3.5, champs 15 et 4 de la trame), rangés à la
// passe des structures et recopiés par la trame (cahier du jalon 2, § 0.10, décision 59 : J2-43 b, « ecrireStructures
// sort de la trame (écrite à la passe des structures, copiée par la trame) »).
//
// Pourquoi ici : la trame est écrite à chaque tic ; compilée avant que le joueur n'ait une structure confirmée, son tri
// était désoptimisé à la première (duelMiroir, vers le tic 1 800), puis au premier départage de puces (vers 3 100). La
// passe, elle, est chauffée une fois par processus sur un monde dessiné où les structures naissent, se confirment,
// s'éclipsent et finissent (chauffe.js) : ce rangement y tourne avec elle, sur de vraies pistes, et la trame ne fait plus
// que deux copies de tableaux typés.
//
// Ce n'est pas un état : il se déduit des pistes de l'organisme 1 (seule la passe les change), et il est refait après une
// restauration et après une copie de monde (installation.js). Le calcul est celui de l'ancienne écriture de la trame, au
// bit près : structures confirmées, ni latentes ni éteintes, rangées par cleSelection (tri par insertion sur la clé,
// départage par l'ordre des pistes), 64 au plus ; puce = cellule de l'empreinte la plus proche du barycentre (en entiers,
// départage par indice) ; rang par cellule de la première qui la couvre. Sans allocation.

import { ST_LIGNES, ST_LARGEUR, VIDE, cleSelection, coderStructure, coderEtat } from '../trame-format.js';
import { TYPES, NT } from './types.js';
import { NF, E_NPISTES, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A } from './etat.js';

const RANG_LONGUEUR = Int32Array.from(TYPES, T => T.attributs.indexOf('longueur'));

/** Remet la sélection à vide : aucune ligne, aucun rang. */
export function viderSelection(X) {
  const st = X.selLignes;
  X.selRang.fill(0); X.selN = 0;
  for (let r = 0; r < ST_LIGNES; r++) { const o = ST_LARGEUR * r; st[o] = VIDE; st[o + 1] = 0; st[o + 2] = 0; st[o + 3] = 0; st[o + 4] = 0; }
}

/**
 * Range la sélection de `org` (l'organisme 1) dans X : X.selLignes (Int32Array(64·5), les lignes du champ 15), X.selRang
 * (Uint8Array(N), le champ 4 : le premier rang qui couvre la cellule, la puce de chaque structure portant le sien,
 * décision 91 a) et X.selN (le nombre de structures visibles, au-delà de 64 compris : la trame compte les
 * tronquées).
 */
export function rangerSelection(X, org) {
  const st = X.selLignes, rg = X.selRang, Pi = org.structPistes, S = org.structEtat, Ce = org.structCellules, W = X.L;
  const np = S[E_NPISTES], cles = X.selCles, pistes = X.selPistes;
  rg.fill(0);
  let n = 0;
  for (let k = 0; k < np; k++) {
    const b = k * NF;
    if (Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
    const t = Pi[b + P_TYPE], cle = t >= 0 && t < NT ? cleSelection(t, Pi[b + P_NUM]) : Infinity;
    let a = n++;
    while (a > 0 && cles[a - 1] > cle) { cles[a] = cles[a - 1]; pistes[a] = pistes[a - 1]; a--; }
    cles[a] = cle; pistes[a] = b;
  }
  X.selN = n;
  const m = n < ST_LIGNES ? n : ST_LIGNES;
  for (let r = m - 1; r >= 0; r--) {
    const b = pistes[r], deb = Pi[b + P_DEB], nc = Pi[b + P_N];
    for (let a = 0; a < nc; a++) rg[Ce[deb + a]] = r + 1;
  }
  for (let r = 0; r < m; r++) {
    const b = pistes[r], t = Pi[b + P_TYPE], deb = Pi[b + P_DEB], nc = Pi[b + P_N], o = ST_LARGEUR * r;
    let sx = 0, sy = 0;
    for (let a = 0; a < nc; a++) { const i = Ce[deb + a]; sx += i % W; sy += (i / W) | 0; }
    let puce = -1, bd = Infinity;
    for (let a = 0; a < nc; a++) {
      const i = Ce[deb + a], ex = nc * (i % W) - sx, ey = nc * ((i / W) | 0) - sy, d = ex * ex + ey * ey;
      if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; }
    }
    const rl = RANG_LONGUEUR[t], longueur = rl >= 0 ? Math.round(Pi[b + P_A + rl]) : nc;
    st[o] = Pi[b + P_NUM]; st[o + 1] = coderStructure(t, Pi[b + P_CLASSE]);
    st[o + 2] = puce < 0 ? -1 : puce % W; st[o + 3] = puce < 0 ? -1 : (puce / W) | 0;
    st[o + 4] = coderEtat(Pi[b + P_MANQUES] > 0, longueur);
  }
  // (décision 91 a) la puce de chaque structure porte son rang au champ 4, même couverte par une structure d'avant (un Pont
  // posé sur un Tronc) ; deux puces sur la même cellule : le premier rang
  for (let r = m - 1; r >= 0; r--) { const o = ST_LARGEUR * r; if (st[o + 2] >= 0) rg[st[o + 3] * W + st[o + 2]] = r + 1; }
  for (let r = m; r < ST_LIGNES; r++) { const o = ST_LARGEUR * r; st[o] = VIDE; st[o + 1] = 0; st[o + 2] = 0; st[o + 3] = 0; st[o + 4] = 0; }
}

/** La sélection du monde, refaite depuis les pistes de son organisme 1 (après une restauration ou une copie). */
export function refaireSelection(monde, X) {
  const org = monde.organismes.length > 1 ? monde.organismes[1] : null;
  if (org !== null && org.structPistes !== undefined) rangerSelection(X, org); else viderSelection(X);
}
