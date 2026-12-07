// PLASMODE v2 — la disposition de la trame du J1 et ses codes (cahier du J1, § 3.5 et § 3.6). Ce module est la seule
// source des décalages, des ordres et des codes de la trame : trame.js l'écrit avec eux, le lecteur
// (src/interface/lecteur-trame.js) la lit avec eux et réexporte les tables de codes à l'interface et à la peau, et
// tests/trame-format.test.mjs relit docs/v2/trame.md contre lui. Il n'importe rien : l'interface le charge par le lecteur
// sans rien tirer d'autre de src/logique/.
//
// La trame tient en 19 champs qui se suivent, petit-boutistes, sans remplissage. N = W·H ; W et H sont pairs, donc N est
// multiple de 4 et tous les décalages le sont aussi. Les blocs par cellule sont entrelacés par cellule (i = y·W + x). Une
// liste a une taille fixe ; une ligne vide porte VIDE (−1) dans son premier champ, 0 pour le type d'un événement. Les
// données sont celles du joueur (organisme 1), sauf le propriétaire et l'en-tête. Une trame fait 59·N + 9 788 octets.

/** La plus grande largeur ou hauteur : les coordonnées des taches (champ 8) sont des Int16, donc x et y ≤ 32 767. */
export const MAILLE_MAX = 32768;

const OCTETS = { Uint8: 1, Int16: 2, Int32: 4, Uint32: 4, Float32: 4 };

// Les 19 champs du § 3.5, dans leur ordre : numéro, nom, titre (celui du tableau du cahier), parties. Une partie : nom,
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
  [14, 'objectif', 'Objectif', [['objectif', 'Int32', 1, 4]]],
  [15, 'structures', 'Structures visibles', [['structures', 'Int32', 64, 5]]],
  [16, 'troncons', 'Tronçons épais', [['troncons', 'Float32', 256, 6]]],
  [17, 'evenements', 'Événements du tic', [['evenements', 'Int32', 32, 4]]],
  [18, 'lignes', 'Lignes du bilan', [['lignes', 'Float32', 3, 8]]],
  [19, 'phi', 'Concentration', [['phi', 'Float32', 0, 1]]],
];

function verifierMaille(W, H) {
  if (!(Number.isInteger(W) && Number.isInteger(H) && W >= 2 && H >= 2 && W <= MAILLE_MAX && H <= MAILLE_MAX && W % 2 === 0 && H % 2 === 0))
    throw new RangeError(`trame : maille ${W} × ${H} refusée (largeur et hauteur entières, paires, de 2 à ${MAILLE_MAX})`);
}

/** La taille d'une trame de la maille W × H, en octets : 59·N + 9 788. */
export function tailleTrame(W, H) {
  verifierMaille(W, H);
  return 59 * W * H + 9788;
}

/**
 * La disposition de la trame d'une maille W × H (W et H pairs, de 2 à MAILLE_MAX ; sinon RangeError) :
 * `{ W, H, N, taille, champs, parties, codes }`, gelé.
 * - `champs` : les 19 champs dans l'ordre, chacun `{ numero, nom, titre, decalage, longueur, parties }` (octets) ;
 * - `parties` : les blocs typés de la trame, par nom (ceux des champs, dans l'ordre : entete, cellules, proprio,
 *   structure, veines, revele, resteSol, gisements, taches, epingles, jetons, coeurs, bilan, delieN, delieX, objectif,
 *   structures, troncons, evenements, lignes, phi), chacun `{ nom, type, decalage, nombre, octets, lignes, largeur }` :
 *   type ∈ Uint8, Int16, Int32, Uint32, Float32 ; nombre = lignes × largeur valeurs ; octets = nombre × taille du type ;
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
/** Champ 3 : 0 libre, 1 à 4 organisme, 255 mur. Le joueur est l'organisme 1. */
export const PROPRIO_LIBRE = 0, PROPRIO_MUR = 255, JOUEUR = 1;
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
/** Champ 14 : identifiant (OBJECTIFS), progrès, cible n, fin datée en tics (−1 sans fin). */
export const OB_ID = 0, OB_PROGRES = 1, OB_CIBLE = 2, OB_FIN = 3;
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
/** Le premier champ d'une ligne vide (champs 7 à 11, 15, 16 ; un événement vide a le type 0). */
export const VIDE = -1;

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
});
/** Refus : la commande refusée (a1). */
export const COMMANDES = Object.freeze({ appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, autre: 7 });
/** Refus : la raison (a2), dans l'ordre du § 3.6 (notion fermée, aucun jeton, cœur, commande inconnue, invalide, verrou,
 * épingle inconnue, organisme inconnu, organisme mort, hors de portée). */
