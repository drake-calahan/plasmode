// PLASMODE v2 — l'écriture de la trame du J1 (cahier du jalon 1, § 3.5 et § 3.6). À chaque tic, la logique publie dans un
// tampon (ArrayBuffer) une trame en lecture seule : l'interface et la peau ne lisent qu'elle (src/interface/lecteur-trame.js).
// Les décalages, les colonnes et les codes viennent de trame-format.js, seule source de la disposition.
//
// creerEcrivain(monde, tampons) prépare l'écriture dans des tampons donnés une fois (3 pour une partie : src/jeu/partie.js) :
// une vue typée par partie de la trame et par tampon, faite ici, puis plus aucune allocation. ecrireTrame(E, rang) écrit
// dans tampons[rang] l'état du monde à la fin du dernier tic joué (monde.tic − 1) et rend le nombre d'événements qu'elle
// porte (32 au plus).
//
// Événements. Les événements du monde (monde.evenements, objets) sont codés en entiers (§ 3.6) dans une file circulaire de
// FILE_MAX événements, dans leur ordre ; ceux du J1 d'un autre organisme que le joueur (org 2 à 4) n'entrent pas dans la
// trame ; ceux du J2 (22 à 37, cahier du jalon 2, § 3.6) y entrent pour tout organisme.
// Une trame porte les 32 plus anciens de la file qui n'ont pas été validés. validerEvenements(E, n) retire de la file les n
// premiers, quand la trame qui les porte a été prise par le lecteur : une trame publiée et remplacée sans avoir été prise
// (sautée) ne valide rien, et la suivante porte donc ses événements en tête, dans l'ordre (protocole du § 3.1). Ce qui
// dépasse 32 attend les trames suivantes. Si la file déborde (aucun lecteur ne prend les trames, comme dans l'arène), les
// plus anciens sont oubliés et comptés (E.perdus) ; les outils lisent les événements complets du monde, pas la trame.
//
// Champs calculés (§ 3.5) : la puce d'une structure (cellule de l'empreinte la plus proche du barycentre, en entiers,
// départage par indice) ; l'ordre de la Sélection des structures visibles du joueur (cleSelection, tri par insertion sur
// une clé entière, sans .sort) et le rang par cellule de la première qui la couvre, rangés par la passe des structures
// (structures/selection.js ; décision 59 du cahier du jalon 2) et recopiés ici ; les gisements par leur numéro dans le lieu
// (numéro du monde − 1) ; les cibles en attente des jetons ; les tronçons épais recopiés de org.troncons (rangés par la
// passe des structures : structures/installation.js, rangerTroncons). E.structuresTronquees compte les trames qui ont
// laissé des structures visibles hors des 64 lignes.
//
// J2 (cahier du jalon 2, § 3.5 ; docs/v2/trame.md) : masque de pénombre — les champs 1, 2, 3, 5, 6, 20 et 21 ne portent
// une autre souche que sur les cellules révélées à l'organisme 1 (0 ailleurs, le mur à 255 aux champs 3 et 20) ; un
// gisement sansTache (monde.etatJ2.sansTache) n'a pas de tache floue au champ 8 tant qu'il n'est pas révélé ; les champs
// 20 à 35 sont écrits depuis l'état déclaré du J2 (monde.etatJ2, org.etatJ2 et les champs j2) ; le champ 22 n'est écrit
// que par une trame republiée (partie.js, republierTrame : E.republiee), 0 dans la trame d'un tic.

import { ouverte } from './monde.js';
import { ecrireSitesTrame } from './organes/sites-organe.js';
import {
  disposition, EN_TIC, EN_POULS, EN_W, EN_H, EN_VIVANTES, PROPRIO_MUR, VIDE, GI_LIGNES, TA_LIGNES, EP_LIGNES, JE_LIGNES, CO_LIGNES,
  ST_LIGNES, TR_LIGNES, TR_LARGEUR, EV_LIGNES, EVENEMENTS, COMMANDES, GENRES, TYPES_STRUCTURE, CLASSES_STRUCTURE, CAUSES_PERTE,
  CAUSES_DEPLACEMENT, DEBORDEMENTS, OBJECTIFS, REPU_PROVISOIRE, coderStructure, coderEtat, coderTenu,
  ACTES_SORT, GENRES_ANNONCE, CAUSES_HUMEUR, SO_LARGEUR, SO_LIGNES, IA_LARGEUR, IA_LIGNES, FE_LARGEUR, FE_LIGNES, 
  AN_LARGEUR, AN_LIGNES, PO_LARGEUR, PO_LIGNES, ME_LIGNES, MC_LARGEUR, CI_LIGNES, CI_PREMIERE, TB_LARGEUR, TB_CRAN, TB_CURIOSITE,
  TB_COUT, TB_LONGUEUR, TB_DETOUR, TB_FRAGILITE, TB_DEPENDANCE, TB_ALPHA,
  TB_PHI_COEUR, TB_VERROU, PI_LARGEUR, PI_CARTES, PI_CARTE_LARGEUR, PI_FOCUS, PI_LOCUS_ATTENTE, PI_ALLELE_ATTENTE, CASE_GREFFE, AC_LARGEUR,
  AC_PROGRESSION, AC_PERTE, PA_REPUBLIEE, AF_LARGEUR, SA_LARGEUR, SA_LIGNES, MA_LARGEUR, PF_LARGEUR, CT_LIGNES, CT_LARGEUR, CT_TENUE, CT_PRESSION, EJ_LARGEUR,
  EJ_LIGNES, JJ_PREMIERE, JJ_LIGNES, SO_VIVANT, SO_PACTE, SO_FUSIONNEE, GENRES_INTENTION, TYPE_MORSURE, CP_LARGEUR, TI_ATTENTE, RE_LIGNES, RE_LARGEUR, SH_SEL,
  GI_LARGEUR, VO_PRESSION, VO_PAS, VO_RESTE, VO_SIEGE, VO_BRECHE, VO_ASSIEGEE, VO_FAIMS, VO_REDESCEND,
  OR_ORDRE, OR_DABORD, OR_SERVIE, OR_TENUES, OR_SANS_PROGRES, OR_JALON, OR_NB_JALONS, OR_X1, OR_SUIT, OR_TENU, OR_SEUIL, OR_RESTE, OR_LARGEUR, OR_LIGNES, PAS_X, PAS_Y, PAS_PAR_ENTIER, CAUSES_RELIER,
  EC_GENRE, EC_DEBUT, EC_EFFET, EC_X, EC_Y, EC_ETAT, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE, BP_LARGEUR, BP_SEUL,
  VI_X, VI_Y, VI_RESTE, VI_FLOCONS, VI_FAIM, VI_COEUR, VI_LARGEUR, CM_PAS, CM_PREMIER, CM_LARGEUR, CM_LIGNES, CM_ORDONNE, TJ_ETAT, TJ_X, TJ_Y, TJ_PAS, TJ_AU_DELA, TJ_PREMIER, TJ_LARGEUR, TJ_CHEMIN, ETATS_TRAJET, CE_SAT, CE_LARGEUR, SAT_LAMBEAU, PP_LARGEUR, PP_APERCU, RF_NUMERO, RF_CELLULE, RF_LARGEUR, TC_ORG, TC_EFFET, TC_X0, TC_LARGEUR, TC_LIGNES, morceauAPortee,
  SC_ORG, SC_ETAT, SC_X, SC_Y, SC_TIC, SC_CELLULES, SC_ENTIERE, SC_COUPEE, SC_LARGEUR, SC_LIGNES, ETATS_SECOND, PR_X, PR_Y, PR_CELLULES, PR_FORCE, PR_TENUE, PR_PRESSE, PR_LARGEUR,
  PS_TETE_X, PS_TETE_Y, PS_PREMIER, PS_LARGEUR, PD_RAISON, PD_DETAIL, PD_LARGEUR, PD_LIGNES,
  coupsEnTrame, CJ_COUPES, CJ_TUEES, CJ_UTILES, CJ_DERNIER_GENRE, CJ_DERNIER_TIC, CJ_DERNIER_S, CJ_FORT_GENRE, CJ_FORT_TIC, CJ_FORT_S,
} from './trame-format.js';
import { MERCI, assiegee, vivresDuCoeur, coeurCompte } from './traiter.js';
import { cheminsDuRepas } from './repas.js';
import { vivres, affamee } from './rivales/rivale.js';
import { serviceRelatif, TYPE_GISEMENT, TYPE_ETENDUE, TYPE_TENIR, TYPE_ROUTE, TYPE_RELIER, routePrend, attireTenir, cellulesSansAppel, SERVIES_CASES, SERVIES_LARGEUR } from './intention.js';
import { nbJalons } from './route.js';
import { pousseesDe } from './relier.js';
import { seuilTenue } from './tenue.js';
import { ecrireRetenueTrame } from './retenue.js';
import { ecrireComptes } from './comptes.js';
import { ecrireRelations } from './troc.js';
import { finObjectif } from './lieux/objectifs.js';
import { colonnesObjectifActe } from './lieux/objectifs-acte2.js';
import { cheminDuCoeur, coeurIrait, plafondCoeur, partsPromises, PROMESSES, DELAI_SECOND, tracerTrajet } from './coeur.js';
import { plaiesVisees, solEnPlaie, porteeLame } from './coupe.js';
import { cellulesRendues } from './rendre.js';
import { ecrireChemin, prixCellule, refusAvantChemin, repondreChemin } from './poussee.js';
import { caseTouchee } from './hater.js';
import { suiviDe } from './viser-coeur.js';
import { notionOuverte, RAISONS } from './commandes.js';
import { choisitSaPousse, porteeSeule } from './pointes.js';
import { tache } from './sol.js';
import { caseAnnonce, seTranche } from './rivales/porteuse.js';
import { profilFin } from './evolution/marques.js';
import { progressionCarte } from './evolution/apercus-cartes.js';
import { TYPES, NT } from './structures/types.js';
import { NF, E_NPISTES, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A, E_INIT, E_TB, M as MESURE } from './structures/etat.js';
import { AU_LIGNES, AU_LARGEUR, AU_PISTE, AU_RANG, AU_NX, AU_NY, AU_GISEMENTS, AU_CELLULES } from './structures/autres.js';

/** Événements que la file des événements codés garde au plus avant d'oublier les plus anciens. */
export const FILE_MAX = 4096;

const TABLEAUX = { Uint8: Uint8Array, Uint16: Uint16Array, Int16: Int16Array, Int32: Int32Array, Uint32: Uint32Array, Float32: Float32Array };
const DIRECTION_ARETE = [0, 2, 4, 6];   // direction (monde.js, VX/VY) de l'arête « avant » k : E, S, SE, SO
// rang de l'attribut « longueur » de chaque type de structure (−1 : la longueur est le nombre de cellules)
const RANG_LONGUEUR = Int32Array.from(TYPES, T => T.attributs.indexOf('longueur'));
const aCle = (table, cle) => typeof cle === 'string' && Object.prototype.hasOwnProperty.call(table, cle);

function vues(tampon, d) {
  const v = {};
  for (const nom in d.parties) { const p = d.parties[nom]; v[nom] = new TABLEAUX[p.type](tampon, p.decalage, p.nombre); }
  // les cellules du joueur à la dernière écriture de ce tampon : ailleurs, ses champs 2, 5 et 19 sont déjà à zéro (1 au
  // départ : la première écriture remet tout à zéro, quel que soit le contenu du tampon)
  v.joueurAvant = new Uint8Array(d.N).fill(1);
  // champ 22 (fantôme et aperçu) : écrit par une trame republiée seulement ; remis à zéro ici, une fois par tampon
  v.fantome.fill(0); v.fantomeSale = false;
  // champs 36 et 37 : déjà à zéro dans ce tampon (à K = 1, écrits une fois : ecrireJ3)
  v.j3Vide = false;
  return v;
}

/**
 * Prépare l'écriture des trames du monde dans les tampons donnés (un ou plusieurs ArrayBuffer d'au moins
 * tailleTrame(W, H) octets ; RangeError sinon). Rend l'écrivain, à passer à ecrireTrame et validerEvenements. Champs lus
 * par les appelants : perdus (événements oubliés par la file), structuresTronquees (trames à plus de 64 structures
 * visibles), lus (événements du monde déjà codés : un appelant qui retire des événements du début de monde.evenements le
 * diminue d'autant).
 */
// Compte, par corps, les cellules déliées (tDelie ≥ 0) des n premières de la liste ; rend le plus grand corps compté.
function compterDelies(liste, n, corps, tDelie, compte) {
  let max = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (tDelie[i] >= 0) { const lab = corps[i]; compte[lab]++; if (lab > max) max = lab; }
  }
  return max;
}
// (chauffe : les deux chemins de compterDelies ont leur retour de type avant le premier corps délié d'une partie ; V8
// n'attache son vecteur de retour qu'après quelques appels, d'où les 64 appels)
{ const l = Int32Array.of(0, 1), c = new Int32Array(4), co = Int32Array.of(1, 2), td = Int32Array.of(-1, 5); for (let a = 0; a < 64; a++) compterDelies(l, 2, co, td, c); }

