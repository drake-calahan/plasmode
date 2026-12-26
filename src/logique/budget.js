// PLASMODE v2 — le budget du pouls (sprint S1, docs/v2/s1/SPEC.md, § 2.17 ; lot S1-1c) : les colonnes du champ 49 de la
// trame (trame-format.js, BP_*), écrites à la fin de chaque pouls (tic ≡ 59 mod 60), au bout de l'étape observateur : l'état
// du tic entier, celui que la trame montre. Aucune règle ne les lit : la logique range ici ce qu'elle compte déjà.
//
// Revenu, entretien et surplus de S : ceux du bilan du dernier pouls (org.etat.bilan, bilan.js), tels qu'affichés (entiers,
// l'entretien négatif). P stocké et P en Citerne : stockCompte (lieux/objectifs-acte2.js), la fonction même de l'objectif
// `stock` de Carmin, à tout lieu à deux nutriments. P pourri : ce que cumul.perissable a pris depuis la fin de pouls d'avant.
// Trésor plein : les pouls d'affilée où le trésor S du cœur de rang 0 finit à 90 % de son plafond au moins (0 sans plafond).
//
// État : org.etatJ2.budget, les 8 colonnes puis le cumul de P pourri lu à la dernière fin de pouls. Il est porté par
// l'instantané ; l'empreinte ne le lit pas (monde.js, partiesJ2) : il se déduit du reste, et les journaux d'avant S1 gardent
// la leur. Une sauvegarde d'avant ce lot repart du cumul du moment (corps.js, installerEtatJ2).

import { stocksComptes } from './lieux/objectifs-acte2.js';
import { plafondCoeur } from './coeur.js';
import { BP_REVENU, BP_ENTRETIEN, BP_SURPLUS, BP_STOCK_P, BP_POURRI_P, BP_CITERNE_P, BP_PLEIN, BP_LARGEUR } from './trame-format.js';

const JOUEUR = 1, PULSE = 60, PART_PLEIN = 0.9;
/** Le rang du cumul de P pourri dans org.etatJ2.budget, après les colonnes de la trame. */
export const BUDGET_CUMUL = BP_LARGEUR, BUDGET_TAILLE = BP_LARGEUR + 1;
// Une fonction appelée une fois par pouls resterait longtemps interprétée, et l'interpréteur met en boîte chaque décimal :
// les premiers tics font donc le même calcul à blanc, dans un tableau de travail (comme ESSAIS_ANNONCE, coeur.js).
const ESSAIS = 600;

export function installerBudget(monde) {
  monde.travail.budget = { essais: ESSAIS, brouillon: new Array(BUDGET_TAILLE).fill(0.5), stocks: new Float64Array(2) };
}

/** À la fin de chaque tic (étape observateur) : écrit le budget du joueur à la fin du pouls. */
export function ecrireBudget(monde) {
  const T = monde.travail.budget, fin = monde.tic % PULSE === PULSE - 1, org = monde.organismes[JOUEUR];
  if ((!fin && T.essais === 0) || org === undefined) return;
  if (!fin) T.essais--;
  calculerBudget(monde, org, fin ? org.etatJ2.budget : T.brouillon, T.stocks);
}

function calculerBudget(monde, org, b, stocks) {
  const B = org.etat.bilan, coeurs = org.etat.coeurs, H = coeurs.length > 0 ? coeurs[0] : null;
  b[BP_REVENU] = B.termes[0]; b[BP_ENTRETIEN] = B.termes[1]; b[BP_SURPLUS] = B.surplus[0];
  if (monde.K > 1) {
    const c = org.etat.cumul.perissable[1];
    stocksComptes(monde, org, 1, stocks);
    b[BP_STOCK_P] = stocks[0]; b[BP_CITERNE_P] = stocks[1];
    b[BP_POURRI_P] = c - b[BUDGET_CUMUL]; b[BUDGET_CUMUL] = c;
  }
  const plafond = H !== null ? plafondCoeur(monde, org, 0, 0) : Infinity;
  b[BP_PLEIN] = H !== null && plafond < Infinity && H.tresor[0] >= PART_PLEIN * plafond ? b[BP_PLEIN] + 1 : 0;
}
