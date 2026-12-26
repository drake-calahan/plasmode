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
  // Carmin et le Lichen (lot R1 du J3, partie 2 § 2.1) : la table des souches ; Carmin bat toutes les 3 s, le Lichen
  // toutes les 12 s
  carmin: gel({ souche: 3, poids: gel({ voracite: 1.4, expansion: 0.8, prudence: 0.3, rancune: 1.2, flair: 0.6 }), periode: 30 }),
  lichen: gel({ souche: 4, poids: gel({ voracite: 0.8, expansion: 0.6, prudence: 1.4, rancune: 0, flair: 0.6 }), periode: 120 }),
  // une rivale de la souche sauvage (souche 1 ; duelMiroir à deux rivales, tâche 6) : poids égaux (Choix : la révision 3
  // ne donne pas de poids à la souche sauvage ; question au directeur)
  sauvage: gel({ souche: 1, poids: gel({ voracite: 1, expansion: 1, prudence: 1, rancune: 1, flair: 1 }), periode: 60 }),
  // (décision 196, prototype) les ouvertures d'Azur, dans un lieu qui donne `ouverture`. Le lieu chargé porte le rang de la ligne ;
  // `voeux` : ses premiers buts dans l'ordre, par lieu (0 de son côté, celui sous son cœur compris ; 1 le riche du milieu ; 2 du côté du joueur),
  // combien elle en veut (`n`), si elle attend de les manger avant le vœu suivant (`attendre`), et si elle y va même quand elle y voit le joueur
  // (`malgre`) ; `sources` : ses flocons à partir desquels elle garde un Appel ; `poids` : son penchant ; `amont` : une coupe compte ce qu'elle sépare
  // de là d'où est parti le joueur, tant qu'elle ne voit pas son cœur ; `lame` : ce que
  // vaut pour elle, en S, un bras du joueur séparé de son corps (six cellules vues au moins) ; `traque` : elle va au bord du bras dont la coupe sépare le plus ;
  // `reste` : ses vœux exaucés, elle n'appelle plus hors de chez elle ; `demenage` : son cœur part vers un flocon qu'elle mange hors de l'anneau ;
  // `prixMorsure` : un facteur ; `rancune` : la moindre prise qu'elle venge.
  ouvertures: gel([
    gel({ nom: 'centre0', voeux: gel([gel({ lieu: 1, n: 1, attendre: true, malgre: false }), gel({ lieu: 0, n: 2, attendre: false, malgre: false })]), sources: 2, poids: gel([1.0, 1.4, 0.6, 0.8, 0.8]),
      amont: false, lame: 0, traque: false, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'centreA', voeux: gel([gel({ lieu: 1, n: 1, attendre: false, malgre: false }), gel({ lieu: 0, n: 2, attendre: false, malgre: false })]), sources: 2, poids: gel([1.0, 1.4, 0.6, 0.8, 0.8]),
      amont: true, lame: 60, traque: false, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'chezElle0', voeux: gel([gel({ lieu: 0, n: 3, attendre: true, malgre: false }), gel({ lieu: 1, n: 1, attendre: false, malgre: false })]), sources: 3, poids: gel([1.0, 1.0, 1.0, 0.8, 0.8]),
      amont: false, lame: 0, traque: false, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'chezElleA', voeux: gel([gel({ lieu: 0, n: 3, attendre: true, malgre: true }), gel({ lieu: 1, n: 1, attendre: false, malgre: false })]), sources: 3, poids: gel([1.0, 1.5, 0.6, 0.8, 0.8]),
      amont: true, lame: 0, traque: false, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'chezElleB', voeux: gel([gel({ lieu: 0, n: 3, attendre: true, malgre: true })]), sources: 3, poids: gel([1.0, 1.5, 0.6, 0.8, 0.8]),
      amont: true, lame: 60, traque: false, reste: true, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'versToi0', voeux: gel([gel({ lieu: 1, n: 1, attendre: false, malgre: true }), gel({ lieu: 2, n: 1, attendre: false, malgre: true })]), sources: 2, poids: gel([1.4, 1.6, 0.4, 1.4, 0.8]),
      amont: false, lame: 0, traque: false, reste: false, demenage: false, prixMorsure: 0.4, rancune: 40 }),
    gel({ nom: 'versToiA', voeux: gel([gel({ lieu: 1, n: 1, attendre: true, malgre: true })]), sources: 2, poids: gel([1.0, 2.0, 0.4, 0.8, 0.8]),
      amont: true, lame: 0, traque: true, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'versToiB', voeux: gel([gel({ lieu: 1, n: 1, attendre: true, malgre: true })]), sources: 2, poids: gel([1.0, 2.0, 0.4, 0.8, 0.8]),
      amont: true, lame: 60, traque: true, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    gel({ nom: 'versToiC', voeux: gel([gel({ lieu: 0, n: 2, attendre: false, malgre: false }), gel({ lieu: 1, n: 1, attendre: true, malgre: true })]), sources: 2, poids: gel([1.0, 2.0, 0.4, 0.8, 0.8]),
      amont: true, lame: 60, traque: true, reste: false, demenage: false, prixMorsure: 1, rancune: 0 }),
    // (décision 200, prototype) ce qui touche l'économie. reprise : le flocon du centre ou de son côté où elle voit le joueur, le plus proche de son coeur,
    // passe avant tout (`reprend`) : l'Appel, puis sa Poussée ; elle coupe le bras qui le nourrit et mord ce qui la touche
    gel({ nom: 'reprise', voeux: gel([gel({ lieu: 0, n: 2, attendre: false, malgre: false })]), sources: 3, poids: gel([1.4, 1.4, 0.4, 1.4, 0.8]),
      amont: true, lame: 60, traque: true, reste: false, demenage: false, prixMorsure: 0.4, rancune: 40, reprend: true }),
    // assise : un flocon à elle, puis le plus riche, même au joueur, et elle l'y tient (`tient` : l'épingle Tenir dès qu'elle y a une cellule)
    gel({ nom: 'assise', voeux: gel([gel({ lieu: 0, n: 2, attendre: false, malgre: false }), gel({ lieu: 1, n: 1, attendre: true, malgre: true })]), sources: 3, poids: gel([1.0, 2.0, 0.4, 0.8, 0.8]),
      amont: true, lame: 60, traque: false, reste: false, demenage: false, prixMorsure: 0.4, rancune: 40, tient: true }),
    // (décision 200, prototype) la porte : elle n'appelle plus dehors, garde un Appel, coupe le bras qui vient à son coeur et mord ce qui la touche
    gel({ nom: 'porte', voeux: gel([]), sources: 1, poids: gel([1.0, 0.8, 0.6, 1.4, 0.8]),
      amont: true, lame: 60, traque: true, reste: true, demenage: false, prixMorsure: 0.4, rancune: 40 }),
    gel({ nom: 'demenage', voeux: gel([gel({ lieu: 0, n: 2, attendre: false, malgre: false }), gel({ lieu: 1, n: 1, attendre: false, malgre: false })]), sources: 2, poids: gel([1.0, 1.2, 0.6, 0.8, 0.8]),
      amont: false, lame: 0, traque: false, reste: false, demenage: true, prixMorsure: 1, rancune: 0 }),
  ]),
  // les trois retenues, par nom ; les autres lignes sont les variantes essayées, gardées pour les rejouer
  retenues: gel({ centre: 'centreA', chezElle: 'chezElleB', versToi: 'versToiC' }),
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
  // les données du J3 (partie 2 § 5.1 ; posées au lot R1, lues aux lots R5, R7 et R9) :
  // raid : la Poussée du raid (S), les jetons qu'il prend, sa durée et son annonce (tics)
  raid: gel({ poussee: 120, jetons: 3, duree: 360, annonce: 180 }),
  // fusion : le contact ami qui l'ouvre (pouls) et les cellules d'un lien
  fusion: gel({ contactAmi: 5, cellules: 3 }),
  // Troc : les tailles d'une offre, le plafond d'Humeur, l'ouverture (tics), les parts d'excès et de manque, la part libre
  troc: gel({ tailles: gel([20, 40, 80]), plafondHumeur: 3, ouverture: 180, exces: 0.8, manque: 0.5, partLibre: 0.5 }),
});
