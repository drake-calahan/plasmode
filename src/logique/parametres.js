// PLASMODE v2 — paramètres d'un organisme (`org.P`) : les constantes de ses règles, issues plus tard de son génome.
// Les valeurs par défaut sont celles de la version finale du prototype « morphologie » (04/12) ; à un nutriment, elles
// redonnent son comportement. Unités : la cellule (longueur), la seconde (temps), l'unité de matière (quantité d'un nutriment).
// Un paramètre qui dépend du nutriment est un tableau de longueur K (nutriment 0 : le sucre).

import { huitiemes } from './alea.js';

/** Paramètres qui ne dépendent pas du nutriment : [valeur, unité, effet]. */
export const SCALAIRES = {
  // --- nourriture ---
  absorption: [0.3, 'matière/s', 'absorption par une cellule posée sur un sol riche, réserve vide (diminue quand la réserve approche la richesse du sol)'],
  // --- réserve locale ---
  tauRemplissage: [20, 's', 'temps de remplissage passif de la réserve quand les veines sont plus riches qu\'elle'],
  tauRestitution: [4, 's', 'temps de restitution de la réserve quand les veines sont plus pauvres qu\'elle'],
  // --- veines (Tero à saturation) : D tend vers Dmin + Dmax·u^mu / (1 + u^mu), u = flux / Qh ---
  D0: [1, 'conductance', 'conductance d\'une arête neuve (capillaire)'],
  Dmin: [0.05, 'conductance', 'conductance plancher d\'une arête sans flux'],
  Dmax: [3600, 'conductance', 'conductance plafond (au-dessus de Dmin)'],
  Qh: [9, 'matière/s', 'flux de demi-saturation de la veine'],
  mu: [1.25, '-', 'exposant de renforcement (multiple de 1/8 entre 0 et 3) : au-dessus de 1, les troncs gagnent sur les capillaires'],
  tauMonte: [2, 's', 'temps de croissance d\'une veine'],
  tauDescend: [4, 's', 'temps de décroissance d\'une veine sans empreinte (court : les veines parallèles se résorbent en un tronc)'],
  // --- empreinte (mémoire de service d'une veine) ---
  tauMarquage: [60, 's', 'temps de marquage : une veine doit servir longtemps pour être marquée'],
  tauOubli: [150, 's', 'temps d\'oubli de l\'empreinte'],
  kEmpreinte: [8, '-', 'une empreinte pleine ralentit la décroissance de la veine d\'un facteur 1 + kEmpreinte'],
  Dempreinte: [150, 'conductance', 'conductance de demi-marquage'],
  pEmpreinte: [0.6, 'biomasse', 'l\'empreinte protège le tissu : biomasse visée au moins pEmpreinte × empreinte (le tracé d\'un ancien tronc survit un temps ; 0 : règle éteinte)'],
  // --- tissu ---
  mNeuve: [0.5, 'biomasse', 'biomasse d\'une cellule neuve (son prix : composition × mNeuve)'],
  tauTissu: [10, 's', 'temps d\'ajustement du tissu vers sa biomasse visée'],
  tauFluxNet: [6, 's', 'lissage du flux net : l\'usage du tissu est le flux net, pas le va-et-vient du pouls'],
  usage0: [0.05, 'matière/s', 'usage (flux net) en dessous duquel le tissu n\'est pas entretenu'],
  usageDemi: [0.1, 'matière/s', 'usage de demi-saturation de la biomasse visée'],
  kGaine: [0.3, '-', 'gaine : la voisine d\'un tronc est entretenue comme si elle portait kGaine × (usage du tronc − qGaine)'],
  qGaine: [0.1, 'matière/s', 'usage d\'une voisine au-dessus duquel la gaine joue'],
  pVeine: [0.6, 'biomasse', 'biomasse visée maximale que donne la protection par une grosse veine'],
  Dprotege: [25, 'conductance', 'une veine plus épaisse que Dprotege protège sa cellule même sans flux net'],
  DprotegeDemi: [90, 'conductance', 'excès de conductance de demi-protection'],
  mNourrie: [0.8, 'biomasse', 'le tissu posé sur un gisement est entretenu au moins à ce niveau'],
  mMort: [0.08, 'biomasse', 'seuil de mort d\'une cellule'],
  recyclage: [0.6, '-', 'part de la matière du tissu rendue (à la réserve) quand il se résorbe ou qu\'une cellule meurt entourée ; le reste brûle'],
  // --- famine ---
  sFaim: [0.3, '-', 'satisfaction en dessous de laquelle la cellule se digère'],
  kFaim: [0.02, '1/s', 'vitesse d\'autodigestion à jeun complet'],
  // --- croissance dirigée (attrait des intentions) ---
  gPointe: [2, 'conductance', 'appétit d\'une pointe dirigée servie'],
  phiPointe: [0.25, 'concentration', 'une pointe dirigée ne puise qu\'au-dessus de cette concentration'],
  largeur0: [0.5, 'note', 'largeur de sélection du front des pointes dirigées (à richesse nulle)'],
  largeur1: [2, 'note', 'élargissement du front par unité de concentration moyenne (riche : front large)'],
  // --- exploration sans cible (financée par le surplus) ---
  gExploratrice: [0.3, 'conductance', 'appétit d\'une pointe exploratrice'],
  phiExploratrice: [0.4, 'concentration', 'une exploratrice ne puise qu\'au-dessus de ce niveau (surplus)'],
  pousseChoisie: [0, '-', '1 (le joueur d\'un lieu, posé par lieux/charger.js) : une pointe non dirigée ne pousse que là où la Curiosité du joueur la laisse aller (pointes.js, porteeSeule) ; 0 : partout'],
  bloc: [16, 'cellules', 'une seule exploratrice par bloc de bloc × bloc cellules (inhibition latérale)'],
  mucusBloquant: [0.5, '-', 'une pointe n\'entre pas dans le mucus plus frais que ce niveau (sauf attrait, gisement ou odeur)'],
  wNourriture: [3, 'note', 'prime d\'une cellule libre posée sur un gisement révélé à l\'organisme et non vide'],
  wOdeur: [2, 'note', 'poids de l\'odeur des gisements'],
  wMucus: [2, 'note', 'pénalité du mucus (mémoire externe des lieux déjà parcourus)'],
  wBruit: [1, 'note', 'poids du bruit fixe (retiré à chaque époque)'],
  wInertie: [2, 'note', 'prime à la direction de naissance de la cellule : + wInertie dans cette direction, + wInertie / 2 à 45°, − wInertie à 135° et au-delà'],
  capContinu: [0, '-', '1 : cap continu (cahier du jalon 1, § 7.4, tâche 7) : chaque cellule porte un cap entier de norme 256 et un écart entier ; à chaque note, le cap tourne d\'un quart vers la direction des meilleures voisines, et la pointe retient, parmi les voisines devant le cap, celle qui garde l\'écart au trait le plus petit (la note départage), sans inertie ; 0 : la meilleure note, avec l\'inertie'],
  wJeune: [3, 'note', 'prime à la jeunesse dans l\'élection de l\'exploratrice d\'un bloc : le pseudopode qui avance garde le rôle (0 : règle éteinte)'],
  ageJeune: [200, 'tics', 'âge auquel la prime à la jeunesse s\'annule'],
  epoqueBruit: [1200, 'tics', 'le bruit d\'exploration est retiré toutes les epoqueBruit tics'],
  // --- pouls ---
  periodePouls: [60, 'tics', 'tics entre deux battements du cœur'],
  refractaire: [30, 'tics', 'période réfractaire d\'une cellule'],
  vitesseOnde: [1, 'cellules/tic', 'couches de cellules franchies par l\'onde à chaque tic'],
  pompe: [0.15, '1/s', 'systole : part de sa réserve qu\'une masse injecte dans les veines par seconde au pic de l\'onde (force du pouls : stable = arbres, fort = boucles)'],
  aspiration: [1, '1/s', 'diastole : la masse aspire les veines vers sa réserve (conductance par unité de capacité, au creux de l\'onde)'],
  mPompe0: [0.4, 'biomasse', 'seules les masses pompent : facteur 0 sous mPompe0'],
  mPompe1: [0.8, 'biomasse', '… et 1 au-dessus de mPompe1'],
  coutPompe: [0.03, '-', 'part de la matière pompée qui brûle (prix du pouls)'],
  // --- cœur ---
  modulationCoeur: [0.5, '-', 'modulation du prélèvement du cœur par le battement (collecte / relâche)'],
  tauBarycentre: [20, 's', 'lissage du barycentre de l\'absorption de nourriture (cible de la migration de faim)'],
  coeurMorceau: [1, '-', '1 (par défaut : arbitrage 1 du directeur sur le rapport de correction du corps) : un corps qui se sépare sans coupe du joueur ni de rivale depuis le dernier calcul des corps (morts de maigreur, fonte, refuge) garde son cœur dans le morceau le plus grand en cellules (départage par masse, puis par plus petite cellule), sur sa cellule aux plus grosses veines ; l\'autre morceau devient délié (annoncé : coeurDeplace, cause « morceau ») ; une coupe garde la règle écrite (le cœur reste dans son morceau, même petit) ; 0 : un cœur vivant ne change jamais de corps (la règle écrite pour toute séparation)'],
  delieGele: [1, '-', '1 (règle du jeu, cahier du jalon 1, § 7.3, tâche 2) : les pointes d\'un corps délié (sans cœur, tDelie ≥ 0) sont gelées, il ne pousse pas ; 0 : elles poussent comme les autres (option des essais seulement : l\'exploration sans cible d\'emergence.test.mjs juge le réseau du prototype, qui n\'a pas de délié ; arbitrage 2 du directeur sur la correction 5 du lot A)'],
  faimCoeur: [0.05, 'concentration', 'à chaque fin de pouls, la faim d\'un cœur augmente de 1 si le surplus de sucre de sa cellule (phi − phiCoeur) est sous ce seuil, et revient à 0 sinon ; à 3 pouls de faim, il migre vers l\'absorption (migration de faim)'],
  tauRevenu: [10, 's', 'lissage du revenu (prélèvement du cœur par seconde)'],
  // --- interrupteurs des replis (cahier du jalon 1, § 2.4 ; éteints par défaut, sauf retenueLobe : arbitrage 5 du lot 0a) ---
  retenueLobe: [1, '-', '1 (par défaut : arbitrage 5 du lot 0a, J1-27) : une cellule du Lobe gras ne rend rien de sa réserve tant que le trésor de son cœur est à 0,9 de son plafond ou plus, sauf en famine (satisfaction sous sFaim) (repli « repu ») ; 0 : éteint'],
  rendreTresor: [0, '-', '1 : après 3 pouls de faim, le cœur rend au stock de sa cellule au plus prelevement × (phiCoeur − phi)⁺ par seconde de son trésor (repli « mort avec un trésor ») ; 0 : éteint'],
  pasFaim: [60, 'tics', 'un pas de migration de faim tous les pasFaim tics : 60, un pas par pouls (tic ≡ 59 mod 60) ; 30, deux (tics ≡ 29 et ≡ 59 mod 60 : repli « cœur relié »)'],
  // --- intentions et coupes (commandes) ---
  porteeIntention: [60, 'cellules', 'portée de l\'attrait d\'une intention (décroît avec la distance géodésique)'],
  rayonCoupe: [1.5, 'cellules', 'une coupe détruit les cellules à moins de cette distance du segment'],
  // --- solveur ---
  tolerance: [1e-3, '-', 'tolérance du gradient conjugué, rapportée au résidu des concentrations d\'avant le pas (ce qui change en un tic) : divisée par 10, les indicateurs bougent de moins de 5 % (tools/convergence.mjs ; à 1e-2, la résorption du cordon avance de 81 à 76 s avec le DIC)'],
  iterationsMax: [200, '-', 'itérations du gradient conjugué au plus (un garde-fou : le modèle exige un solveur convergé)'],
  departExtrapole: [1, '-', '1 : le gradient conjugué part de phi + la variation de sa solution au tic précédent (moins d\'itérations) ; 0 : de phi'],
  preconditionneur: [1, '-', '1 : Cholesky incomplet sans remplissage, sur la diagonale (DIC), cellules dans l\'ordre de la maille : 3 à 4 fois moins d\'itérations que Jacobi, à critère d\'arrêt égal ; 0 : Jacobi (la diagonale)'],
};

