// PLASMODE v2 — le fantôme (cahier du jalon 2, § 6.3 et § 3.3 ; lot F). Le premier toucher d'un acte à fantôme met la
// partie en pause ; le fantôme joue la commande dans la jumelle (partie.js : creerJumelle, copierDans, avancerJumelle),
// jamais dans la partie : il ne restaure rien et n'écrit la trame que par republierTrame. Module du jeu, testé sous Node
// (tests/fantome.test.mjs) ; il ne lit que l'horloge de performance, pour le budget par image.
//
// Une partie a une jumelle et une poignée, allouées à son premier fantôme et resservies ensuite (aucune allocation au
// lancement hors de la commande, qui est un événement) : un fantôme lancé remplace donc le précédent de la même partie
// (**Choix** du lot F).
//
// Déroulé (§ 6.3) : lancerFantome copie l'état dans la jumelle, y applique la commande (les étapes jetons et commandes
// du tic) et calcule l'effet direct, sans simulation ; avancerFantome finit ce premier tic puis joue les suivants par
// avancerJumelle, au plus budgetMs de calcul par appel (au moins un tic), jusqu'à 60 ; resultatFantome rend ce qui meurt et ce qui tombe, l'addition du pouls et l'effet sur
// l'Humeur ; ecrireFantome les publie (champs 22 et 31) ; annulerFantome laisse la partie telle quelle.
//
// Le témoin (décision 172 c, point 1) : l'aperçu comptait tout ce qui meurt dans le pouls qui vient, et accusait l'acte de morts qu'il ne cause
// pas. La même jumelle joue donc d'abord le pouls sans l'acte (le témoin), repart de la partie, puis joue l'acte ; morts, chutes, termes et Humeur
// publiés sont la différence des deux. Une seconde jumelle épargnerait une copie (2 ms) et en coûterait 45 au premier aperçu. La partie est en
// pause tant que l'aperçu se calcule (page.js, ticsPermis) : les deux copies partent du même état. Sans commande, il n'y a rien à ôter.

import { A_LA_DEMANDE, soumettre, retirerCommande, ouverte } from '../logique/monde.js';
import { COMMANDES, RAISONS } from '../logique/commandes.js';
import { FANTOME_SAUVEE } from '../logique/trame-format.js';
import { creerDistances, LOIN, PAS, DIAGONALE } from '../logique/distances.js';
import { creerJumelle, copierDans, avancerJumelle, republierTrame } from './partie.js';
import { TYPE_MORSURE } from '../logique/intention.js';
import { coeurAttend, pasGratuit, PRIX_PAS_COEUR, TICS_PAS, partsPromises, PROMESSES, DELAI_SECOND } from '../logique/coeur.js';
import { ecrireTrajet, detailRefus } from '../logique/trame.js';
import { trocRendu } from '../logique/troc.js';
import { apercuRendre, brancheRendre, parCellule } from '../logique/rendre.js';
import { RENDRE_MANGE, RENDRE_SU } from '../logique/trame-format.js';
import { ecrireChemin } from '../logique/poussee.js';
import { PP_LARGEUR, PP_EPINGLE, PP_RAISON, PP_DETAIL, TJ_LARGEUR, TJ_AU_DELA, TJ_COURUS, RP_RESTE, RF_LIGNES, PHRASES_LAME, ETATS_SECOND } from '../logique/trame-format.js';
import { cheminsDuRepas } from '../logique/repas.js';
import { coeurVise, rivaleMontree } from '../logique/trame.js';
import { SITES_MAX, SO_LARGEUR, S_OCCUPE, S_X, S_Y, S_VOCATION, S_DRAPEAUX, DR_FERME } from '../logique/organes/sites-organe.js';
import { apercuCiterne } from '../logique/organes/vouer.js';

/** Bornes du fantôme (§ 6.3) : tics joués (un pouls), statuts du champ 31 ; `prise` (décision 168 c) : les tics d'une Morsure, 15 s, au bout
 * desquels le champ 45 dit le S qu'elle aura pris ; `marche` (décision 186 a) : les tics au plus d'un déplacement du cœur suivi, 3 min ;
 * `fonte` et `fonteMax` (T3-3) : un bras rendu a fondu au bout de 180 tics, ou un pouls plus tard s'il est épais, 360 au plus ; le pouls d'après dit ce que son absence change. */
export const FANTOME = Object.freeze({ tics: 60, marge: 12, celluleMax: 1500, prise: 150, marche: 1800, fonte: 180, fonteMax: 360 });
const AUCUN = 0, LOCAL = 1, PRET = 2, COMPLET = 3;

const maintenant = typeof performance !== 'undefined' && performance && typeof performance.now === 'function' ? () => performance.now() : () => Date.now();

// ---------------------------------------------------------------- le contexte d'une partie (alloué une fois)

const CONTEXTES = new WeakMap();

// (la dernière partie servie est gardée à part : une lecture de la table à chaque lancement allouait)
let dernierePartie = null, dernierContexte = null;

function contexte(P) {
  if (P === dernierePartie) return dernierContexte;
  let c = CONTEXTES.get(P);
  if (c === undefined) { c = creerContexte(P); CONTEXTES.set(P, c); }
  dernierePartie = P; dernierContexte = c;
  return c;
}

