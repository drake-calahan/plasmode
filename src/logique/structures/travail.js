// PLASMODE v2 — structures du réseau : les tableaux de travail, créés une fois à l'installation et partagés par tous
// les organismes. Rien n'y passe d'une passe à la suivante : chaque passe d'un organisme les remplit avant de les lire
// (les tampons « st » ne servent qu'à éviter des remises à zéro : un tampon neuf ne peut égaler aucun tampon ancien).
// Seuls les caches déduits des murs et des gisements (index des gisements, distances entre gisements) survivent d'une
// passe à l'autre ; ils sont refaits quand les murs (leur empreinte) ou les gisements changent, et après
// une restauration. De même la sélection du joueur (selection.js), déduite de ses pistes : refaite à chacune de ses
// passes, après une restauration et après une copie.

import { creerDistances } from '../distances.js';
import { VX, VY } from '../monde.js';
import { NA, NT } from './types.js';
import { ST_LIGNES, ST_LARGEUR, VIDE } from '../trame-format.js';

/** Tableaux de travail : une classe, et non un littéral, pour que toutes les instances (un monde neuf, une partie
 *  recommencée, un essai) partagent la même forme d'objet dans le moteur ; un littéral de plus de 127 propriétés reçoit
 *  une forme neuve à chaque création, et le code compilé pour la forme d'un monde se désoptimise sur celle du suivant. */