/** Paramètres par nutriment : [valeur du sucre (k = 0), valeur des autres nutriments, unité, effet]. */
export const PAR_NUTRIMENT = {
  capacite: [0.2, 0.2, 'matière/(biomasse·concentration)', 'stock mobile par unité de biomasse et par unité de concentration'],
  capaciteVeine: [0.05, 0.05, 'matière/(volume·concentration)', 'stock mobile par unité de volume de veine (Σ L·√D / 2) : les troncs contiennent du nutriment'],
  capaciteReserve: [1, 1, 'matière/(biomasse·concentration)', 'capacité de la réserve locale par unité de biomasse'],
  demiSaturation: [0.2, 0.2, 'concentration', 'demi-saturation de la consommation (Michaelis-Menten linéarisé)'],
  entretien: [0.01, 0, 'matière/(biomasse·s)', 'entretien du tissu : brûle ce nutriment (0 : le nutriment n\'entretient pas)'],
  entretienVeine: [0.001, 0, 'matière/(volume·s)', 'entretien des veines (× volume de veine)'],
  composition: [1.5, 0, 'matière/biomasse', 'matière de ce nutriment dans une unité de biomasse du tissu ordinaire (construire en exige toutes les parts ; J3-02, Divergence D-1 : [1,5 ; 0], le P n\'est que dans les organes et la cuirasse, COMPOSITIONS)'],
  prelevement: [8, 8, 'conductance', 'appétit du cœur (gCoeur) : il prend prelevement × (1 + modulationCoeur × onde du pouls sur sa cellule) × (phi − phiCoeur) par seconde, chaque nutriment pour lui-même, sauf quand il est repu de ce nutriment ; son trésor se remplit jusqu\'au plafond de l\'acte, le reste va aux réserves de son Lobe gras'],
  phiCoeur: [0.6, 0.6, 'concentration', 'le cœur ne prend que le surplus au-dessus de cette concentration'],
  perte: [0, 0.0174, '1/s', 'périssable : part du stock mobile, de la réserve, du chantier et du trésor qui périt par seconde, jamais du tissu (J3-01 : 0 pour S, 0,0174 pour P, soit 9,9 % par pouls de 60 tics ; 0 pour M, k = 2 : PERTE_PAR_K)'],
  poidsFlux: [1, 1, '-', 'poids du flux de ce nutriment dans le flux qui fait grossir les veines et dans l\'usage du tissu'],
};

