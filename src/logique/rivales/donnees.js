// PLASMODE v2 — les données des rivales (cahier du jalon 2, § 3.10.8 ; lot R). Les constantes des estimateurs sont des
// données : le lot L peut les régler avant les batteries en publiant chaque changement (§ 2.2), jamais pendant une
// batterie. Les souches portent leurs poids et leur battement.

const gel = Object.freeze;

/** Les constantes des estimateurs et des rivales (données, § 3.10.8). */
export const DONNEES_RIVALES = gel({
  azur: gel({
    souche: 2,
    // poids des pulsions (révision 3, table des souches)
    poids: gel({ voracite: 1.0, expansion: 1.2, prudence: 0.6, rancune: 0.8, flair: 0.8 }),
    // battement de 6 s (tics)
    periode: 60,
  }),
  // une rivale de la souche sauvage (souche 1 ; duelMiroir à deux rivales, tâche 6) : poids égaux (Choix : la révision 3
  // ne donne pas de poids à la souche sauvage ; question au directeur)
  sauvage: gel({ souche: 1, poids: gel({ voracite: 1, expansion: 1, prudence: 1, rancune: 1, flair: 1 }), periode: 60 }),
  // seuils (a ; b) des pulsions, dans l'ordre V, E, P, R, F (§ 3.10.8)
  seuils: gel({ a: gel([5, 5, 10, 0, 3]), b: gel([40, 30, 60, 20, 20]) }),
  estimateurs: gel({
    v: 3,               // cellules par pouls de vitesse de front
    qRef: 6,            // S par pouls et par unité de richesse
    e: 0.6,             // S : entretien d'une cellule sur 10 pouls
    largeurFront: 3,
    valeursTache: gel([100, 600, 1200]),   // par classe de tache (0 petite, 1 moyenne, 2 riche)
    horizon: 10,        // pouls
    portee: 60,         // d_r bornée à 60 cellules
    rayonEtendue: 6,    // cellules hors territoire comptées à ≤ 6 de c (disque, Choix)
    rayonFlair: 30,     // 10·v cellules
    rayonCouloir: 3,    // couloir de Morsure : largeur 6
    rayonCoupe: 1.5,    // cellules ôtées par une coupe (rayonCoupe du J1)
    partPonts: gel([1, 0.92, 0.8]),        // P(1), P(2), P(4)
    longueurCran: gel([293, 387, 554]),    // L(1), L(2), L(4)
    prixMorsure: 50, prixCoupe: 15, prixPoussee: 5,
    // prix d'un jeton par pouls d'immobilisation, d'un point d'Humeur perdu (× w_Prudence)
    prixJeton: 5, prixHumeur: 3,
    // constantes du contact (§ 3.10.1), les mêmes que CONTACT de contact.js (lot 0a)
    contact: gel({ gamma: 0.25, gammaM: 2, phiM: 0.3, r0: 1, kC: 0.1 }),
  }),
  // télégraphe : délai entre la décision et l'effet (tics)
  telegraphe: 60,
});