// (à part : une fonction qui crée des fermetures alloue son contexte à chaque appel)
function creerContexte(P) {
  const J = creerJumelle(P), m = J.monde, N = m.N;
  // dans la jumelle, les rivales ne décident rien de neuf : leur étape ne joue jamais (§ 6.3 ; leurs commandes déjà
  // soumises ou télégraphiées s'appliquent à l'étape des commandes)
  for (let a = 0; a < m.etapes.length; a++) if (m.etapes[a].nom === 'rivales') { m.etapes[a].periode = A_LA_DEMANDE; m.etapes[a].phase = -1; }
  // (décision 186 a) les pas payés du cœur suivi, comptés où ils se paient : l'étape des cœurs de la jumelle
  const suivi = new Int32Array(3), coeurs = m.etapes.find(e => e.nom === 'coeurs'), passer = coeurs.fonction;   // rang du cœur suivi + 1 ; pas payés ; pas faits
  coeurs.fonction = w => {
    const o = suivi[0] > 0 ? w.organismes[1] : undefined, H = o !== undefined ? o.etat.coeurs[suivi[0] - 1] : undefined;
    if (H === undefined) { passer(w); return; }
    const c = H.cellule, p = o.etat.cumul.pertes[0];
    passer(w);
    if (H.cellule !== c) suivi[2]++;
    if (H.cellule !== c && o.etat.cumul.pertes[0] - p > PRIX_PAS_COEUR - 1e-6) suivi[1]++;   // (un cumul en flottants : 2 S à l'arrondi près)
  };
  let iCommandes = -1;
  for (let a = 0; a < m.etapes.length; a++) if (m.etapes[a].nom === 'commandes') iCommandes = a;
  const c = {
    J, N, iCommandes, suivi,
    avant: new Uint8Array(N),        // propriétaire de chaque cellule avant l'acte
    delieAvant: new Uint8Array(N),   // 1 : cellule déjà déliée avant l'acte
    vu: new Uint8Array(N),           // 1 : cellule du joueur ou révélée au joueur, avant l'acte
    direct: new Uint8Array(N),       // effet direct : bit 0 meurt, bit 1 tombe
    region: new Uint8Array(N),
    termes0: new Float64Array(4), termes1: new Float64Array(4), humeur0: new Int32Array(8),
    // le témoin (décision 172 c, point 1) : le pouls sans l'acte ; `mort` et `tombe`, une cellule par octet ; termes et Humeur à sa fin ;
    // `copie`, ce qu'a coûté la copie de la partie (ms) : l'image qui en ferait une autre la garde dans son budget
    temoin: { mort: new Uint8Array(N), tombe: new Uint8Array(N), termes: new Float64Array(4), humeur: new Int32Array(8), pris: 0, copie: 0.5 },
    // acte : le champ 45 (apercuActe, lot I2), recopié par republierTrame
    // ; chemin : la ligne de l'aperçu du champ 56 (décision 182 c), écrite au lancement ; trajet : celle du champ 60 (décision 230 a), de même
    trame: { bits: new Uint16Array(N), entiers: new Int32Array(4), reels: new Float32Array(8), acte: new Int32Array(8), chemin: new Int32Array(PP_LARGEUR), trajet: new Int32Array(TJ_LARGEUR),
      // repas : ce que la Lame annonce de son cœur (champ 57, décision 218), écrit au lancement
      repas: { phrase: 0, n: 0, pas: new Uint8Array(N), numeros: new Int32Array(RF_LIGNES), cellules: new Int32Array(RF_LIGNES) } },
    options: { fantome: null, carte: null },
    copie: { region: null },
    morts: new Int32Array(N), chutes: new Int32Array(N), sauvees: new Int32Array(N),
    relieAvant: new Uint8Array(N), relie: new Uint8Array(N), file: new Int32Array(N),
    graines: new Int32Array(N), distances: creerDistances(m.L, m.H),
    phi0: Array.from({ length: m.K }, () => new Float64Array(N)),   // φ du lancement, tenu hors de la région (mode local)
    poignee: null,
  };
  c.options.fantome = c.trame;
  c.poignee = {
    partie: P, jumelle: J, commande: null, mode: 'complet', statut: AUCUN, code: 0, refus: 0, cible: 0,
    tics: FANTOME.tics, joues: 0, milieu: false, fini: true, annule: false, moyenneTic: 0,
    regionCellules: 0, region: c.region, nMorts: 0, nChutes: 0, nSauvees: 0, humeur: 0,
    // `addition` : le pouls entier, avec l'acte ; `change` : ce que l'acte en change (moins le témoin), ce que la trame publie
    addition: { revenu: 0, entretien: 0, pertes: 0, echanges: 0, surplus: 0 }, change: { revenu: 0, entretien: 0, pertes: 0, echanges: 0, surplus: 0 },
    temoin: 0, finTemoin: 0,   // tics joués par le témoin, et ceux qu'il joue (0 : sans commande)
    // l'aperçu de l'acte de l'acte II (champ 45 ; lot I2) : code (0 sans acte de l'acte II), cible, pas, pas restants
    acteCode: 0, acteCible: -1, acteLoin: false, actePas: 0, actePrix: 0, acteCout: 0, acteReste: -1, acteK2: 0, acteK1: 0, acteX: 0, acteY: 0,
    // (décision 168 c) une Morsure : `suite`, elle joue encore après son pouls ; `pris0`, le S pris en mordant au lancement ; `prise`, ce qu'elle
    // aura pris au bout de FANTOME.prise tics (−1 : pas encore su, ou un autre acte ; jamais moins que 0 une fois su, décision 189 a)
    suite: false, pris0: 0, prise: -1,
    // (décision 186 a) un déplacement du cœur : `marche`, les tics de l'ordre à l'arrivée (0 : pas encore su, ou un autre acte ; FANTOME.marche :
    // au moins autant ; −1 : il n'arrive pas)
    marche: 0,
    // (T3-3) un bras rendu : `fondu`, le tic, compté par pouls, où il a fini de fondre (0 : pas encore) ; `sans`, les tics joués sans l'ordre dans la suite ; `gain`, ce que l'ordre change au gain du pouls qui suit la fonte (S) ; `gainSu`, elle est finie
    fondu: 0, sans: 0, gain: 0, gainSu: false,
    // (T3-3, décision 242 b) une coupe : dans combien de tics un second cœur naît dans la part qu'elle détache (0 : aucun promis), et si le joueur la touche : son attente recommence
    // ; `promis`, ce que la règle en promet au bout du pouls, avant que la jumelle l'ait vu naître
    second: 0, secondTouche: false, promis: 0,
  };
  return c;
}

// ---------------------------------------------------------------- lectures

// Les termes exacts du bilan de l'organisme 1 en S (bilan.js, bilanPouls) : Revenu, Entretien, Pertes, Échanges.
function termesS(monde, sortie) {
  const o = monde.organismes[1];
  if (o === undefined) { sortie.fill(0); return; }
  const cu = o.etat.cumul, cx = o.etatJ2.contact, k = 0;
  sortie[0] = cu.extrait[k];
  sortie[1] = 0 - (cu.entretien[k] + cu.pompe[k]);
  sortie[2] = 0 - (cu.pertes[k] + cu.faim[k] + cu.perissable[k] + cu.tropPlein[k] + cu.gaspille[k] + cu.detritus[k] + cx.sol[k]);
  sortie[3] = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k];
}

// ---------------------------------------------------------------- le tic de la jumelle, en deux temps

// les étapes de a à b − 1 du tic courant de la jumelle (comme monde.js, avancer)
function etapes(m, a, b) {
  const E = m.etapes, tic = m.tic;
  for (let k = a; k < b; k++) { const e = E[k]; if (e.periode === 1 || tic % e.periode === e.phase) e.fonction(m); }
}

// copie la partie dans la jumelle (avec la région en mode local) et applique la commande : les étapes du tic jusqu'aux
// commandes comprises
function copierEtAppliquer(C, P, commande, region, sans = null) {
  const J = C.J, m = J.monde;
  C.copie.region = region; C.suivi[1] = 0; C.suivi[2] = 0;
  copierDans(J, P, C.copie);
  if (sans !== null) retirerCommande(m, sans);
  if (commande !== null) soumettre(m, commande);
  etapes(m, 0, C.iCommandes + 1);
}

// ---------------------------------------------------------------- l'API (§ 3.3)

/**
 * Lance le fantôme de `commande` (une commande du joueur, § 3.4, sans org ; null : aucune) sur la partie, en mode
 * 'local' ou 'complet' (§ 6.3). Copie l'état dans la jumelle, y applique la commande et calcule l'effet direct.
 * Rend la poignée (celle de la partie, resservie).
 */