/**
 * Le périssable par nutriment (cahier du jalon 3, partie 1 § 2.1 ; J3-01) : S (k = 0) ne périt pas, P (k = 1) périt de
 * 0,0174 par seconde, M (k = 2, acte III) ne périt pas. Il remplace la valeur « autres nutriments » de PAR_NUTRIMENT.perte.
 * Sous une Citerne (organe, partie 3), la perte de P vaut perteCiterne (4,97 % par pouls) ; sous antibiotique (partie 4),
 * perteAntibiotique (26,8 % par pouls) : la perte est un facteur par cellule (tissu.js, perteCellule ; point d'appel
 * tauxPerte), posé par la règle qui l'installe.
 */
export const PERTE_PAR_K = Object.freeze([0, 0.0174, 0, 0]);

/**
 * Les types de tissu de l'acte II (cahier du jalon 3, partie 1 § 2.2 ; J3-02 ; champ typeTissu, Divergence D-2 : le champ
 * `tissu` garde la vocation, 0 ordinaire et 1 cœur) : leur code est leur rang dans TYPES_TISSU.
 */
export const TYPES_TISSU = Object.freeze(['ordinaire', 'organe', 'cuirasse', 'blinde', 'kyste', 'grenier', 'gaine']);

/**
 * COMPOSITIONS[type][k] : la matière du nutriment k (S, P, M) dans une unité de biomasse de chaque type (partie 1 § 2.2,
 * modèle formel § 2). Le kyste garde son mt (il ne paie ni ne rend : J3-03) ; sa ligne est celle de l'ordinaire.
 * Choix (lot C1) : un organisme construit le type t à P.composition[k] + COMPOSITIONS[t][k] − COMPOSITIONS[0][k] (le
 * surcoût du type sur l'ordinaire, compType de tissu.js) : la table de la conception quand P.composition est celle de
 * l'ordinaire ([1,5 ; 0 ; 0]) ; un allèle de composition (Chitineuse, partie 3) déplace tous les types de son écart.
 */
