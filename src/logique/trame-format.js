// PLASMODE v2 — la disposition de la trame du J1 et ses codes (cahier du J1, § 3.5 et § 3.6). Ce module est la seule
// source des décalages, des ordres et des codes de la trame : trame.js l'écrit avec eux, le lecteur
// (src/interface/lecteur-trame.js) la lit avec eux et réexporte les tables de codes à l'interface et à la peau, et
// tests/trame-format.test.mjs relit docs/v2/trame.md contre lui. Il n'importe rien : l'interface le charge par le lecteur
// sans rien tirer d'autre de src/logique/.
//
// La trame tient en 48 champs qui se suivent, petit-boutistes, sans remplissage : les 19 du J1, avec leurs décalages, puis
// les champs 20 à 35 du J2 (cahier du jalon 2, § 3.5), à partir de B = 9 788 + 59N. N = W·H ; W et H sont pairs, donc N
// est multiple de 4 et tous les décalages le sont aussi (le champ 22, Uint16 × N, garde les suivants alignés sur 4). Les
// blocs par cellule sont entrelacés par cellule (i = y·W + x). Une liste a une taille fixe ; une ligne vide porte VIDE
// (−1) dans son premier champ, 0 pour le type d'un événement. Les données sont celles que voit le joueur (organisme 1) :
// les siennes, et celles de toute souche sur les cellules qui lui sont révélées (masque de pénombre, § 3.5). Les champs
// du J2 finissent à 63·N + 13 812 octets.
//
// Acte II (cahier du jalon 3, § 3.1 ; partie 1 § 5.4 ; J3-19) : les champs 36 à 38 (P des cellules, tissus, Retenue)
// suivent, à partir de 63·N + 13 812 ; la trame fait alors 76·N + 14 964 octets (14 580 avant que le champ 38 gagne les
// colonnes RE_EQ_0 à RE_EQ_2, décision 82 d du J3). Les champs 39 à 45 (§ 3.1, décalages de la décision 85 d) les
// suivent, à partir de 76·N + 14 964 : la trame de l'acte II fait 78·N + 17 412 octets. Le lot I2 pose 43 (selHab),
// 44 (objectifActe) et 45 (apercuActe) ; 39 à 42 (relations, phage, sitesOrgane, ambitions) sont réservés à leur place
// et à leur taille, à 0 tant que leurs lots (parties 2 et 3) ne les écrivent pas (décision 89 b). Le champ 46
// (autodigestion, Float32 × 3, décision 92 e) suit, à 78·N + 17 412 : la trame finit à 78·N + 17 424 (lot I2b).
//
// Errata de la taille (lot U1a du J3, U1-3, décision 125 b) : le champ 14 gagne deux Int32 (OB_GISEMENT, le gisement
// visé par relie et tenir, −1 sinon ; OB_ETAPE, les prélèvements passés du Détour, −1 ailleurs) ; les champs 15 à 46
// passent 8 octets plus loin, et chaque nombre ci-dessus qui suit le champ 14 gagne 8 : les champs du J1 finissent à
// 59·N + 9 796 (B), ceux du J2 à 63·N + 13 820, ceux de la partie 1 à 76·N + 14 972, les champs 1 à 45 à 78·N + 17 420,
// et la trame à 78·N + 17 432.
// Lot V1 du J3 (décision 148 b) : le champ 47 (Voies de la rivale, Int32 × 4) suit le champ 46, à 78·N + 17 432 ; la
// trame fait 78·N + 17 448 octets.
// Sprint S1 (docs/v2/s1/SPEC.md § 3.1 ; lot S1-1a) : le champ 50 (Ordres et routes, Int32 6 × 17) suit le champ 47, à
// 78·N + 17 448 ; la trame fait 78·N + 17 856 octets. Un champ se lit par son nom ou son numéro, pas par son rang :
// au lot S1-1c (§ 2.11, § 2.16, § 2.17), les champs 48 (Échéances, Int32 8 × 6) et 49 (Budget du pouls, Float32 × 8), d'abord
// réservés, suivent le champ 50, à 78·N + 17 856 et 78·N + 18 048 ; la trame fait 78·N + 18 080 octets.
// Décision 162 (e) (cahier du J3, § 0.44) : le champ 51 (Vivres de la rivale, Int32 × 6) suit le champ 49, à 78·N + 18 080 ; la
// trame fait 78·N + 18 104 octets.
// Décision 172 (c) (cahier du J3, § 0.54), les causes : le champ 52 (Chemins des cœurs, Int32 4 × 9) suit le champ 51, à 78·N + 18 104, et le
// champ 53 (Portée de la Lame, Uint8 × N) le suit, à 78·N + 18 248 ; la trame fait 79·N + 18 248 octets.
// Décision 194 (cahier du J3, § 0.76) : le champ 54 (d, Coups du joueur sur la rivale, Int32 × 9) suit le champ 53, à 79·N + 18 248, et le champ 55 (b, Comptes du gain,
// Float32 × 44) le suit, à 79·N + 18 284.
// Décision 182 (c) (cahier du J3, § 0.64 ; lot T2b-1a) : le champ 56 (Chemins de la Poussée, Int32 2 × 30) suit le champ 55, à 79·N + 18 460 ; la trame
// fait 79·N + 18 700 octets.
// Décision 203 (d) (cahier du J3, § 0.85 ; lot T2b-5) : le champ 58 (Seconds cœurs et cœur pressé, Int32 8 × 8 puis Int32 × 6) suit le champ 56, à 79·N + 18 700.
// Décision 199 (b) (cahier du J3, § 0.81 ; lot T2b-1c) : le champ 59 (Passages des Appels, Int32 6 × 18 ; 57, à un autre lot) suit le champ 58, à 79·N + 18 980 ;
// la trame fait 79·N + 19 412 octets.
// Décision 230 (a) (cahier du J3, § 0.112 ; lot T3-1) : le champ 60 (Trajets des cœurs envoyés, Int32 5 × 30) suit le champ 59, à 79·N + 19 412 ; la trame fait 79·N + 20 012 octets.
// Décision 218 (cahier du J3, § 0.100 ; lot T2b-10) : le champ 57 (Ce qui nourrit son cœur, Uint8 × N, Int32 8 × 3, Int32 × 1) suit le champ 60, à 79·N + 20 012 ; la trame fait
// 80·N + 20 112 octets.
// Décision 224 (d) (cahier du J3, § 0.106 ; lot T2b-10) : le champ 61 (Traits des coupes annoncées, Float32 4 × 6) suit le champ 57, à 80·N + 20 112 ; la trame fait 80·N + 20 208 octets.
// Décision 266 (cahier du J3, § 0.148 ; lot T2b-22) : le champ 63 ([Hâter], et ce que la règle répondrait à une Poussée, Int32 × 1, 6 × 2 et 16 × 1 ; 62, à un autre lot) suit le champ 61, à
// 80·N + 20 208 ; la trame fait 80·N + 20 324 octets.

/** La plus grande largeur ou hauteur : les coordonnées des taches (champ 8) sont des Int16, donc x et y ≤ 32 767. */
export const MAILLE_MAX = 32768;

const OCTETS = { Uint8: 1, Uint16: 2, Int16: 2, Int32: 4, Uint32: 4, Float32: 4 };

// Les 62 champs (35 du § 3.5 du J2, 36 à 47 du jalon 3, 50, 48, 49, 51 à 56, 58 à 60, 57, 61 et 63 du sprint S1), dans leur ordre : numéro, nom, titre (celui du tableau du cahier), parties. Une partie : nom,
// type, nombre de lignes (0 : une ligne par cellule, N), largeur d'une ligne (valeurs par ligne).
const CHAMPS = [
  [1, 'entete', 'En-tête', [['entete', 'Uint32', 1, 5]]],
  [2, 'cellules', 'Cellules', [['cellules', 'Float32', 0, 4]]],
  [3, 'proprio', 'Propriétaire', [['proprio', 'Uint8', 0, 1]]],
  [4, 'structure', 'Structure par cellule', [['structure', 'Uint8', 0, 1]]],
  [5, 'veines', 'Veines', [['veines', 'Float32', 0, 8]]],
  [6, 'penombre', 'Pénombre', [['revele', 'Uint8', 0, 1], ['resteSol', 'Float32', 0, 1]]],
  [7, 'gisements', 'Gisements révélés', [['gisements', 'Float32', 32, 7]]],
  [8, 'taches', 'Taches floues', [['taches', 'Int16', 32, 5]]],
  [9, 'epingles', 'Épingles', [['epingles', 'Int32', 6, 5]]],
  [10, 'jetons', 'Jetons', [['jetons', 'Int32', 1, 25]]],
  [11, 'coeurs', 'Cœurs', [['coeurs', 'Float32', 4, 12]]],
  [12, 'bilan', 'Bilan du pouls', [['bilan', 'Float32', 3, 7]]],
  [13, 'delie', 'Délié', [['delieN', 'Int32', 1, 1], ['delieX', 'Float32', 1, 1]]],
  [14, 'objectif', 'Objectif', [['objectif', 'Int32', 1, 6]]],
  [15, 'structures', 'Structures visibles', [['structures', 'Int32', 64, 5]]],
  [16, 'troncons', 'Tronçons épais', [['troncons', 'Float32', 256, 6]]],
  [17, 'evenements', 'Événements du tic', [['evenements', 'Int32', 32, 4]]],
  [18, 'lignes', 'Lignes du bilan', [['lignes', 'Float32', 3, 8]]],
  [19, 'phi', 'Concentration', [['phi', 'Float32', 0, 1]]],
  // champs du J2 (cahier du jalon 2, § 3.5) ; les noms des parties sont des Choix du lot 0a (tâche 1)
  [20, 'territoire', 'Territoire', [['territoire', 'Uint8', 0, 1]]],
  [21, 'contact', 'Contact', [['contact', 'Uint8', 0, 1]]],
  [22, 'fantome', 'Fantôme et aperçu', [['fantome', 'Uint16', 0, 1]]],
  [23, 'souches', 'Souches', [['souches', 'Int32', 4, 10]]],
  [24, 'intentionsAutres', 'Intentions des autres souches', [['intentionsAutres', 'Int32', 24, 6]]],
  [25, 'feuilles', 'Feuille des rivales', [['feuilles', 'Float32', 3, 10]]],
  [26, 'observateur', 'Observateur', [['observateur', 'Int32', 1, 8], ['annonces', 'Int32', 4, 12]]],
  [27, 'poussees', 'Poussées', [['poussees', 'Float32', 4, 5]]],
  [28, 'mercisCicatrices', 'Merci et cicatrices', [['mercisCicatrices', 'Int32', 20, 4]]],
  [29, 'tableauBord', 'Tableau de bord et aperçus', [['tableauBord', 'Float32', 1, 24]]],
  [30, 'pioche', 'Pioche', [['pioche', 'Int32', 1, 20], ['apercusCartes', 'Float32', 1, 12]]],
  [31, 'pause', 'Pause et fantôme', [['pause', 'Int32', 1, 4], ['additionFantome', 'Float32', 1, 8]]],
  [32, 'structuresAutres', 'Structures des autres souches', [['structuresAutres', 'Int32', 32, 10]]],
  [33, 'marques', 'Marques', [['marques', 'Int32', 1, 14], ['profilFin', 'Float32', 1, 6]]],
  [34, 'contacts', 'Contact', [['contactIndices', 'Int32', 64, 1], ['contactForces', 'Float32', 64, 2]]],
  [35, 'epinglesJetons', 'Épingles et jetons du joueur', [['epinglesJetons', 'Int32', 12, 3]]],
  // champs de l'acte II, partie 1 (cahier du jalon 3, § 3.1 et partie 1 § 5.4 ; J3-19, écrits en une fois au lot C2 par la
  // décision 70 c) ; les titres sont des Choix du lot C2 (le cahier ne donne que les noms)
  [36, 'cellulesP', 'P des cellules', [['cellulesP', 'Float32', 0, 3]]],
  [37, 'tissus', 'Tissus', [['tissus', 'Uint8', 0, 1]]],
  [38, 'retenue', 'Retenue', [['retenue', 'Float32', 32, 9]]],
  // champs 39 à 45 (cahier du jalon 3, § 3.1 ; décalages de la décision 85 d ; lot I2, décision 89 b) : 39 à 42 réservés
  // (écrits à 0) jusqu'aux lots des parties 2 et 3 ; les titres sont des Choix du lot I2
  [39, 'relations', 'Relations', [['relations', 'Int32', 4, 19]]],
  [40, 'phage', 'Phage', [['phage', 'Uint8', 0, 1]]],
  [41, 'sitesOrgane', 'Sites et organes', [['sitesOrgane', 'Int32', 32, 16]]],
  [42, 'ambitions', 'Ambitions', [['ambitions', 'Int32', 1, 8]]],
  [43, 'selHab', 'Sel et habituation', [['selHab', 'Uint8', 0, 1]]],
  [44, 'objectifActe', 'Objectif de l\'acte II', [['objectifActe', 'Int32', 1, 8]]],
  [45, 'apercuActe', 'Aperçu de l\'acte', [['apercuActe', 'Int32', 1, 8]]],
  // champ 46 (décision 92 e du J3, lot I2b) : la perte d'autodigestion du dernier pouls, par nutriment (la ligne
  // « Autodigestion » sous Pertes) ; titre : Choix du lot I2b
  [46, 'autodigestion', 'Autodigestion', [['autodigestion', 'Float32', 1, 3]]],
  // champ 47 (lot V1 du J3, décision 148 b) : les deux voies de l'objectif rivale (Premier contact), lues par le panneau
  // Objectif ; −1 partout hors de l'objectif rivale ; titre : Choix du lot V1
  [47, 'voies', 'Voies de la rivale', [['voies', 'Int32', 1, 4]]],
  // champ 50 (sprint S1, docs/v2/s1/SPEC.md § 3.1) : une ligne par épingle du joueur, dans l'ordre du champ 9
  [50, 'ordres', 'Ordres et routes', [['ordres', 'Int32', 6, 17]]],
  // champs 48 et 49 (sprint S1, lot S1-1c) : à la suite du champ 50, dont le décalage ne change pas
  [48, 'echeances', 'Échéances', [['echeances', 'Int32', 8, 6]]],
  [49, 'budget', 'Budget du pouls', [['budget', 'Float32', 1, 8]]],
  // champ 51 (décision 162 e) : où en est le cœur de la rivale visée, lu par le panneau Objectif et l'anneau de Premier contact
  [51, 'vivres', 'Vivres de la rivale', [['vivres', 'Int32', 1, 6]]],
  // champs 52 et 53 (décision 172 c, les causes) : le chemin de chaque cœur qui marche (la flèche), et où ta Lame porte (sa lumière, son refus)
  [52, 'chemins', 'Chemins des cœurs', [['chemins', 'Int32', 4, 9]]],
  [53, 'porteeLame', 'Portée de la Lame', [['porteeLame', 'Uint8', 0, 1]]],
  // champ 54 (décision 194 d) : ce que tes coupes et tes Morsures ont pris à la rivale visée, mesuré par la règle ; lu par la carte de fin
  [54, 'coups', 'Coups du joueur sur la rivale', [['coups', 'Int32', 1, 9]]],
  // champ 55 (décision 194 b) : ce que chaque flocon a donné au joueur, et ce que chaque cause lui a ôté, au dernier pouls (comptes.js) ; lu par le panneau Économie
  [55, 'comptes', 'Comptes du gain', [['comptes', 'Float32', 1, 44]]],
  // champ 56 (décision 182 c) : le chemin de la Poussée du joueur en cours, et celui de l'aperçu
  [56, 'cheminsPoussee', 'Chemins de la Poussée', [['cheminsPoussee', 'Int32', 2, 30]]],
  // champ 58 (décision 203 d) : les parts coupées de leur cœur à qui la règle promet un second cœur, les seconds cœurs nés des rivales, et ta force contre le cœur visé
  [58, 'seconds', 'Seconds cœurs et cœur pressé', [['seconds', 'Int32', 8, 8], ['presse', 'Int32', 1, 6]]],
  // champ 59 (décision 199 b) : par épingle du joueur, dans l'ordre du champ 9, le bout du bras qui la sert et le passage qu'il suit
  [59, 'passages', 'Passages des Appels', [['passages', 'Int32', 6, 18]]],
  // champ 60 (décision 230 a) : par cœur du joueur, dans l'ordre du champ 11, où il est envoyé et son trajet entier ; puis celui de l'aperçu
  [60, 'trajets', 'Trajets des cœurs envoyés', [['trajets', 'Int32', 5, 30]]],
  // champ 57 (décision 218) : tant que le cœur de la rivale visée est en vue, les flocons qui le nourrissent et le chemin du sucre jusqu'à lui ; et ce qu'en laisserait la coupe de l'aperçu
  [57, 'repas', 'Ce qui nourrit son cœur', [['repas', 'Uint8', 0, 1], ['repasFlocons', 'Int32', 8, 3], ['repasPhrase', 'Int32', 1, 1]]],
  // champ 61 (décision 224 d) : le trait de chaque coupe annoncée contre le joueur, là où il le voit
  [61, 'traitsAnnonces', 'Traits des coupes annoncées', [['traitsAnnonces', 'Float32', 4, 6]]],
  // champ 63 (décision 266) : le prix de [Hâter] dans ce lieu, ce que la règle répondrait à une Poussée vers chaque épingle du joueur, et la case par où il touche chaque plaie
  [63, 'hater', '[Hâter] et [Poussée]', [['tauxHate', 'Int32', 1, 1], ['refusPoussees', 'Int32', 6, 2], ['plaiesTouchees', 'Int32', 16, 1]]],
];