export function creerEcrivain(monde, tampons) {
  const d = disposition(monde.L, monde.H);
  if (!Array.isArray(tampons) || tampons.length === 0) throw new RangeError('trame : au moins un tampon');
  for (const t of tampons) if (!(t instanceof ArrayBuffer) || t.byteLength < d.taille) throw new RangeError(`trame : un tampon d'au moins ${d.taille} octets`);
  const E = {
    monde, d, tampons, places: tampons.map(t => vues(t, d)),
    file: new Int32Array(4 * FILE_MAX), debut: 0, fin: 0, lus: 0, perdus: 0, structuresTronquees: 0, republiee: 0,
    compteCorps: new Int32Array(monde.N + 1),
    // lignes vides du champ 16, au pas de org.troncons ([n, puis les lignes]) : VIDE puis des zéros (ecrireTrame)
    tronconsVides: Float64Array.from({ length: 1 + TR_LIGNES * TR_LARGEUR }, (_, k) => k > 0 && (k - 1) % TR_LARGEUR === 0 ? VIDE : 0),
    tache: { cx: 0, cy: 0, rayon: 0, classe: 0 },
    // (décision 266 c) la dernière réponse de la règle à une Poussée vers chaque épingle : laquelle, où, au tic `tic` (−1 : aucune)
    reponses: Array.from({ length: PD_LIGNES }, () => ({ n: 0, x: 0, y: 0, tic: -1, code: 0, detail: 0 })),
    murs: Int32Array.from(listeMurs(monde)),
    // abscisse et ordonnée de chaque cellule (les puces des structures les somment sans division)
    xs: Int32Array.from({ length: monde.N }, (_, i) => i % monde.L), ys: Int32Array.from({ length: monde.N }, (_, i) => (i / monde.L) | 0),
  };
  chaufferStructures(E);
  return E;
}

/**
 * Chauffe de l'écriture des structures des autres souches (J2-43 b : aucune désoptimisation après le 1 000e tic). Une
 * fonction compilée avant d'avoir vu passer une branche est désoptimisée la première fois qu'elle la prend : sur
 * duelMiroir, la première structure d'une rivale révélée (vers le tic 2 100). Une fois par processus, au premier écrivain
 * d'une partie à structures, ecrireStructuresAutres passe donc chacune de ses branches sur des pistes fabriquées (types
 * avec et sans longueur, puces à égalité, pistes non confirmées ou latentes, une ligne des autres non révélée), écrites
 * dans le tampon 0, que la première trame réécrit en entier (champ 32). Rien d'autre n'est touché. Les structures du
 * joueur (champs 15 et 4) ne sont plus triées ici : la passe les range (structures/selection.js), chauffée avec elle sur
 * de vraies pistes, et la trame les recopie (décision 59 ; la chauffe d'ici sur des pistes fabriquées faisait allouer
 * ≈ 85 Kio sur 5 000 tics à la scène contact).
 */
let structuresChauffees = false;
function chaufferStructures(E) {
  const np = 6, W = E.monde.L;
  if (structuresChauffees || W < 20 || E.monde.H < 4) return;
  structuresChauffees = true;
  let tLong = 0, tCourt = 0;
  for (let t = NT - 1; t >= 0; t--) if (RANG_LONGUEUR[t] >= 0) tLong = t; else tCourt = t;
  const Pi = new Float64Array(np * NF), S = new Float64Array(E_NPISTES + 1), Ce = new Int32Array(4 * np), A = new Float64Array(AU_LIGNES * AU_LARGEUR);
  S[E_NPISTES] = np;
  for (let k = 0; k < np; k++) {
    const b = k * NF, t = k === 2 ? tCourt : tLong, x = 1 + 3 * k;
    Pi[b + P_TYPE] = t; Pi[b + P_NUM] = 9 - k; Pi[b + P_CONFIRME] = k === 4 ? 0 : 1; Pi[b + P_LATENT] = k === 5 ? 1 : 0;
    Pi[b + P_DEB] = 4 * k; Pi[b + P_N] = 4; Pi[b + P_CLASSE] = 0; Pi[b + P_MANQUES] = k & 1;
    if (RANG_LONGUEUR[t] >= 0) Pi[b + P_A + RANG_LONGUEUR[t]] = 3.6;
    Ce[4 * k] = W + x; Ce[4 * k + 1] = W + x + 1; Ce[4 * k + 2] = 2 * W + x; Ce[4 * k + 3] = 2 * W + x + 1;   // puces à égalité
    const a = k * AU_LARGEUR;
    A[a + AU_PISTE] = k + 1; A[a + AU_RANG] = k & 3; A[a + AU_NX] = 1; A[a + AU_NY] = 2; A[a + AU_GISEMENTS] = 1; A[a + AU_CELLULES] = 4;
  }
  const revele = new Uint8Array(E.xs.length);
  for (let k = 0; k < np; k++) if (k !== 1) for (let c = 0; c < 4; c++) revele[Ce[4 * k + c]] = 1;
  const org = { structPistes: Pi, structEtat: S, structCellules: Ce, structAutres: A }, faux = { organismes: [null, null, org] };
  const v = E.places[0], tronquees = E.structuresTronquees;
  for (let r = 0; r < 3; r++) { ecrireStructuresAutres(E, v, faux, revele, W); ecrireStructuresAutres(E, v, faux, null, W); }
  E.structuresTronquees = tronquees;
}

function listeMurs(monde) { const l = []; for (let i = 0; i < monde.N; i++) if (monde.mur[i] !== 0) l.push(i); return l; }

/** Événements codés en attente (pas encore validés). */
export function evenementsEnAttente(E) { return E.fin - E.debut; }

/** Retire de la file les n premiers événements en attente : ceux de la trame que le lecteur vient de prendre. */
export function validerEvenements(E, n) {
  const m = n < E.fin - E.debut ? n : E.fin - E.debut;
  E.debut += m > 0 ? m : 0;
}

// range [type, a1, a2, a3] au bout de la file (oublie le plus ancien si elle est pleine)
function ranger(E, type, a1, a2, a3) {
  if (E.fin - E.debut >= FILE_MAX) { E.debut++; E.perdus++; }
  const o = 4 * (E.fin % FILE_MAX), f = E.file;
  f[o] = type; f[o + 1] = a1; f[o + 2] = a2; f[o + 3] = a3;
  E.fin++;
}

// (décision 106 d du J3, lot I3b) les raisons de refus dont l'événement porte l'organisme en a3 : 29 à 32 ;
// (sprint S1, lot S1-1b) et 34, l'ordre invalide, plus 16 fois sa cause quand c'est un Relier (158 d, tâche S1-2a2 : 34, CAUSES_RELIER) ;
// 33 porte le rang du jalon refusé d'une Route, ou les cellules du passage trop long d'un Relier (plus de 20) ; (lot T2b-1a) 36 à 41, ce qui bouche le chemin d'une
// Poussée, leur détail (poussee.js) ; (décision 203 d) 3, « cœur », la cellule du cœur qui a arrêté la coupe
const REFUS_ORGANISME_MIN = 29, REFUS_ORGANISME_MAX = 32, REFUS_ORDRE = 34, REFUS_LONGUEUR = 33, REFUS_CHEMIN = 36, REFUS_COEUR = 3, PAR_CAUSE = 16;
/** Le détail (a3) que la trame porte du refus `e`, de code `r`. */
export const detailRefus = (e, r) => (r >= REFUS_ORGANISME_MIN && r <= REFUS_ORGANISME_MAX ? e.org | 0 : r === REFUS_ORDRE ? (e.org | 0) + PAR_CAUSE * (e.cause | 0)
  : r === REFUS_LONGUEUR ? (e.cause === CAUSES_RELIER.loin ? e.cellules : e.rang) | 0 : r >= REFUS_CHEMIN || r === REFUS_COEUR ? e.detail | 0 : e.epingle | 0);
// a3 de l'événement fusion (lot R8) : round(S) + 65 536·round(P) du trésor passé, bornés
function tresorFusion(t) {
  if (t === undefined || t === null) return 0;
  const s = Math.min(65535, Math.max(0, Math.round(t[0] ?? 0))), p = Math.min(32767, Math.max(0, Math.round(t[1] ?? 0)));
  return s + 65536 * p;
}

// code l'événement e du monde (§ 3.6) et le range, s'il est du joueur (ou sans organisme)
function coder(E, e, L) {
  const org = e.org, type = e.type;
  if (!aCle(EVENEMENTS, type)) return;
  const T = EVENEMENTS[type];
  // S1 (§ 2.4) : l'épingle usée du joueur seulement, codée comme intentionAtteinte
  // (et la Morsure usée, décision 154 e du J3)
  if (type === 'epingleUsee' || type === 'morsureUsee') { if (org === 1) ranger(E, T, e.epingle | 0, org, (e.y | 0) * L + (e.x | 0)); return; }
  if (T >= 22) { coderJ2(E, e, T, L); return; }   // J2 : pour tout organisme
  if (org !== undefined && org !== 0 && org !== 1) return;
  switch (type) {
    case 'gisementRevele': ranger(E, T, e.gisement - 1, org | 0, 0); break;
    case 'gisementAtteint': ranger(E, T, e.numero - 1, org | 0, 0); break;
    case 'gisementEpuise': ranger(E, T, e.numero - 1, 0, 0); break;
    case 'intentionAtteinte': ranger(E, T, e.epingle | 0, org | 0, (e.y | 0) * L + (e.x | 0)); break;   // a3 : la cible (indice de cellule)
    case 'coupe': ranger(E, T, org | 0, e.cellules | 0, (e.partiel ? 1 : 0) + (e.attaquant > 1 ? 2 * e.attaquant : 0)); break;   // (215 d) qui t'a coupé, quand ce n'est pas toi
    case 'delie': ranger(E, T, org | 0, e.corps | 0, e.cellules | 0); break;
    case 'coeurAffame': ranger(E, T, e.coeur | 0, e.cible | 0, org | 0); break;
    case 'coeurDeplace': ranger(E, T, e.coeur | 0, e.vers | 0, aCle(CAUSES_DEPLACEMENT, e.cause) ? CAUSES_DEPLACEMENT[e.cause] : 0); break;
    case 'coeurRepu': ranger(E, T, e.coeur | 0, e.k | 0, org | 0); break;
    case 'coeurProvisoire': ranger(E, T, e.coeur | 0, e.cellule | 0, org | 0); break;
    case 'coeurFondu': ranger(E, T, e.coeur | 0, e.recoit | 0, org | 0); break;
    case 'coeurPerdu': ranger(E, T, e.coeur | 0, e.cellule | 0, org | 0); break;
    case 'organismeMort': ranger(E, T, org | 0, 0, 0); break;
    // (décision 106 d du J3, lot I3b ; S1, § 2.6 et § 2.8 ; 158 d) a3 : detailRefus
    case 'refus': { const r = e.code | 0; ranger(E, T, aCle(COMMANDES, e.commande) ? COMMANDES[e.commande] : COMMANDES.autre, r, detailRefus(e, r)); break; }
    case 'structure': {
      const nom = e.structure, t = aCle(TYPES_STRUCTURE, nom) ? TYPES_STRUCTURE[nom] : -1;
      const c = t >= 0 ? CLASSES_STRUCTURE[t].indexOf(e.classe) : 0;
      ranger(E, T, aCle(GENRES, e.genre) ? GENRES[e.genre] : 0, e.numero | 0, t >= 0 ? coderStructure(t, c > 0 ? c : 0) : 0);
      break;
    }
    case 'debordement': ranger(E, T, aCle(DEBORDEMENTS, e.debordement) ? DEBORDEMENTS[e.debordement] : 0, org | 0, 0); break;
    case 'objectifAtteint': ranger(E, T, aCle(OBJECTIFS, e.objectif) ? OBJECTIFS[e.objectif] : 0, e.progres | 0, 0); break;
    case 'floconTenu': ranger(E, T, e.gisement - 1, 0, 0); break;
    case 'premierTronc': ranger(E, T, e.identite | 0, e.puce | 0, 0); break;
    case 'lieuGagne': ranger(E, T, 0, 0, 0); break;
    case 'lieuPerdu': ranger(E, T, aCle(CAUSES_PERTE, e.cause) ? CAUSES_PERTE[e.cause] : 0, 0, 0); break;
    default: break;
  }
}

// le code d'une valeur donnée par son nom ou par son code (un nombre passe tel quel)
const code = (table, x) => (typeof x === 'number' ? x | 0 : aCle(table, x) ? table[x] : 0);
const milliemes = x => Math.round(1000 * (+x || 0));