export const COMPOSITIONS = Object.freeze([
  Object.freeze([1.5, 0, 0]), Object.freeze([1.5, 0.5, 0]), Object.freeze([1.5, 1, 0]), Object.freeze([1.5, 0, 0.25]),
  Object.freeze([1.5, 0, 0]), Object.freeze([1.5, 0, 0]), Object.freeze([1.5, 0, 0]),
]);

/**
 * ENTRETIEN_TYPE[type][k] : l'entretien propre du type, en matière du nutriment k par seconde et par unité de biomasse
 * (partie 1 § 2.2 ; u0_P = 0,010 de l'organe, modèle formel § 6), en plus de celui de l'organisme (P.entretien[k]).
 */
export const ENTRETIEN_TYPE = Object.freeze([
  Object.freeze([0, 0, 0]), Object.freeze([0, 0.010, 0]), Object.freeze([0, 0, 0]), Object.freeze([0, 0, 0]),
  Object.freeze([0, 0, 0]), Object.freeze([0, 0, 0]), Object.freeze([0, 0, 0]),
]);

/** L'entretien propre du type `type` en nutriment k (0 au-delà de M). */
export function entretienType(type, k) { const e = ENTRETIEN_TYPE[type]; return e !== undefined && k < e.length ? e[k] : 0; }
export const PERISSABLE = Object.freeze({ perteCiterne: 0.0085, perteAntibiotique: 0.052 });