function verifierMaille(W, H) {
  if (!(Number.isInteger(W) && Number.isInteger(H) && W >= 2 && H >= 2 && W <= MAILLE_MAX && H <= MAILLE_MAX && W % 2 === 0 && H % 2 === 0))
    throw new RangeError(`trame : maille ${W} × ${H} refusée (largeur et hauteur entières, paires, de 2 à ${MAILLE_MAX})`);
}

/** La taille d'une trame de la maille W × H, en octets : 80·N + 20 324 (décision 266, champ 63 ; avant :
 * 80·N + 20 208, décision 224 d, champ 61 ; avant :
 * 80·N + 20 112, décision 218, champ 57 ; avant :
 * 79·N + 20 012, décision 230 a, champ 60 ; avant :
 * 79·N + 19 412, décisions 203 d et 199 b, champs 58 et 59 ; avant : 79·N + 18 700, décisions 194 b et d, 182 c, champs 54, 55 et 56 ; avant :
 * 79·N + 18 248, décision 172 c, champs 52 et 53 ; avant :
 * 78·N + 18 104, décision 162 e, champ 51 ; avant :
 * 78·N + 18 080, sprint S1, champs 48 et 49 ;
 * avant : 78·N + 17 856, lot S1-1a, champ 50 ; avant : 78·N + 17 448,
 * lot V1 du J3, champ 47 ; avant : 78·N + 17 432,
 * lot U1a du J3, champ 14 à six Int32 ; avant :
 * 78·N + 17 424, champs 1 à 46, lot I2b du J3 ; champs 1 à 45 :
 * 78·N + 17 412, lot I2 ; champs 1 à 38 :
 * 76·N + 14 964, et 76·N + 14 580 au lot C2 du J3 ; au J2 : 63·N + 13 812 ; au J1 : 59·N + 9 788). */
export function tailleTrame(W, H) {
  verifierMaille(W, H);
  return 80 * W * H + 20324;
}

/**
 * La disposition de la trame d'une maille W × H (W et H pairs, de 2 à MAILLE_MAX ; sinon RangeError) :
 * `{ W, H, N, taille, champs, parties, codes }`, gelé.
 * - `champs` : les 62 champs dans l'ordre, chacun `{ numero, nom, titre, decalage, longueur, parties }` (octets) ;
 * - `parties` : les blocs typés de la trame, par nom (ceux des champs, dans l'ordre : entete, cellules, proprio,
 *   structure, veines, revele, resteSol, gisements, taches, epingles, jetons, coeurs, bilan, delieN, delieX, objectif,
 *   structures, troncons, evenements, lignes, phi, puis celles des champs 20 à 35, 36 à 47, 50, 48, 49, 51 à 56, 58 à 60, 57, 61 et 63), chacun `{ nom, type, decalage, nombre, octets, lignes, largeur }` :
 *   type ∈ Uint8, Uint16, Int16, Int32, Uint32, Float32 ; nombre = lignes × largeur valeurs ; octets = nombre × taille du type ;
 * - `codes` : les tables de codes du § 3.6 (les mêmes objets que les exports de ce module).
 */
export function disposition(W, H) {
  verifierMaille(W, H);
  const N = W * H, champs = [], parties = {};
  let decalage = 0;
  for (const [numero, nom, titre, definitions] of CHAMPS) {
    const debut = decalage, liste = [];
    for (const [nomPartie, type, l, largeur] of definitions) {
      const lignes = l === 0 ? N : l, nombre = lignes * largeur, octets = nombre * OCTETS[type];
      const partie = Object.freeze({ nom: nomPartie, type, decalage, nombre, octets, lignes, largeur });
      liste.push(partie); parties[nomPartie] = partie; decalage += octets;
    }
    champs.push(Object.freeze({ numero, nom, titre, decalage: debut, longueur: decalage - debut, parties: Object.freeze(liste) }));
  }
  return Object.freeze({ W, H, N, taille: decalage, champs: Object.freeze(champs), parties: Object.freeze(parties), codes: CODES });
}

// ---- Colonnes de chaque champ (rang d'une valeur dans sa ligne), dans l'ordre du § 3.5 ----

/** Champ 1, en-tête : tic joué, pouls = floor(tic/60), W, H, cellules vivantes de tous les organismes. */
export const EN_TIC = 0, EN_POULS = 1, EN_W = 2, EN_H = 3, EN_VIVANTES = 4, EN_LARGEUR = 5;
/** Champ 2, par cellule : m ; satisfaction en S ; jeunesse ; Stock res_S. 0 hors des cellules vivantes du joueur. */
export const CE_M = 0, CE_SAT = 1, CE_JEUNESSE = 2, CE_STOCK = 3, CE_LARGEUR = 4;
/** (Décision 163 i du J3) CE_SAT d'une cellule montrée d'un lambeau de la rivale visée : aucun de ses cœurs ne la tient plus. La peau l'éteint. */
export const SAT_LAMBEAU = -1;
/** Champ 3 : 0 libre, 1 à 4 organisme, 255 mur. Le joueur est l'organisme 1. */
export const PROPRIO_LIBRE = 0, PROPRIO_MUR = 255, JOUEUR = 1;
/** (Décision 164 b) La demi-largeur du couloir d'une Morsure, en cellules : la règle (intention.js, tracerCouloir) et l'écran (src/interface/portee-morsure.js) la lisent ici. */
export const PORTEE_MORSURE = 3;
/** Le nombre de cellules qui tiennent un flocon (cahier du J1, § 4.6) : tenue.js les compte, la carte de fin de Premier contact aussi, pour Azur (décision 165 b). */
export const TENU_MIN = 8;
/**
 * Champ 5, par cellule : D des 4 arêtes « avant » (VE_D + k), puis Qm du sucre sur les mêmes (VE_QM + k), k dans l'ordre
 * E, S, SE, SO ; Qm signé de la cellule vers la voisine, en S par seconde ; 0 sans arête.
 */
export const VE_D = 0, VE_QM = 4, VE_LARGEUR = 8;
export const ARETE_E = 0, ARETE_S = 1, ARETE_SE = 2, ARETE_SO = 3;
/** Le pas de l'arête k : la voisine de (x, y) par l'arête k est (x + ARETE_DX[k], y + ARETE_DY[k]). */
export const ARETE_DX = Object.freeze([1, 0, 1, -1]), ARETE_DY = Object.freeze([0, 1, 1, 1]);
/** Champ 7, 32 lignes : numéro dans le lieu, centre x et y, reste, reste initial, débit du dernier pouls, tenu + 2·rayon. */
export const GI_NUMERO = 0, GI_X = 1, GI_Y = 2, GI_RESTE = 3, GI_RESTE_INITIAL = 4, GI_DEBIT = 5, GI_TENU_RAYON = 6, GI_LARGEUR = 7, GI_LIGNES = 32;
/** Champ 8, 32 lignes : numéro dans le lieu, centre x et y, rayon (r + 6), classe (CLASSES_TACHE). */
export const TA_NUMERO = 0, TA_CX = 1, TA_CY = 2, TA_RAYON = 3, TA_CLASSE = 4, TA_LARGEUR = 5, TA_LIGNES = 32;
/** Champ 9, 6 lignes : numéro, x, y, type (TYPES_EPINGLE), t0. */
export const EP_NUMERO = 0, EP_X = 1, EP_Y = 2, EP_TYPE = 3, EP_T0 = 4, EP_LARGEUR = 5, EP_LIGNES = 6;
/**
 * Champ 10 : jetons libres (JE_LIBRES), puis 6 jetons de 4 valeurs à partir de JE_PREMIER : le jeton j commence à
 * JE_PREMIER + j·JE_LARGEUR ; fin de son verrou (−1 s'il n'est pas verrouillé), x et y de la cible en attente (−1 sans
 * cible), type de la cible (TYPES_EPINGLE ; 0 sans cible).
 */