// code un événement du J2 (22 à 37 ; docs/v2/trame.md, table des événements) : les champs de l'objet publié portent les
// noms des colonnes a1, a2, a3 de la table
function coderJ2(E, e, T, L) {
  switch (e.type) {
    case 'coeurAMerci': ranger(E, T, e.coeur | 0, e.org | 0, e.attaquant | 0); break;
    case 'sortAnnonce': ranger(E, T, e.org | 0, code(ACTES_SORT, e.acte), e.tEffet | 0); break;
    case 'annonce': ranger(E, T, code(GENRES_ANNONCE, e.genre), e.tEffet | 0, e.cible | 0); break;
    case 'intervention': ranger(E, T, e.genre | 0, e.cellules | 0, milliemes(e.matiere)); break;
    case 'marque': ranger(E, T, e.categorie | 0, e.fait | 0, e.org | 0); break;
    // (a2 passable, a3 le numéro de la pioche dans le lieu : les pioches de l'acte II, lot E3b ; 0 et 0 à la première)
    case 'piocheOuverte': ranger(E, T, e.cartes | 0, e.passable | 0, e.numero | 0); break;
    case 'telegraphe': ranger(E, T, e.org | 0, e.genre | 0, e.tEffet | 0); break;
    case 'poussee': ranger(E, T, e.org | 0, e.epingle | 0, milliemes(e.quantite)); break;
    case 'retracte': ranger(E, T, e.org | 0, e.identite | 0, e.cellules | 0); break;
    case 'entaille': ranger(E, T, e.org | 0, e.cellule | 0, 0); break;
    // (décision 97 e du J3, lot I3) une greffe : a2 = CASE_GREFFE + case, a3 = son numéro
    case 'expression': if (e.greffe > 0) ranger(E, T, e.org | 0, CASE_GREFFE + (e.case | 0), e.greffe | 0); else ranger(E, T, e.org | 0, e.locus | 0, e.allele | 0); break;
    case 'humeur': ranger(E, T, e.org | 0, e.valeur | 0, code(CAUSES_HUMEUR, e.cause)); break;
    case 'devore': ranger(E, T, e.org | 0, e.par | 0, 0); break;
    case 'epargne': ranger(E, T, e.org | 0, e.par | 0, 0); break;
    case 'contactNoue': ranger(E, T, e.org | 0, e.autre | 0, 0); break;
    case 'merciLeve': ranger(E, T, e.coeur | 0, e.org | 0, 0); break;
    // décision 162 (f) : une annonce d'une rivale refusée à son échéance ; a2 la cellule annoncée
    case 'annonceTombee': ranger(E, T, e.org | 0, (e.y | 0) * L + (e.x | 0), e.genre | 0); break;
    // décision 158 (d), tâche S1-2a2 : le passage d'un Relier du joueur ouvert (a2 : tenu, 164 f), ou perdu ; a3 une cellule du passage
    case 'relie': if ((e.org | 0) === 1) ranger(E, T, e.epingle | 0, e.tenu | 0, e.milieu | 0); break;
    case 'relierTombe': if ((e.org | 0) === 1) ranger(E, T, e.epingle | 0, e.cause | 0, e.milieu | 0); break;
    // décision 161 (k), tâche S1-2c3 : l'Appel posé sur une odeur suit le flocon (odeur.js ne publie que pour l'organisme 1)
    case 'odeurSuivie': ranger(E, T, e.epingle | 0, e.gisement - 1, (e.y | 0) * L + (e.x | 0)); break;
    // décision 212 (a), lot T2b-7 (viser-coeur.js ne publie que pour l'organisme 1)
    case 'coeurArrive': case 'coeurArrete': if ((e.org | 0) === 1) ranger(E, T, e.coeur | 0, 0, e.cellule | 0); break;
    // décision 266 (a), lot T2b-22 (hater.js ne publie que pour l'organisme 1)
    case 'hate': ranger(E, T, e.sorte | 0, e.tics | 0, e.prix | 0); break;
    case 'coeurHorsDeVue': ranger(E, T, e.epingle | 0, 0, (e.y | 0) * L + (e.x | 0)); break;
    // décision 68 (a) du J3 : a1 le cœur (rang dans coeurs[]), a2 la cellule ; a3 l'organisme, comme coeurProvisoire
    case 'coeurSuccede': ranger(E, T, e.coeur | 0, e.cellule | 0, e.org | 0); break;
    // sprint S1, § 2.16 : la cellule rompue du joueur et sa cause (rupture.js ne publie que pour l'organisme 1)
    case 'rupture': if ((e.org | 0) === 1) ranger(E, T, 1, e.cellule | 0, e.cause | 0); break;
    // lot C2 : la colonie vidée, a1 le numéro du gisement dans le lieu (celui du champ 7), a2 le nutriment
    case 'lysat': ranger(E, T, e.gisement - 1, e.k | 0, 0); break;
    // lot C2, décision 73 (f) : a1 la cellule, a2 le type visé, a3 l'organisme ; celui du joueur seulement (la cellule
    // d'une autre souche peut être cachée par la pénombre : Choix du lot C2, porté au directeur)
    case 'typeEnAttente': if ((e.org | 0) === 1) ranger(E, T, e.cellule | 0, e.vise | 0, 1); break;
    // lot E4 (partie 3 § 5) : les sites d'organe, ceux du joueur seulement (a1 le site, a3 l'organisme)
    case 'siteNe': if ((e.org | 0) === 1) ranger(E, T, e.site | 0, e.typeStructure | 0, 1); break;
    case 'siteMur': if ((e.org | 0) === 1) ranger(E, T, e.site | 0, e.cartes | 0, 1); break;
    case 'voeu': case 'organeActif': case 'organeEtiole': if ((e.org | 0) === 1) ranger(E, T, e.site | 0, e.vocation | 0, 1); break;
    case 'sphincter': if ((e.org | 0) === 1) ranger(E, T, e.site | 0, e.ferme | 0, 1); break;
    // lot R4 (partie 2 § 5.6) : les morts du Phage d'un pouls, a1 le nombre de cellules (toutes souches)
    case 'mortPhage': ranger(E, T, e.cellules | 0, 0, 0); break;
    // lot R5 (partie 2 § 2.6) : l'entrée ou la sortie du Front commun, a1 actif, a2 part × 1 000, a3 seuil × 1 000
    case 'frontCommun': ranger(E, T, e.actif | 0, Math.round(1000 * e.part), Math.round(1000 * e.seuil)); break;
    // lot R6 (partie 2 § 3.3, § 5.6 ; encodages : Choix du lot) : a1 la rivale, a2 = k1 + 4·k2 + 16·x ; a3 = y (la
    // proposition) ou 4·y + gain d'Humeur (le Troc, vu du joueur : il donne x de k1, reçoit y de k2)
    case 'trocPropose': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 4 * (e.k2 | 0) + 16 * (e.x | 0), e.y | 0); break;
    case 'troc': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 4 * (e.k2 | 0) + 16 * (e.x | 0), 4 * (e.y | 0) + (e.humeur | 0)); break;
    // lot R7 (partie 2 § 3.4, § 3.5, § 5.6 ; encodages : Choix du lot) : tribut, a1 la rivale, a2 = k1 + 16·x, a3 le gain
    // d'Humeur ; pacte, a1 la rivale, a2 la fin ; pacteRompu, a1 la rivale
    case 'tribut': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 16 * (e.x | 0), e.humeur | 0); break;
    case 'pacte': ranger(E, T, e.rivale | 0, e.fin | 0, 0); break;
    case 'pacteRompu': ranger(E, T, e.rivale | 0, 0, 0); break;
    // lot R8 (partie 2 § 3.6, § 5.6 ; encodage : Choix du lot) : a1 la rivale, a2 les cellules passées, a3 = round(S) +
    // 65 536·round(P) du trésor passé (S borné à [0 ; 65 535], P à [0 ; 32 767])
    case 'fusion': ranger(E, T, e.rivale | 0, e.cellules | 0, tresorFusion(e.tresor)); break;
    // lot R9 (partie 2 § 2.8, § 5.6 ; encodages : Choix du lot) : raidAnnonce, a1 la rivale, a2 la cellule du pont visé, a3
    // tEffet ; raidFini, a1 la rivale, a2 sauvé (1) ou tombé (0), a3 les pertes
    case 'raidAnnonce': ranger(E, T, e.rivale | 0, e.pont | 0, e.tEffet | 0); break;
    case 'raidFini': ranger(E, T, e.rivale | 0, e.sauve ? 1 : 0, e.pertes | 0); break;
    // lot E3b (partie 3 § 2.5 ; décision 120 g) : une pioche de l'acte II passée, a1 son numéro dans le lieu
    case 'piochePassee': ranger(E, T, e.numero | 0, 0, 0); break;
    default: break;
  }
}

/**
 * Écrit dans tampons[rang] la trame de l'état du monde après le tic monde.tic − 1 (§ 3.5) ; les événements publiés depuis
 * l'appel précédent sont d'abord codés dans la file. Rend le nombre d'événements portés (à valider par validerEvenements
 * quand la trame est prise). Sans allocation.
 */