/**
 * Les seuils des tissus passifs (J3-04 ; cahier du jalon 3, partie 1 § 2.4 ; modèle formel § 10 ; économie, « Tissus
 * passifs »), évalués une fois par seconde (tissu.js, tissusPassifs). Cuirasse : stress ≥ stressCuirasse tics de contact
 * (3 pouls), retour après sansContact ≥ retourCuirasse tics sans contact (5 pouls). Grenier : grenierT ≥ grenierT tics
 * d'usage sous use0, à distanceGrenier cellules au plus d'un gisement (Chebyshev) ; retour quand l'usage passe useH.
 * Gaine : une arête de la cellule où D > max(dGaine ; Dmax/diviseurGaine), Dmax étant la plus grande conductance des
 * arêtes internes de l'organisme au passage (décision 80 du J3, candidat (i) de la décision 77 ; la condition |Qm[S]| >
 * 0,1 de C1b, et son seuil qmGaine, sont ôtés) ; retour quand plus aucune. Inhibition
 * latérale (décision 11, seuil changé par la décision 73 b du J3 : 0,2 au lieu de 0,5, mesuré sur les fronts adossés,
 * Q de 0,22 à 0,26) : Q = poidsMoyenne·moyenne + poidsMinimum·minimum des q des voisines
 * vivantes de l'organisme, bascule si q ≥ 1 et Q ≥ seuilQ.
 */
export const TISSUS_PASSIFS = Object.freeze({
  stressCuirasse: 180, retourCuirasse: 300, grenierT: 600, distanceGrenier: 6, use0: 0.05, useH: 0.1, dGaine: 25, diviseurGaine: 4,
  poidsMoyenne: 0.65, poidsMinimum: 0.35, seuilQ: 0.2, pasCompteur: 10,
});