export function lancerFantome(P, commande, options) {
  const C = contexte(P), F = C.poignee, J = C.J, m = J.monde, src = P.monde, N = C.N;
  const mode = options !== undefined && options !== null && options.mode === 'complet' ? 'complet' : 'local';
  const tics = options !== undefined && options !== null && Number.isInteger(options.tics) && options.tics > 0 ? options.tics : FANTOME.tics;
  const marge = options !== undefined && options !== null && Number.isInteger(options.marge) && options.marge >= 0 ? options.marge : FANTOME.marge;
  const celluleMax = options !== undefined && options !== null && Number.isInteger(options.celluleMax) && options.celluleMax >= 0 ? options.celluleMax : FANTOME.celluleMax;
  // l'état d'avant l'acte, lu dans la partie
  const proprio = src.proprio, o1 = src.organismes[1], revele = o1 !== undefined ? o1.revele : null, tDelie = src.tDelie;
  const avant = C.avant, vu = C.vu, delieAvant = C.delieAvant;
  for (let i = 0; i < N; i++) {
    const p = proprio[i]; avant[i] = p;
    vu[i] = (p === 1) | (revele !== null && revele[i] === 1 ? 1 : 0);
    delieAvant[i] = p !== 0 && tDelie[i] >= 0 ? 1 : 0;
  }
  relier(src, C.relieAvant, C.file);
  termesS(src, C.termes0);
  for (let o = 0; o < C.humeur0.length; o++) C.humeur0[o] = o < src.organismes.length && o >= 1 ? src.organismes[o].humeur[0] : 0;
  // la commande du joueur (org 1)
  let c = null;
  if (commande !== null && typeof commande === 'object') { c = { ...commande, org: 1 }; }
  // (lot R6) le Troc sans y : le y que la règle calcule sur la partie (troc.js, trocRendu), celui que l'écran soumettra
  if (c !== null && c.type === 'traiter' && c.acte === 'troc' && c.y === undefined) c.y = trocRendu(src, c.cible, c.k1, c.x, c.k2);
  F.commande = c; F.code = c !== null && typeof c.type === 'string' && COMMANDES[c.type] !== undefined ? COMMANDES[c.type] : (c === null ? 0 : 7);
  F.cible = c !== null && Number.isInteger(c.cible) ? c.cible : 0;
  F.tics = tics; F.joues = 0; F.fini = false; F.annule = false; F.moyenneTic = 0; F.refus = 0;
  F.nMorts = 0; F.nChutes = 0; F.humeur = 0; F.prise = -1; F.marche = 0; F.temoin = 0; F.fondu = 0; F.sans = 0; F.gain = 0; F.gainSu = false; F.second = 0; F.secondTouche = false; F.promis = 0;
  C.suivi[0] = c !== null && c.type === 'deplacerCoeur' && Number.isInteger(c.coeur) ? c.coeur + 1 : 0;
  // copie et commande ; l'effet direct
  copierEtAppliquer(C, P, c, null);
  F.refus = refusDuJoueur(m, c);
  cheminPoussee(m, c, F.refus, C.trame.chemin);
  annoncerRepas(src, m, c, F.refus, C.trame.repas);
  const mord = c !== null && c.type === 'mordre' && F.refus === 0 && tics < FANTOME.prise; F.pris0 = mord ? o1.etatJ2.evolution.morsure : 0;
  F.suite = mord || (C.suivi[0] > 0 && F.refus === 0) || (c !== null && c.type === 'rendre' && F.refus === 0 && tics < FANTOME.fonte);
  // (une autre Morsure mord déjà : ce qu'elle prendra d'ici FANTOME.prise tics n'est pas à celle-ci, et le témoin va jusque-là)
  F.finTemoin = c === null ? 0 : mord && mordDeja(o1) ? FANTOME.prise : tics; C.temoin.pris = 0;
  C.trame.trajet.fill(0);
  apercuActe(m, F, c, src, C.trame.trajet);
  effetDirect(C, F);
  // la région de l'acte (§ 6.3) ; au-delà de celluleMax cellules vivantes, le fantôme complet
  C.region.fill(0); F.regionCellules = 0;
  let effectif = mode;
  if (mode === 'local') {
    const n = regionActe(C, c, marge);
    let vivantes = 0;
    for (let i = 0; i < N; i++) vivantes += (C.region[i] !== 0) & (avant[i] !== 0);
    F.regionCellules = vivantes;
    if (n === 0 || vivantes > celluleMax) effectif = 'complet';
    // le mode local repart d'une copie avec la région (φ figé sur son bord, option bordFige du solveur : avancerFantome) ; hors
    // de la région, φ reste aussi celui du lancement après les étapes qui le récrivent (tissu, veines, croissance : figer)
    else for (let k = 0; k < C.phi0.length; k++) C.phi0[k].set(src.phi[k]);
  }
  F.mode = effectif;
  F.statut = effectif === 'local' ? LOCAL : COMPLET;
  // le premier tic reste au milieu : avancerFantome le finit (lancerFantome ne joue aucune étape du corps)
  F.milieu = true;
  return F;
}

// Le champ 45 (lot I2 ; partie 5 § 2.5) au lancement, dans la jumelle où la commande vient d'être appliquée : pour
// deplacerCoeur, la cible (y·L + x ; −1 hors de la maille) et le nombre de pas dans le corps jusqu'à elle (0 refusée) ;
// les pas restants se lisent à la fin du fantôme (conclure). (Lot I3, J3-96 (a)) Pour vouer, fermer et ouvrir : la cible
// est la cellule de la place du site (y·L + x de sa ligne ; −1 sans site), k1 le site, x l'effet dans la jumelle après
// la commande (vouer : le code de la vocation du site ; fermer, ouvrir : 1 fermé, 0 ouvert), sans coût (Choix du lot I3).
// Les autres actes de l'acte II viendront avec leurs lots. (T2b-1b, 5) Pour rendre, une structure ou une cellule : x les cellules qui partent, k1 le S que
// leur fonte rend au corps en 3 pouls, × 1 000 (rendre.js, apercuRendre), lus dans la partie avant l'acte ; refusé, sa raison (ecrireFantome). (T3-2) k2 : 1 quand un seul côté du cœur se rend ; y : RENDRE_MANGE quand ce bras mange ; (T3-3) puis RENDRE_SU, quand la suite a dit au coût ce que le gain change (suivreRendu).
const CITERNE = new Float64Array(3), RENDU = new Float64Array(5), ENTIERE = [];   // ENTIERE : (T3-2) la même forme, sans la cellule touchée
function apercuActe(m, F, c, src, trajet) {
  F.acteCode = 0; F.acteCible = -1; F.acteLoin = false; F.actePas = 0; F.actePrix = 0; F.acteCout = 0; F.acteReste = -1; F.acteK1 = 0; F.acteX = 0; F.acteK2 = 0; F.acteY = 0;
  if (c !== null && ((c.type === 'traiter' && c.acte === 'troc') || c.type === 'accepter')) { apercuTroc(src, F, c); return; }
  // (lot I4, J3-96 (a)) le Tribut, le Pacte et la Fusion : code traiter, cible la rivale, k1 et x (le Tribut ; 0 sinon),
  // comme le Troc ; la raison du refus prévu est celle de la jumelle (F.refus)
  if (c !== null && c.type === 'traiter' && (c.acte === 'tribut' || c.acte === 'pacte' || c.acte === 'fusionner')) {
    F.acteCode = COMMANDES.traiter; F.acteCible = Number.isInteger(c.cible) ? c.cible : -1;
    F.acteK1 = c.k1 | 0; F.acteX = c.x | 0;
    return;
  }
  if (c !== null && (c.type === 'vouer' || c.type === 'fermer' || c.type === 'ouvrir')) {
    apercuSite(m, F, c);
    // (T3-6, décision 276 b) une Citerne : le P que sa chair prend au stock, ce qu'il perd par pouls et ce qu'il perdra, × 1 000, lus dans la partie avant l'acte
    if (c.type === 'vouer' && c.carte === 'citerne' && F.refus === 0 && apercuCiterne(src, src.organismes[1], c.site, CITERNE)) { F.acteCout = Math.round(1000 * CITERNE[0]); F.acteK2 = Math.round(1000 * CITERNE[1]); F.acteY = Math.round(1000 * CITERNE[2]); }
    return;
  }
  if (c !== null && c.type === 'rendre') {
    if (F.refus === 0 && apercuRendre(src, 1, c, RENDU)) { F.acteCode = COMMANDES.rendre; F.acteX = RENDU[0]; F.acteK1 = Math.round(1000 * RENDU[2]); F.acteY = RENDU[4] > 0 ? RENDRE_MANGE : 0; F.acteK2 = !parCellule(c) && brancheRendre(src, 1, c.structure, ENTIERE) !== RENDU[0] ? 1 : 0; }
    return;
  }
  if (c === null || c.type !== 'deplacerCoeur') return;
  F.acteCode = COMMANDES.deplacerCoeur;
  const L = m.L;
  if (Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.y >= 0 && c.x < L && c.y < m.H) F.acteCible = c.y * L + c.x;
  if (F.refus !== 0) { F.acteReste = 0; return; }
  const org = m.organismes[1], H = org.etat.coeurs[c.coeur];
  F.actePas = ecrireTrajet(m, org, H.cellule, c.x, c.y, trajet, 0); F.acteLoin = trajet[TJ_AU_DELA] > 0;   // (décision 230 a) les pas dans son corps ; au-delà, l'écran les lit au champ 60
  F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;   // (décisions 164 g et 197 a) 0 S pour l'ordre donné à un cœur affamé
  F.acteK2 = c.coeur + 1;   // (décision 96 d, lot I3) le cœur déplacé, rang + 1 ; 0 pour un refus prévu
}