export function ecrireTrame(E, rang) {
  const monde = E.monde, v = E.places[rang];
  if (v === undefined) throw new RangeError(`trame : pas de tampon de rang ${rang}`);
  const ev = monde.evenements;
  for (let a = E.lus; a < ev.length; a++) coder(E, ev[a], monde.L);
  E.lus = ev.length;
  const tic = monde.tic - 1, { L: W, H, N, mur, proprio } = monde, org = monde.organismes.length > 1 ? monde.organismes[1] : null;
  // 1. en-tête (le compte des cellules vivantes, celles du joueur et les cellules révélées des autres souches, est fait par
  // la passe sur la maille)
  let vivantes = 0;
  const en = v.entete;
  en[EN_TIC] = tic < 0 ? 0 : tic; en[EN_POULS] = tic < 0 ? 0 : Math.floor(tic / 60); en[EN_W] = W; en[EN_H] = H;
  // 2, 3, 5, 6, 19 : une passe sur la maille, dans l'ordre des indices (les tableaux du monde et de la trame sont lus et
  // écrits dans l'ordre de la mémoire) : propriétaire, pénombre, et, sur les cellules du joueur, cellules, veines et
  // concentration (0 ailleurs : remises à zéro d'abord) ; les corps déliés y sont comptés (champ 13)
  const pr = v.proprio, ce = v.cellules, ve = v.veines, ph = v.phi, rv = v.revele, rs = v.resteSol, tt = v.territoire, ct = v.contact;
  const terr = monde.territoire, contactN = monde.contactN;
  let maxCorps = 0;
  if (org !== null) {
    const m = monde.m, sat = monde.sat, ne = monde.ne, prov = monde.provision[0], phi = monde.phi[0], revele = org.revele, reserve = monde.reserve[0];
    const D = monde.D, Qm = monde.Qm[0], voisin = monde.voisin, vE = voisin[DIRECTION_ARETE[0]], vS = voisin[DIRECTION_ARETE[1]];
    const vSE = voisin[DIRECTION_ARETE[2]], vSO = voisin[DIRECTION_ARETE[3]];
    const corps = monde.corps, tDelie = monde.tDelie, compte = E.compteCorps, delies = tDelie !== undefined ? 1 : 0;
    rv.set(revele);
    // 3, 20, 21 : propriétaire, territoire et contact, sous le masque de pénombre (une autre souche sur une cellule révélée
    // seulement ; le territoire du joueur partout)
    if (terr !== undefined) {
      for (let i = 0; i < N; i++) {
        const p = proprio[i], vu = (p === 1) | (revele[i] === 1), t = terr[i];
        pr[i] = vu === 1 ? p : 0; tt[i] = (t <= 1) | (revele[i] === 1) ? t : 0; ct[i] = vu === 1 && p !== 0 ? contactN[i] : 0;
      }
    } else { for (let i = 0; i < N; i++) { const p = proprio[i]; pr[i] = (p === 1) | (revele[i] === 1) ? p : 0; } tt.fill(0); ct.fill(0); }
    // (trois passes de peu de tableaux chacune plutôt qu'une seule : le code compilé garde ses tableaux en registres)
    for (let i = 0; i < N; i++) rs[i] = revele[i] === 1 ? reserve[i] : 0;
    const avant = v.joueurAvant;
    // 2, 6 : cellules et concentration du joueur, et des autres souches sur les cellules révélées (masque de pénombre)
    for (let i = 0; i < N; i++) {
      const j4 = 4 * i, p = proprio[i];
      if ((p !== 1) & ((p === 0) | (revele[i] === 0))) {
        if (avant[i] !== 0) { ce[j4] = 0; ce[j4 + 1] = 0; ce[j4 + 2] = 0; ce[j4 + 3] = 0; ph[i] = 0; }
        continue;
      }
      vivantes++;
      const jeune = 1 - (tic - ne[i]) / 12;
      ce[j4] = m[i]; ce[j4 + 1] = sat[i]; ce[j4 + 2] = jeune > 0 ? jeune : 0; ce[j4 + 3] = prov[i];
      ph[i] = phi[i];
    }
    // les corps déliés : seulement si la dernière composition des corps en a trouvé un (avant elle, ou tant qu'aucune
    // n'a tourné, toujours) ; compterDelies a été chauffée à la création de l'écrivain, ses deux chemins compris
    const T = monde.travail, nCorps = T.nCorps !== undefined ? T.nCorps : 0, orgDe = T.corpsOrg, avecCoeur = T.corpsCoeur;
    let sansCoeur = nCorps === 0 ? 1 : 0;
    for (let lab = 1; lab <= nCorps; lab++) sansCoeur |= orgDe[lab] === 1 && avecCoeur[lab] === 0 ? 1 : 0;
    maxCorps = compterDelies(org.liste, delies === 1 && sansCoeur === 1 ? org.n : 0, corps, tDelie, compte);
    for (let i = 0; i < N; i++) {
      const j4 = 4 * i, j8 = 8 * i, p = proprio[i];
      if ((p !== 1) & ((p === 0) | (revele[i] === 0))) {   // (chaque octet de la trame est écrit une fois au plus : la trame est bornée par la mémoire)
        if (avant[i] !== 0) { ve[j8] = 0; ve[j8 + 1] = 0; ve[j8 + 2] = 0; ve[j8 + 3] = 0; ve[j8 + 4] = 0; ve[j8 + 5] = 0; ve[j8 + 6] = 0; ve[j8 + 7] = 0; avant[i] = 0; }
        continue;
      }
      avant[i] = 1;
      const e1 = proprio[i + vE] === p, e2 = proprio[i + vS] === p, e3 = proprio[i + vSE] === p, e4 = proprio[i + vSO] === p;
      ve[j8] = e1 ? D[j4] : 0; ve[j8 + 1] = e2 ? D[j4 + 1] : 0; ve[j8 + 2] = e3 ? D[j4 + 2] : 0; ve[j8 + 3] = e4 ? D[j4 + 3] : 0;
      ve[j8 + 4] = e1 ? Qm[j4] : 0; ve[j8 + 5] = e2 ? Qm[j4 + 1] : 0; ve[j8 + 6] = e3 ? Qm[j4 + 2] : 0; ve[j8 + 7] = e4 ? Qm[j4 + 3] : 0;
    }
  } else {
    pr.set(proprio); rv.fill(0); rs.fill(0); ce.fill(0); ve.fill(0); ph.fill(0); v.joueurAvant.fill(0); tt.fill(0); ct.fill(0);
    for (let o = 1; o < monde.organismes.length; o++) vivantes += monde.organismes[o].n;
  }
  en[EN_VIVANTES] = vivantes;
  const murs = E.murs;   // (les murs ne changent pas en cours de partie : leur liste est faite avec l'écrivain)
  for (let a = 0; a < murs.length; a++) { pr[murs[a]] = PROPRIO_MUR; tt[murs[a]] = PROPRIO_MUR; }
  // 7, 8 : gisements révélés au joueur, taches des autres (numéros du lieu)
  const G = monde.etat.gisements, Rv = monde.etat.gisementsReveles, lieu = monde.etat.lieu, gi = v.gisements, ta = v.taches, sortieTache = E.tache;
  const J2 = monde.etatJ2 !== undefined && monde.etatJ2.sansTache !== undefined ? monde.etatJ2 : null, sansTache = J2 !== null ? J2.sansTache : null;
  let ng = 0, nt = 0;
  if (G !== undefined) {
    for (let g = 1; g < G.length; g++) {
      const f = G[g];
      if ((Rv[g] & 1) !== 0) {
        if (ng >= GI_LIGNES) continue;
        const o = 7 * ng++, tenu = lieu ? lieu.gisements.tenu[g] : 0;
        gi[o] = g - 1; gi[o + 1] = f.x; gi[o + 2] = f.y; gi[o + 3] = f.reste; gi[o + 4] = f.initial;
        gi[o + 5] = lieu ? lieu.gisements.debit[g] : 0; gi[o + 6] = coderTenu(tenu, f.rayon);
      } else {
        // (un gisement sansTache n'a pas de tache floue tant qu'il n'est pas révélé : cahier du jalon 2, § 3.7)
        if (nt >= TA_LIGNES || (sansTache !== null && sansTache[g] === 1)) continue;
        tache(monde, g, sortieTache);
        const o = 5 * nt++;
        ta[o] = g - 1; ta[o + 1] = sortieTache.cx; ta[o + 2] = sortieTache.cy; ta[o + 3] = sortieTache.rayon; ta[o + 4] = sortieTache.classe;
      }
    }
  }
  for (let r = ng; r < GI_LIGNES; r++) { const o = 7 * r; gi[o] = VIDE; for (let c = 1; c < 7; c++) gi[o + c] = 0; }
  for (let r = nt; r < TA_LIGNES; r++) { const o = 5 * r; ta[o] = VIDE; for (let c = 1; c < 5; c++) ta[o + c] = 0; }
  // 9, 10 : épingles et jetons
  const ep = v.epingles, je = v.jetons, Es = org !== null ? org.etat : null;
  const intentions = Es !== null && Es.intentions ? Es.intentions : null, jetons = Es !== null && Es.jetons ? Es.jetons : null;
  for (let r = 0; r < EP_LIGNES; r++) {
    const o = 5 * r, p = intentions !== null && r < intentions.length ? intentions[r] : null;
    ep[o] = p !== null ? p.n : VIDE; ep[o + 1] = p !== null ? p.x : 0; ep[o + 2] = p !== null ? p.y : 0; ep[o + 3] = p !== null ? p.type : 0; ep[o + 4] = p !== null ? p.t0 : 0;
  }
  let libres = 0;
  for (let j = 0; j < JE_LIGNES; j++) {
    const o = 1 + 4 * j, J = jetons !== null && j < jetons.length ? jetons[j] : null;
    libres += J !== null && J.etat === 0 ? 1 : 0;
    const fin = J !== null ? J.fin : -1;   // (lu sur tout jeton : aucun chemin neuf au premier jeton en attente)
    je[o] = J !== null && J.etat === 3 ? fin : -1; je[o + 1] = J !== null ? J.x : -1; je[o + 2] = J !== null ? J.y : -1; je[o + 3] = J !== null ? J.type : 0;
  }
  je[0] = libres;
  // 11. cœurs
  const co = v.coeurs, coeurs = Es !== null && Es.coeurs ? Es.coeurs : null, K = monde.K;
  for (let h = 0; h < CO_LIGNES; h++) {
    const o = 12 * h, C = coeurs !== null && h < coeurs.length ? coeurs[h] : null;
    if (C === null) { co[o] = VIDE; for (let c = 1; c < 12; c++) co[o + c] = 0; continue; }
    const c = C.cellule;
    co[o] = c % W; co[o + 1] = (c / W) | 0;
    let repu = C.provisoire === 1 ? REPU_PROVISOIRE : 0;
    for (let k = 0; k < 3; k++) {
      const dedans = k < K;
      co[o + 2 + k] = dedans ? C.tresor[k] : 0; co[o + 5 + k] = dedans ? plafondCoeur(monde, org, k, h) : 0;
      repu |= (dedans && C.repu[k] ? 1 : 0) << k;   // (le décalage est fait à chaque tour : aucun chemin neuf au premier repu)
    }
    co[o + 8] = repu; co[o + 9] = C.faim;
    // (le reste et le quotient sont calculés à chaque tour : aucun chemin neuf à la première cible)
    const cb = C.cible, cp = cb < 0 ? 0 : cb, cx = cp % W, cy = (cp / W) | 0;
    co[o + 10] = cb < 0 ? -1 : cx; co[o + 11] = cb < 0 ? -1 : cy;
  }
  // 12, 18 : bilan du pouls et ses lignes
  const bi = v.bilan, li = v.lignes, B = Es !== null && Es.bilan ? Es.bilan : null;
  for (let k = 0; k < 3; k++) {
    const dedans = B !== null && k < K, o = 7 * k;
    bi[o] = dedans ? B.termes[4 * k] : 0; bi[o + 1] = dedans ? B.termes[4 * k + 1] : 0; bi[o + 2] = dedans ? B.termes[4 * k + 2] : 0;
    bi[o + 3] = dedans ? B.termes[4 * k + 3] : 0; bi[o + 4] = dedans ? B.surplus[k] : 0; bi[o + 5] = dedans ? B.arrondi[k] : 0;
    bi[o + 6] = dedans ? B.ecart[k] : 0;
    for (let l = 0; l < 8; l++) li[8 * k + l] = dedans ? B.lignes[8 * k + l] : 0;
  }
  // 13. délié : corps déliés d'au moins 3 cellules (champs corps et tDelie, comptés plus haut), matière perdue affichée
  let nDelie = 0;
  const compte = E.compteCorps;
  // (la boucle part de 0 et compte sans saut, pour que son corps tourne dès le premier tic : aucun chemin neuf au premier
  // corps délié ; le corps 0 n'est pas un corps et ne compte pas)
  for (let lab = 0; lab <= maxCorps; lab++) { nDelie += (compte[lab] >= 3 ? 1 : 0) & (lab > 0 ? 1 : 0); compte[lab] = 0; }
  v.delieN[0] = nDelie; v.delieX[0] = B !== null ? B.delie[0] : 0;
  // 14. objectif
  const ob = v.objectif, objectif = lieu ? lieu.objectif : null;
  ob[0] = objectif !== null && aCle(OBJECTIFS, objectif.type) ? OBJECTIFS[objectif.type] : 0;
  // cible : n des flocons ; 1 000 pour les types 2 à 5, dont le progrès est en millièmes (décision 77 d du cahier du jalon 2)
  ob[1] = objectif !== null ? lieu.etatObjectif.progres : 0; ob[2] = objectif === null ? 0 : ob[0] === OBJECTIFS.flocons ? objectif.n : 1000; ob[3] = lieu ? finObjectif(lieu, monde.tic) : -1;
  // (lot U1a du J3, U1-3, décision 125 b) le gisement visé par relie et tenir (son numéro, celui des champs 7 et 8), −1
  // sinon ; les prélèvements passés de relie (les t_p déjà joués), −1 sinon
  const typeOb = objectif !== null ? objectif.type : '';
  ob[4] = (typeOb === 'relie' || typeOb === 'tenir') && Number.isInteger(objectif.gisement) ? objectif.gisement : -1;
  let etape = -1;
  if (typeOb === 'relie' && Array.isArray(objectif.prelevements)) { etape = 0; for (let k = 0; k < objectif.prelevements.length; k++) if (objectif.prelevements[k] <= monde.tic) etape++; }
  ob[5] = etape;
  // 15, 4 : structures visibles dans l'ordre de la Sélection, rang par cellule
  ecrireStructures(E, v, monde);
  // 16. tronçons épais
  // (chaque ligne est recopiée de org.troncons, ou d'une ligne vide de E.tronconsVides : la même boucle tourne dès le
  // premier tic, et le premier tronçon épais d'une partie ne prend aucun chemin neuf ; J2-43 b, décision 59)
  const tr = v.troncons, Tr = org !== null && org.troncons ? org.troncons : null, nTr = Tr !== null ? Tr[0] : 0, Tv = E.tronconsVides;
  for (let r = 0; r < TR_LIGNES; r++) {
    const o = TR_LARGEUR * r, S = r < nTr ? Tr : Tv;
    for (let c = 0; c < TR_LARGEUR; c++) tr[o + c] = S[1 + o + c];
  }
  // 17. événements : les plus anciens de la file
  const evs = v.evenements, f = E.file, nEv = E.fin - E.debut < EV_LIGNES ? E.fin - E.debut : EV_LIGNES;
  for (let a = 0; a < EV_LIGNES; a++) {
    const o = 4 * a, s = 4 * ((E.debut + a) % FILE_MAX), oui = a < nEv;
    evs[o] = oui ? f[s] : 0; evs[o + 1] = oui ? f[s + 1] : 0; evs[o + 2] = oui ? f[s + 2] : 0; evs[o + 3] = oui ? f[s + 3] : 0;
  }
  // 23 à 35 : les champs du J2, depuis l'état déclaré
  ecrireJ2(E, v, monde, org, tic, W);
  // 63 (décision 266) : [Hâter], et ce que la règle répondrait à [Poussée] ; `plaiesTouchees` s'écrit avec le champ 28
  v.tauxHate[0] = monde.etatJ2.lieu.hater !== undefined ? monde.etatJ2.lieu.hater : 0;
  ecrireReponses(E, monde, org, v.refusPoussees);
  // 36 à 38 : les champs de l'acte II, partie 1 (J3-19)
  ecrireJ3(v, monde, org);
  return nEv;
}