/**
 * Bornes (comprises) et pas de paramètres du corps (0 : toute valeur ; 1 : un entier ; 1/8 : un multiple de 1/8 ; par
 * nutriment : chaque valeur), pour les essais et les outils qui les tirent au sort ou les changent hors de la partie. La
 * commande regler n'en règle aucun depuis le cahier du jalon 1, § 7.4, tâche 10 (REGLAGES ci-dessous) ; ce tableau est
 * celui qu'elle acceptait avant (REGLABLES).
 */
export const BORNES = {
  // veines
  Qh: { min: 1, max: 40, pas: 0 },
  mu: { min: 0.5, max: 2, pas: 1 / 8 },
  tauMonte: { min: 0.5, max: 20, pas: 0 },
  tauDescend: { min: 1, max: 40, pas: 0 },
  // empreinte
  tauMarquage: { min: 10, max: 300, pas: 0 },
  tauOubli: { min: 20, max: 1000, pas: 0 },
  kEmpreinte: { min: 0, max: 20, pas: 0 },
  pEmpreinte: { min: 0, max: 1, pas: 0 },
  // croissance dirigée et exploration
  gPointe: { min: 0, max: 10, pas: 0 },
  phiPointe: { min: 0, max: 1.5, pas: 0 },
  largeur0: { min: 0, max: 5, pas: 0 },
  largeur1: { min: 0, max: 10, pas: 0 },
  gExploratrice: { min: 0, max: 2, pas: 0 },
  phiExploratrice: { min: 0, max: 1.5, pas: 0 },
  mucusBloquant: { min: 0, max: 1, pas: 0 },
  wNourriture: { min: 0, max: 10, pas: 0 },
  wOdeur: { min: 0, max: 10, pas: 0 },
  wMucus: { min: 0, max: 10, pas: 0 },
  wBruit: { min: 0, max: 5, pas: 0 },
  wInertie: { min: 0, max: 10, pas: 0 },
  wJeune: { min: 0, max: 10, pas: 0 },
  // pouls
  pompe: { min: 0, max: 1, pas: 0 },
  aspiration: { min: 0, max: 5, pas: 0 },
  coutPompe: { min: 0, max: 0.5, pas: 0 },
  // cœur
  prelevement: { min: 0, max: 40, pas: 0, parNutriment: true },
  phiCoeur: { min: 0, max: 2, pas: 0, parNutriment: true },
  modulationCoeur: { min: 0, max: 1, pas: 0 },
  faimCoeur: { min: 0, max: 0.5, pas: 0 },
  // intentions et coupes
  porteeIntention: { min: 10, max: 200, pas: 0 },
  rayonCoupe: { min: 0.5, max: 5, pas: 0 },
};

/**
 * Ce que la commande `regler` { parametre, valeur } accepte (cahier du jalon 1, § 3.4 et § 7.4, tâche 10) : les réglages
 * de jeu et leurs valeurs, rien d'autre. garde et phaseRelais sont des notions d'après, fermées dans tout lieu du J1 :
 * aucune valeur. Un réglage accepté verrouille son paramètre 300 tics (VERROU_REGLAGE).
 * - cran : kc ∈ {1, 2, 4} (Calme, Franc, Fort) → pompe 0,15·kc, aspiration kc, modulationCoeur min(1 ; 0,5·kc) (§ 7.2) ;
 * - curiosite : 0 → gExploratrice 0 ; 1 → gExploratrice 0,3, phiExploratrice 0,4, bloc 16 ; 2 → gExploratrice 0,6,
 *   phiExploratrice 0,3, bloc 12, entretien × 1,15 (de celui de la curiosité 1).
 */