// (lot I3) le champ 45 d'un acte de site, lu dans la jumelle après la commande (sites-organe.js : S_OCCUPE, S_X, S_Y,
// S_VOCATION, S_DRAPEAUX)
function apercuSite(m, F, c) {
  F.acteCode = COMMANDES[c.type];
  F.acteK1 = Number.isInteger(c.site) ? c.site : -1;
  const org = m.organismes[1], S = org !== undefined ? org.sitesOrgane : undefined, s = F.acteK1;
  if (S === undefined || !(s >= 0 && s < SITES_MAX) || S[s * SO_LARGEUR + S_OCCUPE] === 0) return;
  const b = s * SO_LARGEUR;
  F.acteCible = S[b + S_Y] * m.L + S[b + S_X];
  F.acteX = c.type === 'vouer' ? S[b + S_VOCATION] : (S[b + S_DRAPEAUX] & DR_FERME) !== 0 ? 1 : 0;
}

// (lot R6) le champ 45 du Troc : code (traiter 11 ou accepter 15), cible la rivale (son numéro d'organisme : Choix du lot
// R6, le champ porte une cellule pour les autres actes), k1, x, k2, y vus du joueur (il donne x de k1, reçoit y de k2 ;
// pour accepter, la proposition ouverte de la rivale, lue dans la partie avant l'acte), coût 0
function apercuTroc(src, F, c) {
  if (c.type === 'traiter') {
    F.acteCode = COMMANDES.traiter; F.acteCible = Number.isInteger(c.cible) ? c.cible : -1;
    F.acteK1 = c.k1 | 0; F.acteX = c.x | 0; F.acteK2 = c.k2 | 0; F.acteY = c.y | 0;
    return;
  }
  F.acteCode = COMMANDES.accepter; F.acteCible = Number.isInteger(c.rivale) ? c.rivale : -1;
  const R = F.acteCible >= 2 && F.acteCible < src.organismes.length ? src.organismes[F.acteCible] : undefined;
  const Pr = R !== undefined && R.etatJ2 !== undefined ? R.etatJ2.trocPropose : undefined;
  if (Pr === undefined || Pr.fin < 0 || src.tic >= Pr.fin) return;
  F.acteK1 = Pr.k2; F.acteX = Pr.y; F.acteK2 = Pr.k1; F.acteY = Pr.x;
}

// (Décision 186 a) Après chaque tic de la jumelle avec l'acte : le cœur est-il arrivé, arrêté (son bras se retire : il attend avant le bout annoncé), ou la
// borne est-elle atteinte ? (Décision 230 a) Envoyé plus loin que son corps, il est arrivé au bout des pas annoncés dans son corps. La durée au rythme vrai ne se calcule pas de tête : le revenu, la faim et le prix d'un pas changent avec sa place.
function suivreMarche(m, F, faits) {
  if (F.acteCode !== COMMANDES.deplacerCoeur || F.refus !== 0 || F.marche !== 0) return;
  const org = m.organismes[1], H = org.etat.coeurs[F.commande.coeur];
  if (H !== undefined && (H.cellule === F.acteCible || (F.acteLoin && faits >= F.actePas))) F.marche = Math.max(1, F.joues);
  else if (H === undefined || H.deplacement.actif === 0 || (m.tic % TICS_PAS === 0 && coeurAttend(m, org, H))) F.marche = -1;
  else if (F.joues >= FANTOME.marche) F.marche = FANTOME.marche;
}

// les pas qui restent au cœur à la fin du fantôme (deplacerCoeur), dans la jumelle : 0 arrivé ou arrêté
function resteActe(m, F, faits) {
  if (F.acteCode !== COMMANDES.deplacerCoeur || F.refus !== 0) return;
  const org = m.organismes[1], H = org.etat.coeurs[F.commande.coeur];
  F.acteReste = H !== undefined && H.deplacement.actif !== 0 ? Math.max(0, F.actePas - faits) : 0;
}

const mordDeja = org => { const I = org.etat.intentions; for (let a = 0; a < I.length; a++) if (I[a].type === TYPE_MORSURE) return true; return false; };

// Un tic du témoin : la partie recopiée au premier, sans l'acte ; au bout du pouls, ce qui est mort ou tombé sans lui ; au dernier, la jumelle
// repart de la partie avec l'acte. Les bits de C.temoin valent 0 sans commande (aucun témoin).
function jouerTemoin(C, F) {
  const J = C.J, m = J.monde, T = C.temoin, region = F.mode === 'local' ? C.region : null;
  if (F.temoin === 0) { const t = maintenant(); C.copie.region = region; copierDans(J, F.partie, C.copie); T.copie = maintenant() - t; }
  avancerJumelle(J, 1); F.temoin++;
  if (region !== null) figer(C);
  if (F.temoin === F.tics) {
    const proprio = m.proprio, tDelie = m.tDelie, avant = C.avant, delieAvant = C.delieAvant, N = C.N;
    for (let i = 0; i < N; i++) {
      T.mort[i] = proprio[i] !== avant[i] ? 1 : 0;
      T.tombe[i] = tDelie[i] >= 0 && delieAvant[i] === 0 ? 1 : 0;
    }
    termesS(m, T.termes);
    for (let o = 0; o < T.humeur.length; o++) T.humeur[o] = o >= 1 && o < m.organismes.length ? m.organismes[o].humeur[0] : 0;
  }
  if (F.temoin < F.finTemoin) return;
  T.pris = F.finTemoin > F.tics ? m.organismes[1].etatJ2.evolution.morsure - F.pris0 : 0;
  copierEtAppliquer(C, F.partie, F.commande, region);
}

// la fin du premier tic de la jumelle, après les commandes (comme monde.js, avancer ; les événements ne sont pas gardés)
function finirPremierTic(C, F) {
  const m = C.J.monde;
  etapes(m, C.iCommandes + 1, m.etapes.length);
  m.tic++; m.evenements.length = 0;
  F.milieu = false; F.joues = 1;
}

// le code du refus de la commande du joueur dans la jumelle, 0 sans refus
function refusDuJoueur(m, c) {
  const ev = m.evenements, type = c !== null ? c.type : null;
  for (let a = 0; a < ev.length; a++) {
    const e = ev[a];
    // (une notion fermée, ou un organisme inconnu, est refusée sans organisme : org 0, la commande nommée)
    if (e.type === 'refus' && (e.org === 1 || (e.org === 0 && e.commande === type))) return e.code | 0;
  }
  return 0;
}

/**
 * (Décision 254 b 4, lot T2b-20) La réponse que la règle donnera à la commande `commande` du joueur au tic suivant, après celles qui attendent déjà (`sans` : une d'elles que l'écran reprend, celle que `commande` remplace) : null si elle la prend, ou `{ raison, detail }`, comme la trame les
 * porte (champ 17, a2 et a3). Jouée dans la jumelle de l'aperçu, jusqu'aux commandes du tic : la partie n'en change pas. À n'appeler que sans aperçu en attente (la jumelle est la sienne).
 */