export const JE_LIBRES = 0, JE_PREMIER = 1, JE_FIN = 0, JE_X = 1, JE_Y = 2, JE_TYPE = 3, JE_LARGEUR = 4, JE_LIGNES = 6;
/**
 * Champ 11, 4 lignes dans l'ordre de coeurs[] : x, y, trésor S, P, M (CO_TRESOR + k), plafond S, P, M (CO_PLAFOND + k),
 * repu (bits 0 à 2 : repu_k ; bit 3, REPU_PROVISOIRE : provisoire), faim, cible x et y de la migration (−1 sans cible).
 */
export const CO_X = 0, CO_Y = 1, CO_TRESOR = 2, CO_PLAFOND = 5, CO_REPU = 8, CO_FAIM = 9, CO_CIBLE_X = 10, CO_CIBLE_Y = 11, CO_LARGEUR = 12, CO_LIGNES = 4;
export const REPU_PROVISOIRE = 8;
/** Champ 12, 3 blocs (S, P, M) : Revenu, Entretien, Pertes, Échanges, surplus affiché, arrondi, écart cumulé. */
export const BI_REVENU = 0, BI_ENTRETIEN = 1, BI_PERTES = 2, BI_ECHANGES = 3, BI_SURPLUS = 4, BI_ARRONDI = 5, BI_ECART = 6, BI_LARGEUR = 7, BI_LIGNES = 3;
/** L'ordre des nutriments des blocs (champs 11, 12 et 18). */
export const NUTRIMENTS = Object.freeze(['S', 'P', 'M']);
/** Champ 14 : identifiant (OBJECTIFS), progrès, cible n, fin datée en tics (−1 sans fin) ; (décision 226 a) au Détour, le flocon tenu après la dernière coupe, le tic où il gagnerait (objectifs.js, finObjectif). */
export const OB_ID = 0, OB_PROGRES = 1, OB_CIBLE = 2, OB_FIN = 3;
/** (Lot U1a du J3, décision 125 b) Champ 14 : le gisement visé (relie, tenir ; −1 sinon) et les prélèvements passés (relie ;
 * −1 sinon), le nombre de tics t_p du lieu déjà joués. */
export const OB_GISEMENT = 4, OB_ETAPE = 5;
/**
 * Champ 15, 64 lignes dans l'ordre de la Sélection (cleSelection) : numéro, type codé (coderStructure), x et y de la
 * puce, état (coderEtat).
 */
export const ST_NUMERO = 0, ST_TYPE = 1, ST_X = 2, ST_Y = 3, ST_ETAT = 4, ST_LARGEUR = 5, ST_LIGNES = 64;
/** Champ 16, 256 lignes : x0, y0, x1, y1, débit (S par pouls), classe (CLASSES_TRONCON). */
export const TR_X0 = 0, TR_Y0 = 1, TR_X1 = 2, TR_Y1 = 3, TR_DEBIT = 4, TR_CLASSE = 5, TR_LARGEUR = 6, TR_LIGNES = 256;
/** Champ 17, 32 lignes : type (EVENEMENTS ; 0 : ligne vide), a1, a2, a3 (§ 3.6). */
export const EV_TYPE = 0, EV_A1 = 1, EV_A2 = 2, EV_A3 = 3, EV_LARGEUR = 4, EV_LIGNES = 32;
/** Champ 18, 3 blocs (S, P, M) de 8 valeurs : les lignes L0 à L7 du bilan (§ 5.1). */
export const LI_LARGEUR = 8, LI_LIGNES = 3;
/** Le premier champ d'une ligne vide (champs 7 à 11, 15, 16, 23 à 28, 32, 34, 35 ; un événement vide a le type 0). */
export const VIDE = -1;

// ---- Colonnes des champs 20 à 35 (cahier du jalon 2, § 3.5) ----

/** Champ 21 : 255 au contact sans perte ; 1 à 254 « tombe dans N pouls » ; 0 hors du contact. */
export const CONTACT_SANS_PERTE = 255;
/** Champ 22 : bit 0 meurt, bit 1 tombe, bit 2 dans la région du fantôme ; aperçu de Plasticité sur 2 bits par arête E, S, SE,
 * SO, à partir du bit FA_APERCU_DECALAGE (0 rien, 1 hausse, 2 baisse, 3 stable). */
export const FA_MEURT = 1, FA_TOMBE = 2, FA_REGION = 4, FA_APERCU_DECALAGE = 3;
/** Champ 23, 4 lignes par numéro d'organisme : numéro, souche, période, phase, allèles visibles (bits 0-1 Plasticité, 2-3
 * Rythme, 4-5 Largeur, 6-7 Paroi, 8-9 Métabolisme, 10-11 Reproduction : lot E1 du J3), Humeur, état (bits),
 * cellules vivantes, matière totale (millièmes de S), trésor S (millièmes) ; ligne à VIDE pour une souche jamais vue. */
export const SO_NUMERO = 0, SO_SOUCHE = 1, SO_PERIODE = 2, SO_PHASE = 3, SO_ALLELES = 4, SO_HUMEUR = 5, SO_ETAT = 6, SO_CELLULES = 7,
  SO_MATIERE = 8, SO_TRESOR = 9, SO_LARGEUR = 10, SO_LIGNES = 4;
export const SOUCHE_JOUEUR = 1, SOUCHE_AZUR = 2;
/** (lot E3, décision 106 c) Premier bit des greffes portées dans SO_ALLELES : case 0 aux bits 12-15, case 1 aux bits 16-19. */
export const SO_GREFFES = 12;
/** Champ 23, état : bit 0 vivant, 1 épargnée dans ce lieu, 2 dévorée, 3 un cœur à merci ; bit 4 fusionnée dans le joueur
 * (lot R8 du J3, partie 2 § 5.4) ; bit 5 sous Pacte avec le joueur (lot R7). */
export const SO_VIVANT = 1, SO_EPARGNEE = 2, SO_DEVOREE = 4, SO_A_MERCI = 8, SO_FUSIONNEE = 16, SO_PACTE = 32;
/** Champ 24, 24 lignes : org, genre (GENRES_INTENTION), x, y, cible, tEffet (−1 pour une épingle d'Appel posée). La cible est négative pour un sort qui épargne (décision 194 f), et pour une
 * coupe que porte la cellule (x, y) de la rivale : tranchée, la coupe tombe (décision 215 d). */
export const IA_ORG = 0, IA_GENRE = 1, IA_X = 2, IA_Y = 3, IA_CIBLE = 4, IA_T_EFFET = 5, IA_LARGEUR = 6, IA_LIGNES = 24;
/** Champ 25, 3 lignes (organismes 2 à 4) : les cinq g_p (S sur 10 pouls), genre de l'action préparée, x, y, U, prix. */
export const FE_VORACITE = 0, FE_EXPANSION = 1, FE_PRUDENCE = 2, FE_RANCUNE = 3, FE_FLAIR = 4, FE_GENRE = 5, FE_X = 6, FE_Y = 7, FE_U = 8,
  FE_PRIX = 9, FE_LARGEUR = 10, FE_LIGNES = 3;
/** Champ 26, en-tête de l'observateur (partie observateur). */
export const OBS_POINTS = 0, OBS_NIVEAU = 1, OBS_PLAFOND = 2, OBS_FIN_RONDE = 3, OBS_PART = 4, OBS_EXTRACTION = 5, OBS_GAINS = 6,
  OBS_VIGILANCE = 7, OBS_LARGEUR = 8;
/** Champ 26, 4 annonces (partie annonces) : genre (GENRES_ANNONCE), tAnnonce, tEffet, fin, cible, cx, cy, n, c0, c1, c2, état
 * (0 annoncée, 1 en cours, 2 finie). */
export const AN_GENRE = 0, AN_T_ANNONCE = 1, AN_T_EFFET = 2, AN_FIN = 3, AN_CIBLE = 4, AN_CX = 5, AN_CY = 6, AN_N = 7, AN_C0 = 8,
  AN_C1 = 9, AN_C2 = 10, AN_ETAT = 11, AN_LARGEUR = 12, AN_LIGNES = 4;
/** Champ 27, 4 lignes : org, cœur (rang), épingle, reste (S), fin (tic). */
export const PO_ORG = 0, PO_COEUR = 1, PO_EPINGLE = 2, PO_RESTE = 3, PO_FIN = 4, PO_LARGEUR = 5, PO_LIGNES = 4;
/** Champ 28, lignes de 4 (MC_LARGEUR) : 4 mercis (org, cœur, fin, attaquant), puis, à partir de la ligne CI_PREMIERE, 16
 * cicatrices (x, y, rayon, fin), les plus récentes. */
export const ME_ORG = 0, ME_COEUR = 1, ME_FIN = 2, ME_ATTAQUANT = 3, ME_LIGNES = 4;
export const CI_X = 0, CI_Y = 1, CI_RAYON = 2, CI_FIN = 3, CI_PREMIERE = 4, CI_LIGNES = 16, MC_LARGEUR = 4;
/** Champ 29 : Coût, Longueur, Détour, Fragilité, Dépendance au cœur, α ; entretien des veines et du tissu ; aperçus (3
 * valeurs chacun : crans 1, 2, 4 ; Curiosité 0, 1, 2 ; exploratrices 0, 1, 2 ; Garde Forte, Moyenne, Faible) ; cran,
 * Curiosité, φC ; fin du verrou de réglage (−1). */
export const TB_COUT = 0, TB_LONGUEUR = 1, TB_DETOUR = 2, TB_FRAGILITE = 3, TB_DEPENDANCE = 4, TB_ALPHA = 5, TB_ENTRETIEN_VEINES = 6,
  TB_ENTRETIEN_TISSU = 7, TB_APERCU_CRAN = 8, TB_APERCU_CURIOSITE = 11, TB_APERCU_EXPLORATRICES = 14, TB_APERCU_GARDE = 17, TB_CRAN = 20,
  TB_CURIOSITE = 21, TB_PHI_COEUR = 22, TB_VERROU = 23, TB_LARGEUR = 24;
/** Champ 30, partie pioche : état (0 fermée, 1 ouverte, 2 choisie), nombre de cartes, 5 × (locus, allèle, greffe), carte en
 * focus, locus et allèle en attente (−1). */
export const PI_ETAT = 0, PI_NOMBRE = 1, PI_CARTES = 2, PI_CARTE_LARGEUR = 3, PI_FOCUS = 17, PI_LOCUS_ATTENTE = 18, PI_ALLELE_ATTENTE = 19,
  PI_LARGEUR = 20;
/** (Lot I3 ; cahier du jalon 3, partie 3 § 5.4) Les états de la pioche (PI_ETAT) : fermée, ouverte, choisie, et (l'acte
 * II, hors de la première pioche) ouverte et passable. Une carte est présente si locus ≥ 0 ou greffe > 0 (une carte
 * greffe : locus −1, allèle −1, greffe = numéro). */
export const PI_FERMEE = 0, PI_OUVERTE = 1, PI_CHOISIE = 2, PI_PASSABLE = 3;
/** (Décision 97 e du J3, lot I3) Une greffe en attente (champ 30) ou exprimée (événement expression) s'écrit à la place de
 * l'allèle : CASE_GREFFE + case en colonne du locus (8 ou 9 : les cases de greffe du génome), le numéro de la greffe en
 * colonne de l'allèle. */
export const CASE_GREFFE = 8;
/** Champ 30, partie apercusCartes : 5 × 2 aperçus de carte, progression du fantôme de carte, perte de biomasse du lieu. */
export const AC_APERCUS = 0, AC_PROGRESSION = 10, AC_PERTE = 11, AC_LARGEUR = 12;
/** Champ 31, partie pause : republiée (0, 1), statut du fantôme (0 aucun, 1 local en calcul, 2 prêt, 3 complet en calcul),
 * progression (millièmes), code de la commande en attente. */
export const PA_REPUBLIEE = 0, PA_STATUT = 1, PA_PROGRESSION = 2, PA_COMMANDE = 3, PA_LARGEUR = 4;
/** Champ 31, partie additionFantome : Revenu, Entretien, Pertes, Échanges, Surplus prévus (S), cellules qui meurent, qui
 * tombent, effet sur l'Humeur. */
export const AF_REVENU = 0, AF_ENTRETIEN = 1, AF_PERTES = 2, AF_ECHANGES = 3, AF_SURPLUS = 4, AF_MEURENT = 5, AF_TOMBENT = 6, AF_HUMEUR = 7,
  AF_LARGEUR = 8;
/** Champ 32, 32 lignes : org, identité, type (t + 16·c), x et y de la puce, état (comme le champ 15), normale (millièmes),
 * gisements servis (bits), cellules que la coupe délierait. */
