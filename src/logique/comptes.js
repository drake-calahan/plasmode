// PLASMODE v2 — les comptes du gain (décision 194 b du J3, cahier § 0.76 ; lot T2b-3a) : les colonnes du champ 55 de la trame (trame-format.js, CG_*). Le bilan du pouls (bilan.js) donne huit
// lignes ; aucune ne dit quel flocon nourrit un corps quand un autre y mange aussi, ni ce qu'une coupe, l'usure, un morceau coupé ou le scalpel lui ont ôté. La règle qui prend un S le compte ici,
// dans la même quantité que le cumul du bilan. Aucune règle ne les lit : une partie n'en change pas.
//
// État : org.etatJ2.comptes, une liste de COMPTES_TAILLE nombres : les colonnes du pouls en cours ; celles du dernier pouls fini, que la trame porte ; puis le cédé et le reçu du contact à la
// dernière fin de pouls (leurs cumuls existent déjà : contact.js). Portée par l'instantané ; l'empreinte ne la lit pas (monde.js, partiesJ2), comme le budget. Une sauvegarde d'avant ce lot repart
// des cumuls du moment (corps.js, installerEtatJ2) : le pouls où elle reprend ne compte que sa fin.

import { CG_LARGEUR, CG_NB_FLOCONS, CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CAUSES_RUPTURE } from './trame-format.js';

const CEDE = 2 * CG_LARGEUR, RECU = CEDE + 1;
/** La longueur de org.etatJ2.comptes. */
export const COMPTES_TAILLE = RECU + 1;
/** Des comptes neufs, tous nuls ; à virgule dès le départ, comme les autres listes de l'état (corps.js, etatOrganisme). */
export const comptesNeufs = () => Array.from({ length: COMPTES_TAILLE }, () => 0.5).fill(0);

/** À la fin du transport d'un nutriment dans un corps : verse le sucre qu'il a tiré de chaque gisement (T.extraitPar, posé par retenue.js, par numéro du monde), oublie un autre nutriment, et remet à 0. */
export function verserFlocons(monde, org, k) {
  const X = monde.travail.extraitPar, C = org.etatJ2.comptes, n = monde.etat.gisements.length, garde = k === 0 ? 1 : 0;
  for (let g = 1; g < n; g++) { const x = X[g], a = g <= CG_NB_FLOCONS ? g - 1 : CG_NB_FLOCONS - 1, c = C[a]; C[a] = c + garde * x; X[g] = 0; }
}

// la colonne de ce qui tombe au sol avec une cellule, d'après la règle qui la tue (rupture.js, causeMort) : toute cause que la table ne nomme pas est une cellule morte sans voisine
const COLONNE = new Uint8Array(16).fill(CG_ISOLEE);
COLONNE[CAUSES_RUPTURE.coupe] = CG_COUPE; COLONNE[CAUSES_RUPTURE.coupeEtrangere] = CG_COUPE_ELLE;
/** La colonne des S qu'une mort laisse au sol en ce moment. */
export const colonneSol = monde => COLONNE[monde.travail.rupture.etat[1] & 15];

/** Fin du pouls (bilan.js, au même tic que les lignes du champ 18) : le pouls en cours devient le dernier, et repart de 0. Calculé à chaque tic, écrit à la fin seulement (`f` : 1 ou 0). */
export function clorePouls(org, f) {
  const C = org.etatJ2.comptes, x = org.etatJ2.contact, cede = x.cede[0], recu = x.recu[0], c0 = C[CEDE], r0 = C[RECU];
  C[CG_CEDE] = cede - c0; C[CG_PRIS] = recu - r0;
  for (let c = 0; c < CG_LARGEUR; c++) { const v = C[c], w = C[CG_LARGEUR + c]; C[CG_LARGEUR + c] = f === 1 ? v : w; C[c] = f === 1 ? 0 : v; }
  C[CEDE] = f === 1 ? cede : c0; C[RECU] = f === 1 ? recu : r0;
}

/** Champ 54 : les comptes du dernier pouls du joueur, 0 sans organisme. */
export function ecrireComptes(org, t) {
  const C = org !== null && org.etatJ2 ? org.etatJ2.comptes : undefined;
  for (let c = 0; c < CG_LARGEUR; c++) t[c] = C !== undefined ? C[CG_LARGEUR + c] : 0;
}
/** Une sauvegarde d'avant ce lot : ce que le contact a déjà cédé et reçu n'est pas de ce pouls. */
export function reprendreComptes(org) { const x = org.etatJ2.contact; org.etatJ2.comptes[CEDE] = x.cede[0]; org.etatJ2.comptes[RECU] = x.recu[0]; }