export function refusPrevu(P, commande, sans = null) {
  const C = contexte(P), m = C.J.monde; if (commande === null || typeof commande !== 'object') return null;
  const refus = c => { copierEtAppliquer(C, P, c, null, sans === null ? null : { ...sans, org: 1 }); return m.evenements.filter(e => e.type === 'refus' && (e.org === 1 || (e.org === 0 && e.commande === commande.type))); };
  C.suivi[0] = 0; const avant = P.monde.attente.length > 0 ? refus(null).length : 0, l = refus({ ...commande, org: 1 });   // (un ordre d'avant, refusé lui aussi, n'est pas le sien)
  if (l.length <= avant) return null;
  const e = l[l.length - 1], raison = e.code | 0; return { raison, detail: detailRefus(e, raison) };
}

// (décision 182 c) la ligne de l'aperçu du champ 56 : le chemin que la commande vient de prendre dans la jumelle ; refusée pour son chemin, la raison et son détail
function cheminPoussee(m, c, refus, t) {
  t.fill(0);
  if (c === null || c.type !== 'pousser') return;
  if (refus === 0) { ecrireChemin(m, 1, t, 0); return; }
  if (refus < RAISONS['bras déjà là']) return;
  t[PP_EPINGLE] = c.epingle | 0; t[PP_RAISON] = refus;
  for (const e of m.evenements) if (e.type === 'refus' && e.org === 1 && e.code === refus) t[PP_DETAIL] = e.detail | 0;
}

// (décision 218 c) ce que la Lame annonce du cœur de la rivale visée (champ 57) : après la coupe, dans la jumelle, un chemin mène-t-il encore d'un flocon à lui, par des cellules que le
// joueur voit ou que la carte lui montre ? Au lancement, avant tout tic : la phrase est là dès la première image, et ne change plus. Hors de sa vue, elle dit seulement qu'il ne le voit pas.
const VISE = new Int32Array(4);
function annoncerRepas(src, m, c, refus, t) {
  t.phrase = PHRASES_LAME.rien; t.n = 0; t.pas.fill(0);
  if (c === null || c.type !== 'couper' || refus !== 0) return;   // (260 a, 5 : arrêtée au cœur après avoir coupé, elle n'est pas refusée ; avant, elle n'a rien coupé)
  const az = rivaleMontree(src);   // (décision 258 a : toute rivale)
  if (az === null || c.cible !== az.id) return;
  coeurVise(src, az, VISE); if (VISE[0] < 0) return;
  const coeur = az.etat.coeurs[VISE[0]].cellule, revele = src.organismes[1].revele, W = m.travail.repas;
  if (revele[coeur] !== 1) { t.phrase = PHRASES_LAME.pasVu; return; }
  W.montre.fill(0);
  if (cheminsDuRepas(src, az.id, coeur, null, null, W.montre, 0) === 0) { t.phrase = PHRASES_LAME.dejaPlus; return; }
  if (m.proprio[coeur] !== az.id) return;
  t.n = cheminsDuRepas(m, az.id, coeur, revele, W.montre, t.pas, RP_RESTE);
  for (let r = 0; r < t.n; r++) { t.numeros[r] = W.numeros[r]; t.cellules[r] = W.cellules[r]; }
  t.phrase = t.n > 0 ? PHRASES_LAME.encore : PHRASES_LAME.plus;
}

// Les cellules de chaque organisme reliées à un de ses cœurs (pas ouverts, comme composerCorps), dans `sortie`.
function relier(monde, sortie, file) {
  const proprio = monde.proprio, voisin = monde.voisin, O = monde.organismes;
  sortie.fill(0);
  let n = 0;
  for (let o = 1; o < O.length; o++) {
    const H = O[o].etat.coeurs;
    for (let h = 0; h < H.length; h++) {
      const c = H[h].cellule;
      if (c < 0 || proprio[c] !== o || sortie[c] !== 0) continue;
      sortie[c] = 1; file[n++] = c;
    }
  }
  while (n > 0) {
    const i = file[--n], p = proprio[i];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (sortie[j] !== 0 || proprio[j] !== p || !ouverte(monde, i, d)) continue;
      sortie[j] = 1; file[n++] = j;
    }
  }
}

// L'effet direct de l'acte, sans simulation (§ 6.3) : bit 0, les cellules ôtées par la commande ; bit 1, les cellules
// qu'elle délie (reliées à un cœur avant, plus après), et la branche rendue d'un rendre.
function effetDirect(C, F) {
  const m = C.J.monde, proprio = m.proprio, avant = C.avant, direct = C.direct, N = C.N, ra = C.relieAvant, r = C.relie;
  relier(m, r, C.file);
  for (let i = 0; i < N; i++) {
    const a = avant[i], mort = (a !== 0) & (proprio[i] !== a);
    direct[i] = mort | ((mort ^ 1) & (a !== 0 ? 1 : 0) & ra[i] & (r[i] ^ 1)) << 1;
  }
  const c = F.commande;
  if (c !== null && c.type === 'rendre') brancheRendue(C, c);
}

// La branche d'un rendre (§ 3.10.5), marquée au bit 1 : d'une cellule, la branche morte que la commande vient de trouver dans la jumelle (T2b-1b, 5 ; branche.js) ; d'une structure, celle que la règle
// marquerait (brancheRendre, rendre.js), avec la cellule touchée (T3-2 : l'arrière seul). Forme d'avant : la même recherche, refaite ici. Rend son nombre de cellules (0 : structure inconnue, ou empreinte sur un cœur).
function brancheRendue(C, c) {
  const m = C.J.monde;
  if (m.organismes[1] === undefined) return 0;
  if (parCellule(c)) { const B = m.travail.branche; for (let a = 0; a < B.n; a++) C.direct[B.cellules[a]] |= 2; return B.n; }
  const n = brancheRendre(m, 1, c, C.file);
  for (let a = 0; a < n; a++) C.direct[C.file[a]] |= 2;
  return Math.max(0, n);
}

// La région du fantôme local (§ 6.3), dans C.region : couper et rendre, la branche aval du point touché ; pousser, le
// couloir du plus court chemin du cœur à l'épingle (6 cellules de large) ; mordre, le couloir de Morsure ; traiter, le
// corps de la rivale ; chacune avec `marge` cellules de marge (distance du § 0, murs bloquants). Rend le nombre de
// cellules de la région, 0 quand l'acte n'a pas de région (le fantôme complet joue alors).
function regionActe(C, c, marge) {
  if (c === null) return 0;
  const m = C.J.monde, N = C.N, g = C.graines, direct = C.direct, L = m.L;
  let n = 0, large = marge;
  switch (c.type) {
    case 'couper': case 'rendre': {
      for (let i = 0; i < N; i++) if (direct[i] !== 0) g[n++] = i;
      // rien d'ôté ni de délié (coupe refusée, ou entaille) : les cellules du segment
      if (n === 0 && c.type === 'couper') n = segment(m, c, g);
      break;
    }
    case 'pousser': {
      const o1 = m.organismes[1], PZ = m.etatJ2.poussees;
      let h = -1;
      for (let a = 0; a < PZ.length; a++) if (PZ[a].org === 1 && PZ[a].fin > m.tic) h = PZ[a].coeur;
      if (h < 0 || o1.etat.coeurs[h] === undefined) return 0;
      const I = o1.etat.intentions;
      let e = -1;
      for (let a = 0; a < I.length; a++) if (I[a].n === c.epingle) e = I[a].y * L + I[a].x;
      const depart = o1.etat.coeurs[h].cellule;
      if (e < 0 || depart < 0) return 0;
      n = chemin(C, depart, e); large = 3 + marge;
      break;
    }
    case 'mordre': {
      const o1 = m.organismes[1];
      if (!Number.isInteger(c.x) || !Number.isInteger(c.y) || c.x < 0 || c.y < 0 || c.x >= L || c.y >= m.H || o1 === undefined) return 0;
      const T = c.y * L + c.x, D = C.distances;
      g[0] = T; D.calculer(m.mur, g, 1);
      let co = -1;
      for (let a = 0; a < o1.n; a++) { const i = o1.liste[a], d = D.dist[i]; if (d < LOIN && (co < 0 || d < D.dist[co] || (d === D.dist[co] && i < co))) co = i; }
      if (co < 0) return 0;
      n = chemin(C, co, T); large = 3 + marge;
      break;
    }
    case 'traiter': {
      const q = c.cible;
      if (!Number.isInteger(q) || q < 2 || q >= m.organismes.length) return 0;
      for (let i = 0; i < N; i++) if (m.proprio[i] === q) g[n++] = i;
      break;
    }
    default: return 0;
  }
  if (n === 0) return 0;
  const D = C.distances, R = C.region, max = large * PAS;
  D.calculer(m.mur, g, n, max);
  let k = 0;
  for (let i = 0; i < N; i++) { const v = D.dist[i] <= max ? 1 : 0; R[i] = v; k += v; }
  return k;
}

