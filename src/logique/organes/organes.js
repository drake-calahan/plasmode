// PLASMODE v2 — les effets des organes de l'acte II (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle ; lots E4 et
// E4b), lus par les règles du tic sur les tableaux que refaireOrganes (sites-organe.js) déduit des sites :
// monde.travail.organes. Un organe n'agit que sur les cellules de tissu organe de son site, vivantes dans l'organisme
// (§ 31 ; décision 98 h), relues à chaque fin de pouls et après chaque commande qui change un site.
// - facteurG (Float64, 1 partout hors d'un Sphincter actif) : la conductance g_e d'une arête est multipliée par
//   min(facteurG[i], facteurG[j]) dans le transport et les veines (× 0,02 fermé, × 0,8 ouvert, sur les arêtes qui
//   touchent le site, pour chaque k). Une multiplication par 1 laisse g inchangé au bit près.
// - citerne (Uint8) : la cellule est dans une Citerne active (nCiterne : leur nombre). Sa perte de P passe de 0,0174 à
//   0,0085 (tauxPerteCiterne, lu par tissu.js, perteComposee, dès qu'une cellule de Citerne active existe, sans point
//   d'appel ni lecture de la notion : décisions 98 j et 100 d), puis le point d'appel tauxPerte s'il n'est pas neutre ;
//   sa capacité C du stock mobile est multipliée par 4 (l'état déclaré monde.facteurC, décision 100 c : refaireOrganes
//   fait les passages φ ← φ/4 et φ ← 4·φ) ; mordue au contact (contact.js, perte Δm), elle perd en plus la moitié de son stock
//   mobile, partagée comme la Morsure (moitié au sol, moitié aux attaquantes au prorata de f_ij), à chaque pas de
//   contact où elle perd Δm (lettre du § 31 : « qui perd Δm à un contact (§ 14) » ; décision 98 f).
// - fu (Float64, 1 hors d'un organe qui le change) : le facteur de l'entretien du tissu, u0·m·fu (§ 6 du modèle ; le
//   tissu organe compris), dans le transport : × 1,2 dans une Citerne, × 1,3 dans une Bouche.
// - absorption, paroi (Float64, 1 ailleurs) : la Bouche, absorption × 1,5 (transport) et paroi × 0,7 (tenue et perte au
//   contact, contact.js).
// - plancher (Uint8) : la cellule est dans un site sous Nourrir d'abord ; sa biomasse visée est au moins MC_ORGANE
//   (tissu.js). Le plancher ne vaut que sous le soin (lettre de J3-53 (2) ; décision 98 g).
// Non livrés (docs/v2/j3/lot-e4c.md) : Cœur relais, Jardin, Enclos.

/** Perte de P (k = 1) par seconde dans une cellule de Citerne active (0,0174 ailleurs : org.P.perte[1]). */
export const PERTE_CITERNE = 0.0085;
/** Facteur de g_e sur les arêtes d'un Sphincter actif : fermé, ouvert. */
export const FACTEUR_FERME = 0.02, FACTEUR_OUVERT = 0.8;
/** Part du stock mobile restant qu'une cellule de Citerne mordue perd en plus (partagée comme la Morsure). */
export const PART_MORDUE = 0.5;
/** Facteur fu de l'entretien du tissu dans une Citerne active, dans une Bouche active (§ 31). */
export const FU_CITERNE = 1.2, FU_BOUCHE = 1.3;
/** Bouche active : facteur de l'absorption, facteur de la paroi (§ 31). */
export const ABSORPTION_BOUCHE = 1.5, PAROI_BOUCHE = 0.7;
/** Facteur de la capacité C du stock mobile dans une cellule de Citerne active (§ 31 : « C × 4 » ; décision 100 c). */
export const FACTEUR_C_CITERNE = 4;
/** Biomasse visée au moins dans un site sous Nourrir d'abord (conception : mC 0,8). */
export const MC_ORGANE = 0.8;

/**
 * La perte de P d'une cellule de Citerne active : 0,0085, le taux reçu sinon (tissu.js, perteComposee ; transport.js ;
 * perir.js). Elle garde la forme d'un point d'appel tauxPerte, que des essais posent encore (effet identique).
 */
export function tauxPerteCiterne(monde, k, i, taux) {
  return k === 1 && monde.travail.organes.citerne[i] === 1 ? PERTE_CITERNE : taux;
}