// Champs 36 à 38 (cahier du jalon 3, partie 1 § 5.4 ; J3-19 ; docs/v2/trame.md), depuis l'état déclaré. 36 et 37 : sur
// les cellules vivantes du joueur seulement (0 ailleurs), et à 0 partout à K = 1 (écrits une fois par tampon) ; 36 : mt[1]
// (composition[1]·m + mtEcart[1]), la satisfaction en P du dernier transport (travail sK, gardé par l'instantané), le
// stock de P (stock mobile (capacite·m + capaciteVeine·vol)·φ plus la réserve) ; 37 : typeTissu, et le bit 7 quand la
// cellule attend un changement de type (tissu.js, typeEnAttente). 38 : une ligne par ligne du champ 7, écrite par
// retenue.js (ecrireRetenueTrame) ; −1 partout sans colonie.
function ecrireJ3(v, monde, org) {
  const cp = v.cellulesP, ti = v.tissus, re = v.retenue, gi = v.gisements, N = monde.N;
  if (monde.K < 2 || org === null) {
    if (v.j3Vide !== true) { cp.fill(0); ti.fill(0); v.j3Vide = true; }
  } else {
    v.j3Vide = false;
    const proprio = monde.proprio, m = monde.m, vol = monde.vol, ecart = monde.mtEcart[1], phi = monde.phi[1], prov = monde.provision[1];
    const tt = monde.typeTissu, tc = monde.typeCible, T = monde.travail, sK = T !== undefined && T.sK !== undefined ? T.sK[1] : null, P = org.P;
    const comp = P.composition[1], cap = P.capacite[1], capV = P.capaciteVeine[1];
    for (let i = 0; i < N; i++) {
      const j = CP_LARGEUR * i;
      if (proprio[i] !== 1) { cp[j] = 0; cp[j + 1] = 0; cp[j + 2] = 0; ti[i] = 0; continue; }
      const mi = m[i], t = tt[i], c = tc[i];
      cp[j] = comp * mi + ecart[i]; cp[j + 1] = sK !== null ? sK[i] : 0; cp[j + 2] = (cap * mi + capV * vol[i]) * monde.facteurC[i] * phi[i] + prov[i];
      ti[i] = t | ((c !== 255) & (c !== t) ? TI_ATTENTE : 0);
    }
  }
  for (let r = 0; r < RE_LIGNES; r++) { const n = gi[GI_LARGEUR * r]; ecrireRetenueTrame(monde, org, n >= 0 ? n + 1 : 0, re, RE_LARGEUR * r); }
  // 39 (lot R6 ; décision 116 d) : les relations des rivales (troc.js, ecrireRelations), 0 à l'acte I ; 42 : réservé (lot
  // I2, décision 89 b), à 0 depuis la création du tampon, aucune écriture
  ecrireRelations(monde, v.relations);
  // 40 (lot R4, partie 2 § 5.4) : round(255·ι) du Phage sur les cellules révélées au joueur, 0 ailleurs ; à 0 sans Phage
  const ph = v.phage, iota = monde.iota;
  if (org === null || iota === undefined || monde.etatJ2 === undefined || monde.etatJ2.phage === undefined) { if (v.phageVide !== true) { ph.fill(0); v.phageVide = true; } }
  else {
    v.phageVide = false;
    const revele = org.revele, proprio = monde.proprio;
    for (let i = 0; i < N; i++) ph[i] = (revele[i] !== 0) & (proprio[i] !== 0) ? Math.round(255 * iota[i]) : 0;
  }
  // 41 : les sites d'organe du joueur (lot E4, partie 3 § 5 ; organes/sites-organe.js) ; −1 en colonne piste d'une ligne vide
  ecrireSitesTrame(monde, org, v.sitesOrgane);
  // 43 : le sel sur les cases révélées au joueur (bit 7), round(100·hab) sur ses cellules vivantes (bits 0 à 6)
  const sh = v.selHab, sel = monde.sel, hab = monde.hab;
  if (org === null || sel === undefined || hab === undefined) { if (v.selHabVide !== true) { sh.fill(0); v.selHabVide = true; } }
  else {
    v.selHabVide = false;
    const proprio = monde.proprio, revele = org.revele;
    for (let i = 0; i < N; i++) {
      const s = (revele[i] !== 0) & (sel[i] !== 0) ? SH_SEL : 0;
      sh[i] = proprio[i] === 1 ? s | Math.round(100 * hab[i]) : s;
    }
  }
  // 44 : l'objectif de l'acte II (types 7 à 12 ; 0 partout sinon), depuis l'objectif du lieu et son état
  const lieu = monde.etat.lieu, ob = lieu ? lieu.objectif : null;
  colonnesObjectifActe(monde, lieu, ob !== null && ob !== undefined && aCle(OBJECTIFS, ob.type) ? OBJECTIFS[ob.type] : 0, v.objectifActe, 0);
  // 45 : l'aperçu de l'acte, 0 hors du fantôme (republierTrame le remplit après cette écriture)
  v.apercuActe.fill(0);
  // 46 (décision 92 e, lot I2b) : la perte d'autodigestion du dernier pouls, par nutriment (bilan.js, bilanPouls, la tient
  // dans etatJ2.autodigestionDernier) ; 0 sans organisme et au-delà de K
  const ad = v.autodigestion, dernier = org !== null && org.etatJ2 ? org.etatJ2.autodigestionDernier : undefined, nK = dernier !== undefined ? dernier.length : 0;
  for (let k = 0; k < 3; k++) ad[k] = k < nK ? dernier[k] : 0;
  // 47 (lot V1, décision 148 b) : les voies de l'objectif rivale
  const visee = rivaleVisee(monde);
  ecrireVoies(monde, visee, v.voies);
  // 51 (décision 162 e) : où en est son cœur ; et ses lambeaux, éteints au champ 2 (décision 163 i)
  ecrireVivres(monde, visee, org, v);
  ecrireRepas(monde, visee, v);   // 57 (décision 218) : ce qui nourrit ce cœur, tant qu'il est en vue
  ecrireTraitsAnnonces(monde, org, v.traitsAnnonces);   // 60 (décision 224 d) : où va couper une rivale
  // 50 (sprint S1, § 3.1) : les ordres et les routes des épingles du joueur
  ecrireOrdres(monde, org, v.ordres, monde.tic);
  // 48 (sprint S1, § 2.11 et § 2.16) : les échéances ; 49 (§ 2.17) : le budget du pouls, tenu par budget.js
  ecrireEcheances(monde, org, v.echeances);
  // 52 et 53 (décision 172 c) : le chemin de chaque cœur qui marche, et où la Lame du joueur porte
  ecrireChemins(monde, org, v.chemins, v.trajets); ecrirePorteeLame(monde, org, v.porteeLame);
  ecrireComptes(org, v.comptes);   // 54 (décision 194 b) : les comptes du gain, tenus par comptes.js
  // 56 (décision 182 c) : la Poussée du joueur en cours ; l'aperçu, 0 hors du fantôme (republierTrame l'écrit après, comme le champ 45)
  const po = v.cheminsPoussee;
  if (org !== null && monde.etatJ2 !== undefined) ecrireChemin(monde, 1, po, 0); else po.fill(0, 0, PP_LARGEUR);
  po.fill(0, PP_APERCU * PP_LARGEUR);
  ecrireSeconds(monde, org, v.seconds);   // 58 (décision 203 d) : les parts promises à un second cœur, et ceux des rivales ; `presse` s'écrit avec le champ 51
  // 59 (décision 199 b) : le bras qui sert chaque Appel du joueur, et son passage
  ecrirePassages(monde, org, v.passages);
  const bp = v.budget, B = org !== null && org.etatJ2 ? org.etatJ2.budget : undefined;
  for (let a = 0; a < BP_LARGEUR; a++) bp[a] = B !== undefined ? B[a] : 0;
  // (décision 154 c) la règle de pousse du corps : 0, il explore comme avant ; sinon 3 moins sa portée (pointes.js)
  bp[BP_SEUL] = org !== null && choisitSaPousse(monde, org) ? 3 - porteeSeule(monde, org) : 0;
}

/**
 * Champ 63 (décision 266 c ; PD_*) : ce que la règle répondrait à une Poussée vers chaque épingle du joueur, par ses propres fonctions (poussee.js). Ce qui la refuse avant tout chemin (aucun Appel libre, un
 * Trésor bas) se lit à chaque trame ; le chemin, deux recherches sur toute la maille, un tic sur PERIODE_REFUS, et aussitôt pour une épingle neuve ou déplacée, une plaie qui vient de se fermer, ou quand
 * plus rien d'autre ne la refuse. Une réponse a donc PERIODE_REFUS − 1 tics au plus. N'écrit pas l'état : la réponse est gardée par l'écrivain.
 */
export const PERIODE_REFUS = 5;
const PHASE_REFUS = 3;   // (loin des tics de reste 9 de la dizaine et du pouls, les plus lourds : monde.tic est ici le tic suivant)
function ecrireReponses(E, monde, org, t) {
  const I = org !== null && org.etat !== undefined && org.etat.intentions ? org.etat.intentions : null, tic = monde.tic, avec = I !== null && notionOuverte(monde, 'poussee');
  for (let r = 0; r < PD_LIGNES; r++) {
    const d = E.reponses[r], b = PD_LARGEUR * r, e = I !== null && r < I.length ? I[r] : null;
    if (e === null) { d.tic = -1; t[b + PD_RAISON] = 0; t[b + PD_DETAIL] = 0; continue; }
    const avant = avec ? refusAvantChemin(monde, org, e) : 'notion fermée';
    if (avant !== null) { d.tic = -1; t[b + PD_RAISON] = RAISONS[avant]; t[b + PD_DETAIL] = 0; continue; }
    if (d.tic < 0 || d.n !== e.n || d.x !== e.x || d.y !== e.y || tic < d.tic || tic - d.tic >= PERIODE_REFUS || tic % PERIODE_REFUS === PHASE_REFUS || (d.code === RAISONS['plaie fraîche'] && d.detail <= tic)) {
      repondreChemin(monde, org, e, d); d.n = e.n; d.x = e.x; d.y = e.y; d.tic = tic;
    }
    t[b + PD_RAISON] = d.code; t[b + PD_DETAIL] = d.detail;
  }
}

// Champ 48 (trame-format.js, EC_*) : la faim de chaque cœur du joueur (coeur.js, migrerCoeurs), lue de l'état ; rien n'y est
// écrit. La faim d'un cœur monte d'un cran aux tics ≡ per − 1 (mod per) ; il marche au premier tic ≡ pas − 1 (mod pas) où
// elle vaut 3 au moins. (décisions 155 c, 157 e) Un cœur qui n'irait nulle part n'a pas de date de marche : EC_EFFET −1. Lignes insérées à leur rang (tEffet, puis genre, puis x), les plus tardives perdues au-delà de 8.
function ecrireEcheances(monde, org, t) {
  t.fill(0);
  if (org === null) return;
  const coeurs = org.etat.coeurs, per = org.P.periodePouls | 0, pas = org.P.pasFaim | 0, tic = monde.tic, L = monde.L;
  const t1 = prochain(tic, per);   // la prochaine fin de pouls
  let n = 0;
  for (let h = 0; h < coeurs.length; h++) {
    const k = coeurs[h].faim, c = coeurs[h].cellule;
    if (k <= 0 || c < 0) continue;
    const effet = prochain(k >= 3 ? tic : t1 + (2 - k) * per, pas), x = c % L;
    n = insererEcheance(t, n, GENRES_ECHEANCE.faim, t1 - k * per, coeurIrait(monde, org, coeurs[h]) ? effet : -1, x, (c / L) | 0, k < 3 ? k : 3);
  }
}
// le premier tic ≥ t congru à per − 1 (mod per)
function prochain(t, per) { return t + (per - 1 - t % per); }
function insererEcheance(t, n, genre, debut, effet, x, y, etat) {
  let r = n;
  while (r > 0) {
    const a = EC_LARGEUR * (r - 1), d = t[a + EC_EFFET] - effet, g = t[a + EC_GENRE] - genre;
    if (d < 0 || (d === 0 && (g < 0 || (g === 0 && t[a + EC_X] <= x)))) break;
    r--;
  }
  if (r >= EC_LIGNES) return n;
  const m = n < EC_LIGNES ? n : EC_LIGNES - 1;
  for (let a = EC_LARGEUR * (m + 1) - 1; a >= EC_LARGEUR * (r + 1); a--) t[a] = t[a - EC_LARGEUR];
  const b = EC_LARGEUR * r;
  t[b + EC_GENRE] = genre; t[b + EC_DEBUT] = debut; t[b + EC_EFFET] = effet; t[b + EC_X] = x; t[b + EC_Y] = y; t[b + EC_ETAT] = etat;
  return m + 1;
}

// Champ 50 (sprint S1, docs/v2/s1/SPEC.md § 3.1 ; trame-format.js, OR_*) : une ligne par épingle du joueur, dans l'ordre
// de org.etat.intentions (celui du champ 9). Lu de l'état, rien n'y est écrit ; des entiers seulement.
function ecrireOrdres(monde, org, t, tic) {
  const liste = org !== null ? org.etat.intentions : null, n = liste !== null ? liste.length : 0;
  const relatif = serviceRelatif(monde), usure = relatif ? monde.etatJ2.lieu.usure | 0 : 0, usureM = monde.etatJ2.lieu.usureMorsure | 0;
  for (let r = 0; r < OR_LIGNES; r++) {
    const b = OR_LARGEUR * r;
    for (let c = 0; c < OR_X1; c++) t[b + c] = 0;
    for (let c = OR_X1; c < OR_SEUIL; c++) t[b + c] = -1;
    t[b + OR_SEUIL] = 0; t[b + OR_RESTE] = -1;
    if (r >= n) continue;
    const e = liste[r], type = e.type, appel = type === TYPE_GISEMENT || type === TYPE_ETENDUE || type === TYPE_ROUTE || type === TYPE_RELIER;
    const g = relatif && (type === TYPE_GISEMENT || type === TYPE_TENIR && attireTenir(monde, e) || type === TYPE_ROUTE && routePrend(monde, org, e)) ? monde.gisement[e.y * monde.L + e.x] : 0;
    let servie = 0;
    for (let c = 0; c < SERVIES_CASES; c++) servie += org.serviesEpingles[SERVIES_LARGEUR * c + r + 1];
    t[b + OR_ORDRE] = type; t[b + OR_DABORD] = org.epingleDabord[0] === e.n ? 1 : 0; t[b + OR_SERVIE] = relatif ? servie : -1;
    t[b + OR_TENUES] = org.tenuesEpingles[r]; t[b + OR_SANS_PROGRES] = org.sansProgres[r];
    t[b + OR_SEUIL] = g !== 0 ? seuilTenue(monde, g) : appel ? 1 : 0;
    t[b + OR_RESTE] = usure > 0 && appel && !(type === TYPE_RELIER && e.tenu === 1) ? usure - org.sansProgres[r] : -1;
    // (tâche S1-2a1, § 2.8 : le rang du jalon courant, le nombre de jalons et leurs cellules ; l'origine, à l'état, ne s'écrit pas)
    if (type === TYPE_ROUTE) {
      t[b + OR_JALON] = e.jalon; t[b + OR_NB_JALONS] = nbJalons(e);
      for (let c = 2; c < e.jalons.length; c++) t[b + OR_X1 + c - 2] = e.jalons[c];
    }
    if (type === TYPE_RELIER) ecrirePassage(monde, org, e, t, b);
    // (décision 154 e du J3 : une Morsure qui s'use dit de même ses tics sans effet et ceux qui lui restent, 0 au moins ;
    // relevée à la fin d'un pouls)
    if (usureM > 0 && type === TYPE_MORSURE && e.vu !== undefined) {
      const sans = tic - e.vu; t[b + OR_SANS_PROGRES] = sans; t[b + OR_RESTE] = sans < usureM ? usureM - sans : 0;
    }
    if (type === TYPE_ETENDUE || type === TYPE_MORSURE) t[b + OR_SUIT] = suiviDe(org, e.n);   // (décision 212 a)
  }
}

// (décision 199 b) une ligne par épingle du joueur : le bout du bras qui la sert et les sommets de son passage (intention.js, `tete` et `passage`) ; −1 au-delà, et sans passage
function ecrirePassages(monde, org, t) {
  const liste = org !== null ? org.etat.intentions : null, n = liste !== null ? liste.length : 0, L = monde.L;
  t.fill(-1);
  for (let r = 0; r < n; r++) {
    const e = liste[r], S = e.passage, b = PS_LARGEUR * r;
    if (S === undefined || S[0] < 0 || e.tete < 0) continue;
    const x = e.tete % L; t[b + PS_TETE_X] = x; t[b + PS_TETE_Y] = (e.tete - x) / L;
    for (let c = 0; c < S.length; c++) t[b + PS_PREMIER + c] = S[c];
  }
}

// (décision 158 d, tâche S1-2a2) le passage d'un Relier, à la ligne b du champ 50 : ses cellules poussées et son nombre, ses deux
// bouts, ses pas depuis le premier, PAS_PAR_ENTIER par entier (trame-format.js, PAS_X), et s'il est ouvert et tenu (164 f)
function ecrirePassage(monde, org, e, t, b) {
  const c = e.chemin, n = c.length - 2, L = monde.L;
  t[b + OR_JALON] = pousseesDe(monde, org.id, e); t[b + OR_NB_JALONS] = n; t[b + OR_SEUIL] = n; t[b + OR_TENUES] = 0;
  t[b + OR_X1] = e.x; t[b + OR_X1 + 1] = e.y; t[b + OR_X1 + 2] = e.x2; t[b + OR_X1 + 3] = e.y2; t[b + OR_TENU] = e.tenu;
  for (let k = 4; k < 7; k++) t[b + OR_X1 + k] = 0;
  for (let k = 0; k <= n; k++) {
    const x = c[k] % L, u = c[k + 1] % L, dx = u - x, dy = (c[k + 1] - u - c[k] + x) / L;
    let d = 0;
    while (PAS_X[d] !== dx || PAS_Y[d] !== dy) d++;
    t[b + OR_X1 + 4 + ((k / PAS_PAR_ENTIER) | 0)] |= d << (3 * (k % PAS_PAR_ENTIER));
  }
}

