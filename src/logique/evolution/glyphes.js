// PLASMODE v2 — glyphes et contre-allèles (cahier du jalon 3, partie 3 § 2.10 ; lot E1).
//
// - Glyphes : les allèles des locus Paroi, Rythme, Métabolisme et Reproduction (LOCUS_GLYPHES), ce qu'une souche montre
//   d'elle. glyphes(org) les rend codés sur 2 bits, dans cet ordre (Paroi bits 0-1, Rythme 2-3, Métabolisme 4-5,
//   Reproduction 6-7 ; **Choix** de rangement : le cahier dit « codés sur 2 bits » sans l'ordre). glyphesCommuns(a, b)
//   compte les locus de glyphe où a et b portent le même allèle (le sauvage compte) : la Fusion de la partie 2 le lit
//   contre glyphesFusion (3, ou 2 sous l'Anastomose). La trame les montre dans la colonne SO_ALLELES du champ 23
//   (trame.js : bits 2-3 Rythme et 6-7 Paroi, 8-9 Métabolisme et 10-11 Reproduction).
// - Contre-allèle : le contre d'une famille de marques est l'allèle qui bat l'archétype de cette famille au moins 60 %
//   du temps (table assets/arene/contres.json, lot E7 : { reseau, predation, alliance, sobriete } → { locus, allele } ou
//   null). Une rivale qui revient (déjà rencontrée dans la campagne) reçoit, au chargement, le contre de la famille
//   dominante du joueur (argmax de s_c sur son profil de campagne), s'il existe ; il remplace l'allèle de son locus.
//   Exploration et Apprentissage n'ont pas d'archétype, donc pas de contre. Sans offre (tous les s_c nuls), aucune
//   famille ne domine ; à égalité, la première dans l'ordre du profil (**Choix** ; le cahier ne départage pas).

import { L_PAROI, L_RYTHME, L_METABOLISME, L_REPRODUCTION } from './genome.js';
import { profilFin } from './marques.js';
import { CATEGORIES_FIN } from '../corps.js';

/** Les locus des glyphes, dans l'ordre du codage de glyphes(org). */
export const LOCUS_GLYPHES = Object.freeze([L_PAROI, L_RYTHME, L_METABOLISME, L_REPRODUCTION]);

/** Les allèles des 4 locus de glyphe de `org` (org.genome), codés sur 2 bits chacun (voir l'en-tête). */
export function glyphes(org) {
  const g = org.genome;
  return (g[L_PAROI] & 3) | (g[L_RYTHME] & 3) << 2 | (g[L_METABOLISME] & 3) << 4 | (g[L_REPRODUCTION] & 3) << 6;
}

/** Le nombre de locus de glyphe où `a` et `b` portent le même allèle (0 à 4). */
export function glyphesCommuns(a, b) {
  let n = 0;
  for (let k = 0; k < LOCUS_GLYPHES.length; k++) { const l = LOCUS_GLYPHES[k]; n += a.genome[l] === b.genome[l] ? 1 : 0; }
  return n;
}

/** Les familles qui ont un archétype, donc un contre : leur nom dans contres.json, par catégorie du profil (0 à 5). */
export const FAMILLES_CONTRE = Object.freeze(['reseau', 'predation', 'alliance', null, 'sobriete', null]);

/**
 * Pose sur la rivale `rivale` (numéro d'organisme) le contre de la famille dominante du joueur (organisme 1), lu dans
 * `contres` ({ reseau, predation, alliance, sobriete } → { locus, allele } ou null ; null : aucune table). Rend le contre
 * posé, ou null. Appelée au chargement du lieu d'une rivale qui revient (hors du tic).
 */
export function appliquerContre(monde, rivale, contres) {
  const joueur = monde.organismes[1], r = monde.organismes[rivale];
  if (contres === null || contres === undefined || joueur === undefined || r === undefined) return null;
  const s = profilFin(joueur.profil, new Float64Array(CATEGORIES_FIN));
  let c = -1;
  for (let k = 0; k < CATEGORIES_FIN; k++) if (s[k] > 0 && (c < 0 || s[k] > s[c])) c = k;
  if (c < 0) return null;
  const famille = FAMILLES_CONTRE[c], x = famille === null ? null : contres[famille] ?? null;
  if (x === null) return null;
  r.genome[x.locus] = x.allele;
  return { locus: x.locus, allele: x.allele };
}