export const REGLAGES = Object.freeze({
  cran: Object.freeze([1, 2, 4]),
  curiosite: Object.freeze([0, 1, 2]),
  garde: Object.freeze([0.45, 0.6, 0.8]),   // φC du sucre : Forte, Moyenne, Faible (cahier du jalon 2, § 3.4, § 3.10.13)
  phaseRelais: Object.freeze([]),
});
/**
 * Rendre, ou Rétracter (cahier du jalon 2, § 3.10.5) : sur une branche rendue, m ← m − dt·m/τM à chaque tic, τM = 6 s ;
 * la part `recyclage` de la matière libérée va au stock de la cellule (0,8 ; 0,95 avec l'Autotomie, au J3), le reste
 * brûle ; une cellule rendue qui meurt sous mMort recycle de même 0,8 (corps.js, leguer). Rendre rend ainsi
 * 0,8 × (1 − e^−3) ≈ 76 % de la matière d'une branche en 3 pouls.
 */
export const RENDRE = Object.freeze({ tauM: 6, recyclage: 0.8 });
/** Durée du verrou d'un réglage, en tics : le même paramètre ne se règle plus avant (« verrou »). */
export const VERROU_REGLAGE = 300;
/** Le réglage qui change chaque paramètre du corps (les autres ne se règlent pas en partie). */
export const REGLE_PAR = Object.freeze({
  pompe: 'cran', aspiration: 'cran', modulationCoeur: 'cran',
  gExploratrice: 'curiosite', phiExploratrice: 'curiosite', bloc: 'curiosite', entretien: 'curiosite',
});

/**
 * Pose dans P (les paramètres d'un organisme) ce que donne le réglage `parametre` à la valeur `valeur`, déjà validée
 * (REGLAGES) ; `entretien1` : l'entretien de l'organisme à la curiosité 1 (par nutriment), que la curiosité 2 multiplie par
 * 1,15 et que les autres rendent tel quel. Ne touche à rien d'autre.
 */
export function appliquerReglage(P, parametre, valeur, entretien1) {
  if (parametre === 'cran') {
    P.pompe = 0.15 * valeur; P.aspiration = valeur; P.modulationCoeur = Math.min(1, 0.5 * valeur);
  } else if (parametre === 'curiosite') {
    P.gExploratrice = valeur === 0 ? 0 : valeur === 1 ? 0.3 : 0.6;
    P.phiExploratrice = valeur === 2 ? 0.3 : 0.4;
    P.bloc = valeur === 2 ? 12 : 16;
    const f = valeur === 2 ? 1.15 : 1;
    for (let k = 0; k < P.entretien.length; k++) P.entretien[k] = f === 1 ? entretien1[k] : entretien1[k] * f;
  } else if (parametre === 'garde') {
    // la Garde (J2) : le seuil du prélèvement du cœur sur le sucre, φC (Choix : le sucre seul, P et M gardent le leur)
    P.phiCoeur[0] = valeur;
  }
}

const NOMBRE = v => typeof v === 'number' && Number.isFinite(v);
// les paramètres qui ne prennent que des valeurs entières, validées par parametres() et par regler (pas de 1) : les
// interrupteurs
const ENTIERS = new Set(['departExtrapole', 'coeurMorceau', 'delieGele', 'preconditionneur', 'retenueLobe', 'rendreTresor', 'pasFaim', 'capContinu', 'pousseChoisie']);
// un tableau de nombres rangés « à virgule » dès sa création (le moteur JavaScript change la représentation d'un tableau
// d'entiers qui reçoit son premier nombre à virgule, et désoptimise les fonctions qui le lisent)
const aVirgule = valeurs => { const t = Array.from(valeurs, () => 0.5); for (let a = 0; a < t.length; a++) t[a] = valeurs[a]; return t; };

/**
 * Paramètres d'un organisme pour un monde à K nutriments : les valeurs par défaut, remplacées par `surcharges`.
 * Une surcharge d'un paramètre par nutriment est un tableau de longueur K, ou un nombre appliqué à tous les nutriments.
 * Lève une exception sur un nom inconnu ou une valeur invalide (c'est une erreur de programmation, pas une commande).
 */