// la rivale que vise l'objectif du lieu : le premier organisme de sa souche ; null hors de l'objectif rivale
export function rivaleVisee(monde) {
  const lieu = monde.etat.lieu, ob = lieu ? lieu.objectif : null, O = monde.organismes;
  if (ob === null || ob === undefined || ob.type !== 'rivale' || monde.etatJ2 === undefined) return null;
  const s = ob.souche ?? 2;
  for (let q = 2; q < O.length; q++) if (O[q] && O[q].etatJ2 && O[q].etatJ2.souche === s) return O[q];
  return null;
}

// Champ 47 (lot V1 du J3, décision 148 b ; trame-format.js, VO_*) : à l'objectif rivale du lieu, le plus long compte de
// pas de merci (monde.etatJ2.mercis, traiter.js) d'un cœur du premier organisme de la souche visée envers le joueur, borné
// à MERCI.pas ; MERCI.pas ; ses cellules vivantes ; la brèche coupée (etatJ2.brecheC) et le siège (assiegee, la règle de
// traiter.js, sans masque de pénombre : celle qui fait compter les pas), les pas de faim de ce compte (coups.js, noterFaims), et s'il redescend
// (décision 210-1). −1 partout ailleurs.
function ecrireVoies(monde, az, vo) {
  if (az === null) { vo[VO_PRESSION] = -1; vo[VO_PAS] = -1; vo[VO_RESTE] = -1; vo[VO_SIEGE] = -1; return; }
  const J = monde.etatJ2, M = J.mercis;
  const sue = J.lieu.conduite === 1; let p = 0, faims = sue ? 0 : -1, baisse = 0;
  for (let a = 0; a < M.length; a++) { const l = M[a]; if (l.org === az.id && l.attaquant === 1 && l.compte > p) { p = l.compte; baisse = l.redescend; if (sue) faims = az.etatJ2.coups.faims[a]; } }
  vo[VO_PRESSION] = p < MERCI.pas ? p : MERCI.pas; vo[VO_PAS] = MERCI.pas; vo[VO_RESTE] = az.n;
  vo[VO_SIEGE] = (J.brecheC === 1 ? VO_BRECHE : 0) | (assiegee(monde, az) ? VO_ASSIEGEE : 0) | (faims < 0 ? 0 : (faims + 1) << VO_FAIMS) | (baisse === 1 ? VO_REDESCEND : 0);
}

// (décision 163 i) Un lambeau de la rivale visée `az` (un corps sans cœur : tDelie, composerCorps) ne la nourrit plus, et l'écran l'éteint : la
// satisfaction de ses cellules montrées vaut SAT_LAMBEAU. Sous la donnée `conduite: 1` seulement : ailleurs, le siège compte encore ce
// qu'il tient (vivresDuCoeur, traiter.js). (Appelée par ecrireVivres : une ligne de plus dans ecrireJ3 retardait son optimisation, 28 Kio de
// plus sur 5 000 tics de la scène contact, J2-43 b. Chauffée comme compterDelies : ses deux chemins ont servi avant le premier lambeau.)
function eteindreLambeaux(liste, n, tDelie, revele, ce) {
  for (let a = 0; a < n; a++) { const i = liste[a]; if (tDelie[i] >= 0 && revele[i] === 1) ce[CE_LARGEUR * i + CE_SAT] = SAT_LAMBEAU; }
}
{ const l = Int32Array.of(0, 1, 2), td = Int32Array.of(-1, 5, 5), r = Uint8Array.of(1, 1, 0), ce = new Float32Array(3 * CE_LARGEUR); for (let a = 0; a < 64; a++) eteindreLambeaux(l, 3, td, r, ce); }

// Champ 51 (décision 162 e ; trame-format.js, VI_*) : le cœur de la rivale visée que le joueur presse le plus, sinon le moins
// nourri (puis le premier) : sa place une fois vue, ce qui lui reste à manger et sur quels flocons, sa faim. Lu de l'état.
const VIVRES_COEUR = new Int32Array(2), VISE = new Int32Array(4);
// (218) ce cœur-là : son rang (−1 sans cœur vivant), les pas où le joueur le presse, ce qui lui reste à manger et ses flocons, dans `s` ; l'aperçu de la Lame (fantome.js) parle du même
export function coeurVise(monde, az, s) {
  const cs = az.etat.coeurs, M = monde.etatJ2.mercis;
  s[0] = -1; s[1] = 0; s[2] = 0; s[3] = 0;
  for (let h = 0; h < cs.length; h++) {
    if (!coeurCompte(cs, h)) continue;
    let p = 0;
    for (let a = 0; a < M.length; a++) { const l = M[a]; if (l.org === az.id && l.coeur === h && l.attaquant === 1 && l.compte > p) p = l.compte; }
    vivresDuCoeur(monde, az, cs[h].cellule, VIVRES_COEUR);
    if (s[0] >= 0 && (p < s[1] || (p === s[1] && VIVRES_COEUR[0] >= s[2]))) continue;
    s[0] = h; s[1] = p; s[2] = VIVRES_COEUR[0]; s[3] = VIVRES_COEUR[1];
  }
}
function ecrireVivres(monde, az, org, v) {
  const vi = v.vivres;
  for (let c = 0; c < VI_LARGEUR; c++) vi[c] = -1;
  for (let c = 0; c < PR_LARGEUR; c++) v.presse[c] = -1;
  if (az === null || monde.etatJ2.lieu.conduite !== 1) { v.coups.fill(-1); return; }
  ecrireCoups(az.etatJ2.coups, v.coups);
  if (org !== null) eteindreLambeaux(az.liste, az.n, monde.tDelie, org.revele, v.cellules);
  coeurVise(monde, az, VISE);
  if (VISE[0] < 0) return;
  const c = az.etat.coeurs[VISE[0]].cellule;
  if (org !== null && org.revele[c] === 1) { vi[VI_X] = c % monde.L; vi[VI_Y] = (c / monde.L) | 0; ecrirePresse(monde, az, c, v.presse); }
  vi[VI_RESTE] = VISE[2]; vi[VI_FLOCONS] = VISE[3]; vi[VI_COEUR] = VISE[0];
  vi[VI_FAIM] = affamee(az, vivres(monde, az)) ? 1 : 0;
}

// Champ 57 (décision 218 ; trame-format.js, RP_* et RF_*) : tant que ce cœur est en vue (sa place est au champ 51), les flocons qui le nourrissent et leurs chemins ; l'aperçu, 0 hors
// du fantôme (republierTrame l'écrit après, comme la ligne de l'aperçu du champ 56).
function ecrireRepas(monde, az, v) {
  const t = v.repas, s = v.repasFlocons, vi = v.vivres;
  t.fill(0); s.fill(-1); v.repasPhrase[0] = 0;
  if (az === null || vi[VI_X] < 0) return;
  const n = cheminsDuRepas(monde, az.id, vi[VI_Y] * monde.L + vi[VI_X], null, null, t, 0), W = monde.travail.repas;
  for (let r = 0; r < n; r++) { s[RF_LARGEUR * r + RF_NUMERO] = W.numeros[r]; s[RF_LARGEUR * r + RF_CELLULE] = W.cellules[r]; }
}

// Champ 60 (décision 224 d ; trame-format.js, TC_*) : le trait de la coupe qu'une rivale annonce au joueur, là où il le voit ; rien si le champ 24 ne montre pas l'annonce.
const TRAIT = new Float64Array(6); let REVELE = null;
const vueDuJoueur = i => REVELE[i] === 1;
function ecrireTraitsAnnonces(monde, org, t) {
  t.fill(-1); if (org === null) return;
  const O = monde.organismes, L = monde.L; REVELE = org.revele;
  for (let r = 0; r < TC_LIGNES && r + 2 < O.length; r++) {
    const o = O[r + 2], T = o.etatJ2 !== undefined ? o.etatJ2.telegraphes : undefined; if (T === undefined) continue;
    for (let a = 0; a < T.length; a++) {
      const l = T[a]; if (l.genre !== GENRES_INTENTION.coupeEtrangere || l.cible !== 1 || l.acte !== 0) continue;
      if (REVELE[caseAnnonce(monde, o, l)] !== 1 || !morceauAPortee(l.x, l.y, l.x1, l.y1, L, vueDuJoueur, TRAIT)) continue;
      const b = TC_LARGEUR * r; t[b + TC_ORG] = r + 2; t[b + TC_EFFET] = l.tEffet; for (let k = 0; k < 4; k++) t[b + TC_X0 + k] = TRAIT[k];
      break;
    }
  }
}

// Champ 58, `presse` (décision 203 d ; trame-format.js, PR_*) : des cellules d'Azur qui touchent son cœur `c`, et de la sienne (décision 210-2) (celles que lit la merci, traiter.js,
// evaluerMercis), celle où tes cellules sont le plus près de passer sa tenue : la force (contactPression : la somme de tes cellules, la sienne ôtée) et la tenue du dernier pas de
// contact, gardées par contact.js.
function ecrirePresse(monde, az, c, pr) {
  const { proprio, voisin, mur, pasX, pasY } = monde, F = monde.travail.contactPression, R = monde.travail.contactTenue;
  let mieux = -1, combien = 0;
  for (let d = 0; d <= 8; d++) {
    const j = d === 8 ? c : c + voisin[d];
    if (proprio[j] !== az.id || (d < 8 && !ouverte(monde, c, d)) || !(R[j] > 0)) continue;
    let n = 0;
    for (let e = 0; e < 8; e++) if (proprio[j + voisin[e]] === 1 && (mur[j + pasX[e]] | mur[j + pasY[e]]) === 0) n++;
    if (n === 0 || (mieux >= 0 && F[j] - R[j] <= F[mieux] - R[mieux])) continue;
    mieux = j; combien = n;
  }
  if (mieux < 0) return;
  pr[PR_X] = mieux % monde.L; pr[PR_Y] = (mieux / monde.L) | 0; pr[PR_CELLULES] = combien; pr[PR_PRESSE] = F[mieux] > R[mieux] ? 1 : 0;
  pr[PR_FORCE] = F[mieux] > 0 ? Math.round(100 * F[mieux]) : 0; pr[PR_TENUE] = Math.round(100 * R[mieux]);
}

// Champ 58, `seconds` (décision 203 d ; trame-format.js, SC_*) : les parts promises à un second cœur, du joueur d'abord, puis des rivales, sous le masque de ce qu'il voit ; et les
// seconds cœurs des rivales, là où il les voit. Lu par la règle même (coeur.js, partsPromises) ; rien n'y est écrit.
function ecrireSeconds(monde, org, t) {
  t.fill(0);
  if (org === null) return;
  const O = monde.organismes, P = PROMESSES, L = monde.L;
  let r = 0;
  for (let id = 1; id < O.length; id++) {
    const o = O[id], mien = id === 1, n = partsPromises(monde, o, mien ? null : org.revele);
    for (let p = 0; p < n && r < SC_LIGNES; p++) {
      const c = mien ? P.place[p] : P.vue[p], b = SC_LARGEUR * r;
      if (c < 0) continue;
      t[b + SC_ORG] = id; t[b + SC_ETAT] = P.etat[p]; t[b + SC_X] = c % L; t[b + SC_Y] = (c / L) | 0; t[b + SC_TIC] = P.depuis[p] + DELAI_SECOND;
      t[b + SC_CELLULES] = mien ? P.cellules[p] : P.vues[p]; t[b + SC_ENTIERE] = mien || P.vues[p] === P.cellules[p] ? 1 : 0;
      // (les corps se comptent aux tics ≡ 9 : une coupe des dix tics d'avant l'a détachée)
      t[b + SC_COUPEE] = o.etat.ticCoupe <= P.depuis[p] && o.etat.ticCoupe > P.depuis[p] - 10 ? 1 : 0;
      r++;
    }
    const cs = o.etat.coeurs;
    for (let h = 0; h < cs.length && !mien && r < SC_LIGNES; h++) {
      const c = cs[h].cellule, b = SC_LARGEUR * r;
      if (cs[h].provisoire !== 1 || c < 0 || org.revele[c] !== 1) continue;
      t[b + SC_ORG] = id; t[b + SC_ETAT] = coeurCompte(cs, h) ? ETATS_SECOND.compte : ETATS_SECOND.ne; t[b + SC_X] = c % L; t[b + SC_Y] = (c / L) | 0;
      r++;
    }
  }
}

// Champ 54 (décision 194 d ; trame-format.js, CJ_*) : le relevé des coups du joueur sur la rivale visée, tenu par la règle (coups.js), recopié.
function ecrireCoups(C, t) {
  t[CJ_COUPES] = C.coupes; t[CJ_TUEES] = coupsEnTrame(C.tuees, C.pareesTuees, C.merci); t[CJ_UTILES] = coupsEnTrame(C.utiles, C.parades, C.pareesUtiles);   // (260 d)
  t[CJ_DERNIER_GENRE] = C.dernierGenre; t[CJ_DERNIER_TIC] = C.dernierTic; t[CJ_DERNIER_S] = C.dernierS;
  t[CJ_FORT_GENRE] = coupsEnTrame(C.fortGenre, C.mordues, 0); t[CJ_FORT_TIC] = C.fortTic; t[CJ_FORT_S] = C.fortS;
}

