// PLASMODE v2 — structures du réseau : l'API en lecture, pour l'interface et les lieux. Rien ici n'écrit dans le monde ;
// les objets rendus sont ceux de l'appelant (réutilisés d'un appel à l'autre), complétés au besoin. Une entrée invalide
// (rayon négatif ou NaN, coordonnée non finie, type inconnu, non entier ou hors bornes) lève une RangeError.

import { NT, TYPES, T_TRONC, typeDe, valeurAttribut } from './types.js';
import {
  E_INIT, E_NPISTES, E_PREMIER, E_TB, MESURES, M, DEBORDEMENTS, E_DEBORDE, E_DEBORDE_PASSE, NF, P_TYPE, P_NUM, P_T0, P_TVU, P_MANQUES,
  P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_PART, P_DEB, P_N, P_FORT, P_A,
} from './etat.js';

const visible = (Pi, b) => Pi[b + P_CONFIRME] !== 0 && Pi[b + P_LATENT] === 0 && Pi[b + P_ETEINTE] === 0;

// remplit o avec la piste de rang b (objet réutilisé : l'identifiant n'est refait que s'il change, les attributs sont
// dans o.a, refait seulement si le type change)
function remplir(monde, org, b, o) {
  const Pi = org.structPistes, ty = Pi[b + P_TYPE], Ty = TYPES[ty], num = Pi[b + P_NUM], deb = Pi[b + P_DEB], n = Pi[b + P_N];
  if (o.type !== Ty.nom || o.numero !== num || typeof o.id !== 'string') o.id = Ty.prefixe + num;
  o.numero = num; o.type = Ty.nom; o.classe = Ty.classes[Pi[b + P_CLASSE]];
  o.depuis = Pi[b + P_T0]; o.vu = Pi[b + P_TVU]; o.age = (monde.tic - Pi[b + P_T0]) * monde.dt; o.manques = Pi[b + P_MANQUES];
  o.fort = Pi[b + P_FORT] !== 0; o.partLissee = ty === T_TRONC ? Pi[b + P_PART] : null;
  if (!(o.cellules instanceof Int32Array) || o.cellules.buffer !== org.structCellules.buffer || o.cellules.byteOffset !== 4 * deb || o.cellules.length !== n)
    o.cellules = org.structCellules.subarray(deb, deb + n);
  o.nCellules = n;
  if (!o.a || o.aType !== Ty.nom) { o.a = {}; o.aType = Ty.nom; }
  for (let r = 0; r < Ty.attributs.length; r++) o.a[Ty.attributs[r]] = valeurAttribut(ty, r, Pi[b + P_A + r]);
  return o;
}

// objets mis de côté quand une sortie raccourcit, pour resservir quand elle rallonge (par tableau de sortie)
const RESERVES = new WeakMap();

/**
 * Remplit `sortie` avec les structures visibles de l'organisme (confirmées, y compris en sursis ; pas les latentes), dans
 * l'ordre des types puis de création : { id, numero, type, classe, depuis, vu (tics), age (s), manques, fort, partLissee,
 * nCellules, cellules (vue sur les indices de l'empreinte), a (attributs de la dernière observation) }. Rend leur nombre ;
 * `sortie.length` vaut ce nombre (rien d'un appel précédent n'y reste : les objets en trop sont mis de côté et
 * resservent quand la liste rallonge).
 */
export function lireStructures(monde, org, sortie) {
  const S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES]; let n = 0, reserve = RESERVES.get(sortie);
  for (let ty = 0; ty < NT; ty++) for (let k = 0; k < np; k++) {
    const b = k * NF; if (Pi[b + P_TYPE] !== ty || !visible(Pi, b)) continue;
    if (!sortie[n]) sortie[n] = reserve && reserve.length ? reserve.pop() : {};
    remplir(monde, org, b, sortie[n]); n++;
  }
  if (sortie.length > n) {
    if (!reserve) { reserve = []; RESERVES.set(sortie, reserve); }
    for (let k = sortie.length - 1; k >= n; k--) if (sortie[k] && typeof sortie[k] === 'object') reserve.push(sortie[k]);
    sortie.length = n;
  }
  return n;
}

/**
 * Remplit `sortie` avec le tableau de bord de la dernière passe (MESURES, etat.js ; null pour une mesure indéfinie ou
 * avant la première passe ; coeurSurReseau en booléen) et les débordements des capacités (cumul et dernière passe).
 */
export function tableauDeBord(monde, org, sortie) {
  const S = org.structEtat, init = S[E_INIT] !== 0;
  for (let k = 0; k < MESURES.length; k++) { const v = S[E_TB + k]; sortie[MESURES[k]] = init && v >= 0 ? v : null; }
  if (init && S[E_TB + M.coeurSurReseau] >= 0) sortie.coeurSurReseau = S[E_TB + M.coeurSurReseau] > 0;
  if (!sortie.debordements) sortie.debordements = {};
  if (!sortie.debordementsPasse) sortie.debordementsPasse = {};
  for (let d = 0; d < DEBORDEMENTS.length; d++) { sortie.debordements[DEBORDEMENTS[d]] = S[E_DEBORDE + d]; sortie.debordementsPasse[DEBORDEMENTS[d]] = S[E_DEBORDE_PASSE + d]; }
  return sortie;
}

/**
 * La structure visible dont une cellule de l'empreinte est la plus proche de (x, y), à distance au plus `rayon` (un
 * nombre positif ou nul, éventuellement infini) ; à égalité, la plus petite empreinte, puis le plus petit numéro (puis
 * l'ordre des types). Rend un objet comme ceux de lireStructures — `sortie` s'il est donné, réutilisé — ou null.
 */
export function structureSous(monde, org, x, y, rayon, sortie = null) {
  if (typeof rayon !== 'number' || !(rayon >= 0)) throw new RangeError(`structures : rayon invalide « ${rayon} »`);
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError(`structures : point invalide (${x}, ${y})`);
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, np = S[E_NPISTES], L = monde.L, r2 = rayon * rayon;
  let meilleure = -1, bd = Infinity, bn = 0, bnum = 0;
  for (let ty = 0; ty < NT; ty++) for (let k = 0; k < np; k++) {
    const b = k * NF; if (Pi[b + P_TYPE] !== ty || !visible(Pi, b)) continue;
    const deb = Pi[b + P_DEB], n = Pi[b + P_N]; let d = Infinity;
    for (let a = 0; a < n; a++) { const i = Ce[deb + a], dx = i % L - x, dy = ((i / L) | 0) - y, dd = dx * dx + dy * dy; if (dd < d) d = dd; }
    if (d > r2) continue;
    const num = Pi[b + P_NUM];
    if (meilleure < 0 || d < bd || (d === bd && (n < bn || (n === bn && num < bnum)))) { meilleure = b; bd = d; bn = n; bnum = num; }
  }
  return meilleure < 0 ? null : remplir(monde, org, meilleure, sortie || {});
}

/** Tic de la première confirmation d'une structure de ce type (nom, ou rang entier) pour l'organisme (−1 si jamais). */
export function premiereStructure(monde, org, type) {
  const t = typeof type === 'number' ? type : typeDe(type);
  if (!Number.isInteger(t) || t < 0 || t >= NT) throw new RangeError(`structures : type inconnu « ${type} »`);
  const S = org.structEtat; return S[E_INIT] ? S[E_PREMIER + t] : -1;
}