export const SA_ORG = 0, SA_NUMERO = 1, SA_TYPE = 2, SA_X = 3, SA_Y = 4, SA_ETAT = 5, SA_NX = 6, SA_NY = 7, SA_GISEMENTS = 8, SA_CELLULES = 9,
  SA_LARGEUR = 10, SA_LIGNES = 32;
/** Champ 33 : marques du lieu par catégorie (7, à partir de MA_LIEU), de la campagne (7, à partir de MA_CAMPAGNE) ; puis
 * (partie profilFin) s_c des 6 catégories de fin. */
export const MA_LIEU = 0, MA_CAMPAGNE = 7, MA_LARGEUR = 14, PF_LARGEUR = 6;
/** Champ 34, 64 lignes triées par indice : contactIndices (indice de cellule, VIDE sans ligne) ; contactForces (tenue R_j,
 * pression N_j, S/s). */
export const CT_LIGNES = 64, CT_TENUE = 0, CT_PRESSION = 1, CT_LARGEUR = 2;
/** Champ 35, lignes de 3 : 6 épingles (numéro, type, organisme visé), puis, à partir de la ligne JJ_PREMIERE, 6 jetons (état,
 * fin de l'état, cause : CAUSES_JETON). */
export const EJ_NUMERO = 0, EJ_TYPE = 1, EJ_VISE = 2, EJ_LARGEUR = 3, EJ_LIGNES = 6;
export const JJ_ETAT = 0, JJ_FIN = 1, JJ_CAUSE = 2, JJ_PREMIERE = 6, JJ_LIGNES = 6;
/** Champ 36, par cellule (cahier du jalon 3, partie 1 § 5.4) : mt[1] (la matière de P du tissu), satisfaction en P,
 * stock de P (stock mobile et réserve) ; 0 hors des cellules vivantes du joueur, et partout à K = 1. */
export const CP_MT = 0, CP_SAT = 1, CP_STOCK = 2, CP_LARGEUR = 3;
/** Champ 37, par cellule : bits 0 à 2, typeTissu (0 à 6) ; bit 7, un changement de type en attente ; bits 3 à 6 à 0. 0 hors
 * des cellules vivantes du joueur, et partout à K = 1. */
export const TI_TYPE = 7, TI_ATTENTE = 128;
/** Champ 38, 32 lignes alignées sur celles du champ 7 (le gisement de la ligne r du champ 7) : cran (0, 1, 2), plafond (P
 * par pouls ; −1 sans plafond), N de la colonie, équilibre N* au rythme prévu (−1 s'il n'existe pas), pouls avant le
 * lysat (−1 jamais), P par pouls prévu au cran ; puis (décision 82 d du J3, tâche I1b) N* de chaque cran, Cueillir,
 * Récolter, Piller (RE_EQ_0 + cran ; −1 s'il n'existe pas), l'équilibre de apercuRetenue à ce cran ; une ligne sans colonie
 * (ou sans gisement) porte −1 partout. */
export const RE_CRAN = 0, RE_PLAFOND = 1, RE_COLONIE = 2, RE_EQUILIBRE = 3, RE_EPUISEMENT = 4, RE_PREVU = 5;
export const RE_EQ_0 = 6, RE_EQ_1 = 7, RE_EQ_2 = 8, RE_LARGEUR = 9, RE_LIGNES = 32;
/** Champ 43, sel et habituation : bit 7, du sel sur la case (une case révélée au joueur) ; bits 0 à 6, round(100·hab) sur
 * les cellules vivantes du joueur, 0 ailleurs (cahier du jalon 3, partie 4 § 7.4). */
export const SH_SEL = 128, SH_HAB = 127;
/** Champ 44, objectif de l'acte II (types 7 à 12 ; 0 partout sinon) : type, millièmes d'avancement, tenus (tics de la
 * suite, rive et pôles), seuil, R de la ronde de référence et R de la ronde en cours (S × 1 000 par pouls, revenu), ι max
 * au cœur × 1 000 (sain), tic de fin. Seuil et fin par type : Choix du lot I2 (trame.md, champ 44). */
export const OA_TYPE = 0, OA_PROGRES = 1, OA_TENUS = 2, OA_SEUIL = 3, OA_R_REF = 4, OA_R_RONDE = 5, OA_IOTA_MAX = 6, OA_FIN = 7, OA_LARGEUR = 8;
/** Champ 45, aperçu de l'acte (le fantôme de l'acte II ; 0 hors du fantôme) : code de l'acte (celui de COMMANDES ; 0
 * aucun), cible (une cellule ; −1 sans), k1, x, k2, y, coût en S × 1 000, raison du refus prévu (RAISONS ; 0 aucune).
 * deplacerCoeur : k1 le nombre de pas, k2 le cœur déplacé (rang + 1 ; 0 au refus prévu : décision 96 d, lot I3), x les pas qui restent jusqu'à l'arrivée, comptés à la fin du fantôme (−1 tant
 * qu'il calcule, 0 pour un refus prévu ; Choix d'I2 sur « les pas restants à l'arrivée », partie 5 § 2.5), coût 2 S × pas ; 0 S pour
 * l'ordre donné à un cœur affamé (décisions 164 g et 197 a, coeur.js : pasGratuit) ; y les tics par pas (décision 165 e, rythmePas ; 0 avant, et
 * au refus prévu) : 10 pour un pas payé, pasFaim (60) pour un pas gratuit, 10 encore quand une rivale presse ce cœur. rendre : x les cellules, k1 le S rendu × 1 000, k2 1 quand la structure
 * va des deux côtés du cœur et qu'un seul se rend (lot T3-2), 0 sinon, y des bits : RENDRE_MANGE, ce bras a mangé au dernier tic ; RENDRE_SU, le coût est su (lot T3-3) : ce que le gain d'un pouls change
 * après la fonte (S × 1 000 ; négatif, de moins), 0 avant. couper (lot T3-3), acceptée, une fois que l'aperçu a vu naître un second cœur dans la part qu'elle détache : cible l'organisme coupé (1, le joueur),
 * k1 dans combien de tics il naît, x 1 quand le joueur touche cette part d'une rivale (son attente recommence tant qu'il y est) ; tout à 0 sinon. */
export const RENDRE_MANGE = 1, RENDRE_SU = 2;
export const AA_CODE = 0, AA_CIBLE = 1, AA_K1 = 2, AA_X = 3, AA_K2 = 4, AA_Y = 5, AA_COUT = 6, AA_RAISON = 7, AA_LARGEUR = 8;
/** Champ 39, relations des rivales (lot R6 ; cahier du J3, partie 2 § 5.4 ; décision 116 d), une ligne par organisme 2 à
 * 5 (0 partout sur une ligne sans organisme, et dans tout le champ à l'acte I) : Humeur, fin du Pacte (lot R7 ; −1 sans
 * Pacte, etatJ2.pacte.fin), fin du Pacte rompu (−1 sans), Front commun (actif, round(1 000·seuil), round(1 000·part), le même sur chaque ligne), Troc
 * proposé ouvert (k1, x, k2, y, fin ; 0, 0, 0, 0, −1 sans), donsRonde (Humeur gagnée au Troc dans la ronde), quatre
 * colonnes des lots R8 et R9 (12 à 14 le raid, lot R9 : phase, cellule du pont visé, t_A, 0 sans raid ; 15 contactAmi, lot R8), v_0, v_1, v_2 de la rivale (troc.js ;
 * −1 pour k ≥ K). */
export const RL_HUMEUR = 0, RL_PACTE = 1, RL_PACTE_ROMPU = 2, RL_FC_ACTIF = 3, RL_FC_SEUIL = 4, RL_FC_PART = 5, RL_K1 = 6, RL_X = 7,
  RL_K2 = 8, RL_Y = 9, RL_FIN = 10, RL_DONS = 11, RL_RESERVE = 12, RL_RAID_PHASE = 12, RL_RAID_PONT = 13, RL_RAID_TA = 14, RL_CONTACT_AMI = 15, RL_V = 16, RL_LARGEUR = 19, RL_LIGNES = 4;
/** Champ 40 (lot R4 ; lot I3 pour la lecture) : round(PH_ECHELLE·ι) du Phage par cellule ; ι = octet / PH_ECHELLE. */
export const PH_ECHELLE = 255;
/** Champ 41, sites et organes du joueur (cahier du jalon 3, partie 3 § 5.4 ; lot E4, colonnes nommées au lot I3), 32 lignes
 * de 16 : piste (−1 pour une ligne vide, et pour un site fabriqué sans piste), type de structure, x, y, maturité (mûr à
 * SG_MATURITE_MUR), vocation (VOCATIONS_SITE ; 0 aucune), état (ETATS_SITE), construit en ‰, cartes 1 à 3 (codes des
 * vocations, 0 sans carte), scores des cartes × 1 000, fin du verrou (−1), drapeaux (SG_FERME, SG_SOIN, SG_TROISIEME).
 * Les codes sont ceux d'organes/sites-organe.js, dont un essai vérifie l'égalité (tests/trame-acte2-i3.test.mjs). */
export const SG_PISTE = 0, SG_TYPE = 1, SG_X = 2, SG_Y = 3, SG_MATURITE = 4, SG_VOCATION = 5, SG_ETAT = 6, SG_CONSTRUIT = 7,
  SG_CARTES = 8, SG_SCORES = 11, SG_VERROU = 14, SG_DRAPEAUX = 15, SG_LARGEUR = 16, SG_LIGNES = 32;
export const SG_FERME = 1, SG_SOIN = 2, SG_TROISIEME = 4, SG_MATURITE_MUR = 10;
export const VOCATIONS_SITE = Object.freeze({ citerne: 1, sphincter: 2, relais: 3, bouche: 4, jardin: 5, enclos: 6 });
export const ETATS_SITE = Object.freeze({ germe: 0, mur: 1, construction: 2, actif: 3, etiole: 4 });
/** (Lot I1, J3-88) Le plafond de chaque cran de la Retenue, dans l'ordre des codes (Cueillir, Récolter, Piller), en P par
 * pouls comme RE_PLAFOND (−1 sans plafond) : la table CRANS_POULS de retenue.js, que l'écran ne lit pas (frontière), et
 * dont un essai vérifie l'égalité (tests/feuilles-acte2.test.mjs). */
export const RE_POULS = Object.freeze([2, 4, -1]);
/** Champ 47, voies de la rivale (lot V1 du J3, décision 148 b ; écrit par trame.js, lu par le panneau Objectif de Premier
 * contact) : à l'objectif rivale, le plus long compte de pas de merci d'un cœur de la souche visée envers le joueur, borné
 * au nombre de pas (VO_PRESSION : 6 à la merci), ce nombre de pas (VO_PAS : MERCI.pas de traiter.js), les cellules vivantes
 * de la souche visée (VO_RESTE : toutes, révélées ou non — la condition de victoire les compte toutes), et le siège
 * (VO_SIEGE : VO_BRECHE la brèche de l'objectif coupée, etatJ2.brecheC ; VO_ASSIEGEE la souche assiégée, assiegee de
 * traiter.js, la règle même du siège, décision 86 a). (Décision 194, point 4) À partir du bit VO_FAIMS : un de plus que les pas de ce compte où ce cœur n'avait rien
 * à manger, comptés par la règle au pas même (coups.js, noterFaims) ; 0, inconnu : un lieu sans la donnée `conduite: 1`, ou un compte qui courait dans une sauvegarde
 * d'avant. (Décision 210-1, lot T2b-7) VO_REDESCEND : le dernier pas de ce compte n'a rien compté, il redescend. −1 partout hors de l'objectif rivale. */
