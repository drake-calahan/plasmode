// PLASMODE v2 — la table des grandeurs affichées de l'acte II (cahier du jalon 3, partie 5 § 5.2 ; lot I2b, décision
// 92 h ; J3-89, J3-90, et J3-81 de la partie 4). Données seules, sans DOM ni monde. Chaque ligne donne :
// - `id` : l'identifiant de la grandeur ;
// - `grandeur` : son nom au § 5.2 ;
// - `champs` : les numéros des champs de la trame qui la portent (trame-format.js) ; `colonnes` : leurs colonnes ;
// - `ou` : où l'écran la montre ; `condition` : quand (« toujours », « nutriment choisi », « lentille » (Besoins),
//   « lentille Traces », « feuille du gisement », « feuille du bilan », « fantome ») ;
// - `chemin` : son chemin dans la sortie d'observer(vue, écran) (observer.js, `acte2`), null tant que la trame ne la
//   porte pas (champs 39 à 42 réservés à 0, décision 89 b) ;
// - `lot` : le lot qui la montre ; `definition` : sa définition sur le monde — la fonction de tools/grandeurs.mjs qui la
//   calcule, ou, pour les quatre grandeurs du lot I1 que l'outil ne calcule pas encore, la source du monde que la trame
//   recopie (dit dans la ligne) ; null tant que la trame ne la porte pas.
// Les grandeurs du J2 (§ 5.8 du cahier du J2) restent celles d'observer() au J2. La ligne `autodigestion` (champ 46,
// décision 92 e) s'ajoute aux lignes du § 5.2 (Choix du lot I2b, au directeur).

const ligne = o => Object.freeze({ ...o, champs: Object.freeze(o.champs.slice()), colonnes: Object.freeze((o.colonnes ?? []).slice()) });

