// PLASMODE v2 — structures du réseau : la table des paramètres (seuils d'entrée et de maintien de chaque détecteur,
// règles du suivi, capacités). Valeurs du prototype « structures » (réglage final), sauf mention contraire.
// Chaque entrée : [valeur, unité, sens]. Les seuils de conductance sont donnés pour Dmax = 400 et multipliés, à chaque
// passe, par Dmax / 400 de l'organisme traité (SEUILS_D).

export const PARAMETRES = {
  // --- extraction du graphe des veines ---
  seuilHaut: [8, 'conductance (Dmax = 400)', 'une arête au moins aussi conductrice fait entrer ses deux cellules dans le masque des veines'],
  seuilBas: [4, 'conductance (Dmax = 400)', 'une cellule du masque en sort quand sa plus forte arête passe dessous (hystérésis temporelle)'],
  fermeture: [1, '0 ou 1', 'fermeture 3 × 3 du masque (jamais à travers un mur) : soude les brins parallèles d\'un même cordon'],
  pelage: [1, '0 ou 1', 'une cellule ajoutée par la fermeture hors du tissu n\'est gardée que si ses 4 voisines sont dans le masque'],
  eperon: [4, 'cellules', 'une branche pendante plus courte est élaguée'],
  brinIsole: [5, 'cellules', 'un brin isolé (deux bouts) plus court est ignoré'],
  fusion: [1, 'cellules', 'deux nœuds reliés par au plus autant de cellules sont fusionnés (−1 : jamais)'],
  avanceeAge: [3, 'passes', 'une cellule est jeune pendant ce nombre de passes après sa naissance (avancées)'],
  // --- tronc (classe artère) ---
  troncProlonge: [0.4, '-', 'à une jonction, le 2e segment prolonge le 1er si sa conductance en fait au moins cette part…'],
  troncRival: [0.8, '-', '…et si le 3e en fait moins de cette part du 2e (sinon : fourche)'],
  troncLong: [14, 'cellules', 'longueur d\'entrée d\'un tronc'],
  troncLongBas: [10, 'cellules', 'longueur de maintien'],
  troncPart: [0.10, '-', 'part du débit puisé aux gisements, à l\'entrée'],
  troncPartBas: [0.04, '-', 'part lissée sous laquelle un tronc est perdu…'],
  troncPartMin: [0.02, '-', 'une chaîne plus faible n\'est pas même candidate'],
  troncLissage: [0.25, '-', 'poids d\'une passe dans la part lissée'],
  troncGarde: [0.5, '-', '…sauf s\'il porte encore cette part du débit (lissé) de sa confirmation'],
  arterePart: [0.30, '-', 'un tronc devient artère au-dessus de cette part lissée…'],
  arterePartBas: [0.20, '-', '…et le reste jusqu\'à celle-ci'],
  // --- delta (classe éventail) ---
  deltaRayons: [5, 'rayons', 'rayons du masque qui traversent la couronne d\'un gisement, à l\'entrée'],
  deltaRayonsBas: [4, 'rayons', 'au maintien'],
  eventail: [0.6, '-', 'concentration des rayons (|Σ vecteurs unitaires| / n) à partir de laquelle le delta est un éventail'],
  // --- boucle (classe anneau) ---
  boucleAire: [9, 'cellules', 'aire d\'une face, à l\'entrée'],
  boucleAireBas: [5, 'cellules', 'au maintien'],
  anneauMurs: [3, 'cellules', 'murs enclos à partir desquels la boucle est un anneau'],
  anneauVide: [16, 'cellules', 'aire à partir de laquelle une face au moins à moitié vide est un anneau'],
  // --- plexus (carrefour ou amas) ---
  plexusBranches: [4, 'segments', 'segments épais d\'un carrefour'],
  plexusEpais: [16, 'conductance (Dmax = 400)', 'conductance d\'un segment épais, à l\'entrée'],
  plexusEpaisBas: [11, 'conductance (Dmax = 400)', 'au maintien'],
  plexusAmas: [4, 'jonctions', 'jonctions d\'un amas, à l\'entrée'],
  plexusAmasBas: [3, 'jonctions', 'au maintien'],
  plexusLien: [6, 'cellules', 'longueur maximale d\'un segment qui lie deux jonctions d\'un amas'],
  plexusRayon: [5, 'cellules', 'rayon maximal d\'un amas'],
  // --- fragment (bouture ou lambeau), avancée ---
  fragmentTaille: [5, 'cellules', 'taille d\'un fragment, à l\'entrée'],
  fragmentTailleBas: [3, 'cellules', 'au maintien'],
  avanceeTaille: [6, 'cellules', 'taille d\'une avancée, à l\'entrée'],
  avanceeTailleBas: [4, 'cellules', 'au maintien'],
  // --- fourche : angles testés par leur cosinus ---
  fourcheLong: [5, 'cellules', 'longueur minimale de chacune des trois branches'],
  fourcheCosMin: [-0.766, '-', 'cosinus de 140° : plus petit cosinus permis entre deux branches, à l\'entrée'],
  fourcheCosMax: [-0.174, '-', 'cosinus de 100° : plus grand cosinus permis, à l\'entrée'],
  fourcheCosMinBas: [-0.866, '-', 'cosinus de 150°, au maintien'],
  fourcheCosMaxBas: [0, '-', 'cosinus de 90°, au maintien'],
  // --- étoile ---
  etoileBranches: [3, 'gisements', 'gisements feuilles reliés directement à un même nœud'],
  // --- empreinte (nouveau) ---
  empreinteSeuil: [0.5, '-', 'empreinte de veine (mémoire de service) d\'une cellule de la chaîne'],
  empreinteLong: [8, 'cellules', 'longueur de la chaîne, à l\'entrée'],
  empreinteLongBas: [6, 'cellules', 'au maintien'],
  // --- Veine en déclin (cahier du jalon 2, § 3.10.12 ; mêmes seuils à l'entrée et au maintien) ---
  declinLong: [8, 'cellules', 'cellules de la chaîne (segment du squelette entre deux nœuds), au moins, à l\'entrée'],
  declinPart: [0.02, '-', 'part du flux de l\'organisme (Σ|Qm| de ses arêtes sur Σ|Qm| de toutes), sous laquelle elle reste pendant `confirme` passes'],
  declinImp: [0.5, '-', 'empreinte de veine (imp) moyenne de ses arêtes, en dessous'],
  declinLongBas: [6, 'cellules', 'au maintien (le cahier ne fixe que l\'entrée ; choix du lot 0b, soumis au directeur)'],
  declinPartBas: [0.08, '-', 'au maintien'],
  declinImpBas: [0.8, '-', 'au maintien'],
  // --- isthme (nouveau) ---
  isthmeErosion: [2, 'cellules', 'profondeur de l\'érosion du corps'],
  isthmePart: [0.05, '-', 'part de la biomasse de l\'organisme que pèse la plus petite part, à l\'entrée'],
  isthmePartBas: [0.03, '-', 'au maintien'],
  isthmeNoyau: [0.01, '-', 'part de la biomasse sous laquelle un noyau (corps érodé) ne compte pas comme une part'],
  // --- suivi d'identité ---
  confirme: [3, 'passes', 'observations fortes avant l\'annonce…'],
  dureeMin: [5, 's', '…et durée minimale d\'observation'],
  tenue: [8, 's', 'durée minimale d\'observation des types « lents » (pont, charnière, plexus, fourche, étoile, isthme)'],
  finCourte: [30, 's', 'la fin d\'une structure qui a vécu moins longtemps est un détail (poids 3)'],
  sursis: [10, 'passes', 'passes d\'absence pendant lesquelles une structure annoncée reste visible, sans événement, quel que soit son type (D5 ; prototype : 3 ; 10 ramène les retours d\'un tronc dans la liste visible sous 0,2 par tronc annoncé, voir docs/v2/structures.md)'],
  dementis: [1, '0 ou 1', 'une structure en sursis devient latente quand une structure contraire (coupe et boucle, tronc et empreinte) observée et visible est sur ses cellules (prototype : 0, pas de démentis)'],
  finImmediate: [1, '0 ou 1', 'une structure annoncée et absente dont une cellule de l\'empreinte est morte, ou dont une arête entre deux cellules de l\'empreinte a été coupée, depuis sa dernière observation finit aussitôt, datée de cette observation (D5 ; prototype : 0, elle attend la fin de sa mémoire latente)'],
  memoire: [15, 'passes', 'passes de mémoire latente après le sursis (cachée, elle garde son identité si elle revient) : latente de 11 à 25 passes d\'absence, puis finie, datée de sa dernière observation'],
  memoireCoupe: [45, 'passes', 'mémoire latente des ponts et charnières (latents de 11 à 55 passes d\'absence)'],
  memoireNom: [300, 'passes', 'après sa fin, le nom d\'une structure reste réservé pendant ce nombre de passes : la même structure qui revient (même type, même clé ou au moins `renom` de ses cellules à une cellule près, dans les deux sens) le reprend (« retour ») au lieu d\'un nom neuf (prototype : 0)'],
  renom: [0.8, '-', 'part des cellules de chaque empreinte, à une cellule près, que la structure revenue doit partager avec la structure finie pour reprendre son nom'],
  recouvrement: [0.5, '-', 'part de cellules communes (sur la plus petite empreinte) pour garder l\'identité'],
  reprise: [0.3, '-', 'une structure tout juste confirmée reprend l\'identité d\'une latente du même type qu\'elle recouvre à cette part (0 : jamais)'],
  classeDelai: [3, 'passes', 'passes consécutives avant un changement de classe'],
  // --- tableau de bord ---
  maxTerminaux: [128, 'gisements', 'gisements au plus dans les chemins du tableau de bord : borne voulue du coût (prototype : 64) ; au plus 89 vus (graphe maillé, pas 5, un gisement tous les deux croisements : 1,8 à 2,6 ms par calcul des chemins, 8,7 à 9,5 ms pour 341) ; au-delà, les mesures des chemins restent indéfinies et leurs records suspendus, le dépassement est compté'],
  tableauPeriode: [5, 'passes', 'les chemins entre gisements sont recalculés au plus une passe sur tant, et seulement si l\'ossature a changé'],
  tableauDerive: [0.05, '-', 'dérive relative de la résistance totale de l\'ossature qui compte comme un changement'],
  // --- moteur ---
  chauffe: [1, '0 ou 1', 'à la première installation dans un processus, la passe tourne d\'abord sur un monde dessiné, jeté ensuite (chauffe.js) : le moteur JavaScript l\'a compilée avant la première seconde de jeu (0 : pas de chauffe, pour mesurer un démarrage à froid)'],
  // --- capacités : dimensionnées d'après tools/plafonds-structures.mjs (plus grand usage vu dans les parties de référence,
  //     la scène avec obstacle, la scène de croissance, un disque de 10 000 cellules et les graphes maillés du
  //     contradicteur), avec une marge d'au moins 4 ; un débordement est compté dans l'état, jamais fatal ---
  maxGisements: [512, 'gisements', 'gisements suivis (numéros 1 à maxGisements) ; au plus 89 vus (graphe maillé, pas 5)'],
  maxNoeuds: [4096, 'nœuds', 'nœuds et proto-nœuds du graphe d\'un organisme ; au plus 377 vus'],
  maxSegments: [4096, 'segments', 'segments du graphe d\'un organisme (avant les fusions) ; au plus 736 vus'],
  maxFaces: [2048, 'faces', 'faces (régions closes) du squelette ; au plus 360 vues'],
  maxCandidats: [2048, 'candidats', 'candidats déposés par les détecteurs dans une passe ; au plus 461 vus'],
  cellulesCandidats: [6, '× N', 'cellules des empreintes des candidats d\'une passe, en multiple de la maille ; au plus 0,69 × N vu'],
  maxPistes: [1536, 'pistes', 'pistes suivies par organisme (tous types) ; au plus 373 vues, et 95 éteintes'],
  cellulesPistes: [65536, 'cellules', 'cellules des empreintes des pistes d\'un organisme ; au plus 10 712 vues (disque de 10 000 cellules)'],
  maxPaires: [4096, 'paires', 'paires (candidat, piste) retenues par type dans une passe ; au plus 271 vues (graphe maillé, pas 5)'],
  maxNoyaux: [64, 'noyaux', 'noyaux du corps érodé retenus comme parts (isthme) ; au plus 7 vus (scène de croissance)'],
};

/** Seuils de conductance, multipliés par Dmax / 400 de l'organisme. */
export const SEUILS_D = ['seuilHaut', 'seuilBas', 'plexusEpais', 'plexusEpaisBas'];

/** Valeurs par défaut, surchargées par `options` (noms inconnus refusés). */
export function parametresStructures(options = {}) {
  const P = {};
  for (const nom of Object.keys(PARAMETRES)) P[nom] = PARAMETRES[nom][0];
  for (const nom of Object.keys(options)) {
    if (!(nom in PARAMETRES)) throw new RangeError(`structures : paramètre inconnu « ${nom} »`);
    const v = options[nom];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError(`structures : le paramètre « ${nom} » doit être un nombre`);
    P[nom] = v;
  }
  for (const nom of ['maxGisements', 'maxNoeuds', 'maxSegments', 'maxFaces', 'maxCandidats', 'maxPistes', 'cellulesPistes', 'maxPaires', 'maxNoyaux', 'maxTerminaux'])
    if (!Number.isInteger(P[nom]) || P[nom] < 1) throw new RangeError(`structures : la capacité « ${nom} » doit être un entier positif`);
  return { ...P };
}