export const VO_PRESSION = 0, VO_PAS = 1, VO_RESTE = 2, VO_SIEGE = 3, VO_LARGEUR = 4, VO_BRECHE = 1, VO_ASSIEGEE = 2, VO_FAIMS = 2, VO_REDESCEND = 256;
/** Les pas de faim du compte, lus dans la case VO_SIEGE, entre VO_ASSIEGEE et VO_REDESCEND ; négatif : inconnu. */
export const faimsDe = siege => (siege < 0 ? -1 : ((siege & (VO_REDESCEND - 1)) >> VO_FAIMS) - 1);
/** Champ 50, ordres et routes (sprint S1, docs/v2/s1/SPEC.md § 3.1 ; écrit par trame.js) : une ligne par épingle du joueur,
 * dans l'ordre du champ 9 (0 partout sans épingle, sauf les jalons et OR_RESTE à −1). OR_ORDRE le type de l'épingle (1
 * Prendre, 2 Explorer, 3 soin, 4 route, 5 Morsure, 6 Tenir, 7 Relier) ; OR_DABORD 1 pour l'épingle « d'abord » ; OR_SERVIE les pointes servies
 * vers elle, tic par tic, sur les 51 à 60 derniers tics (6 cases de 10 tics ; −1 sous le service « max », qui ne les
 * compte pas) ; OR_TENUES les cellules tenues sur sa cible (Prendre, dernier relevé) ; OR_SANS_PROGRES les tics sans
 * progrès ; OR_JALON et OR_NB_JALONS, puis OR_X1 à OR_X1 + 7 (x1, y1 … x4, y4), les jalons d'une Route (tâche S1-2a1) : le rang
 * du jalon courant (1 à 4), leur nombre (2 à 4) et leurs cellules, −1 au-delà ; 0, 0 et −1 pour toute autre épingle. Sur une
 * Route, OR_TENUES, OR_SANS_PROGRES, OR_SEUIL et OR_RESTE parlent du jalon courant. Puis (écart du lot S1-1a, décision 148 b) OR_SEUIL les cellules à tenir pour que l'épingle se libère (min(8 ;
 * cellules du gisement) pour Prendre et pour le dernier jalon d'une Route sur un gisement révélé, 1 pour Explorer et les autres
 * jalons, 0 pour un soin ou une Morsure), et OR_RESTE les tics avant qu'elle
 * ne s'use (−1 : elle ne s'use pas). Un Relier (décision 158 d du J3, tâche S1-2a2) y écrit son passage : OR_JALON ses cellules poussées,
 * OR_NB_JALONS et OR_SEUIL ses cellules, OR_X1 à OR_X1 + 3 les deux bouts (x, y, x2, y2), OR_X1 + 4 à + 6 ses pas depuis le premier bout
 * (PAS_X ; OR_NB_JALONS + 1 pas, 21 au plus), OR_TENUES à 0, et OR_TENU, la case du dernier jalon (décision 164 f, tâche S1-2a3 ; −1 avant) : 1, le passage
 * est ouvert et cet Appel le tient (OR_RESTE −1 : il ne s'use plus ; OR_JALON sous OR_NB_JALONS : des cellules meurent et se repoussent) ; 0, il se
 * pousse encore, ou de nouveau. (Décision 212 a, lot T2b-7) Un Appel (Explorer) ou une Morsure écrit à OR_SUIT, la case du x du quatrième jalon, le cœur de rivale qu'il vise
 * (viser-coeur.js) : 1, l'épingle le suit ; 0, il est sorti de la vue du joueur, elle reste où il l'a vu ; −1, elle ne vise aucun cœur. Le type (OR_ORDRE) se lit d'abord. */
export const OR_ORDRE = 0, OR_DABORD = 1, OR_SERVIE = 2, OR_TENUES = 3, OR_SANS_PROGRES = 4, OR_JALON = 5, OR_NB_JALONS = 6,
  OR_X1 = 7, OR_SUIT = 13, OR_TENU = 14, OR_SEUIL = 15, OR_RESTE = 16, OR_LARGEUR = 17, OR_LIGNES = 6;
/** Champ 48, échéances (sprint S1, docs/v2/s1/SPEC.md § 2.11 et § 2.16 ; écrit par trame.js) : ce qui est daté, le plus tôt
 * d'abord (puis genre, puis x) ; une ligne vide a le genre 0, et 0 partout. EC_GENRE (GENRES_ECHEANCE), EC_DEBUT et EC_EFFET
 * des tics, EC_X et EC_Y la cellule, EC_ETAT selon le genre. Faim (4, le seul écrit au lot S1-1c) : une ligne par cœur
 * affamé du joueur, EC_DEBUT la fin de pouls qui a compté sa première faim, EC_EFFET le tic de sa marche si la faim dure, ou −1
 * s'il n'ira nulle part (décisions 155 c et 157 e, `coeurIrait` de coeur.js),
 * EC_X et EC_Y le cœur, EC_ETAT ses pouls de faim d'affilée, 3 au plus. */
export const EC_GENRE = 0, EC_DEBUT = 1, EC_EFFET = 2, EC_X = 3, EC_Y = 4, EC_ETAT = 5, EC_LARGEUR = 6, EC_LIGNES = 8;
/** Champ 49, budget du pouls (sprint S1, § 2.17 ; budget.js), à la dernière fin de pouls : revenu, entretien (négatif) et
 * surplus de S au bilan ; P stocké, la grandeur de l'objectif `stock` ; P pourri pendant ce pouls ; P en Citerne ; pouls
 * d'affilée où le trésor S est plein (≥ 90 % du plafond) ; colonne 7
 * (décision 154 c), où le corps pousse sans ordre : 0, il explore comme avant (un lieu sans `pousseChoisie`) ; 1, partout ; 2,
 * là où un flocon se touche ou se sent ; 3, seulement sur un flocon qu'il touche. */
export const BP_REVENU = 0, BP_ENTRETIEN = 1, BP_SURPLUS = 2, BP_STOCK_P = 3, BP_POURRI_P = 4, BP_CITERNE_P = 5, BP_PLEIN = 6,
  BP_SEUL = 7, BP_LARGEUR = 8;
/** Champ 51, vivres de la rivale (décision 162 e ; écrit par trame.js), à l'objectif rivale sous la donnée `conduite: 1` : le cœur que le joueur presse le
 * plus (sinon le moins nourri), VI_X et VI_Y sa cellule, −1 tant que le joueur ne l'a pas révélée ; VI_RESTE ce qui reste à manger
 * sous le corps qui le porte, en unités arrondies au-dessus (0 : il ne mange plus, la règle même du siège, assiegee de
 * traiter.js, sans masque de pénombre) ; VI_FLOCONS les flocons qui le nourrissent (un bit par gisement, 1 << (numéro − 1)) ;
 * VI_FAIM 1 quand elle a faim (rivales/rivale.js, affamee) ; VI_COEUR le rang du cœur. −1 partout hors de l'objectif rivale,
 * dans un lieu qui ne donne pas `conduite: 1`, et sans cœur vivant. */
export const VI_X = 0, VI_Y = 1, VI_RESTE = 2, VI_FLOCONS = 3, VI_FAIM = 4, VI_COEUR = 5, VI_LARGEUR = 6;
/** Champ 52, chemins des cœurs (décision 172 c ; écrit par trame.js, coeur.js, cheminDuCoeur) : une ligne par cœur du joueur, dans l'ordre du
 * champ 11. CM_PAS, le nombre de pas qu'il a devant lui jusqu'à sa cible par le plus court chemin dans son corps, celui que la règle
 * prend (80 au plus : la suite n'est pas écrite) ; 0 s'il ne marche pas à cet instant (faim sous 3, cœur fixe, un autre corps
 * trop près, arrivé). CM_PREMIER et la suite : ses pas depuis sa cellule, PAS_PAR_ENTIER par entier, codés comme au champ 50 (PAS_X). (Décision
 * 186 b) Un déplacement ordonné y écrit aussi son chemin, à toute faim et dans tout lieu, jusqu'à la cellule où le joueur l'envoie : CM_ORDONNE, un
 * bit que les dix pas n'emploient pas, le marque dans l'entier CM_PREMIER. Le champ 11 garde la cible de la faim. */
export const CM_PAS = 0, CM_PREMIER = 1, CM_LARGEUR = 9, CM_LIGNES = 4, CM_ORDONNE = 1 << 30;
/** Champ 53, portée de la Lame (décision 172 c ; écrit par la règle même, coupe.js, porteeLame), en bits, par cellule : PL_TRAIT, un trait du joueur
 * qui passe ici est accepté chez une rivale ; PL_BOUT, un trait qui commence ou finit ici l'est ; PL_BRAS, la cellule est dans le couloir d'une de ses
 * Morsures qui a pris. Ces trois-là, 0 partout tant que la coupe n'est pas ouverte. PL_PLAIE (décision 185 ; coupe.js, plaiesVisees) : cette pointe du joueur vise
 * une cellule où une plaie refuse une naissance ; seulement sur ses cellules, et pour dire ce qui arrête un Appel : aucune conduite ne le lit. PL_RENDUE (décision
 * 204 a ; rendre.js, cellulesRendues) : cette cellule du joueur est d'un bras qui se rétracte ; aucune Poussée n'en part, et ce bras-là n'est pas « déjà là ». PL_SANS_APPEL (décision
 * 205 c ; intention.js, cellulesSansAppel) : aucun nouvel Appel du joueur ne part de cette cellule à lui, déliée ou d'un bras qui se rétracte ; seulement dans un lieu où
 * l'Appel va droit, et pour que l'aperçu montre le bras qui servira : aucune conduite ne le lit. PL_SOL_EN_PLAIE (décision 211-5 ; coupe.js, solEnPlaie) : une plaie refuse ici toute
 * naissance ; sur les cellules libres, visées ou non, et pour dire ce qui arrête un Appel, ou qu'un Appel ne recoud pas encore : aucune conduite ne le lit. */
export const PL_TRAIT = 1, PL_BOUT = 2, PL_BRAS = 4, PL_PLAIE = 8, PL_SANS_APPEL = 16, PL_SOL_EN_PLAIE = 32, PL_RENDUE = 64;   // (221 e : PL_RENDUE valait 16 dans T2b-4 seul)
/**
 * (Décision 224 a) Le morceau d'un trait de la Lame qui coupe : de sa première case à portée jusqu'à la dernière de suite, lues par demi-pas depuis son départ ; `porte(i)` : la case i l'est-elle ?
 * La règle (coupe.js) et l'écran (offre.js, sur le champ 53) n'ont que cette lecture. Écrit dans `s` [x0, y0, x1, y1, de, a] : ses deux bouts, et leurs parts du trait (0 à 1) ; faux sans aucune
 * case à portée.
 */
export function morceauAPortee(x0, y0, x1, y1, W, porte, s) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); let dedans = false;
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
    if (!porte(y * W + x)) { if (dedans) break; continue; }
    if (!dedans) { dedans = true; s[0] = x; s[1] = y; s[4] = k / n; }
    s[2] = x; s[3] = y; s[5] = k / n;
  }
  return dedans;
}
/** Champ 54, coups du joueur sur la rivale visée (décision 194 d ; mesuré par coups.js, écrit par trame.js), depuis le début de la partie : CJ_COUPES ses
 * coupes acceptées chez elle, −1 si leur nombre est inconnu (une partie reprise d'une sauvegarde d'avant ce champ) ; CJ_TUEES les cellules qu'elles ont tuées ;
 * CJ_UTILES celles qui ont pris du S à l'un de ses cœurs. Puis deux coups, chacun son genre (GENRES_COUP ; 0 aucun), son tic (−1) et le S qu'il a pris, en
 * unités du champ 51 : CJ_DERNIER_*, celui qui a pris les derniers S de son cœur, tant qu'elle n'en a pas retrouvé ; CJ_FORT_*, le plus fort. −1 partout hors de
 * l'objectif rivale et dans un lieu qui ne donne pas `conduite: 1`.
 * (Décision 260 d) Trois colonnes portent, dans leurs bits hauts, ce que la carte de fin distingue (coupsEnTrame ; lues par tueesDe et les suivantes), et la trame garde sa taille, comme VO_FAIMS au champ 47 : CJ_TUEES, les cellules
 * tuées par tes parades (celles de tes coupes qui ont fait tomber une coupe annoncée) et ta dernière merci sur elle (CJ_CEDE, CJ_MORD) ; CJ_UTILES, tes parades, et celles qui ont pris du S ; CJ_FORT_GENRE, les cellules que ta
 * Morsure a tuées. CJ_COUPES, CJ_TUEES et CJ_UTILES comptent toujours tes parades avec tes coupes. */
export const CJ_COUPES = 0, CJ_TUEES = 1, CJ_UTILES = 2, CJ_DERNIER_GENRE = 3, CJ_DERNIER_TIC = 4, CJ_DERNIER_S = 5, CJ_FORT_GENRE = 6, CJ_FORT_TIC = 7, CJ_FORT_S = 8, CJ_LARGEUR = 9;
/** Les genres d'un coup du champ 54 : une coupe, une mort sous une Morsure, ou (260 d) une coupe qui a paré la sienne. */
export const GENRES_COUP = Object.freeze({ coupe: 1, morsure: 2, parade: 3 });
/** (260 d) Ta merci, dans CJ_TUEES : son cœur a cédé avant les six pas ; ta Morsure le pressait à la moitié des pas au moins. */
export const CJ_CEDE = 1, CJ_MORD = 2;
/** Trois nombres dans une colonne : 12 bits, 12 bits, le reste ; au-delà, le premier et le deuxième s'arrêtent à 4095. */
export const coupsEnTrame = (a, b, c) => (a < 4095 ? a : 4095) | ((b < 4095 ? b : 4095) << 12) | (c << 24);
const bas = v => v & 4095, milieu = v => (v >> 12) & 4095, haut = v => v >> 24;
export const tueesDe = C => bas(C[CJ_TUEES]), pareesTueesDe = C => milieu(C[CJ_TUEES]), merciDe = C => haut(C[CJ_TUEES]), utilesDe = C => bas(C[CJ_UTILES]), paradesDe = C => milieu(C[CJ_UTILES]), pareesUtilesDe = C => haut(C[CJ_UTILES]),
  genreFortDe = C => bas(C[CJ_FORT_GENRE]), morduesDe = C => milieu(C[CJ_FORT_GENRE]);
