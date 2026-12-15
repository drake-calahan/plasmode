// PLASMODE v2 — l'acquis du génome (cahier du jalon 3, partie 3 § 2.3 et § 5.2 ; lot E2).
//
// Chaque organisme tient `acquis` (org.acquis, Uint32 × 1, champ déclaré, corps.js) : un champ de bits de 32, bit
// 3·l + (a − 1) pour l'allèle a (1 à 3) du locus l (0 à 7 : 24 bits), puis bits 24 à 30 pour les greffes 1 à 7. Le
// sauvage (allèle 0) est toujours acquis : il n'a pas de bit. Une carte choisie à la pioche devient acquise, qu'elle
// s'exprime ou non ; une greffe offerte par la Fusion aussi ; `exprimer` n'accepte qu'une carte acquise (expression.js).
// Une carte : { locus, allele } ou { greffe } (numéro 1 à 7), comme les cartes de la pioche.

/** Le bit de la carte dans l'acquis (0 pour le sauvage, ou une carte hors des bornes). */
export function bitCarte(carte) {
  if (carte.greffe !== undefined && carte.greffe > 0) {
    const n = carte.greffe;
    return Number.isInteger(n) && n <= 7 ? 1 << (23 + n) : 0;
  }
  const l = carte.locus, a = carte.allele;
  if (!(Number.isInteger(l) && l >= 0 && l < 8 && Number.isInteger(a) && a >= 1 && a <= 3)) return 0;
  return 1 << (3 * l + a - 1); // décalage entier (au plus 30 : reste positif ; `**` est refusé par construire.mjs)
}

/** La carte est-elle acquise par `org` ? Le sauvage l'est toujours. */
export function estAcquis(org, carte) {
  const b = bitCarte(carte);
  if (b === 0) return carte.greffe === undefined || carte.greffe === 0 ? carte.allele === 0 : false;
  return ((org.acquis[0] >>> 0) & b) >>> 0 === b;
}

/** `org` acquiert la carte (rien pour le sauvage). */
export function acquerir(org, carte) {
  const b = bitCarte(carte);
  if (b !== 0) org.acquis[0] = ((org.acquis[0] >>> 0) | b) >>> 0;
}

/**
 * L'acquis à l'entrée d'un lieu de l'acte II, d'après l'état porté (Choix du lot E2) : `acquis` (un entier de 32 bits, 0
 * s'il manque), plus les allèles du génome `genome`, les cases de greffe `greffes` (ou null) et la carte en attente
 * `attente` (ou null) : ce qui est porté a été acquis. Rend l'entier, sans rien écrire.
 */
export function acquisDuPorte(acquis, genome, greffes, attente) {
  let a = Number.isInteger(acquis) && acquis >= 0 ? acquis >>> 0 : 0;
  const ou = b => { a = (a | b) >>> 0; };
  for (let l = 0; l < genome.length; l++) ou(bitCarte({ locus: l, allele: genome[l] }));
  if (greffes) for (let c = 0; c < greffes.length; c++) if (greffes[c] > 0) ou(bitCarte({ greffe: greffes[c] }));
  if (attente) ou(bitCarte(attente.greffe > 0 ? { greffe: attente.greffe } : attente));
  return a;
}
