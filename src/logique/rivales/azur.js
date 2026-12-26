// PLASMODE v2 — la règle d'Azur (cahier du jalon 2, § 3.10.8 ; J2-12 a et b ; lot R). Azur ne fusionne jamais ses fronts
// et ne relie jamais un fragment délié :
// - une cellule libre ne naît pour Azur que si ses voisines d'Azur, lues dans l'ordre E, SE, S, SO, O, NO, N, NE et en
//   cercle, forment un seul arc non vide (révision 3, modèle formel § 11) ;
// - une naissance qui toucherait deux corps d'Azur est refusée.
// La règle passe par le point d'appel naissancePermise de croissance.js (§ 3.11), qu'installerRegles pose. Elle ne vaut que
// pour un organisme de souche 2 (org.etatJ2.souche) ; toute autre souche naît selon les règles du J1.
// **Choix** (non écrits par le cahier) : l'anneau complet (8 voisines d'Azur) compte pour un arc, sans bout (il ne ferme
// aucune boucle ; il ne peut d'ailleurs pas naître de naissances sous cette règle) ; une voisine compte dès qu'elle est
// une cellule d'Azur, que le pas diagonal soit ouvert ou non ; l'étiquette de corps 0 (cellule pas encore comptée par
// composerCorps) ne compte pour aucun corps.
// Sans allocation : lectures de tableaux typés seulement.

/** La souche d'Azur, telle que le champ 23 la code. */
export const SOUCHE_AZUR = 2;

// décalages (dx, dy) de l'anneau, dans l'ordre E, SE, S, SO, O, NO, N, NE
const AX = [1, 1, 0, -1, -1, -1, 0, 1], AY = [0, 1, 1, 1, 0, -1, -1, -1];

/** Nombre d'arcs que forment, autour de la cellule i, les voisines de l'organisme o (0 : aucune ; l'anneau plein : 1). */
export function arcsAzur(monde, o, i) {
  const L = monde.L, proprio = monde.proprio;
  let arcs = 0, prec = proprio[i + AY[7] * L + AX[7]] === o ? 1 : 0, premier = 0;
  for (let d = 0; d < 8; d++) {
    const v = proprio[i + AY[d] * L + AX[d]] === o ? 1 : 0;
    if (d === 0) premier = v;
    arcs += (v === 1) & (prec === 0) ? 1 : 0;
    prec = v;
  }
  return arcs === 0 && premier === 1 ? 1 : arcs;
}

/** Les voisines de l'organisme o autour de i appartiennent-elles à plus d'un corps (étiquettes de corps non nulles) ? */
export function touchePlusieursCorps(monde, o, i) {
  const L = monde.L, proprio = monde.proprio, corps = monde.corps;
  let c0 = 0;
  for (let d = 0; d < 8; d++) {
    const j = i + AY[d] * L + AX[d];
    if (proprio[j] !== o) continue;
    const c = corps[j];
    if (c === 0) continue;
    if (c0 === 0) c0 = c; else if (c !== c0) return true;
  }
  return false;
}

// (décision 200, prototype, volet A1) la règle se lève sur le passage de son second chemin (un Relier, épingle de type 7), ou partout quand elle double
// ses bras (etatJ2.roue.soude, posé par rivale.js)
function soudeIci(org, i) {
  if (org.etatJ2.roue !== undefined && org.etatJ2.roue.soude === 1) return true;
  const I = org.etat.intentions;
  for (let a = 0; a < I.length; a++) if (I[a].type === 7 && I[a].chemin.includes(i)) return true;
  return false;
}

/**
 * Point d'appel naissancePermise (croissance.js, étape 9) : la cellule libre i peut-elle naître pour l'organisme o ?
 * Vrai pour toute souche autre qu'Azur ; pour Azur, un seul arc de voisines d'Azur et un seul corps touché.
 */
export function naissanceAzur(monde, o, i) {
  const org = monde.organismes[o];
  if (org === undefined || org.etatJ2 === undefined || org.etatJ2.souche !== SOUCHE_AZUR) return true;
  if (monde.etatJ2.lieu.roue200 !== undefined && soudeIci(org, i)) return true;
  return arcsAzur(monde, o, i) === 1 && !touchePlusieursCorps(monde, o, i);
}

/**
 * La règle d'Azur rejugée à l'application de chaque naissance (contre-épreuve du lot R, D4 ; second passage du J2) :
 * compose le point d'appel arbitrageNaissance `suivant` (croissance.js, phase 2 : les naissances par indice croissant,
 * l'état présent comprenant celles déjà faites au même tic) avec naissanceAzur. Rend une fonction (monde, i, o1, o2) qui
 * rend le gagnant de `suivant`, ou 0 si ce gagnant est d'Azur et que sa naissance en i n'est plus permise sur l'état
 * présent. Créée une fois, à l'installation des règles (aucune fermeture au tic). Le branchement (regles.js, point d'appel
 * arbitrageNaissance) est au lot 0a.
 */
export function arbitrageAzur(suivant) {
  return function arbitrageEtAzur(monde, i, o1, o2) {
    const g = suivant(monde, i, o1, o2);
    return g !== 0 && !naissanceAzur(monde, g, i) ? 0 : g;
  };
}
