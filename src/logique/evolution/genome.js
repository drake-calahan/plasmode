// PLASMODE v2 — le génome (cahier du jalon 2, § 3.10.14 ; lot E). Huit locus, chacun de 0 (sauvage) à 3, dans
// org.genome (Uint8 × 8, champ déclaré du J2 : corps.js, installerEtatJ2). Azur a le génome sauvage et sa règle. Le
// génome ne change qu'à l'expression (expression.js) ; la pioche pose une expression en attente (pioche.js).

import { hache } from '../alea.js';

/** Les 8 locus du génome (org.genome, Uint8 × 8). */
export const LOCUS = 8;
/** Les noms des locus, dans l'ordre de org.genome (sans accent : ce sont des identifiants). */
export const NOMS_LOCUS = Object.freeze(['plasticite', 'rythme', 'largeur', 'paroi', 'metabolisme', 'memoire', 'conduction', 'reproduction']);
export const L_PLASTICITE = 0, L_RYTHME = 1, L_LARGEUR = 2, L_PAROI = 3, L_METABOLISME = 4, L_MEMOIRE = 5, L_CONDUCTION = 6, L_REPRODUCTION = 7;
/** L'allèle sauvage de chaque locus. */
export const SAUVAGE = 0;
/** Le plus grand numéro d'allèle d'un locus. */
export const ALLELE_MAX = 3;

/**
 * hash32 à deux ou trois entiers (cahier, § 3.10.14 : tirage de la pioche, période de l'Arythmie) : chaînage du hachage
 * entier d'alea.js, hash32(a, b, c) = hache(c, hache(b, a)). **Choix** de la forme : le cahier nomme hash32 sans l'écrire.
 */
export function hash32(a, b, c) {
  const h = hache(b | 0, a | 0);
  return c === undefined ? h : hache(c | 0, h);
}

/** Le génome est-il sauvage (tous les locus à 0) ? */
export function estSauvage(genome) {
  for (let l = 0; l < LOCUS; l++) if (genome[l] !== SAUVAGE) return false;
  return true;
}