// les cellules du segment d'une coupe (pas d'un demi-pixel), dans C.graines ; rend leur nombre
function segment(m, c, g) {
  const { x0, y0, x1, y1 } = c, L = m.L;
  if (![x0, y0, x1, y1].every(Number.isFinite)) return 0;
  const pas = Math.max(1, Math.ceil(2 * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  let n = 0, der = -1;
  for (let k = 0; k <= pas; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / pas), y = Math.round(y0 + (y1 - y0) * k / pas);
    if (x < 0 || y < 0 || x >= L || y >= m.H) continue;
    const i = y * L + x; if (i !== der) { g[n++] = i; der = i; }
  }
  return n;
}

// le plus court chemin du § 0 de a vers b (murs bloquants, cellules étrangères franchissables ; à chaque pas, la voisine
// d'indice le plus petit sur un plus court chemin), dans C.graines ; rend sa longueur en cellules
function chemin(C, a, b) {
  const m = C.J.monde, D = C.distances, g = C.graines, voisin = m.voisin, mur = m.mur;
  g[0] = b; D.calculer(mur, g, 1);
  const dist = D.dist;
  if (dist[a] >= LOIN) return 0;
  let n = 0, i = a;
  g[n++] = i;
  while (dist[i] > 0) {
    let s = -1;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (mur[j] || dist[j] >= LOIN) continue;
      if (dist[j] + (d < 4 ? PAS : DIAGONALE) === dist[i] && (s < 0 || j < s)) s = j;
    }
    if (s < 0) break;
    i = s; g[n++] = i;
  }
  return n;
}

/**
 * Avance le fantôme d'au plus budgetMs de calcul (au moins un tic par appel) : `{ fini, progression }` (progression de 0
 * à 1). Pendant la pause, la page lui passe à chaque image le temps de l'image moins le rendu, au moins 8 ms (§ 6.3).
 */
export function avancerFantome(F, budgetMs) {
  if (F.fini) { if (F.suite) poursuivre(contexte(F.partie), F, budgetMs); return { fini: true, progression: F.annule ? 0 : 1 }; }
  const C = contexte(F.partie), J = C.J, t0 = maintenant();
  let k = 0;
  while (F.joues < F.tics) {
    const t1 = maintenant();
    if (F.temoin < F.finTemoin) jouerTemoin(C, F);
    else if (F.milieu) finirPremierTic(C, F); else { avancerJumelle(J, 1); F.joues++; }
    if (F.mode === 'local' && F.joues > 0) figer(C);
    if (F.joues > 0) suivreMarche(J.monde, F, C.suivi[2]);
    k++;
    const t2 = maintenant(), d = t2 - t1;
    F.moyenneTic = F.moyenneTic > 0 ? 0.8 * F.moyenneTic + 0.2 * d : d;
    if (t2 - t0 + F.moyenneTic + (F.temoin === F.finTemoin - 1 ? C.temoin.copie : 0) > budgetMs) break;
  }
  void k;
  if (F.joues >= F.tics) conclure(C, F);
  return { fini: F.fini, progression: (F.temoin + F.joues) / (F.finTemoin + F.tics) };
}

// (Décision 186 a) Le déplacement du cœur continue de même, jusqu'à son arrivée ou FANTOME.marche tics : le champ 45 dit alors sa durée et son prix.
// (décision 168 c) La Morsure continue après l'aperçu, dans le temps des images suivantes : à 15 s, le S qu'elle aura pris. Son addition, ses morts et
// ses chutes restent celles du pouls (conclure les a gardées). Mesuré, au contact : 23 des Morsures qui prennent en 15 s ne prennent rien au
// premier pouls, qu'on ne peut donc pas prolonger de tête (docs/v2/s1/lot-s1-2c2.md).
// (T3-3) Une coupe continue jusqu'à la naissance du second cœur qu'elle promet (suivreSecond).
// (T3-3) Un bras rendu continue de même : quatre pouls avec l'ordre, puis les mêmes sans lui, et le champ 45 dit ce que le pouls d'après la fonte y perd.
function poursuivre(C, F, budgetMs) {
  const t0 = maintenant(), coeur = F.acteCode === COMMANDES.deplacerCoeur, rend = F.code === COMMANDES.rendre, coupe = F.code === COMMANDES.couper;
  if (coeur && F.marche !== 0) { F.suite = false; return; }   // (arrivé avant la fin du pouls)
  do {
    const t1 = maintenant();
    if (rend) suivreRendu(C, F); else if (coupe) suivreSecond(C, F); else { avancerJumelle(C.J, 1); F.joues++; }
    if (F.mode === 'local') figer(C);
    const t2 = maintenant();
    F.moyenneTic = 0.8 * F.moyenneTic + 0.2 * (t2 - t1);
    if (coeur) { suivreMarche(C.J.monde, F, C.suivi[2]); F.suite = F.marche === 0; } else if (!rend && !coupe && F.joues >= FANTOME.prise) { F.suite = false; F.prise = Math.max(0, C.J.monde.organismes[1].etatJ2.evolution.morsure - F.pris0 - C.temoin.pris); }
  } while (F.suite && maintenant() - t0 + F.moyenneTic <= budgetMs);
}

// (T3-3) Un tic de la suite d'un bras rendu : avec l'ordre, jusqu'au bout du pouls qui suit sa fonte, puis sans lui, depuis la partie recopiée (elle est en pause tant que l'aperçu est là : page.js, ticsPermis). Le gain
// de ce pouls, avec moins sans, les quatre termes ensemble : celui de l'aperçu, lui, compte la chair qui brûle encore. Mesuré : docs/v2/s1/lot-t3-3.md, § 1.
function suivreRendu(C, F) {
  if (F.fondu === 0 || F.joues < F.fondu + FANTOME.tics) {
    avancerJumelle(C.J, 1); F.joues++;
    if (F.fondu === 0) { if (F.joues >= FANTOME.fonte && F.joues % FANTOME.tics === 0 && (F.joues >= FANTOME.fonteMax || aFondu(C))) { F.fondu = F.joues; F.gain = -gainCumule(C); } }
    else if (F.joues === F.fondu + FANTOME.tics) F.gain += gainCumule(C);
    return;
  }
  if (F.sans === 0) { C.copie.region = F.mode === 'local' ? C.region : null; copierDans(C.J, F.partie, C.copie); }
  avancerJumelle(C.J, 1); F.sans++;
  if (F.sans === F.fondu) F.gain += gainCumule(C);
  else if (F.sans === F.fondu + FANTOME.tics) { F.gain -= gainCumule(C); F.gainSu = true; F.suite = false; }
}
// le bras rendu a-t-il fini de fondre dans la jumelle ? Les cellules que la commande a marquées (effetDirect, bit 1)
function aFondu(C) { const m = C.J.monde, d = C.direct, N = C.N; for (let i = 0; i < N; i++) if ((d[i] & 2) !== 0 && m.proprio[i] === 1 && m.rendue[i] !== 0) return false; return true; }
// les quatre termes ensemble, depuis le début de la partie
function gainCumule(C) { const t = C.termes1; termesS(C.J.monde, t); return t[0] + t[1] + t[2] + t[3]; }