export const GRANDEURS_AFFICHEES = Object.freeze([
  ligne({ id: 'additionNutriment', grandeur: 'addition du nutriment k', champs: [12, 18], colonnes: ['BI_REVENU', 'BI_ENTRETIEN', 'BI_PERTES', 'BI_ECHANGES', 'BI_SURPLUS'],
    ou: 'bandeau, étage 1', condition: 'nutriment choisi', chemin: 'acte2.bandeau.termes', lot: 'I1', definition: 'acte2(monde, { nutriment }).bandeau.termes' }),
  ligne({ id: 'surplusNutriments', grandeur: 'surplus de chaque autre nutriment', champs: [12], colonnes: ['BI_SURPLUS'],
    ou: 'puce « P + 3 »', condition: 'toujours', chemin: 'acte2.bandeau.surplus', lot: 'I1', definition: 'acte2(monde).bandeau.surplus' }),
  ligne({ id: 'tresorPlafond', grandeur: 'trésor et plafond par nutriment', champs: [11], colonnes: ['CO_TRESOR + k', 'CO_PLAFOND + k'],
    ou: 'jauge', condition: 'toujours', chemin: 'acte2.bandeau.tresor', lot: 'I1', definition: 'acte2(monde).bandeau.tresor et .plafond' }),
  ligne({ id: 'repusDelies', grandeur: 'cœurs repus, cellules déliées', champs: [11, 13], colonnes: ['CO_REPU', 'delieN'],
    ou: 'icônes chiffrées', condition: 'toujours', chemin: 'acte2.bandeau.repus', lot: 'I1', definition: 'acte2(monde).bandeau.repus et .delies' }),
  ligne({ id: 'satisfactionP', grandeur: 'satisfaction en P par cellule', champs: [36], colonnes: ['CP_SAT'],
    ou: 'lentille Besoins', condition: 'lentille', chemin: 'acte2.besoins.sat', lot: 'I1', definition: 'acte2(monde, { besoins: true }).besoins.sat (monde.travail.sK[1] sur les cellules du joueur ; décision 96 f, lot I3b)' }),
  ligne({ id: 'stockP', grandeur: 'stock de P par cellule', champs: [36], colonnes: ['CP_STOCK'],
    ou: 'lentille Besoins ; carte de lecture', condition: 'lentille', chemin: 'acte2.besoins.stock', lot: 'I1', definition: 'acte2(monde, { besoins: true }).besoins.stock ((capacite·m + capaciteVeine·vol)·facteurC·phi[1] + provision[1] ; décision 96 f, lot I3b ; facteurC, décision 100 c)' }),
  ligne({ id: 'typeTissu', grandeur: 'type de tissu', champs: [37], colonnes: ['tissus'],
    ou: 'rendu des cellules', condition: 'toujours', chemin: 'acte2.tissus', lot: 'I1', definition: 'acte2(monde).tissus (monde.typeTissu, et le bit d\'attente si typeCible diffère ; décision 96 f, lot I3b)' }),
  ligne({ id: 'retenue', grandeur: 'Retenue, colonie, équilibre, épuisement, P prévu', champs: [38], colonnes: ['RE_CRAN', 'RE_COLONIE', 'RE_EQUILIBRE', 'RE_EPUISEMENT', 'RE_PREVU'],
    ou: 'feuille du gisement', condition: 'feuille du gisement', chemin: 'acte2.feuille.gisement', lot: 'I1', definition: 'acte2(monde, { gisement }).gisement (org.retenue, la réserve du gisement, equilibreColonie, org.retenueSuivi ; décision 96 f, lot I3b)' }),
  ligne({ id: 'relations', grandeur: 'Humeur, pacte, Front commun, seuil, part', champs: [39], ou: 'feuille de la rivale ; lentille Besoins', condition: 'feuille ou lentille', chemin: null, lot: 'I4', definition: null }),
  ligne({ id: 'proposition', grandeur: 'proposition de Troc (k1, x, k2, y, fin)', champs: [39, 24], ou: 'épingle de la rivale', condition: 'toujours, feuille pour le détail', chemin: null, lot: 'I4', definition: null }),
  ligne({ id: 'raid', grandeur: 'raid (phase, pont, t_A)', champs: [39, 24], ou: 'épingle du raid', condition: 'dès l\'annonce', chemin: null, lot: 'I4', definition: null }),
  ligne({ id: 'pulsions', grandeur: '5 pulsions g_p, action préparée', champs: [24], ou: 'feuille de l\'épingle', condition: 'feuille', chemin: null, lot: 'I4', definition: null }),
  ligne({ id: 'phage', grandeur: 'ι du Phage', champs: [40], ou: 'voile violet sur les cellules révélées', condition: 'toujours', chemin: 'acte2.phage.iota', lot: 'I3b', definition: 'acte2(monde).phage.iota' }),
  ligne({ id: 'site', grandeur: 'site : type, maturité, vocation, état, cartes', champs: [41], ou: 'glyphe du site toujours ; feuille du site (acte2.feuille.site)', condition: 'toujours', chemin: 'acte2.sites', lot: 'I3b', definition: 'acte2(monde).sites' }),
  ligne({ id: 'ambitions', grandeur: 'ambitions, marquesDepuisPioche', champs: [42], ou: 'carte d\'ambition ; bandeau', condition: 'ronde 1 ; toujours', chemin: null, lot: 'I4', definition: null }),
  ligne({ id: 'selHab', grandeur: 'sel, habituation', champs: [43], colonnes: ['SH_SEL', 'SH_HAB'],
    ou: 'lentille Traces', condition: 'lentille Traces', chemin: 'acte2.traces.hab', lot: 'I2', definition: 'acte2(monde, { traces: true }).traces' }),
  ligne({ id: 'objectifActe', grandeur: 'objectif des types 7 à 12', champs: [44], colonnes: ['OA_TYPE', 'OA_PROGRES', 'OA_TENUS', 'OA_SEUIL', 'OA_R_REF', 'OA_R_RONDE', 'OA_IOTA_MAX', 'OA_FIN'],
    ou: 'objectif abrégé ; fiche', condition: 'toujours', chemin: 'acte2.objectif', lot: 'I2b', definition: 'acte2(monde).objectif' }),
  ligne({ id: 'apercuActe', grandeur: 'y, coût, refus prévu', champs: [45], colonnes: ['AA_CODE', 'AA_CIBLE', 'AA_K1', 'AA_X', 'AA_K2', 'AA_Y', 'AA_COUT', 'AA_RAISON'],
    ou: 'fantôme', condition: 'fantome', chemin: 'acte2.fantome', lot: 'I2b', definition: 'fantome(F) (poignée du fantôme)' }),
  ligne({ id: 'autodigestion', grandeur: 'perte d\'autodigestion du sel du dernier pouls', champs: [46], colonnes: ['autodigestion[k]'],
    ou: 'feuille du bilan, sous les Pertes', condition: 'feuille du bilan', chemin: 'acte2.feuille.autodigestion', lot: 'I2b', definition: 'acte2(monde).autodigestion' }),
]);

