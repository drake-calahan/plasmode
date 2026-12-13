// PLASMODE v2 — les effets des organes de l'acte II (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle ; lot E4), lus
// par les règles du tic sur les tableaux que refaireOrganes (sites-organe.js) déduit des sites : monde.travail.organes.
// - facteurG (Float64, 1 partout hors d'un Sphincter actif) : la conductance g_e d'une arête est multipliée par
//   min(facteurG[i], facteurG[j]) dans le transport et les veines (× 0,02 fermé, × 0,8 ouvert, sur les arêtes qui
//   touchent le site, pour chaque k). Une multiplication par 1 laisse g inchangé au bit près.
// - citerne (Uint8) : la cellule est dans une Citerne active. Sa perte de P passe de 0,0174 à 0,0085 (point d'appel
//   tauxPerte : tauxPerteCiterne) ; mordue au contact (contact.js, perte Δm), elle perd en plus la moitié de son stock
//   mobile, partagée comme la Morsure (moitié au sol, moitié aux attaquantes au prorata de f_ij).
// - plancher (Uint8) : la cellule est dans un organe actif ou dans un site sous Nourrir d'abord ; sa biomasse visée est
//   au moins MC_ORGANE (tissu.js).
// Les autres effets (Citerne C × 4 et fu × 1,2, Cœur relais, Bouche, Jardin, Enclos) restent au lot E4b
// (docs/v2/j3/lot-e4.md, § 3).

import { tauxPerteAntibiotique } from '../observateur.js';

/** Perte de P (k = 1) par seconde dans une cellule de Citerne active (0,0174 ailleurs : org.P.perte[1]). */
export const PERTE_CITERNE = 0.0085;
/** Facteur de g_e sur les arêtes d'un Sphincter actif : fermé, ouvert. */
export const FACTEUR_FERME = 0.02, FACTEUR_OUVERT = 0.8;
/** Part du stock mobile restant qu'une cellule de Citerne mordue perd en plus (partagée comme la Morsure). */
export const PART_MORDUE = 0.5;
/** Biomasse visée au moins, dans un organe actif ou un site sous Nourrir d'abord (conception : mC 0,8). */
export const MC_ORGANE = 0.8;

/**
 * Point d'appel tauxPerte d'un lieu à Citerne (tissu.js, perteCellule ; transport.js ; perir.js) : 0,0085 pour le P d'une
 * cellule de Citerne active, le taux de l'organisme sinon.
 */
export function tauxPerteCiterne(monde, k, i, taux) {
  return k === 1 && monde.travail.organes.citerne[i] === 1 ? PERTE_CITERNE : taux;
}

/** La Citerne puis l'antibiotique du laborantin (observateur.js), pour un lieu qui a les deux. */
export function tauxPerteCiterneEtAntibiotique(monde, k, i, taux) {
  return tauxPerteAntibiotique(monde, k, i, tauxPerteCiterne(monde, k, i, taux));
}