/**
 * Champ 55, comptes du gain (décision 194 b ; comptes.js), en S, sur le dernier pouls, non arrondis, tous positifs. CG_FLOCONS + n : ce que les cellules du joueur ont tiré du flocon
 * numéro n (leur somme est la ligne L0 ; au champ 7, GI_DEBIT compte toutes les souches). CG_CEDE : ce que ses cellules ont cédé au contact (la moitié au sol, l'autre à qui les use) ;
 * CG_PRIS : ce qu'il a pris au contact. Ce qui est tombé au sol avec des cellules : CG_COUPE sous sa coupe, CG_COUPE_ELLE sous celle d'une rivale, CG_ISOLEE pour toute autre mort sans
 * voisine ; ce qui reste de la ligne L7, la moitié du cédé ôtée, est le Trésor d'un cœur mort. CG_SCALPEL, CG_LAMPE : ce que l'observateur a emporté au scalpel, ou brûlé sous sa lampe ; CG_COEUR : les pas ordonnés du cœur ; CG_DELIE, CG_RENDUE : la part brûlée des cellules coupées de tout cœur, et d'une branche rendue.
 * CG_GENE : le prix d'une carte exprimée ; CG_AUTRE : ce que la carte d'une cellule brûle ensuite (le second prix de l'Éclaireuse, le cœur du Quorum, le Trésor gonflé). Le sel a son champ, 46.
 * Ce qui reste des lignes L4 et L5 est la maigreur du corps relié.
 */
export const CG_FLOCONS = 0, CG_NB_FLOCONS = 32, CG_CEDE = 32, CG_PRIS = 33, CG_COUPE = 34, CG_COUPE_ELLE = 35, CG_ISOLEE = 36, CG_SCALPEL = 37, CG_COEUR = 38, CG_DELIE = 39, CG_RENDUE = 40, CG_LAMPE = 41,
  CG_GENE = 42, CG_AUTRE = 43, CG_LARGEUR = 44;
/** (Décision 182 a, lot T2b-1a) La Poussée : une cellule tous les POUSSEE_CADENCE tics, POUSSEE_CELLULES au plus, POUSSEE_CELLULES_MIN au moins (à payer, et à gagner
 * vers l'épingle), PRIX_CELLULE S chacune, le prix d'une cellule neuve (tests/poussee-ecran.test.mjs le compare à celui de la règle). poussee.js et l'écran les lisent ici. */
export const POUSSEE_CADENCE = 4, POUSSEE_CELLULES = 15, POUSSEE_CELLULES_MIN = 3, PRIX_CELLULE = 0.75;
/**
 * (Décision 266 a et d, lot T2b-22) [Hâter], la même lecture pour la règle (hater.js) et l'écran. `taux` : la donnée `hater` du lieu, en centièmes de S par seconde. Le Trésor s'écrit en S entiers, le prix
 * aussi : arrondi au plus près, 1 S au moins, si bien que le Trésor affiché baisse de ce que le bouton disait. prixHate : le prix de `tics` ; ticsHates : ce que `s` S en ôtent.
 */
export const prixHate = (taux, tics) => Math.max(1, Math.round(tics * taux / 1000));
export const ticsHates = (taux, s) => Math.floor(1000 * s / taux);
/** Ce que [Hâter] prend et ôte pour un compte à rebours de `reste` tics et un Trésor de `tresor` S, écrit dans `sortie` : `s`, le prix pris (0 : moins d'un S, rien ne se peut) ; `ote`, les tics
 * ôtés ; `entier`, tout l'est. Le Trésor est lu comme l'écran le reçoit et l'écrit (champ 11, un Float32, arrondi) : un Trésor qui s'écrit 14 paie un prix de 14. */
export function jugerHate(sortie, taux, tresor, reste) {
  const a = Math.round(Math.fround(tresor)), p = prixHate(taux, reste), entier = a >= p;
  sortie.s = entier ? p : a; sortie.ote = entier ? reste : ticsHates(taux, a); sortie.entier = entier; return sortie;
}
/** Ce que l'événement `hate` (a1) a hâté : le verrou de [Lever] ou de [Remplacer], une épingle qui se pose, un Appel bloqué (plus sa cause, 1 la Poussée, 2 la Lame ou la parade), une plaie. */
export const HATE_VERROU = 0, HATE_POSE = 1, HATE_BLOCAGE = 1, HATE_PLAIE = 9;
/** Champ 56, chemins de la Poussée (décision 182 c ; écrit par trame.js depuis la ligne de la règle, poussee.js), deux lignes : la Poussée du joueur en cours, puis
 * (PP_APERCU) celle que l'aperçu joue, écrite par republierTrame. PP_EPINGLE, l'épingle ; PP_N, les cellules du chemin, celles déjà nées comprises (0 : pas de chemin) ;
 * PP_FAITES, celles déjà nées ; PP_PRIX, le prix d'une cellule, et PP_PAYE, ce qui est payé, en millièmes de S ; PP_FIN, le tic de fin ; PP_RAISON, à l'aperçu refusé pour son
 * chemin, la raison (RAISONS, 36 à 41 ; 0 sinon), et PP_DETAIL, le tic où la plaie se referme (38) ou la rivale (39) ; PP_PREMIER et la suite, les cellules du chemin
 * (y·W + x), PP_CELLULES au plus. Tout à 0 sans Poussée. Celle d'une rivale n'y est pas : le joueur ne voit pas ce qu'elle vise. */
export const PP_EPINGLE = 0, PP_N = 1, PP_FAITES = 2, PP_PRIX = 3, PP_PAYE = 4, PP_FIN = 5, PP_RAISON = 6, PP_DETAIL = 7, PP_PREMIER = 8, PP_CELLULES = 22, PP_LARGEUR = 30, PP_LIGNES = 2, PP_APERCU = 1;
/** Champ 57, ce qui nourrit le cœur de la rivale visée (décision 218 ; écrit par trame.js et par l'aperçu, avec repas.js), à l'objectif rivale sous la donnée `conduite: 1`, tant que la
 * cellule de ce cœur (celui du champ 51) est révélée ; 0 et −1 sinon. `repas`, par cellule, sur le plus court chemin de chaque flocon qui le nourrit jusqu'à lui, dans son corps, même
 * jamais vu : le pas vers le cœur, plus un (1 à 8 : PAS_X[p − 1], PAS_Y[p − 1]), RP_COEUR sur le cœur, 0 ailleurs. Quatre bits (RP_MASQUE) pour ce qui est, et, RP_RESTE bits plus
 * haut, quatre pour ce qui resterait après la coupe de l'aperçu (0 hors de lui). `repasFlocons`, RF_LIGNES flocons au plus, du plus proche au plus loin : RF_NUMERO, RF_CELLULE la
 * cellule où son chemin commence, RF_APRES celle où commencerait le chemin qui reste ; −1 sans. `repasPhrase` (PHRASES_LAME), ce que l'aperçu d'une coupe chez elle annonce : `plus`,
 * son cœur ne mangera plus ; `encore`, il mangera encore, par les chemins qui restent ; `pasVu`, tu ne vois pas son cœur ; `dejaPlus`, il ne mange déjà plus ; 0, rien. L'annonce ne
 * compte que les cellules révélées et celles des chemins montrés : rien d'autre de caché ne s'y lit (critère 217-2). */
export const RP_COEUR = 9, RP_MASQUE = 15, RP_RESTE = 4;
export const RF_NUMERO = 0, RF_CELLULE = 1, RF_APRES = 2, RF_LARGEUR = 3, RF_LIGNES = 8;
export const PHRASES_LAME = Object.freeze({ rien: 0, plus: 1, encore: 2, pasVu: 3, dejaPlus: 4 });
/** Champ 60, traits des coupes annoncées (décision 224 d) : une ligne par rivale (organismes 2 à 5, dans cet ordre), pour la coupe qu'elle annonce au joueur (champ 24, genre 6), tant que l'annonce
 * se montre : TC_ORG, elle ; TC_EFFET, le tic où elle coupe ; TC_X0 à TC_Y1, son trait, en cases, d'un bout à l'autre, raccourci à son premier morceau que le joueur voit, par la lecture même qui
 * raccourcit le sien (morceauAPortee). −1 partout sans annonce, sans une case vue, pour une coupe qui vise un autre corps, et pour la coupe du gué, une règle du lieu qui a son propre dessin. */
export const TC_ORG = 0, TC_EFFET = 1, TC_X0 = 2, TC_Y0 = 3, TC_X1 = 4, TC_Y1 = 5, TC_LARGEUR = 6, TC_LIGNES = 4;
/**
 * Champ 63 (décision 266 ; lot T2b-22). `tauxHate` : la donnée `hater` du lieu, en centièmes de S par seconde (jugerHate) ; 0, [Hâter] y est fermé. `refusPoussees`, une ligne par épingle du joueur, dans
 * l'ordre du champ 9 : ce que la règle répondrait à [Poussée] vers elle. PD_RAISON : 0, elle l'accepterait, et PD_DETAIL est le nombre de ses cellules, 1 au moins ; sinon la raison de son refus
 * (RAISONS), et PD_DETAIL ce qu'elle précise (38, le tic où la plaie se ferme ; 39, la rivale). 0 et 0 : une ligne vide. `plaiesTouchees`, une par ligne de plaie du champ 28, dans son ordre : une case
 * (y·L + x) de cette plaie que touche le corps du joueur, celle que [Hâter] prend ; −1 s'il ne la touche pas, ou là où [Hâter] est fermé.
 */
export const PD_RAISON = 0, PD_DETAIL = 1, PD_LARGEUR = 2, PD_LIGNES = 6;
/**
 * Champ 58, `seconds` (décision 203 d du J3), 8 lignes : les parts d'un corps coupées de leur cœur à qui la règle promet un second cœur (coeur.js, `partsPromises`), puis les cœurs
 * nés des parts des rivales (ceux du joueur sont au champ 11). Organisme (SC_ORG, 0 : ligne vide), état (SC_ETAT, ETATS_SECOND), place (SC_X, SC_Y : où il naîtra, ou bat), tic où il naîtra
 * si rien ne change (SC_TIC), cellules de la part (SC_CELLULES), 1 si le joueur les voit toutes (SC_ENTIERE), 1 si une coupe l'a détachée (SC_COUPEE ; 0 : elle s'est usée ou rompue).
 * D'une rivale, rien que le joueur ne voie : une part sans une cellule révélée n'a pas de ligne, SC_CELLULES ne compte que les révélées, et la place est la révélée la plus proche.
 */
export const SC_ORG = 0, SC_ETAT = 1, SC_X = 2, SC_Y = 3, SC_TIC = 4, SC_CELLULES = 5, SC_ENTIERE = 6, SC_COUPEE = 7, SC_LARGEUR = 8, SC_LIGNES = 8;
/** attend : il naîtra à SC_TIC ; sansFlocon : aucun flocon sous la part, il ne naîtra pas tant que c'est vrai ; plein : quatre cœurs déjà ; ne : il bat, et son vrai cœur aussi ; compte : il bat, son
 * vrai cœur est mort, et celui-ci compte pour la merci (traiter.js, coeurCompte). */
export const ETATS_SECOND = Object.freeze({ attend: 1, sansFlocon: 2, plein: 3, ne: 4, compte: 5 });
/**
 * Champ 58, `presse` (décision 203 d) : contre le cœur du champ 51, une fois vu, la cellule de la rivale (PR_X, PR_Y) qui le touche et que tes cellules sont le plus près de faire céder ;
 * combien de tes cellules la touchent (PR_CELLULES), leur force et sa tenue au dernier pas de contact, en centièmes de S par seconde (PR_FORCE, 0 au moins ; PR_TENUE), et 1 si la force
 * passe la tenue (PR_PRESSE) : ce pas compte pour la merci (traiter.js). −1 partout sinon.
 */
export const PR_X = 0, PR_Y = 1, PR_CELLULES = 2, PR_FORCE = 3, PR_TENUE = 4, PR_PRESSE = 5, PR_LARGEUR = 6;

