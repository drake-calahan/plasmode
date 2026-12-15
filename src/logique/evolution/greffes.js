// PLASMODE v2 — les greffes et leurs exclusions (cahier du jalon 3, partie 3 § 2.1 et § 2.4 ; lot E1, puis E2 pour
// l'expression).
//
// Une greffe est la carte d'une souche : numéro 1 à 7 (GREFFE_MAX), gardé d'un jalon à l'autre. L'acte II en a trois
// (GREFFES) : 1 Arborescence (Azur, souche 2), 2 Trésor gonflé (Carmin, souche 3), 3 Symbiose (Lichen, souche 4) ; les
// numéros 4 à 7 (Lenteur du Léviathan, Essaimage de la Moisissure, Paroi commune du Biofilm, Canalisation de l'Égout)
// viennent avec leur souche, au J4 et au J5 (aucun terme sans emploi : décision 59 du J3). Une greffe portée est un jeu,
// comme un allèle : elle pose des places (`valeurs`) et en multiplie (`facteurs` : l'entretien des veines de
// l'Arborescence, 0,85, se multiplie avec celui de l'Arythmie, 1,15, qu'elle n'exclut pas). L'organisme porte ses greffes
// dans org.greffes (Uint8 × 2 : les cases 9 et 10 du génome ; 0 : case vide ; champ déclaré, corps.js).
//
// EXCLUSIONS (§ 2.4) : pour chaque greffe, les (locus, allèle) et les greffes avec lesquels elle est exclue ; la table se
// lit dans les deux sens (exclue). Arborescence : Plasticité 1 à 3, Canalisation (7) ; Symbiose : Phototrophe (4, 3) ;
// Trésor gonflé : rien. « Ne double jamais un locus porté » : une greffe dont l'effet reprend un locus a ce locus dans sa
// liste ; pour l'acte II, seules ces trois lignes jouent.

/** Le plus grand numéro de greffe (7 : Canalisation, J5). */
export const GREFFE_MAX = 7;

/** Les greffes de l'acte II, par numéro. */
export const GREFFES = Object.freeze([
  { numero: 1, nom: 'Arborescence', souche: 2, acte: 2, valeurs: { greffeArbo: 1 }, facteurs: { entretienVeine: 0.85 } },
  { numero: 2, nom: 'Trésor gonflé', souche: 3, acte: 2, valeurs: { greffeTresor: 1, plafondTresor: 1.5, poussee: 60 }, facteurs: {} },
  { numero: 3, nom: 'Symbiose', souche: 4, acte: 2, valeurs: { greffeSymbiose: 1, morsure: 0.5 }, facteurs: {} },
].map(g => Object.freeze({ ...g, valeurs: Object.freeze(g.valeurs), facteurs: Object.freeze(g.facteurs) })));

const PAR_NUMERO = new Array(GREFFE_MAX + 1).fill(null);
for (const g of GREFFES) PAR_NUMERO[g.numero] = g;

/** La greffe de numéro `n`, ou null (0, un numéro réservé à un jalon suivant, hors de 1 à 7). */
export function greffe(n) { return Number.isInteger(n) && n >= 1 && n <= GREFFE_MAX ? PAR_NUMERO[n] : null; }

/** Aucune greffe portée (org.greffes absent, ou ses deux cases vides) ? */
export function sansGreffe(greffes) {
  if (greffes === undefined || greffes === null) return true;
  for (let c = 0; c < greffes.length; c++) if (greffes[c] !== 0) return false;
  return true;
}

/**
 * Pose dans le jeu `sortie` (disposition `PC` d'alleles.js) les places de la greffe de numéro `n` : ses valeurs, puis
 * ses facteurs. Rien pour une case vide ou un numéro sans greffe. Sans allocation.
 */
export function appliquerGreffe(n, sortie, PC) {
  const g = greffe(n); if (g === null) return;
  for (const nom in g.valeurs) sortie[PC[nom]] = g.valeurs[nom];
  for (const nom in g.facteurs) sortie[PC[nom]] *= g.facteurs[nom];
}

/** La table d'exclusion du § 2.4, par numéro de greffe : { alleles: [[locus, allèle]…], greffes: [numéro…] }. */
export const EXCLUSIONS = Object.freeze({
  1: Object.freeze({ alleles: Object.freeze([[0, 1], [0, 2], [0, 3]].map(Object.freeze)), greffes: Object.freeze([7]) }),
  2: Object.freeze({ alleles: Object.freeze([]), greffes: Object.freeze([]) }),
  3: Object.freeze({ alleles: Object.freeze([[4, 3]].map(Object.freeze)), greffes: Object.freeze([]) }),
});

// la ligne de la greffe n (vide pour une greffe sans ligne à l'acte II)
const VIDE = Object.freeze({ alleles: Object.freeze([]), greffes: Object.freeze([]) });
const ligne = n => EXCLUSIONS[n] ?? VIDE;

// la greffe a et la greffe b s'excluent-elles (dans un sens ou dans l'autre) ?
function greffesExclues(a, b) {
  if (a === 0 || b === 0 || a === b) return false;
  return ligne(a).greffes.includes(b) || ligne(b).greffes.includes(a);
}
// la greffe n et l'allèle (locus, allele) s'excluent-ils ?
function greffeAllele(n, locus, allele) {
  if (n === 0 || allele === 0) return false;
  for (const [l, a] of ligne(n).alleles) if (l === locus && a === allele) return true;
  return false;
}

/**
 * La carte `carte` ({ locus, allele } ou { greffe }) est-elle exclue par ce que porte `org` (org.genome, org.greffes) ?
 * Une greffe : exclue par un allèle porté ou une greffe portée de sa ligne, ou par une greffe portée dont la ligne la
 * nomme. Un allèle : exclu par une greffe portée dont la ligne le nomme (l'autre sens, § 2.4 point 3) ; le sauvage
 * ne l'est jamais. L'allèle porté au locus de la carte ne compte pas : la carte le remplace.
 */
export function exclue(org, carte) {
  const genome = org.genome, greffes = org.greffes ?? null, nG = greffes === null ? 0 : greffes.length;
  if (carte.greffe !== undefined && carte.greffe > 0) {
    const n = carte.greffe;
    for (let l = 0; l < genome.length; l++) if (greffeAllele(n, l, genome[l])) return true;
    for (let c = 0; c < nG; c++) if (greffesExclues(n, greffes[c])) return true;
    return false;
  }
  for (let c = 0; c < nG; c++) if (greffeAllele(greffes[c], carte.locus, carte.allele)) return true;
  return false;
}