// φ des cellules vivantes hors de la région remis à sa valeur du lancement (mode local)
function figer(C) {
  const m = C.J.monde, R = C.region, proprio = m.proprio, N = C.N;
  for (let k = 0; k < C.phi0.length; k++) {
    const phi = m.phi[k], p0 = C.phi0[k];
    for (let i = 0; i < N; i++) if (R[i] === 0 && proprio[i] !== 0) phi[i] = p0[i];
  }
}

// fin du fantôme : morts, chutes, addition et Humeur, moins ceux du témoin
function conclure(C, F) {
  const m = C.J.monde, proprio = m.proprio, tDelie = m.tDelie, avant = C.avant, vu = C.vu, delieAvant = C.delieAvant, N = C.N;
  const T = C.temoin, seul = F.finTemoin === 0 ? 0 : 1;   // seul : le témoin a joué
  let nm = 0, nc = 0, ns = 0;
  for (let i = 0; i < N; i++) {
    // (décision 194 f) ce que l'acte garde en vie : morte au pouls sans lui, vivante et encore reliée avec lui
    if ((seul & T.mort[i]) !== 0 && vu[i] !== 0 && avant[i] !== 0 && proprio[i] === avant[i] && tDelie[i] < 0) C.sauvees[ns++] = i;
    if (vu[i] === 0 || avant[i] === 0 || (seul & (T.mort[i] | T.tombe[i] & (proprio[i] === avant[i] ? 1 : 0))) !== 0) continue;
    if (proprio[i] !== avant[i]) C.morts[nm++] = i;
    else if ((tDelie[i] >= 0 && delieAvant[i] === 0) || (C.direct[i] & 2) !== 0) C.chutes[nc++] = i;
  }
  F.nMorts = nm; F.nChutes = nc; F.nSauvees = ns;
  const t1 = C.trame.reels, t0 = C.termes0, f = FANTOME.tics / F.tics;
  termesS(m, C.termes1);
  const A = F.addition, t = C.termes1;
  A.revenu = (t[0] - t0[0]) * f; A.entretien = (t[1] - t0[1]) * f; A.pertes = (t[2] - t0[2]) * f; A.echanges = (t[3] - t0[3]) * f;
  A.surplus = A.revenu + A.entretien + A.pertes + A.echanges;
  const X = F.change, s = seul === 1 ? T.termes : t0;
  X.revenu = (t[0] - s[0]) * f; X.entretien = (t[1] - s[1]) * f; X.pertes = (t[2] - s[2]) * f; X.echanges = (t[3] - s[3]) * f;
  X.surplus = X.revenu + X.entretien + X.pertes + X.echanges;
  const h0 = seul === 1 ? T.humeur : C.humeur0;
  let h = 0;
  for (let o = 2; o < m.organismes.length && o < C.humeur0.length; o++) if (F.cible === 0 || F.cible === o) h += m.organismes[o].humeur[0] - h0[o];
  F.humeur = h;
  resteActe(m, F, C.suivi[2]);
  promettreSecond(C, F);
  void t1;
  F.statut = PRET; F.fini = true;
}

// (T3-3, décision 242 b) Au bout du pouls, la règle promet-elle un second cœur à une part que cette coupe a détachée ? La même lecture que le champ 58 (coeur.js, partsPromises), dans la
// jumelle : ce que le joueur ne voit pas d'une rivale n'y est pas dit. De deux parts, la plus grande. Touchée au dernier pas de contact, une part de rivale a de nouveau toute son attente
// (décision 210-3) : si c'est le joueur qui la touche, l'aperçu dit le contact ; si c'est une autre rivale, rien. Sinon il continue jusqu'à la naissance (naissance) : promise au bout du pouls,
// elle n'avait pas lieu 15 fois sur 721 (part recousue, ou devenue trop petite ; docs/v2/s1/lot-t3-3.md, § 6).
function promettreSecond(C, F) {
  if (F.code !== COMMANDES.couper || F.refus !== 0) return;
  const m = C.J.monde, id = F.cible > 0 ? F.cible : 1, org = m.organismes[id], P = PROMESSES, corps = m.corps;
  if (org === undefined) return;
  const n = partsPromises(m, org, id === 1 ? null : m.organismes[1].revele), liste = org.liste;
  let mieux = -1;
  for (let p = 0; p < n; p++) if (P.etat[p] === ETATS_SECOND.attend && (id === 1 || P.vue[p] >= 0) && (mieux < 0 || P.cellules[p] > P.cellules[mieux]) && detachee(C, org, P.corps[p])) mieux = p;
  if (mieux < 0) return;
  const dans = P.depuis[mieux] + DELAI_SECOND - (m.tic - F.joues);
  // (la suite joue le corps entier : en mode local, φ figé hors de la région pendant dix-huit secondes taisait une naissance qui avait lieu)
  if (id === 1 || m.tic - P.depuis[mieux] > 12) { F.promis = dans; F.suite = true; F.mode = 'complet'; m.travail.bordFige = m.appels.bordFige; return; }
  let mien = 0;
  for (let a = 0; a < org.n; a++) if (corps[liste[a]] === P.corps[mieux]) for (let k = 0; k < 8; k++) mien |= m.proprio[liste[a] + m.voisin[k]] === 1 ? 1 : 0;
  if (mien !== 0) { F.second = dans; F.secondTouche = true; }
}
// ce corps a-t-il une cellule que la commande a détachée (effetDirect, bit 1) ?
function detachee(C, org, lab) {
  const corps = C.J.monde.corps, d = C.direct, liste = org.liste; let k = 0;
  for (let a = 0; a < org.n; a++) k |= corps[liste[a]] === lab ? d[liste[a]] & 2 : 0;
  return k !== 0;
}
// (T3-3) Un tic de la suite d'une coupe, jusqu'à la naissance promise. Ce tic-là, un cœur provisoire qui n'y était pas au tic d'avant, dans une part détachée par la coupe : il se dit ; aucun, rien ne se dit
function suivreSecond(C, F) {
  const m = C.J.monde, org = m.organismes[F.cible > 0 ? F.cible : 1], H = org.etat.coeurs, naitre = F.joues === F.promis;
  let h0 = 0; if (naitre) for (let h = 0; h < H.length; h++) h0 += H[h].provisoire;
  avancerJumelle(C.J, 1); F.joues++;
  if (!naitre) return;
  F.suite = false;
  let h1 = 0; for (let h = 0; h < H.length; h++) h1 += H[h].provisoire;
  if (h1 > h0 && detachee(C, org, m.corps[H[H.length - 1].cellule])) F.second = F.promis;   // (le dernier né est le dernier de la liste)
}