class Travail {
  constructor(monde, P) {
    const { L, H, N } = monde, I = n => new Int32Array(n), F = n => new Float64Array(n), U = n => new Uint8Array(n);
    const CN = P.maxNoeuds, CS = P.maxSegments, CF = P.maxFaces, G = P.maxGisements, T = P.maxTerminaux, CC = P.maxCandidats, TP = P.maxPistes;
    this.P = P; this.L = L; this.H = H; this.N = N; this.CN = CN; this.CS = CS; this.CF = CF; this.G = G; this.T = T; this.CC = CC; this.TP = TP;
    // voisinage : 8 directions dans l'ordre des bits des tables (N, NE, E, SE, S, SO, O, NO), 4 directions (N, S, O, E),
    // et l'ordre des entités (N, S, O, E, NO, NE, SO, SE)
    this.o8 = Int32Array.of(-L, -L + 1, 1, L + 1, L, L - 1, -1, -L - 1);
    this.o4 = Int32Array.of(-L, L, -1, 1);
    this.oA = Int32Array.of(1, L, L + 1, L - 1);  // voisine au bout de l'arête 4·i + k (E, S, SE, SO)
    this.oEnt = Int32Array.of(-L, L, -1, 1, -L - 1, -L + 1, L - 1, L + 1);
    // arêtes des 8 voisines (ordre du monde : E, O, S, N, SE, NO, SO, NE) : arête = 4·i + aDecal[d] ; voisine = i + vDecal[d]
    this.vDecal = Int32Array.from(monde.voisin); this.aDecal = Int32Array.from(monde.voisin, (v, d) => (d & 1 ? 4 * v : 0) + (d >> 1));
    // les deux 4-voisines que longe la diagonale d (d ≥ 4) : i + dOx[d] et i + dOy[d]
    this.dOx = Int32Array.from(VX); this.dOy = Int32Array.from(VY, v => v * L);
    // organisme en cours
    this.id = 0; this.passe = 0; this.tic = 0; this.Thi = 0; this.Tlo = 0; this.epais = 0; this.epaisBas = 0; this.seuilsP = null; this.nCellules = 0; this.biomasse = 0; this.biomasseVive = 0; this.coeur = -1; this.premiereTic = -1;
    // débordements de la passe en cours (recopiés dans l'état de l'organisme à la fin de sa passe) ; debordeType[t] = 1 :
    // une capacité a débordé pour le type t, le suivi n'annonce rien de neuf pour lui à cette passe
    this.debordeNoeuds = 0; this.debordeSegments = 0; this.debordeFaces = 0; this.debordeCandidats = 0; this.debordeCellulesCand = 0; this.debordeNoyaux = 0;
    this.debordePistes = 0; this.debordeCellulesPistes = 0; this.debordePaires = 0; this.debordeTerminaux = 0; this.debordeType = new Uint8Array(NT); this.sitesDebordeOrg = 0; this.npAvant = 0;
    this.cellules = I(N);  // cellules de l'organisme, par indice croissant
    // tampons (compteurs monotones : jamais remis à zéro, même après une restauration)
    this.stTampon = 0; this.stVis = 0; this.stSeg = 0; this.stCarte = 0; this.stPasse = 0;
    // --- extraction (espace des cellules) ---
    this.s = F(N); this.cand = I(N); this.nCand = 0;
    this.m = U(N); this.dil = U(N); this.Lraw = I(N); this.nRaw = 0; this.Ldil = I(N); this.Lmask = I(N); this.nMask = 0; this.Lajout = I(N); this.nAjouts = 0; this.nPeles = 0;
    this.par = I(N); this.X5 = F(5 * N); this.act = I(N); this.act2 = I(N); this.C = I(N); this.sup = I(N); this.tampon = I(N);
    this.deg = U(N); this.ent0 = I(N); this.ent1 = I(N); this.noeud = I(N).fill(-1); this.vis = I(N); this.K = I(N); this.nK = 0; this.pile = I(Math.max(N, 64)); this.ent = I(8); this.chemin = I(64);
    this.segCells = I(N); this.nSegCells = 0; this.zone = U(N);
    this.coeurMasque = false; this.coeurSq = -1; this.coeurSite = -1; this.noeudCoeur = -1; this.fluxTotal = 0; this.nSitesGraphe = 0;
    // --- sites (amas de gisements collés) : index déduit de monde.gisement, refait quand le nombre de gisements ou les murs
    //     changent ; siteGis[numéro] : site du gisement (numéros 1..nGisIndex), gNumero[s] : plus petit numéro de son amas,
    //     siteCentre[cellule] : site dont c'est la cellule centrale (gCentre), −1 ailleurs ---
    this.sitesVersion = -1; this.nSites = 0; this.nGisIndex = 0; this.sitesIgnores = 0; this.sitesMurs = 0; this.siteGis = I(G + 1); this.gNumero = I(G); this.ufGis = I(G + 1);
    this.siteDeb = I(G + 1); this.siteCells = I(N); this.gX = F(G); this.gY = F(G); this.gRayon = F(G); this.gTaille = I(G); this.gCentre = I(G); this.gCx = I(G); this.gCy = I(G); this.siteCentre = I(N).fill(-1);
    this.coupe = U(N); this.gVivant = U(G); this.gTouche = U(G); this.gNoeud = I(G).fill(-1); this.gMarque = I(G); this.celNourrie = U(N); this.celNourrieSt = I(N); this.gListe = I(G); this.lienDe = I(Math.max(G, CS));
    // distances entre gisements (arbre couvrant minimal) : −1 = pas encore calculée ; refaites avec les murs et les gisements
    this.dGeo = new Float32Array(G * G).fill(-1); this.dLibre = new Int8Array(G * G).fill(-1);
    // distance de chaque paire de sites (s < t), rangée quand dLibre[i] vaut 2, recopiée par mots de 16 bits dans dTerm
    // (sites.js, distancesSites : décision 60 du cahier du jalon 2)
    this.dPaire = F(G * G); this.dPaire16 = new Uint16Array(this.dPaire.buffer); this.dGeoMurs = 0; this.dGeoValide = false; this.mursEmpreinte = 0; this.distances = creerDistances(L, H); this.sourceGeo = I(1);
    // --- graphe : proto-nœuds, nœuds, segments ---
    this.pnCell = I(CN); this.pnSite = I(CN); this.uf = I(CN); this.pnId = I(CN); this.nProto = 0;
    // cellules de chaque nœud, chaînées par assembler (les démentis les lisent toutes) : ncTete[v], la première du nœud v
    // (−1 : aucune), ncSuiv[cellule], la suivante ; ce sont les cellules des proto-nœuds qu'il a absorbés et celles des
    // segments courts devenus internes (le disque d'un site est lu dans siteCells) ; la case N reçoit les écritures sans effet
    this.ncTete = I(CN); this.ncSuiv = I(N + 1);
    this.nN = 0; this.nX = F(CN); this.nY = F(CN); this.nType = U(CN); this.nSite = I(CN); this.nDeg = I(CN); this.nCell = I(CN); this.nVol = F(CN); this.nNb = I(CN);
    this.nS = 0; this.sA = I(CS); this.sB = I(CS); this.sLen = F(CS); this.sD = F(CS); this.sDs = F(CS); this.sQ = F(CS); this.sLarg = F(CS); this.sVol = F(CS); this.scDeb = I(CS); this.scFin = I(CS);
    this.adjDeb = I(CN + 1); this.adjSeg = I(2 * CS); this.adjAutre = I(2 * CS);
    // --- analyse ---
    this.comp = I(CN); this.disc = I(CN); this.low = I(CN); this.parSeg = I(CN); this.it = I(CN); this.pileT = I(CN); this.cnt = I(CN); this.sepN = I(CN); this.sepT = I(CN);
    this.pont = U(CS); this.pontBas = I(CS); this.compT = I(CN); this.compLen = F(CN); this.compVol = F(CN); this.compN = I(CN); this.compS = I(CN); this.nComp = 0; this.principale = -1;
    this.deg2 = I(CN); this.horsOss = U(CN); this.segHors = U(CS); this.bout2 = U(CN); this.file = I(CN);
    this.nL = 0; this.lA = I(CS); this.lB = I(CS); this.lLen = F(CS); this.lRes = F(CS); this.lQ = F(CS); this.lVol = F(CS); this.lPont = U(CS); this.lIsole = I(CS); this.lDeb = I(CS + 1); this.lSegs = I(CS);
    // faces : étiquettes par cellule (0 non vue, −1 extérieur, 1..CF faces)
    this.face = I(N); this.nF = 0; this.fAire = I(CF + 2); this.fMur = I(CF + 2); this.fFood = I(CF + 2); this.fCorps = I(CF + 2); this.fRival = I(CF + 2); this.fVide = I(CF + 2); this.fSx = F(CF + 2); this.fSy = F(CF + 2);
    // en mots de 16 bits, et le périmètre d'une face sommé par segmentMaille (mailles.js, boucles : décision 60 du cahier du jalon 2)
    this.fSx16 = new Uint16Array(this.fSx.buffer); this.fSy16 = new Uint16Array(this.fSy.buffer); this.perim = F(1); this.perim16 = new Uint16Array(this.perim.buffer);
    this.fDeb = I(CF + 2); this.fSegs = I(2 * CS); this.fPos = I(CF + 2); this.sF1 = I(CS); this.sF2 = I(CS);
    // composantes du corps (liaisons par les arêtes vivantes, D > 0)
    this.cLab = I(N); this.nCompCorps = 0; this.corpsPrincipal = -1; this.cTaille = I(N); this.cSx = F(N); this.cSy = F(N);
    this.cSx16 = new Uint16Array(this.cSx.buffer); this.cSy16 = new Uint16Array(this.cSy.buffer);   // en mots de 16 bits (tissus.js, fragments)
    // composantes qui portent un cœur de coeurs[] (1 ; relais compris quand il y en aura) et leur nombre (tissus.js : Fragment)
    this.cCoeur = U(N); this.nCompCoeur = 0;
    // records du réseau (tableau.js, evenementsReseau) : nombre de passes qui créent encore l'objet d'une annonce sans la
    // publier, pour que le moteur connaisse ce littéral avant d'optimiser la fonction (deux suffisent : le moteur prépare
    // le modèle d'un littéral à sa deuxième exécution ; seize allouaient 10 Kio au début de chaque monde) ; aucune après
    // la chauffe, qui les a déjà faites (installation.js)
    this.essaiReseau = 2;
    // --- détecteurs ---
    this.suivA = I(CS); this.suivB = I(CS); this.segVu = I(CS); this.ufN = I(CN); this.amasN = I(CN); this.ux = F(3); this.uy = F(3);
    this.fragDeb = I(N); this.fragPos = I(N); this.fragNourri = U(N);
    this.qual = I(N); this.imx = F(N); this.smx = F(N);  // empreinte : tampon des cellules qualifiées, empreinte et conductance maximales
    this.erod = U(N); this.noyau = I(N); this.region = I(N); this.nMasse = F(N); this.masseNoyau = F(1);  // isthme : couche d'érosion (1, 2 ; 0 : noyau), noyau, part, masse de chaque noyau
    this.noyauMasse = F(P.maxNoyaux + 1); this.regionMasse = F(P.maxNoyaux + 1); this.noyauComp = I(P.maxNoyaux + 1); this.noyauCellule = I(P.maxNoyaux + 1);
    this.pairesNoyaux = I(2 * 4 * P.maxNoyaux); this.regVu = U(P.maxNoyaux + 1); this.regPile = I(P.maxNoyaux + 1);
    // --- tableau de bord ---
    this.somme = F(5); this.sig = I(1);                   // sommes décimales et signature de l'ossature (tableau.js)
    // décision 60 du cahier du jalon 2 : ce que cheminsChanges compare, en entiers que tout étage du moteur lit sans boîte
    // (signature du cache recopiée et dérive jugée par signerLiaison ; signatures lues par mots de 16 bits)
    this.sigCache = I(1); this.sig16 = new Uint16Array(this.sig.buffer); this.sigCache16 = new Uint16Array(this.sigCache.buffer); this.derive = U(1);
    // décision 66 : les décimaux d'une fois par passe que tableau et rangerTroncons confient aux primitives (decimaux.js) :
    // flux puisé (posé par l'extraction), seuil haut et sa racine (posés par preparer), débit cumulé d'un tronçon
    this.flux = F(1); this.seuils = F(2); this.debitTroncon = F(1);
    this.oIdx = I(CN); this.oNoeud = I(CN); this.oDeb = I(CN + 1); this.oLien = I(2 * CS); this.oAutre = I(2 * CS); this.oPos = I(CN);
    this.hk = F(2 * CS + 16); this.hv = I(2 * CS + 16); this.dist = F(CN); this.dlen = F(CN); this.regle = U(CN); this.cible = I(CN);
    this.dRes = F(T * T); this.dLen = F(T * T); this.dArbre = F(T * T); this.dTerm = F(T * T); this.dTerm16 = new Uint16Array(this.dTerm.buffer); this.term = I(T); this.termSite = I(T); this.dCoeurRes = F(T); this.primD = F(T); this.primP = I(T); this.primVu = U(T);
    // --- candidats d'une passe ---
    this.nCand2 = 0; this.nPaires = 0; this.nNoyaux = 0; this.cType = I(CC); this.cFort = U(CC); this.cDeb = I(CC); this.cN = I(CC); this.cCle = I(CC); this.cClasse = I(CC); this.cPris = U(CC); this.cA = F(CC * NA);
    this.cA16 = new Uint16Array(this.cA.buffer);   // cA en mots de 16 bits (suivi.js, lier : copie sans mise en boîte)
    this.cPool = I(Math.max(16, Math.ceil(P.cellulesCandidats * N))); this.cPos = 0; this.cPleine = false;
    // --- suivi ---
    this.carteSt = I(N); this.carteVal = I(N); this.votes = I(TP + 1); this.votants = I(TP + 1); this.paires = I(3 * P.maxPaires); this.poolNeuf = I(P.cellulesPistes); this.listeType = I(TP); this.visibles = U(TP);
    this.vuesReserve = [null, null, null, null]; this.vuesReserveSrc = [null, null, null, null];   // (sites.js, etatSites : réserves en mots de 16 bits, décision 60)
    this.vuesPistes = [null, null, null, null, null, null, null, null]; this.vuesPistesSrc = [null, null, null, null, null, null, null, null];   // (suivi.js, vuePistes)
    this.vuesEtat = [null, null, null, null, null, null, null, null]; this.vuesEtatSrc = [null, null, null, null, null, null, null, null];   // (etat.js, vueEtat : entiers de l'état lus par mots, décision 60)
    this.etendus = I(N + 1);   // cellules que vaut une cellule d'empreinte dans un démenti (suivi.js : etendre)
    this.quot = F(9);   // numérateurs et dénominateurs des moyennes de coordonnées (tissus.js)
    // --- sélection du joueur (selection.js ; décision 59 du cahier du jalon 2) : rangée à la passe de l'organisme 1,
    // recopiée par la trame (champs 15 et 4) ; elle survit d'une passe à l'autre comme les caches des sites, et elle est
    // refaite après une restauration ou une copie (elle se déduit des pistes)
    this.selCles = F(TP); this.selPistes = I(TP); this.selLignes = I(ST_LIGNES * ST_LARGEUR).fill(VIDE); this.selRang = U(N); this.selN = 0;
    for (let r = 0; r < ST_LIGNES; r++) this.selLignes.fill(0, ST_LARGEUR * r + 1, ST_LARGEUR * (r + 1));
  }
}

export function creerTravail(monde, P) { return new Travail(monde, P); }
