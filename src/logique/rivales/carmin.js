// PLASMODE v2 — Carmin (cahier du J3, partie 2 § 2.2 ; lot R2 ; critère J3-20). Carmin est la rivale de la souche 3 :
// - trésor sans plafond : plafondCoeur (coeur.js) rend Infinity pour tout cœur de Carmin qui n'est pas un relais (cœur
//   provisoire, H.provisoire = 1), à tous les actes ; un relais garde le plafond des relais (PLAFOND_PROVISOIRE) ;
// - pouls de 3 s : P.periodePouls = 30 (DONNEES_RIVALES.carmin.periode), réfractaire 15, la moitié de la période comme
//   pour tout battement (alleles.js, appliquerJeu) ; pouls.js lit déjà une période par organisme.
// Le raid (candidatRaid, avancerRaid, pontSauve) est au lot R9.
//
// **Choix** du lot (porté au directeur, lot-r2.md) : Carmin est la souche 3 **rivale** (etatJ2.rivale, posé par le
// chargeur des lieux pour toute rivale). Les scènes du J2 (contact en miroir, duelMiroir) prennent la souche 3 comme
// « souche étrangère sans règle propre » (décision 52 du J2) sans en faire une rivale : elles gardent leurs règles et
// leurs empreintes.

import { DONNEES_RIVALES } from './donnees.js';
import { estLichen } from './lichen.js';

/** La souche de Carmin, telle que le champ 23 la code (NOMS_SOUCHES, décision 49 du J2). */
export const SOUCHE_CARMIN = DONNEES_RIVALES.carmin.souche;

/** `org` est-il Carmin (souche 3 et rivale) ? */
export function estCarmin(org) {
  return org !== null && org !== undefined && org.etatJ2 !== undefined && org.etatJ2.rivale === true && (org.etatJ2.souche | 0) === SOUCHE_CARMIN;
}

/**
 * Fait de `org` une rivale de la souche `souche` (etatJ2.souche, etatJ2.rivale) et pose ce que sa souche règle dans ses
 * paramètres : pour Carmin, le pouls de 30 tics et le réfractaire de 15 ; pour le Lichen (lot R3), 120 et 60. À appeler avant placerCoeur (le premier
 * battement d'un cœur neuf tombe au premier multiple de la période). Rend org.
 */
export function marquerRivale(org, souche) {
  org.etatJ2.souche = souche;
  org.etatJ2.rivale = true;
  if (estCarmin(org)) {
    const per = DONNEES_RIVALES.carmin.periode;
    org.P.periodePouls = per;
    org.P.refractaire = per / 2;
  }
  // le Lichen bat toutes les 12 s (décision 102 f du cahier du J3, lot R3 ; partie 2 § 2.1), réfractaire 60, la moitié de
  // la période comme pour Carmin (écrit autrement que la ligne de Carmin : chaque motif de mutation reste unique dans ce
  // fichier, tools/sondes/mutations-r2.mjs, Q4)
  if (estLichen(org)) {
    const per = DONNEES_RIVALES.lichen.periode;
    org.P.periodePouls = per;
    org.P.refractaire = 0.5 * per;
  }
  return org;
}