/**
 * `{ morts, chutes, addition : { revenu, entretien, pertes, echanges, surplus }, change, humeur }` (§ 3.3) : morts et chutes,
 * listes d'indices des cellules du joueur et des cellules révélées qui meurent et qui tombent ; l'addition du pouls
 * suivant de l'organisme 1 (S) ; l'effet sur l'Humeur. null tant que le fantôme n'est pas fini. (Décision 172 c, point 1) morts, chutes et
 * humeur : ce que l'acte change, moins le même pouls sans lui ; `sauvees` (décision 194 f) : celles qui mourraient à ce pouls sans lui ; `change`, la même chose pour l'addition (sans commande : le pouls lui-même).
 */
export function resultatFantome(F) {
  if (!F.fini || F.annule) return null;
  const C = contexte(F.partie);
  return {
    morts: Array.from(C.morts.subarray(0, F.nMorts)), chutes: Array.from(C.chutes.subarray(0, F.nChutes)), sauvees: Array.from(C.sauvees.subarray(0, F.nSauvees)),
    addition: { ...F.addition }, change: { ...F.change }, humeur: F.humeur,
  };
}

/**
 * Écrit le fantôme dans la trame (§ 6.3) : republierTrame(partie, { fantome }) remplit les bits 0 à 2 du champ 22 et le
 * champ 31. En calcul : l'effet direct (bit 0 ôtées, bit 1 déliées), statut 1 ou 3, progression en millièmes, et dans
 * l'addition, les cellules de l'effet direct ; prêt : ce que l'acte fait mourir et tomber au pouls, statut 2, ce qu'il
 * change à l'addition et à l'Humeur (décision 172 c ; avant : tout le pouls) ; annulé : tout à zéro. Bits 0 et 1 sur les cellules du joueur et les cellules révélées seulement ; bit 2,
 * la région du fantôme local. Sans allocation.
 */
export function ecrireFantome(P, F) {
  const C = contexte(P), T = C.trame, b = T.bits, e = T.entiers, r = T.reels, a = T.acte, N = C.N;
  if (F.annule || F.statut === AUCUN) {
    b.fill(0); e.fill(0); r.fill(0); a.fill(0); T.chemin.fill(0); T.trajet.fill(0); T.repas.phrase = PHRASES_LAME.rien;
    republierTrame(P, C.options);
    return;
  }
  const vu = C.vu, region = C.region, direct = C.direct;
  // champ 45 (lot I2) : l'aperçu de l'acte de l'acte II, 0 sans acte ; x à −1 tant que le fantôme calcule les pas
  // restants, 0 pour un refus prévu, connu dès le lancement (« refus : k1, x et coût à 0 » ; contre-i2.md, m2)
  a.fill(0);
  if (F.acteCode === COMMANDES.deplacerCoeur) {
    a[0] = F.acteCode; a[1] = F.acteCible; a[2] = F.actePas; a[3] = F.fini || F.refus !== 0 ? F.acteReste : -1;
    a[4] = F.refus !== 0 ? 0 : F.acteK2; a[5] = F.fini ? F.marche : 0;
    // (décision 186 a) arrivé dans la jumelle, le S que ses pas ont vraiment brûlé ; sinon le prix du premier pas, pour tous
    a[6] = 1000 * (a[5] > 0 && a[5] < FANTOME.marche ? PRIX_PAS_COEUR * C.suivi[1] : F.actePrix * F.actePas); a[7] = F.refus; T.trajet[TJ_COURUS] = a[5] > 0 ? C.suivi[1] : 0;
  } else if (F.acteCode === COMMANDES.traiter || F.acteCode === COMMANDES.accepter) {   // (lot R6) le Troc
    a[0] = F.acteCode; a[1] = F.acteCible; a[2] = F.acteK1; a[3] = F.acteX; a[4] = F.acteK2; a[5] = F.acteY; a[7] = F.refus;
  } else if (F.acteCode !== 0) {   // (lot I3) vouer, fermer, ouvrir, (T2b-1b, 5) rendre : connus dès le lancement
    a[0] = F.acteCode; a[1] = F.acteCible; a[2] = F.acteK1; a[3] = F.acteX; a[4] = F.acteK2; a[5] = F.acteY; a[7] = F.refus;
    if (F.acteCout > 0) a[6] = F.acteCout;
    if (F.gainSu) { a[5] |= RENDRE_SU; a[6] = Math.round(1000 * F.gain); }   // (T3-3)
  } else if (F.refus !== 0) {
    // (décision 155 d) le refus qu'aurait un acte de l'acte I (Morsure, Poussée, Rétracter, Trancher, Dévorer, Épargner) : l'aperçu
    // ne le chiffre pas, il le dit (controle.js). (260 a, 5) Une coupe arrêtée au cœur avant toute cellule aussi ; celle qui a coupé n'en a plus.
    a[0] = F.code; a[1] = F.cible; a[7] = F.refus;
  } else if (F.prise >= 0) {   // (décision 168 c) une Morsure : k1, le S qu'elle prendra (× 1 000), y, en combien de tics
    a[0] = F.code; a[1] = F.cible; a[2] = Math.round(1000 * F.prise); a[5] = FANTOME.prise;
  } else if (F.second > 0) {   // (T3-3, décision 242 b) une coupe : k1, dans combien de tics un second cœur naît dans la part coupée, x, 1 quand le joueur la touche
    a[0] = F.code; a[1] = F.cible > 0 ? F.cible : 1; a[2] = F.second; a[3] = F.secondTouche ? 1 : 0;
  }
  if (!F.fini) {
    let n0 = 0, n1 = 0;
    for (let i = 0; i < N; i++) {
      const d = vu[i] !== 0 ? direct[i] & 3 : 0;
      b[i] = d | (region[i] !== 0 ? 4 : 0);
      n0 += d & 1; n1 += d >> 1;
    }
    e[0] = 0; e[1] = F.statut; e[2] = Math.floor(1000 * (F.temoin + F.joues) / (F.finTemoin + F.tics)); e[3] = F.code;
    r.fill(0); r[5] = n0; r[6] = n1;
  } else {
    // (T2b-1b, 5) une branche rétractée se montre entière, au bit 1 : au bout d'un pouls, sa fonte n'en a fait mourir qu'une part. Ses morts et ses chutes ne se
    // comptent pas à côté : k, celles des autres cellules
    const rentre = F.code === COMMANDES.rendre && F.refus === 0;
    let k0 = 0, k1 = 0;
    for (let i = 0; i < N; i++) b[i] = (region[i] !== 0 ? 4 : 0) | (rentre && vu[i] !== 0 ? direct[i] & 2 : 0);
    // (morts et chutes ne retiennent que les cellules vues : conclure)
    for (let a = 0; a < F.nMorts; a++) { const i = C.morts[a]; if (!rentre || (direct[i] & 2) === 0) { b[i] |= 1; k0++; } }
    for (let a = 0; a < F.nChutes; a++) { const i = C.chutes[a]; if (!rentre || (direct[i] & 2) === 0) { b[i] |= 2; k1++; } }
    for (let a = 0; a < F.nSauvees; a++) { const i = C.sauvees[a]; if (!rentre || (direct[i] & 2) === 0) b[i] |= FANTOME_SAUVEE; }   // une cellule du bras rétracté n'est pas sauvée : il rentre
    const A = F.change;
    e[0] = 0; e[1] = PRET; e[2] = 1000; e[3] = F.code;
    r[0] = A.revenu; r[1] = A.entretien; r[2] = A.pertes; r[3] = A.echanges; r[4] = A.surplus;
    r[5] = k0; r[6] = k1; r[7] = F.humeur;
  }
  republierTrame(P, C.options);
}

/** Annule le fantôme : la partie n'a jamais été touchée ; la poignée est finie, sans résultat. */
export function annulerFantome(F) {
  F.annule = true; F.fini = true; F.suite = false; F.statut = AUCUN; F.commande = null;
}