export const RAISONS = Object.freeze({
  notionFermee: 1, aucunJeton: 2, coeur: 3, commandeInconnue: 4, invalide: 5, verrou: 6, epingleInconnue: 7,
  organismeInconnu: 8, organismeMort: 9, horsDePortee: 10,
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
export const TYPES_EPINGLE = Object.freeze({ gisement: 1, etendue: 2, soin: 3, route: 4 });
/** La classe d'une tache (champ 8) : matière de départ < 200, < 1 000, ≥ 1 000. */
export const CLASSES_TACHE = Object.freeze({ petite: 0, moyenne: 1, riche: 2 });
/** La classe d'un tronçon épais (champ 16), selon son D moyen. */
export const CLASSES_TRONCON = Object.freeze({ veine: 1, tronc: 2, artere: 3 });
/** lieuPerdu : la cause (a1). */
export const CAUSES_PERTE = Object.freeze({ finDatee: 1, plusDeCellule: 2, plusDeCoeur: 3 });
/** coeurDeplace : la cause (a3) ; refuge (3) et morceau (4) ajoutés par le lot A (arbitrage 2 du lot 0b ; coeur.js). */
export const CAUSES_DEPLACEMENT = Object.freeze({ faim: 1, commande: 2, refuge: 3, morceau: 4 });
/** L'identifiant de l'objectif (champ 14). */
export const OBJECTIFS = Object.freeze({ flocons: 1 });
/** Les types de structures, dans l'ordre de TYPES (structures/types.js) : t, de 0 à 11. */
export const TYPES_STRUCTURE = Object.freeze({
  tronc: 0, delta: 1, boucle: 2, pont: 3, charniere: 4, plexus: 5, fragment: 6, avancee: 7, fourche: 8, etoile: 9, empreinte: 10, isthme: 11,
});
/** Les classes de chaque type, dans l'ordre de TYPES[t].classes : c est le rang dans cette liste. */
export const CLASSES_STRUCTURE = Object.freeze([['tronc', 'artere'], ['delta', 'eventail'], ['boucle', 'anneau'], ['pont'], ['charniere'],
  ['carrefour', 'amas'], ['bouture', 'lambeau'], ['avancee'], ['fourche'], ['etoile'], ['empreinte'], ['isthme']].map(c => Object.freeze(c)));
/**
 * Le rang de chaque type dans la Sélection (§ 6.3), par t : Plexus > Anneau ou Boucle > Delta, Éventail ou Étoile >
 * Fourche > Tronc ou Artère > Avancée > Pont, Isthme ou Charnière > Empreinte > Fragment.
 */
export const RANG_SELECTION = Object.freeze([4, 2, 1, 6, 6, 0, 8, 5, 3, 2, 7, 6]);

export const NOMS_EVENEMENTS = inverse(EVENEMENTS), NOMS_COMMANDES = inverse(COMMANDES), NOMS_RAISONS = inverse(RAISONS),
  NOMS_GENRES = inverse(GENRES), NOMS_DEBORDEMENTS = inverse(DEBORDEMENTS), NOMS_TYPES_EPINGLE = inverse(TYPES_EPINGLE),
  NOMS_CLASSES_TACHE = inverse(CLASSES_TACHE), NOMS_CLASSES_TRONCON = inverse(CLASSES_TRONCON), NOMS_CAUSES_PERTE = inverse(CAUSES_PERTE),
  NOMS_CAUSES_DEPLACEMENT = inverse(CAUSES_DEPLACEMENT), NOMS_OBJECTIFS = inverse(OBJECTIFS), NOMS_TYPES_STRUCTURE = inverse(TYPES_STRUCTURE);

const CODES = Object.freeze({
  evenements: EVENEMENTS, commandes: COMMANDES, raisons: RAISONS, genres: GENRES, debordements: DEBORDEMENTS,
  typesEpingle: TYPES_EPINGLE, classesTache: CLASSES_TACHE, classesTroncon: CLASSES_TRONCON, causesPerte: CAUSES_PERTE,
  causesDeplacement: CAUSES_DEPLACEMENT, objectifs: OBJECTIFS, typesStructure: TYPES_STRUCTURE,
});

// ---- Codages en bits (tailles de la révision 3) ----

/** Le type codé d'une structure (champ 15, et a3 de l'événement structure) : t + 16·c ; Artère : 16. */
export function coderStructure(t, c) { return t + 16 * c; }
export function typeDeCode(code) { return code & 15; }
export function classeDeCode(code) { return code >> 4; }
/** La clé de tri des structures visibles (champ 15) : rang de la Sélection, puis ordre des types, puis numéro croissants. */
export function cleSelection(t, numero) { return (RANG_SELECTION[t] * 12 + t) * 4294967296 + numero; }
/** L'état d'une structure (champ 15) : bit 0, en sursis ; bits 1 et plus, longueur en cellules. */
export function coderEtat(sursis, longueur) { return (sursis ? 1 : 0) + 2 * longueur; }
export function sursisDe(etat) { return etat & 1; }
export function longueurDe(etat) { return etat >> 1; }
/** Tenu et rayon d'un gisement (champ 7) : tenu (0 ou 1) + 2·rayon, rayon entier. */
export function coderTenu(tenu, rayon) { return tenu + 2 * rayon; }
export function tenuDe(v) { return v % 2; }
export function rayonDe(v) { return (v - v % 2) / 2; }