export function parametres(surcharges = {}, K = 1) {
  if (!(K >= 1 && K <= 4 && (K | 0) === K)) throw new RangeError('parametres : de 1 à 4 nutriments');
  const P = {};
  for (const nom of Object.keys(SCALAIRES)) P[nom] = SCALAIRES[nom][0];
  for (const nom of Object.keys(PAR_NUTRIMENT)) { const [sucre, autre] = PAR_NUTRIMENT[nom]; P[nom] = Array.from({ length: K }, (_, k) => nom === 'perte' ? PERTE_PAR_K[k] : k === 0 ? sucre : autre); }
  for (const nom of Object.keys(surcharges)) {
    const v = surcharges[nom];
    if (nom in SCALAIRES) {
      if (!NOMBRE(v)) throw new TypeError(`parametres : ${nom} doit être un nombre`);
      P[nom] = v;
    } else if (nom in PAR_NUTRIMENT) {
      if (NOMBRE(v)) P[nom] = P[nom].map(() => v);
      else if (Array.isArray(v) && v.length === K && v.every(NOMBRE)) P[nom] = v.slice();
      else throw new TypeError(`parametres : ${nom} doit être un nombre ou un tableau de ${K} nombres`);
    } else throw new RangeError(`parametres : paramètre inconnu « ${nom} »`);
  }
  if (huitiemes(P.mu) < 0) throw new RangeError('parametres : mu doit être un multiple de 1/8 entre 0 et 3');
  if (P.departExtrapole !== 0 && P.departExtrapole !== 1) throw new RangeError('parametres : departExtrapole vaut 0 ou 1');
  if (P.coeurMorceau !== 0 && P.coeurMorceau !== 1) throw new RangeError('parametres : coeurMorceau vaut 0 ou 1');
  if (P.delieGele !== 0 && P.delieGele !== 1) throw new RangeError('parametres : delieGele vaut 0 ou 1');
  if (P.preconditionneur !== 0 && P.preconditionneur !== 1) throw new RangeError('parametres : preconditionneur vaut 0 ou 1');
  if (P.retenueLobe !== 0 && P.retenueLobe !== 1) throw new RangeError('parametres : retenueLobe vaut 0 ou 1');
  if (P.rendreTresor !== 0 && P.rendreTresor !== 1) throw new RangeError('parametres : rendreTresor vaut 0 ou 1');
  if (P.pasFaim !== 60 && P.pasFaim !== 30) throw new RangeError('parametres : pasFaim vaut 60 ou 30');
  if (P.pousseChoisie !== 0 && P.pousseChoisie !== 1) throw new RangeError('parametres : pousseChoisie vaut 0 ou 1');
  if (P.capContinu !== 0 && P.capContinu !== 1) throw new RangeError('parametres : capContinu vaut 0 ou 1');
  if (!(P.composition.some(c => c > 0))) throw new RangeError('parametres : le tissu doit contenir au moins un nutriment');
  // une copie littérale : l'objet construit propriété par propriété est un dictionnaire pour le moteur JavaScript, et ses
  // nombres, mêlés aux calculs des boucles chaudes, y seraient mis en boîte à chaque tic (allocations). La copie est faite
  // d'un gabarit dont chaque nombre est « à virgule », puis reçoit les vraies valeurs : un champ créé avec un entier
  // (Qh = 9) qui recevrait plus tard une valeur à virgule (commande regler) changerait de représentation, et les
  // fonctions optimisées du tic qui lisent ces paramètres seraient désoptimisées. Les interrupteurs (ENTIERS) sont au
  // contraire créés entiers : ils ne reçoivent jamais que des entiers (validés ici, et par regler), et un champ entier se
  // lit sans allocation, même par l'interpréteur, alors qu'un champ à virgule y est mis en boîte à chaque lecture (une
  // étape d'une fois par seconde, longtemps interprétée, lit coeurMorceau : composerCorps ; et pasFaim : migrerCoeurs).
  const gabarit = {};
  for (const nom of Object.keys(P)) gabarit[nom] = Array.isArray(P[nom]) ? aVirgule(P[nom]) : ENTIERS.has(nom) ? 0 : 0.5;
  const Q = { ...gabarit };
  for (const nom of Object.keys(P)) if (!Array.isArray(P[nom])) Q[nom] = P[nom];
  return Q;
}