/**
 * Les grandeurs du J2 (§ 5.8 du cahier du J2), qui « restent » au J3 (partie 5 § 5.2) : la table que J3-81 (b) lit avec
 * GRANDEURS_AFFICHEES pour les champs d'un Scripté (sa liste LU) qui ne sont pas de l'acte II (lot L2, tâche 4 ; Choix, au
 * directeur : le § 5.8 du J2 est une table du cahier, sans module). Chaque ligne : `id`, `grandeur` (le nom du § 5.8),
 * `champs` (numéros de la trame), `chemin` (la clé de la sortie d'observer(vue, { j2: true }) qui la montre) ; plus
 * l'écran lui-même (en-tête : tic, dimensions) et la carte que l'écran dessine (décision 90 d du J2, lot I7 : le
 * propriétaire de chaque cellule, champ 3, et les cœurs, champ 11).
 */
export const GRANDEURS_J2 = Object.freeze([
  ligne({ id: 'ecran', grandeur: 'tic et dimensions de l\'écran', champs: [1], chemin: 'tic' }),
  ligne({ id: 'carte', grandeur: 'la carte que l\'écran dessine : propriétaire, territoire, cœurs (décision 90 d du J2)', champs: [3, 20, 11], chemin: 'carte' }),
  ligne({ id: 'flocons', grandeur: 'centre, rayon, classe et reste d\'un gisement révélé ; flocon tenu', champs: [7], chemin: 'flocons' }),
  ligne({ id: 'taches', grandeur: 'centre, rayon et classe d\'une tache', champs: [8], chemin: 'taches' }),
  ligne({ id: 'jetons', grandeur: 'jetons libres, pris, verrouillés ; cibles en attente', champs: [10], chemin: 'jetons' }),
  ligne({ id: 'epingles', grandeur: 'épingles', champs: [9], chemin: 'epingles' }),
  ligne({ id: 'coeur', grandeur: 'trésor sur son plafond, repu', champs: [11], chemin: 'coeur' }),
  ligne({ id: 'bilan', grandeur: 'Addition, Entretien', champs: [12], chemin: 'bilan' }),
  ligne({ id: 'delie', grandeur: 'Délié (n, x)', champs: [13], chemin: 'delie' }),
  ligne({ id: 'objectif', grandeur: 'Objectif', champs: [14], chemin: 'objectif' }),
  ligne({ id: 'structures', grandeur: 'structures visibles ; Veine en déclin ; Fragilité ; cran', champs: [15], chemin: 'structures' }),
  ligne({ id: 'apercus', grandeur: 'aperçus des crans, de la Curiosité, de la Garde et de Rétracter ; réglages', champs: [29], chemin: 'apercus' }),
  ligne({ id: 'pioche', grandeur: 'cartes de la pioche', champs: [30], chemin: 'pioche' }),
  ligne({ id: 'territoires', grandeur: 'territoires', champs: [20], chemin: 'territoires' }),
  ligne({ id: 'contact', grandeur: 'cellules au contact ; fin de la cicatrice, de la merci', champs: [21, 34, 28], chemin: 'contact' }),
  ligne({ id: 'rivales', grandeur: 'Humeur, cellules et trésor d\'Azur ; épingles, g_p, U et prix', champs: [23, 24, 25, 32], chemin: 'rivales' }),
  ligne({ id: 'observateur', grandeur: 'annonces, points, niveau, lampe', champs: [26], chemin: 'observateur' }),
  ligne({ id: 'fantome', grandeur: 'addition du fantôme de la Poussée', champs: [31], chemin: 'fantome' }),
]);