// Champ 52 (décision 172 c, point 6 ; trame-format.js, CM_*) : le chemin de chaque cœur du joueur qui marche, dans l'ordre du champ 11 ; (décision
// 186 b) celui d'un déplacement ordonné, marqué CM_ORDONNE.
// Champ 60 (décision 230 a, lot T3-1 ; TJ_*) : le trajet entier d'un cœur envoyé, dans son corps puis au-delà ; le champ 52 en garde les pas dans son corps.
const PAS_DU_COEUR = new Uint8Array(TJ_CHEMIN), PAS_DANS_CORPS = (CM_LARGEUR - CM_PREMIER) * PAS_PAR_ENTIER;
function ecrireChemins(monde, org, t, tj) {
  t.fill(0); tj.fill(0);
  const cs = org !== null ? org.etat.coeurs : null, nb = cs === null ? 0 : cs.length < CM_LIGNES ? cs.length : CM_LIGNES;
  for (let h = 0; h < nb; h++) {
    const b = h * CM_LARGEUR, D = cs[h].deplacement, envoye = D.actif !== 0, long = envoye ? ecrireTrajet(monde, org, cs[h].cellule, D.x, D.y, tj, h * TJ_LARGEUR) : cheminDuCoeur(monde, org, cs[h], PAS_DU_COEUR);
    const n = long < PAS_DANS_CORPS ? long : PAS_DANS_CORPS;
    t[b + CM_PAS] = n;
    // (J2-43 b) la même boucle, qu'il marche ou non : le premier cœur affamé ne prend pas la fonction optimisée au dépourvu
    for (let k = 0; k < PAS_DANS_CORPS; k++) { const d = PAS_DU_COEUR[k]; t[b + CM_PREMIER + ((k / PAS_PAR_ENTIER) | 0)] |= (k < n ? d : 0) << (3 * (k % PAS_PAR_ENTIER)); }
    t[b + CM_PREMIER] |= n > 0 && envoye ? CM_ORDONNE : 0;
  }
}
/** Le trajet du cœur de la cellule `c` d'`org` envoyé en (x, y), à la ligne `b` du champ 60 (`t`), aussi celle de l'aperçu (fantome.js) ; rend les pas qu'il a à faire dans son corps. Sans passage : la ligne reste vide. */
export function ecrireTrajet(monde, org, c, x, y, t, b) {
  const R = tracerTrajet(monde, org, c, y * monde.L + x, PAS_DU_COEUR);
  if (R.pas + R.auDela === 0) return 0;
  t[b + TJ_ETAT] = R.pas > 0 ? ETATS_TRAJET.va : ETATS_TRAJET.attend; t[b + TJ_X] = x; t[b + TJ_Y] = y; t[b + TJ_PAS] = R.pas; t[b + TJ_AU_DELA] = R.auDela;
  for (let k = 0; k < R.n; k++) t[b + TJ_PREMIER + ((k / PAS_PAR_ENTIER) | 0)] |= PAS_DU_COEUR[k] << (3 * (k % PAS_PAR_ENTIER));
  return R.pas;
}

// Champ 53 (décision 172 c, point 2 ; PL_*) : où la Lame du joueur porte chez une rivale, écrit par la règle même (coupe.js, porteeLame) ; puis ses pointes qu'une
// plaie arrête (décision 185 ; coupe.js, plaiesVisees) et ses bras qui se rétractent (204 a ; rendre.js, cellulesRendues) et le sol que des plaies ferment (décision 211-5 ; solEnPlaie), que la coupe soit ouverte ou non ; puis ses cellules d'où ne part aucun Appel (décision 205 c ; intention.js).
function ecrirePorteeLame(monde, org, t) {
  if (org === null || monde.etatJ2 === undefined || monde.travail.bDist === undefined || !notionOuverte(monde, 'coupe')) t.fill(0);
  else porteeLame(monde, org, t);
  if (org !== null && monde.cicatrice !== undefined) { plaiesVisees(monde, org, t); solEnPlaie(monde, t); }
  if (org !== null && monde.rendue !== undefined) cellulesRendues(monde, org, t);
  if (org !== null && monde.etatJ2 !== undefined) cellulesSansAppel(monde, org, t);
}