/** Champ 59, passages des Appels (décision 199 b ; passage.js) : une ligne par épingle du joueur, dans l'ordre du champ 9. PS_TETE_X, PS_TETE_Y, le bout du bras qui la sert : la cellule du
 * corps d'où il la rejoint au plus court, le long de son passage ; PS_PREMIER et la suite, les sommets de ce passage (x, y), de son départ à l'épingle, PS_SOMMETS au plus : une ligne
 * brisée, droite entre deux sommets. −1 au-delà, et partout pour une épingle sans passage : une Route, un Relier (le champ 50 les porte), une Morsure, un lieu où un Appel ne va pas
 * droit (`appelDroit`). Ceux des rivales n'y sont pas : le joueur ne voit pas où elles vont. */
export const PS_TETE_X = 0, PS_TETE_Y = 1, PS_PREMIER = 2, PS_SOMMETS = 8, PS_LARGEUR = 18, PS_LIGNES = 6;
/** Champ 60, trajets des cœurs envoyés (décision 230 a, lot T3-1 ; coeur.js, tracerTrajet) : une ligne par cœur du joueur, dans l'ordre du champ 11, puis (TJ_APERCU) celui de l'aperçu, écrit par
 * republierTrame. TJ_ETAT, ETATS_TRAJET, 0 sans ordre ; TJ_X, TJ_Y, la cellule où le joueur l'envoie ; TJ_PAS, les pas qu'il a à faire dans son corps, sans borne ; TJ_AU_DELA, ceux qui restent de
 * là à la cible, par le sol, où son corps n'est pas encore ; TJ_COURUS, à l'aperçu fini, les pas payés de TJ_PAS ; TJ_PREMIER et la suite, les pas de tout le trajet, TJ_CHEMIN au plus,
 * PAS_PAR_ENTIER par entier, codés comme au champ 50 (PAS_X). */
export const TJ_ETAT = 0, TJ_X = 1, TJ_Y = 2, TJ_PAS = 3, TJ_AU_DELA = 4, TJ_COURUS = 5, TJ_PREMIER = 6, TJ_LARGEUR = 30, TJ_LIGNES = 5, TJ_APERCU = 4, TJ_CHEMIN = 240;
/** va : il a des pas à faire dans son corps ; attend : il est au plus près, et son corps doit avancer. */
export const ETATS_TRAJET = Object.freeze({ va: 1, attend: 2 });
/** Le type d'épingle d'une Morsure (champ 35 ; 1 à 4 comme au champ 9). */
export const TYPE_MORSURE = 5;
/** Champ 15 : la Veine en déclin, t = 12 (rang 12 de TYPES, ajouté par le lot 0b). */
export const T_DECLIN = 12;

// ---- Codes du § 3.6 et des champs ----

function inverse(table) {
  let max = -1;
  for (const nom in table) if (table[nom] > max) max = table[nom];
  const noms = [];
  for (let k = 0; k <= max; k++) noms.push(null);
  for (const nom in table) noms[table[nom]] = nom;
  return Object.freeze(noms);
}

/** Types des événements (champ 17). */
export const EVENEMENTS = Object.freeze({
  gisementRevele: 1, gisementAtteint: 2, gisementEpuise: 3, intentionAtteinte: 4, coupe: 5, delie: 6, coeurAffame: 7,
  coeurDeplace: 8, coeurRepu: 9, coeurProvisoire: 10, coeurFondu: 11, coeurPerdu: 12, organismeMort: 13, refus: 14,
  structure: 15, debordement: 16, objectifAtteint: 17, floconTenu: 18, premierTronc: 19, lieuGagne: 20, lieuPerdu: 21,
  // J2 (cahier du jalon 2, § 3.6)
  coeurAMerci: 22, sortAnnonce: 23, annonce: 24, intervention: 25, marque: 26, piocheOuverte: 27, telegraphe: 28, poussee: 29,
  retracte: 30, entaille: 31, expression: 32, humeur: 33, devore: 34, epargne: 35, contactNoue: 36, merciLeve: 37,
  // J3 : décision 68 (a) du cahier du jalon 3, la succession d'un cœur provisoire (décision 63 e) ; les codes 38 à 58 sont
  // ceux de l'acte II (§ 3.2), donnés par leurs lots
  coeurSuccede: 59,
  // sprint S1, § 2.16 (rupture.js) : la mort d'une cellule du joueur sépare une partie de son corps de son cœur ; a1
  // l'organisme (toujours 1), a2 la cellule morte (y·L + x), a3 la cause (CAUSES_RUPTURE)
  rupture: 61,
  // lot C2 : la colonie vidée (39 : a1 le numéro du gisement dans le lieu, a2 le nutriment)
  lysat: 39,
  // lot C2, décision 73 (f) : un changement de type qui attend depuis plus de 20 pouls (38 : a1 la cellule, a2 le type
  // visé, a3 l'organisme)
  typeEnAttente: 38,
  // lot E4 (partie 3 § 5) : les sites d'organe du joueur ; a1 le site (0 à 31), a3 l'organisme ; a2 : siteNe le type de
  // structure, siteMur les cartes (c1 + 8·c2 + 64·c3, codes des vocations), voeu, organeActif et organeEtiole la
  // vocation, sphincter 1 fermé ou 0 ouvert
  siteNe: 50, siteMur: 51, voeu: 52, organeActif: 53, organeEtiole: 54, sphincter: 55,
  // lot R4 (partie 2 § 5.6) : les morts du Phage d'un pouls, a1 le nombre de cellules (une fois par pouls où il y en a)
  mortPhage: 49,
  // lot R5 (partie 2 § 2.6) : l'entrée ou la sortie du Front commun, a1 actif (0 ou 1), a2 part du joueur × 1 000, a3
  // seuil × 1 000 (arrondis)
  frontCommun: 48,
  // lot R6 (partie 2 § 3.3 et § 5.6) : le Troc. trocPropose, une rivale propose (a1 la rivale, a2 = k1 + 4·k2 + 16·x, a3 =
  // y ; k1 et x ce qu'elle donne, k2 et y ce qu'elle demande) ; troc, un Troc a eu lieu, vu du joueur (a1 la rivale, a2 =
  // k1 + 4·k2 + 16·x, a3 = 4·y + gain d'Humeur ; k1 et x ce que le joueur donne, k2 et y ce qu'il reçoit). Encodages :
  // Choix du lot R6 (le cahier ne donne que leurs champs)
  trocPropose: 42, troc: 43,
  // lot R7 (partie 2 § 3.4, § 3.5 et § 5.6) : tribut, un Tribut du joueur (a1 la rivale, a2 = k1 + 16·x, a3 = gain
  // d'Humeur) ; pacte, un Pacte signé (a1 la rivale, a2 la fin du Pacte) ; pacteRompu, un Pacte rompu par une Morsure ou
  // une coupe du joueur (a1 la rivale). Encodages : Choix du lot R7 (le cahier ne donne que leurs champs ; a2 du Tribut
  // se lit comme celui du Troc, k2 = 0)
  tribut: 44, pacte: 45, pacteRompu: 46,
  // lot R8 (partie 2 § 3.6 et § 5.6) : fusion, la Fusion du joueur avec une rivale (a1 la rivale, a2 les cellules passées,
  // a3 = round(S) + 65 536·round(P) du trésor passé, chacun borné à [0 ; 65 535] et [0 ; 32 767] ; encodage : Choix du lot)
  fusion: 47,
  // lot R9 (partie 2 § 2.8 et § 5.6) : raidAnnonce, a1 la rivale, a2 la cellule du pont visé, a3 tEffet (t_A + 180) ;
  // raidFini, publié à t_A + 420, a1 la rivale, a2 sauvé (1) ou tombé (0), a3 les pertes (encodages : Choix du lot R9)
  raidAnnonce: 40, raidFini: 41,
  // lot E3b (partie 3 § 2.5 et § 5 ; décision 120 g) : une pioche de l'acte II passée, a1 son numéro dans le lieu (celui de
  // piocheOuverte, dont a2 vaut 1 pour une pioche passable et a3 porte le numéro ; 0 et 0 à la première pioche)
  piochePassee: 58,
  // sprint S1 (docs/v2/s1/SPEC.md § 2.4) : une épingle du joueur retirée faute de progrès, a1 l'épingle, a2 l'organisme,
  // a3 la cellule visée (comme intentionAtteinte ; 56 et 57 restent réservés, 59 aux ambitions)
  epingleUsee: 60,
  // lot S1-1f (décision 154 e du J3) : une Morsure du joueur retirée faute d'effet ; mêmes champs qu'epingleUsee
  morsureUsee: 62,
  // décision 162 (f) : une annonce d'une rivale refusée à son échéance ; a1 l'organisme, a2 la cellule (y·L + x), a3 le genre
  // (GENRES_INTENTION)
  annonceTombee: 63,
  // décision 158 (d) du J3 (tâche S1-2a2) : relie, le passage d'un Relier ouvert ; relierTombe, son passage perdu. a1 l'épingle, a3 une
  // cellule du passage, au milieu (y·L + x) ; a2, relie : 1, l'épingle reste et tient le passage (décision 164 f ; avant, l'organisme, 1
  // aussi) ; relierTombe : la cause (CAUSES_RELIER). Du joueur seulement
  relie: 64, relierTombe: 65,
  // décision 161 (k) du J3 (tâche S1-2c3) : l'Appel du joueur posé sur une odeur suit le flocon révélé ; a1 l'épingle (0 : une cible qui attend
  // la fin de son verrou), a2 le numéro du gisement dans le lieu, a3 sa nouvelle cible (y·L + x)
  odeurSuivie: 66,
  // décision 212 (a) du J3 (lot T2b-7) : le cœur d'une rivale que visait un ordre du joueur sort de sa vue ; a1 l'épingle (0 : une cible qui attend la fin de son verrou), a3 la
  // case où elle reste, la dernière où il l'a vu (y·L + x)
  coeurHorsDeVue: 67,
  // décision 230 (b) du J3 (lot T3-1) : la fin d'un ordre du cœur du joueur ; coeurArrive, il est où on l'a envoyé ; coeurArrete, plus aucun passage n'y mène. a1 le cœur, a3 la cellule visée
  // (y·L + x). Un ordre remplacé, ou arrêté par le joueur, n'en publie pas
  coeurArrive: 68, coeurArrete: 69,
  // décision 266 (a) du J3 (lot T2b-22) : le joueur a hâté un compte à rebours ; a1 ce que c'était (HATE_VERROU à HATE_PLAIE), a2 les tics ôtés, a3 le prix, en S comme l'écran l'a dit
  hate: 70,
});
/** Refus : la commande refusée (a1). */
export const COMMANDES = Object.freeze({
  appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, autre: 7,
  rendre: 8, pousser: 9, mordre: 10, traiter: 11, exprimer: 12, pioche: 13,   // J2 (§ 3.4)
  retenue: 14,   // J3 (cahier du jalon 3, § 3.2 ; lot C2)
  accepter: 15,   // J3, § 3.2 (lot R6) : accepter un Troc proposé
  vouer: 16, fermer: 17, ouvrir: 18,   // J3, partie 3 § 5 (lot E4)
  prioriser: 19,   // sprint S1, § 2.2 (lot S1-1a)
  hater: 20,   // décision 266 du J3 (lot T2b-22)
});
/** Refus : la raison (a2), dans l'ordre du § 3.6 (notion fermée, aucun jeton, cœur, commande inconnue, invalide, verrou,
 * épingle inconnue, organisme inconnu, organisme mort, hors de portée). */
export const RAISONS = Object.freeze({
  notionFermee: 1, aucunJeton: 2, coeur: 3, commandeInconnue: 4, invalide: 5, verrou: 6, epingleInconnue: 7,
  organismeInconnu: 8, organismeMort: 9, horsDePortee: 10,
  // J2 (cahier du jalon 2, § 3.4)
  horsTerritoire: 11, lieuGagne: 12, exclu: 13, pasAMerci: 14, dejaEpargnee: 15, structureInconnue: 16, tresorVide: 17, cibleInvalide: 18,
  pasDePioche: 19, expressionEnAttente: 20,
  // J3 (cahier du jalon 3, § 3.2 ; partie 3, lot E2)
  greffeExclue: 29, alleleNonAcquis: 30,
  // J3, partie 3 § 5 (lot E4)
  sitePasMur: 31,
  // J3, § 3.2 (lot R6) : le Troc ; trésor insuffisant (32) se lit avec a3 = l'organisme, comme 29 à 31 (REFUS_ORGANISME)
  yChange: 21, trocRefuse: 22, pasDeContact: 23, humeurInsuffisante: 24, pasDeProposition: 25, tresorInsuffisant: 32,
  // lot R7 (partie 2 § 3.5 et § 5.5) : un Pacte déjà en cours
  pacteEnCours: 28,
  // lot R8 (partie 2 § 3.6 et § 5.5) : la Fusion refusée (une condition manque) ; une fusion déjà faite dans l'acte
  fusionImpossible: 26, fusionDejaFaite: 27,
  // sprint S1, § 2.8 (tâche S1-2a1) : un jalon de Route hors de portée du précédent (le premier : du corps) ; a3 porte son rang, de
  // 1 à 4 ; et (décision 158 d du J3, tâche S1-2a2) le passage d'un Relier trop long : a3 porte ses cellules, plus de 20
  jalonHorsDePortee: 33,
  // sprint S1, § 2.6 (lot S1-1b) : un ordre inconnu ou fermé dans le lieu, ou une cible qui ne convient pas à l'ordre
  // (a3 : l'organisme, plus 16 fois la cause d'un Relier refusé, CAUSES_RELIER ; 0 ailleurs)
  ordreInvalide: 34,
  // lot S1-1f (décision 154 f du J3) : un Appel vers une cible que le corps tient déjà
  dejaLa: 35,
  // lot T2b-1a (décision 182 b du J3) : ce qui bouche le chemin d'une Poussée, avant qu'elle ne paie ; a3 porte, pour 38, le tic où la plaie se referme, pour 39, la rivale
  brasDejaLa: 36, brasCoupe: 37, plaieFraiche: 38, rivaleDevant: 39, murDevant: 40, brasSeRetracte: 41,   // (41 : un bras qui se rétracte)
});
/** Structure : le genre (a1). */
export const GENRES = Object.freeze({ premier: 1, naissance: 2, fin: 3, retour: 4, classe: 5, reseau: 6 });
/** Le code du premier débordement des structures ; les suivants suivent l'ordre de DEBORDEMENTS de structures/etat.js. */
export const DEBORDEMENT_STRUCTURES = 10;
/** Débordement : le type (a1) ; 1 stock, 2 solveur, puis ceux des structures à partir de 10. */
export const DEBORDEMENTS = Object.freeze({
  stock: 1, solveur: 2, gisements: 10, noeuds: 11, segments: 12, faces: 13, candidats: 14, cellulesCandidats: 15, pistes: 16,
  cellulesPistes: 17, paires: 18, noyaux: 19, terminaux: 20,
});
/** Le type d'une épingle (champ 9) et d'une cible en attente (champ 10 ; 0 sans cible) : celui de l'Appel (typeAppel). */
export const TYPES_EPINGLE = Object.freeze({ gisement: 1, etendue: 2, soin: 3, route: 4, tenir: 6, relier: 7 });   // tenir : sprint S1, § 2.7 (5 : TYPE_MORSURE) ; relier : 158 d du J3
/** Pourquoi un Relier est refusé, ou tombe (décision 158 d du J3 ; src/logique/relier.js) : pas deux bras, aucun passage, trop long, déjà
 * reliés de près, deux parts détachées du cœur. */
export const CAUSES_RELIER = Object.freeze({ bras: 1, mur: 2, loin: 3, pres: 4, detache: 5 });
/** Un pas du passage d'un Relier (champ 50) : dx et dy selon son code, de 0 à 7 (les droites, puis les diagonales) ; PAS_PAR_ENTIER pas de
 * trois bits par entier, le premier au plus bas. */
export const PAS_X = Object.freeze([1, -1, 0, 0, 1, -1, -1, 1]), PAS_Y = Object.freeze([0, 0, 1, -1, 1, -1, 1, -1]), PAS_PAR_ENTIER = 10;
/** La classe d'une tache (champ 8) : matière de départ < 200, < 1 000, ≥ 1 000. */
export const CLASSES_TACHE = Object.freeze({ petite: 0, moyenne: 1, riche: 2 });
/** La classe d'un tronçon épais (champ 16), selon son D moyen. */
export const CLASSES_TRONCON = Object.freeze({ veine: 1, tronc: 2, artere: 3 });
/** lieuPerdu : la cause (a1). */
export const CAUSES_PERTE = Object.freeze({ finDatee: 1, plusDeCellule: 2, plusDeCoeur: 3, objectifManque: 4, stockInsuffisant: 5, colonieSousSeuil: 6, fievreAuCoeur: 7, coeurDepartMort: 8, revenuEffondre: 9 });
/** coeurDeplace : la cause (a3) ; refuge (3) et morceau (4) ajoutés par le lot A (arbitrage 2 du lot 0b ; coeur.js). */
export const CAUSES_DEPLACEMENT = Object.freeze({ faim: 1, commande: 2, refuge: 3, morceau: 4 });
/** L'identifiant de l'objectif (champ 14). */
export const OBJECTIFS = Object.freeze({ flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5, stock: 7, rive: 8, sain: 9, poles: 10, sortie: 11, revenu: 12 });
/** Champ 24 : le genre d'une intention (et l'action préparée du champ 25, le genre de l'événement telegraphe) ; cran : le
 * genre d'un réglage de cran dans la feuille d'une rivale (décision 45). */
export const GENRES_INTENTION = Object.freeze({ appelGisement: 1, appelEtendue: 2, appelFlair: 3, morsure: 4, poussee: 5, coupeEtrangere: 6, sort: 7, retracter: 8, cran: 9,
  // lot R6 (partie 2 § 5.4) : un Troc proposé par une rivale, cible 1 (le joueur), tEffet = fin de la fenêtre
  // lot R9 (partie 2 § 2.8 et § 5.4) : le raid de Carmin, de t_A à t_A + 360 ; x, y la cellule de l'épingle du raid, cible 1,
  // tEffet = t_A + 180
  raid: 10,
  trocPropose: 11 });
/** Champ 33 et événement marque : les catégories de marques. */
export const CATEGORIES_MARQUE = Object.freeze({ reseau: 1, predation: 2, alliance: 3, exploration: 4, sobriete: 5, apprentissage: 6, organes: 7 });
/** Champ 35 : la cause de l'état d'un jeton. */
export const CAUSES_JETON = Object.freeze({ aucune: 0, poussee: 1, coupeEtrangere: 2, morsure: 3 });
/** Champ 22, aperçu prêt (décision 194 f) : la cellule mourrait au pouls sans l'acte, et vit avec lui. */
export const FANTOME_SAUVEE = 1 << 11;
/** sortAnnonce : l'acte (a2). */
export const ACTES_SORT = Object.freeze({ devorer: 1, epargner: 2 });
/** annonce, intervention et champ 26 : le genre. */
/**
 * Causes d'une rupture (événement 61, a3 ; docs/v2/s1/SPEC.md, § 2.16) ; 0 : une mort que cette table ne nomme pas (lampe,
 * Phage, branche rendue par le joueur). La mort d'un cœur l'emporte sur ce qui l'a tué. (décision 163 g) Au contact d'une rivale :
 * 5 si une de ses Morsures est posée tout près (contact.js, MORSURE_PRES), sinon 7, l'usure ; forme d'avant : 5 dans tous les cas.
 */
export const GENRES_ECHEANCE = Object.freeze({ objectif: 1, ronde: 2, raid: 3, faim: 4, usure: 5, scelle: 6, verrou: 7, cran: 8, fin: 9, eclosion: 10 });
/** (Décision 215 d) Qui a coupé, d'après a3 de l'événement `coupe` : une rivale, ou 0, le joueur lui-même. Le bit 0 dit la coupe partielle. */
export const coupeurDe = a3 => a3 >> 1;
export const CAUSES_RUPTURE = Object.freeze({ atrophie: 1, coupe: 2, coupeEtrangere: 3, prelevement: 4, morsure: 5, coeur: 6, usure: 7 });
export const GENRES_ANNONCE = Object.freeze({ prelevement: 1, lampe: 2, sel: 3, antibiotique: 4 });
/** humeur : la cause (a3). */
// (lot R7 : tribut 7, l'Humeur gagnée par un Tribut ; pacteRompu 8, la rupture d'un Pacte ; Choix du lot)
export const CAUSES_HUMEUR = Object.freeze({ morsure: 1, coupe: 2, chevauchement: 3, retour: 4, epargner: 5, troc: 6, tribut: 7, pacteRompu: 8 });
/** Les types de structures, dans l'ordre de TYPES (structures/types.js) : t, de 0 à 12 (12 : la Veine en déclin, lot 0b du J2). */
export const TYPES_STRUCTURE = Object.freeze({
  tronc: 0, delta: 1, boucle: 2, pont: 3, charniere: 4, plexus: 5, fragment: 6, avancee: 7, fourche: 8, etoile: 9, empreinte: 10, isthme: 11, declin: 12,
});
/** (décision 155 d) Le préfixe de l'identifiant de chaque type, par son code (structures/types.js, TYPES[t].prefixe) : « VD1 ». */
export const PREFIXES_STRUCTURE = Object.freeze(['T', 'D', 'B', 'P', 'CH', 'PX', 'F', 'AV', 'FO', 'E', 'EM', 'I', 'VD']);
/** Les classes de chaque type, dans l'ordre de TYPES[t].classes : c est le rang dans cette liste. */
export const CLASSES_STRUCTURE = Object.freeze([['tronc', 'artere'], ['delta', 'eventail'], ['boucle', 'anneau'], ['pont'], ['charniere'],
  ['carrefour', 'amas'], ['bouture', 'lambeau'], ['avancee'], ['fourche'], ['etoile'], ['empreinte'], ['isthme'], ['declin']].map(c => Object.freeze(c)));
/**
 * Le rang de chaque type dans la Sélection (§ 6.3), par t : Plexus > Anneau ou Boucle > Delta, Éventail ou Étoile >
 * Fourche > Tronc ou Artère > Avancée > Pont, Isthme ou Charnière > Empreinte ou Veine en déclin > Fragment (la Veine en
 * déclin avec l'Empreinte : choix du lot 0b du J2, soumis au directeur).
 */
export const RANG_SELECTION = Object.freeze([4, 2, 1, 6, 6, 0, 8, 5, 3, 2, 7, 6, 7]);

export const NOMS_EVENEMENTS = inverse(EVENEMENTS), NOMS_COMMANDES = inverse(COMMANDES), NOMS_RAISONS = inverse(RAISONS),
  NOMS_GENRES = inverse(GENRES), NOMS_DEBORDEMENTS = inverse(DEBORDEMENTS), NOMS_TYPES_EPINGLE = inverse(TYPES_EPINGLE),
  NOMS_CLASSES_TACHE = inverse(CLASSES_TACHE), NOMS_CLASSES_TRONCON = inverse(CLASSES_TRONCON), NOMS_CAUSES_PERTE = inverse(CAUSES_PERTE),
  NOMS_CAUSES_DEPLACEMENT = inverse(CAUSES_DEPLACEMENT), NOMS_OBJECTIFS = inverse(OBJECTIFS), NOMS_TYPES_STRUCTURE = inverse(TYPES_STRUCTURE);

const CODES = Object.freeze({
  evenements: EVENEMENTS, commandes: COMMANDES, raisons: RAISONS, genres: GENRES, debordements: DEBORDEMENTS,
  typesEpingle: TYPES_EPINGLE, classesTache: CLASSES_TACHE, classesTroncon: CLASSES_TRONCON, causesPerte: CAUSES_PERTE,
  causesDeplacement: CAUSES_DEPLACEMENT, objectifs: OBJECTIFS, typesStructure: TYPES_STRUCTURE,
  genresIntention: GENRES_INTENTION, categoriesMarque: CATEGORIES_MARQUE, causesJeton: CAUSES_JETON, actesSort: ACTES_SORT,
  causesRupture: CAUSES_RUPTURE, genresEcheance: GENRES_ECHEANCE, causesRelier: CAUSES_RELIER,
  genresAnnonce: GENRES_ANNONCE, causesHumeur: CAUSES_HUMEUR, etatsSecond: ETATS_SECOND,
});

// ---- Codages en bits (tailles de la révision 3) ----

/** Le type codé d'une structure (champ 15, et a3 de l'événement structure) : t + 16·c ; Artère : 16. */
export function coderStructure(t, c) { return t + 16 * c; }
export function typeDeCode(code) { return code & 15; }
export function classeDeCode(code) { return code >> 4; }
/** La clé de tri des structures visibles (champ 15) : rang de la Sélection, puis ordre des types, puis numéro croissants. */
export function cleSelection(t, numero) { return (RANG_SELECTION[t] * 16 + t) * 4294967296 + numero; }   // (16 : au plus 16 types, codés sur 4 bits)
/** L'état d'une structure (champ 15) : bit 0, en sursis ; bits 1 et plus, longueur en cellules. */
export function coderEtat(sursis, longueur) { return (sursis ? 1 : 0) + 2 * longueur; }
export function sursisDe(etat) { return etat & 1; }
export function longueurDe(etat) { return etat >> 1; }
/** Tenu et rayon d'un gisement (champ 7) : tenu (0 ou 1) + 2·rayon, rayon entier. */
export function coderTenu(tenu, rayon) { return tenu + 2 * rayon; }
export function tenuDe(v) { return v % 2; }
export function rayonDe(v) { return (v - v % 2) / 2; }