// Champs 23 à 35 (cahier du jalon 2, § 3.5 ; docs/v2/trame.md). Une ligne vide commence par VIDE (−1), le reste à 0.
function ecrireJ2(E, v, monde, org, tic, W) {
  // 22 : 0 dans la trame d'un tic (une republication du fantôme ou d'une carte l'a peut-être écrit dans ce tampon)
  if (v.fantomeSale === true) { v.fantome.fill(0); v.fantomeSale = false; }
  const J = monde.etatJ2, orgs = monde.organismes, nO = orgs.length, revele = org !== null ? org.revele : null;
  // 23. souches : une ligne par numéro d'organisme ; une autre souche sans cellule révélée au joueur : ligne vide (Choix)
  const so = v.souches;
  for (let r = 0; r < SO_LIGNES; r++) {
    const o = r + 1, b = SO_LARGEUR * r, x = o < nO ? orgs[o] : null;
    let vues = 0;
    if (x !== null && revele !== null) {
      if (o === 1) vues = x.n;
      else for (let a = 0; a < x.n; a++) vues += revele[x.liste[a]];
    }
    // (les deux comparaisons sont toujours évaluées, sans court-circuit : une souche qui sort de la vue du joueur, chemin
    // rare, ne désoptimise pas la fonction ; décision 66 du cahier du jalon 2, révélé au point du contact de la décision 71)
    // (lot R8 du J3, partie 2 § 5.4 : une souche fusionnée dans le joueur, sans cellule, garde sa ligne, bit 4 de l'état ;
    // Choix du lot)
    const fondue = x !== null && x.etatJ2 !== undefined && x.etatJ2.fusionnee === true ? 1 : 0;
    const cachee = (vues === 0) & (o !== 1) & (fondue === 0);
    if (x === null || x.etatJ2 === undefined || cachee === 1) { so[b] = VIDE; for (let c = 1; c < SO_LARGEUR; c++) so[b + c] = 0; continue; }
    const H0 = x.etat.coeurs !== undefined && x.etat.coeurs.length > 0 ? x.etat.coeurs[0] : null, per = x.P.periodePouls | 0;
    const g = x.genome;
    let merci = 0;
    if (J !== undefined) for (let m = 0; m < J.mercis.length; m++) merci |= (J.mercis[m].org === o) & (J.mercis[m].fin > tic) ? 1 : 0;
    let tresor = 0;
    if (x.etat.coeurs !== undefined) for (let h = 0; h < x.etat.coeurs.length; h++) tresor += x.etat.coeurs[h].tresor[0];
    so[b] = o; so[b + 1] = x.etatJ2.souche; so[b + 2] = per; so[b + 3] = H0 !== null ? H0.prochain - per : -1;
    // (lot E1 du J3, partie 3 § 2.10 et § 5.4 : les glyphes Métabolisme, bits 8-9, et Reproduction, bits 10-11)
    // (lot E3, décision 106 c : les cases de greffe, 2 × 4 bits, bits 12-15 et 16-19 ; SO_GREFFES)
    const gf = x.greffes;
    so[b + 4] = (g[0] & 3) | (g[1] & 3) << 2 | (g[2] & 3) << 4 | (g[3] & 3) << 6 | (g[4] & 3) << 8 | (g[7] & 3) << 10
      | (gf !== undefined ? (gf[0] & 15) << 12 | (gf[1] & 15) << 16 : 0);
    so[b + 5] = o === 1 ? 0 : x.humeur[0];
    // (lot R7 du J3, partie 2 § 5.4 : bit 5, sous Pacte avec le joueur ; etatJ2.pacte.fin vaut −1 pour le joueur)
    so[b + 6] = (x.n > 0 ? SO_VIVANT : 0) | (x.etatJ2.epargnee ? 2 : 0) | (merci << 3) | (x.etatJ2.pacte.fin > tic ? SO_PACTE : 0) | (x.etatJ2.fusionnee === true ? SO_FUSIONNEE : 0);
    so[b + 7] = vues; so[b + 8] = x.etat.bilan !== undefined ? milliemes(x.etat.bilan.matiere[0]) : 0; so[b + 9] = milliemes(tresor);
  }
  // 24. intentions des autres souches : leurs épingles dont la cible est révélée au joueur (genre 1 ou 2, tEffet −1)
  const ia = v.intentionsAutres;
  let ni = 0;
  for (let o = 2; o < nO && revele !== null; o++) {
    const I = orgs[o].etat.intentions;
    if (I === undefined) continue;
    for (let a = 0; a < I.length && ni < IA_LIGNES; a++) {
      const p = I[a];
      if (revele[p.y * W + p.x] !== 1) continue;
      const b = IA_LARGEUR * ni++;
      // le type 5 d'une épingle de Morsure s'écrit sous son genre, 4 (décision 77 d) ; les Appels gardent leur type (1, 2)
      ia[b] = o; ia[b + 1] = p.type === TYPE_MORSURE ? GENRES_INTENTION.morsure : p.type; ia[b + 2] = p.x; ia[b + 3] = p.y; ia[b + 4] = 0; ia[b + 5] = -1;
    }
  }
  // puis leurs télégraphes (org.etatJ2.telegraphes, genre ≠ 0) dont le lieu est révélé au joueur : genre, x, y, cible,
  // tEffet (décision 45 du cahier du jalon 2)
  for (let o = 2; o < nO && revele !== null; o++) {
    const T2 = orgs[o].etatJ2 !== undefined ? orgs[o].etatJ2.telegraphes : undefined;
    if (T2 === undefined) continue;
    for (let a = 0; a < T2.length && ni < IA_LIGNES; a++) {
      const t = T2[a];
      // (les bouts d'une coupe du gué du Lichen ne sont pas entiers, lot R3 : la case du bout, arrondie vers le bas)
      if (t.genre === 0 || t.x < 0 || t.y < 0 || t.x >= W) continue;
      // (décision 215 d) la coupe que porte une de ses cellules se montre sur elle, et sa cible y est négative : elle se tranche
      const c = caseAnnonce(monde, orgs[o], t); if (revele[c] !== 1) continue;
      const b = IA_LARGEUR * ni++;
      ia[b] = o; ia[b + 1] = t.genre; ia[b + 2] = c % W; ia[b + 3] = (c - c % W) / W; ia[b + 5] = t.tEffet;
      // (décision 194 f) un sort dit s'il épargne : sa cible y est négative ; la page qui reprend une partie n'a pas entendu l'annonce, et une menace ne se dit que si elle dévore
      ia[b + 4] = (t.genre === GENRES_INTENTION.sort && t.acte === ACTES_SORT.epargner) || seTranche(monde, orgs[o], t) ? -t.cible : t.cible;
    }
  }
  // puis (lot R6, partie 2 § 5.4) le Troc proposé ouvert de chaque rivale : genre 11, la cellule de contact du joueur à la
  // proposition (x, y), cible 1, tEffet = fin (le premier tic où accepter est refusé)
  for (let o = 2; o < nO && revele !== null; o++) {
    const Pr = orgs[o].etatJ2 !== undefined ? orgs[o].etatJ2.trocPropose : undefined;
    if (Pr === undefined || Pr.fin < 0 || monde.tic >= Pr.fin || Pr.cellule < 0 || ni >= IA_LIGNES) continue;
    const b = IA_LARGEUR * ni++, cx = Pr.cellule % W;
    ia[b] = o; ia[b + 1] = GENRES_INTENTION.trocPropose; ia[b + 2] = cx; ia[b + 3] = (Pr.cellule - cx) / W; ia[b + 4] = 1; ia[b + 5] = Pr.fin;
  }
  // puis (lot R9, partie 2 § 2.8 et § 5.4) le raid de chaque rivale, de t_A à t_A + 360 compris (la trame du tic
  // monde.tic − 1) : genre 10, la cellule de l'épingle du raid (x, y), cible 1, tEffet = t_A + 180
  for (let o = 2; o < nO && revele !== null; o++) {
    const R = orgs[o].etatJ2 !== undefined ? orgs[o].etatJ2.raid : undefined;
    if (R === undefined || R.phase < 1 || R.phase > 5 || monde.tic - 1 > R.tA + 360 || ni >= IA_LIGNES) continue;
    const b = IA_LARGEUR * ni++;
    ia[b] = o; ia[b + 1] = GENRES_INTENTION.raid; ia[b + 2] = R.cibleX; ia[b + 3] = R.cibleY; ia[b + 4] = 1; ia[b + 5] = R.tA + 180;
  }
  for (let r = ni; r < IA_LIGNES; r++) { const b = IA_LARGEUR * r; ia[b] = VIDE; for (let c = 1; c < IA_LARGEUR; c++) ia[b + c] = 0; }
  // 25. feuille des rivales (organismes 2 à 4) : leur feuille (org.etatJ2.feuille), 0 sans rivale
  const fe = v.feuilles;
  for (let r = 0; r < FE_LIGNES; r++) {
    const x = r + 2 < nO ? orgs[r + 2] : null, F = x !== null && x.etatJ2 !== undefined ? x.etatJ2.feuille : null, b = FE_LARGEUR * r;
    for (let c = 0; c < 5; c++) fe[b + c] = F !== null ? F.g[c] : 0;
    fe[b + 5] = F !== null ? F.genre : 0; fe[b + 6] = F !== null ? F.x : 0; fe[b + 7] = F !== null ? F.y : 0;
    fe[b + 8] = F !== null ? F.U : 0; fe[b + 9] = F !== null ? F.prix : 0;
  }
  if (J === undefined) return;
  // 26. observateur et ses annonces
  const ob = v.observateur, Ob = J.observateur, an = v.annonces;
  ob[0] = Ob.points; ob[1] = Ob.niveau; ob[2] = Ob.plafond; ob[3] = Ob.finRonde; ob[4] = 0; ob[5] = 0; ob[6] = 0; ob[7] = Ob.vigilanceDepart;
  for (let r = 0; r < AN_LIGNES; r++) {
    const A = Ob.annonces[r], b = AN_LARGEUR * r;
    an[b] = A.genre; an[b + 1] = A.tAnnonce; an[b + 2] = A.tEffet; an[b + 3] = A.fin; an[b + 4] = A.cible; an[b + 5] = A.cx;
    an[b + 6] = A.cy; an[b + 7] = A.n; an[b + 8] = A.c0; an[b + 9] = A.c1; an[b + 10] = A.c2; an[b + 11] = A.etat;
  }
  // 27. poussées, une ligne par organisme
  const po = v.poussees;
  for (let r = 0; r < PO_LIGNES; r++) {
    const Q = J.poussees[r], b = PO_LARGEUR * r;
    // (décision 182 a) d'une Poussée qui fait son chemin, ce qui reste à payer si toutes ses cellules naissent
    po[b] = Q.org; po[b + 1] = Q.coeur; po[b + 2] = Q.epingle; po[b + 3] = Q.but < 0 ? Q.reste : (Q.n - Q.faites) * prixCellule(orgs[Q.org]); po[b + 4] = Q.fin;
  }
  // 28. merci (ligne vide : org 0, ou ligne de comptage, fin −1 : traiter.js) puis les cicatrices actives (rayon > 0, fin > tic), dans l'ordre de l'état
  const mc = v.mercisCicatrices;
  for (let r = 0; r < ME_LIGNES; r++) {
    const M = J.mercis[r], b = MC_LARGEUR * r;
    if (M.org === 0 || M.fin < 0) { mc[b] = VIDE; mc[b + 1] = 0; mc[b + 2] = 0; mc[b + 3] = 0; continue; }
    mc[b] = M.org; mc[b + 1] = M.coeur; mc[b + 2] = M.fin; mc[b + 3] = M.attaquant;
  }
  let nc = 0;
  const pt = v.plaiesTouchees, hate = org !== null && J.lieu.hater !== undefined;   // (63, décision 266) dans l'ordre même de ces lignes
  for (let a = 0; a < J.cicatrices.length && nc < CI_LIGNES; a++) {
    const C = J.cicatrices[a];
    if (!(C.rayon > 0 && C.fin > tic)) continue;
    pt[nc] = hate ? caseTouchee(monde, org, C) : -1;
    const b = MC_LARGEUR * (CI_PREMIERE + nc++);
    mc[b] = C.x; mc[b + 1] = C.y; mc[b + 2] = C.rayon; mc[b + 3] = C.fin;
  }
  for (let r = nc; r < CI_LIGNES; r++) { const b = MC_LARGEUR * (CI_PREMIERE + r); pt[r] = -1; mc[b] = VIDE; mc[b + 1] = 0; mc[b + 2] = 0; mc[b + 3] = 0; }
  // 29. tableau de bord et aperçus du joueur : les aperçus de la dernière fin de pouls (monde.travail.apercus, apercus.js),
  // puis ses réglages
  const tb = v.tableauBord, ap = monde.travail !== undefined ? monde.travail.apercus : undefined;
  for (let c = 0; c < TB_LARGEUR; c++) tb[c] = ap !== undefined ? ap[c] : 0;
  if (org !== null) {
    const Es = org.etat, vr = Es.verrous;
    tb[TB_CRAN] = Es.cran; tb[TB_CURIOSITE] = Es.curiosite; tb[TB_PHI_COEUR] = org.P.phiCoeur[0];
    // les colonnes 0 à 5 : le tableau de bord de la dernière passe des structures (décision 61 ; celui de tableauDeBord,
    // structures/api.js, lu dans l'état sans objet) : Coût, Longueur, Détour, Fragilité, Dépendance au cœur, α (le
    // maillage de la composante principale) ; −1 pour une mesure indéfinie ou avant la première passe
    const S = org.structEtat, init = S !== undefined && S !== null && S[E_INIT] !== 0;
    tb[TB_COUT] = init ? S[E_TB + MESURE.cout] : -1; tb[TB_LONGUEUR] = init ? S[E_TB + MESURE.longueur] : -1;
    tb[TB_DETOUR] = init ? S[E_TB + MESURE.detour] : -1; tb[TB_FRAGILITE] = init ? S[E_TB + MESURE.fragilite] : -1;
    tb[TB_DEPENDANCE] = init ? S[E_TB + MESURE.dependanceCoeur] : -1; tb[TB_ALPHA] = init ? S[E_TB + MESURE.maillage] : -1;
    // (la plus lointaine fin de verrou à venir des réglages cran, curiosite et garde ; −1 sans verrou)
    const f0 = vr !== undefined ? vr.cran : -1, f1 = vr !== undefined ? vr.curiosite : -1, f2 = vr !== undefined && vr.garde !== undefined ? vr.garde : -1;
    let fin = f0 > tic ? f0 : -1; fin = f1 > tic && f1 > fin ? f1 : fin; fin = f2 > tic && f2 > fin ? f2 : fin;
    tb[TB_VERROU] = fin;
  }
  // 30. pioche, et l'expression en attente du joueur
  const pi = v.pioche, Pi = J.pioche, ac = v.apercusCartes, X = org !== null ? org.etatJ2.expressionEnAttente : null;
  let ncartes = 0;
  pi[0] = Pi.etat;
  for (let r = 0; r < Pi.cartes.length; r++) {
    const C = Pi.cartes[r], b = PI_CARTES + PI_CARTE_LARGEUR * r;
    // (partie 3 § 5.4 ; lot I3) une carte est présente si locus ≥ 0 ou greffe > 0
    ncartes += C.locus >= 0 || C.greffe > 0 ? 1 : 0; pi[b] = C.locus; pi[b + 1] = C.allele; pi[b + 2] = C.greffe;
  }
  pi[1] = ncartes; pi[PI_FOCUS] = Pi.focus;
  // (décision 97 e du J3) une greffe en attente : CASE_GREFFE + case, son numéro
  const g = X !== null && X.greffe > 0;
  pi[PI_LOCUS_ATTENTE] = X === null ? -1 : g ? CASE_GREFFE + X.case : X.locus; pi[PI_ALLELE_ATTENTE] = X === null ? -1 : g ? X.greffe : X.allele;
  for (let c = 0; c < AC_PROGRESSION; c++) ac[c] = Pi.apercus[c];
  // (la progression du fantôme de carte est tenue hors de l'état de la partie, décision 47 : progressionCarte)
  ac[AC_PROGRESSION] = progressionCarte(monde); ac[AC_PERTE] = Pi.perte;
  for (let c = AC_PERTE + 1; c < AC_LARGEUR; c++) ac[c] = 0;
  // 31. pause et fantôme : republiée ; le fantôme (statut, progression, prévisions) n'existe pas encore (lot L)
  const pa = v.pause, af = v.additionFantome;
  pa[PA_REPUBLIEE] = E.republiee; pa[1] = 0; pa[2] = 0; pa[3] = 0;
  for (let c = 0; c < AF_LARGEUR; c++) af[c] = 0;
  // 32. structures des autres souches dont la puce est révélée au joueur
  ecrireStructuresAutres(E, v, monde, revele, W);
  // 33. marques du joueur (lieu, campagne) ; s_c des catégories de fin (profil du joueur)
  const ma = v.marques, pf = v.profilFin, Mq = org !== null ? org.marques : null;
  for (let c = 0; c < MA_LARGEUR; c++) ma[c] = Mq !== null && Mq !== undefined ? Mq[c] : 0;
  // (s_c : evolution/marques.js, profilFin, depuis le profil du joueur ; lot E)
  if (org !== null && org.profil !== undefined) profilFin(org.profil, pf); else for (let c = 0; c < PF_LARGEUR; c++) pf[c] = 0;
  // 34. les cellules au contact révélées au joueur, par indice croissant (64 au plus), avec leur tenue et leur pression
  const ci = v.contactIndices, cf = v.contactForces, contactN = monde.contactN;
  let nk = 0;
  if (contactN !== undefined && revele !== null) for (let i = 0; i < monde.N && nk < CT_LIGNES; i++) if (contactN[i] !== 0 && revele[i] === 1) ci[nk++] = i;
  for (let r = nk; r < CT_LIGNES; r++) ci[r] = VIDE;
  cf.fill(0);
  // tenue R_j et pression N_j du dernier pas de contact (contact.js ; monde.travail, absents d'un monde sans règles)
  const tR = monde.travail ? monde.travail.contactTenue : undefined, tN = monde.travail ? monde.travail.contactPression : undefined;
  if (tR !== undefined) for (let r = 0; r < nk; r++) { const i = ci[r]; cf[CT_LARGEUR * r + CT_TENUE] = tR[i]; cf[CT_LARGEUR * r + CT_PRESSION] = tN[i]; }
  // 35. épingles du joueur dans l'ordre du champ 9, puis ses jetons dans l'ordre du champ 10 (une ligne sans jeton : 0, −1, 0)
  const ej = v.epinglesJetons, I = org !== null ? org.etat.intentions : undefined, Jt = org !== null ? org.etat.jetons : undefined;
  for (let r = 0; r < EJ_LIGNES; r++) {
    const p = I !== undefined && r < I.length ? I[r] : null, b = EJ_LARGEUR * r;
    ej[b] = p !== null ? p.n : VIDE; ej[b + 1] = p !== null ? p.type : 0; ej[b + 2] = p !== null && p.cible !== undefined ? p.cible : 0;
  }
  for (let r = 0; r < JJ_LIGNES; r++) {
    const T = Jt !== undefined && r < Jt.length ? Jt[r] : null, C = org !== null ? org.etatJ2.jetons[r] : null, b = EJ_LARGEUR * (JJ_PREMIERE + r);
    ej[b] = T !== null ? T.etat : 0; ej[b + 1] = T !== null ? T.fin : -1; ej[b + 2] = C !== null ? C.cause : 0;
  }
}

// Champ 32 : les Ponts, Charnières, Isthmes et Troncs visibles des organismes 2 à 4 dont la puce est révélée au joueur,
// dans cet ordre, puis par organisme et par numéro, 32 au plus, d'après les lignes que leur passe range
// (structures/autres.js : org.structAutres, avec la normale, les gisements servis et les cellules déliées ; lot 0b)
function ecrireStructuresAutres(E, v, monde, revele, W) {
  const sa = v.structuresAutres, orgs = monde.organismes, xs = E.xs, ys = E.ys;
  let n = 0;
  for (let r = 0; r < 4 && revele !== null; r++) for (let o = 2; o < orgs.length; o++) {
    const x = orgs[o], Pi = x.structPistes, A = x.structAutres;
    if (!Pi || !A) continue;
    const np = x.structEtat[E_NPISTES], Ce = x.structCellules;
    for (let l = 0; l < AU_LIGNES && n < SA_LIGNES; l++) {
      const a = l * AU_LARGEUR, k = A[a + AU_PISTE] - 1;
      if (k < 0) break;
      if (A[a + AU_RANG] !== r || k >= np) continue;
      const b = k * NF;
      if (Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
      const t = Pi[b + P_TYPE], deb = Pi[b + P_DEB], nc = Pi[b + P_N];
      let sx = 0, sy = 0;
      for (let c = 0; c < nc; c++) { const i = Ce[deb + c]; sx += xs[i]; sy += ys[i]; }
      let puce = -1, bd = Infinity;
      for (let c = 0; c < nc; c++) {
        const i = Ce[deb + c], ex = nc * xs[i] - sx, ey = nc * ys[i] - sy, d = ex * ex + ey * ey;
        if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; }
      }
      if (puce < 0 || revele[puce] !== 1 || t < 0 || t >= NT) continue;
      const rl = RANG_LONGUEUR[t], longueur = rl >= 0 ? Math.round(Pi[b + P_A + rl]) : nc, s = SA_LARGEUR * n++;
      sa[s] = o; sa[s + 1] = Pi[b + P_NUM]; sa[s + 2] = coderStructure(t, Pi[b + P_CLASSE]); sa[s + 3] = puce % W; sa[s + 4] = (puce / W) | 0;
      sa[s + 5] = coderEtat(Pi[b + P_MANQUES] > 0, longueur); sa[s + 6] = A[a + AU_NX]; sa[s + 7] = A[a + AU_NY];
      sa[s + 8] = A[a + AU_GISEMENTS]; sa[s + 9] = A[a + AU_CELLULES];
    }
  }
  for (let r = n; r < SA_LIGNES; r++) { const s = SA_LARGEUR * r; sa[s] = VIDE; for (let c = 1; c < SA_LARGEUR; c++) sa[s + c] = 0; }
}

// Champs 15 et 4 : les structures visibles du joueur dans l'ordre de la Sélection et le rang par cellule, rangés à la
// passe des structures de l'organisme 1 (structures/selection.js, monde.travail.structures : selLignes, selRang, selN ;
// décision 59 du cahier du jalon 2) et recopiés ici ; E.structuresTronquees compte une trame à plus de 64 structures
// visibles. Sans structures installées : aucune ligne, aucun rang.
function ecrireStructures(E, v, monde) {
  const X = monde.travail ? monde.travail.structures : undefined;
  if (X !== undefined) {
    v.structures.set(X.selLignes); v.structure.set(X.selRang);
    E.structuresTronquees += X.selN > ST_LIGNES ? 1 : 0;
    return;
  }
  const st = v.structures;
  v.structure.fill(0);
  for (let r = 0; r < ST_LIGNES; r++) { const o = 5 * r; st[o] = VIDE; st[o + 1] = 0; st[o + 2] = 0; st[o + 3] = 0; st[o + 4] = 0; }
}
