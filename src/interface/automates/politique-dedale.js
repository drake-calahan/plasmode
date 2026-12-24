// PLASMODE v2 — le Scripté du Dédale (cahier du jalon 3, partie 4 § 3.5 « Scripté » et « Parade écrite contre le défi »,
// § 2.6 « Scripté de lieu » ; lot L2, tâche 2), options `parade` (true par défaut), `sansDeplacer` (J3-73 a : jamais de
// deplacerCoeur) et `autoCoupe` (J3-73 b : à 3:00, couper le corps à 40 cellules du front, le cœur jamais déplacé). Il lit
// la trame à chaque fin de pouls (et celle du tic 0 ; scripte.js) et répond, dans cet ordre :
// 1. tic 0 : sur les murs vus dans la trame (champ 3, PROPRIO_MUR), le plus court chemin à pied du cœur à la sortie (BFS
//    sur la grille, 8 voisines, diagonale fermée si une cellule de coin est un mur, comme distancesCorps) ; la sortie est
//    toute cellule hors du disque de l'objectif (ZONE, la constante du lieu). Points de passage tous les PAS_POINTS (25)
//    pas du chemin, plus sa dernière cellule ;
// 2. chaque fin de pouls : garder 2 Appels d'étendue sur les deux prochains points de passage non atteints (un point est
//    atteint quand une cellule du corps est à une longueur de sortie au plus la sienne), chacun à 4 cellules au moins du
//    corps (décision 42 du § 0.8 : jamais d'Appel à moins de 4 cellules du corps) et à portée (distance d'écran sous
//    PORTEE_APPEL : un point plus loin attend, au lieu du refus « hors de portée ») ; un point déjà épinglé (épingle, cible
//    en attente ou Appel de cette décision à RAYON_EPINGLE près) est gardé ; sans jeton libre, l'épingle la plus ancienne
//    qui ne sert aucun point voulu ni G3 est relevée (remplacer ; une épingle par commande de la décision : lot L2R, m3 de
//    contre-l2-2.md, la même épingle était relevée pour deux points). Le troisième jeton sert l'Appel de gisement sur G3 dès
//    qu'il est révélé (non vide, non tenu, non épinglé, à portée, et son centre pas encore au corps du cœur : sous le service
//    « max » du lieu, un Appel vers une cellule déjà prise est refusé « déjà là » (décision 154 f) ; D1 de contre-s1-2a1.md) ;
// 3. (parade) toute branche du corps qui s'écarte du chemin de plus de ECART_RENDRE (6) cellules et ne porte pas de
//    gisement tenu : rendre (une structure du champ 15 dont la puce est à plus de 6 cellules du chemin, distance à pied,
//    et à plus de rayon + 2 du centre de tout gisement tenu ; une fois par numéro) ;
// 4. (parade) dès que le corps occupe une cellule à SEUIL_DEPLACER (100) pas du départ ou plus sur le chemin (l0 − L ≥ 100),
//    et au plus tard au tic TIC_DEPLACER (1 800 : la décision de la trame du tic 1 799) : deplacerCoeur { coeur: 0, x, y }
//    vers la cellule du corps la plus avancée sur le chemin (plus petite longueur de sortie) parmi celles reliées au cœur
//    dans le corps (une cible hors du corps du cœur est refusée, « cible invalide ») ; option sansDeplacer : jamais ;
// 5. (parade) chaque fin de pouls où le cœur a atteint sa cible et où le corps a avancé au-delà : nouveau deplacerCoeur
//    vers la cellule la plus avancée. Correction du lot L2, tâche 2 (écart au § 3.5, au directeur) : aussi quand la cible
//    n'est plus une cellule du corps, ou quand le cœur, pas encore arrivé, n'a pas avancé sur le chemin depuis la décision
//    d'avant (sa longueur de sortie n'a pas baissé : le déplacement a fini sans l'atteindre, la migration de faim l'ayant
//    écarté, ou le pas attend le trésor) ; la commande neuve remplace la cible en cours (commandes.js) ;
// 5 bis. (lot L2-5, après contre-épreuve : D1 de contre-l2-5.md, décision 118 b) le raccord : pendant la marche (un
//    deplacerCoeur fait), quand la cellule la plus avancée du corps est en avant de la plus avancée reliée au cœur (le corps
//    du cœur s'est coupé du front : un morceau délié est passé devant), un Appel d'étendue, à l'étape 2 et avant les points
//    de passage, sur la cellule du chemin entre les deux la plus loin du corps (distance d'écran ; à égalité, la première du
//    chemin), à 4 cellules au moins du corps et à portée. Sans lui, les points de passage, tous derrière le morceau délié,
//    n'étaient plus Appelés : le cœur, poussé vers la tête de son morceau sans gisement, ramené d'un pas par la faim,
//    oscillait jusqu'à la fin datée (graine 9 par gestes : 41 cycles de 60 tics, du tic 4 740 au tic 7 199) ;
// 6. ni Poussée ni regler { garde } : le Scripté n'en émet jamais (§ 3.5, Choix ; J3-74 le vérifie), sauf l'option garde
//    ci-dessous, vraie par défaut depuis la décision 115 (a) (forme d'avant : fausse par défaut) ;
// 7. option autoCoupe : à la décision du tic 1 799 (3:00), couper le corps en travers du chemin à COUPE_FRONT (40) pas
//    derrière la cellule la plus avancée (segment perpendiculaire au chemin, DEMI_COUPE cellules de part et d'autre),
//    une fois ; le cœur n'est jamais déplacé ;
// 8. pioche ouverte (champ 30) : la carte 0 (le Choix de La lampe, cahier du J2 § 4.5), à chaque ouverture vue ; la pioche
//    passable de l'acte II (état 3, au milieu du lieu ou à sa fin : J3-43, décision 140 c) se prend de même.
// Marche économe (lot L2R, décision 108 a ; options mesurées par tools/sondes/dedale-l2.mjs --scripte ; au lot L2D,
// décision 112 d, garde et dehors étaient les options des variantes du Scripté de tools/verif-dedale.mjs, le plus simple
// qui tient le seuil 112 (e), lot-l2d.md). Décision 115 (a), lot L2, tâche 4 : garde et dehors sont des morceaux du
// Scripté, vrais par défaut ici, et l'outil ne les porte plus ; remplir, sansGrandir et traine restent faux par défaut
// (forme d'avant : les cinq faux par défaut) :
//   garde       au déclencheur de l'étape 4, regler { garde: GARDE_BASSE } (φC le plus bas de REGLAGES.garde), une fois ;
//   remplir     au déclencheur, rappeler les épingles d'étendue et regler { curiosite: 0 }, le cœur gardé (étape 4 tenue)
//               jusqu'à un trésor de PART_REMPLIR (0,9) du plafond ou DUREE_REMPLIR (600) tics ; puis la Curiosité d'avant ;
//   sansGrandir pendant la marche (un deplacerCoeur fait), le front au pas l0 (la sortie) : plus d'Appel d'étendue, les
//               épingles d'étendue rappelées ;
//   traine      pendant la marche, rendre toute structure dont la puce est derrière le cœur de plus que sa longueur + 2
//               (champ 15, état) et derrière laquelle aucun gisement tenu non vide n'est ; une fois par numéro ;
//   dehors      (lot L2D ; adopté, décision 115 a) au tic 0, un point hors du disque : la cellule libre, de longueur de sortie
//               0, la plus loin à DELA_SORTIE (8) cellules au plus au-delà de la dernière cellule du chemin, dans la
//               direction du centre du disque vers elle ; à l'étape 2, il est Appelé comme un point de passage (4
//               cellules au moins du corps, à portée, deux Appels de chemin au plus). Sans lui, le corps qui atteint la
//               sortie n'a plus où grandir, se replie dans le disque, et le cœur, qui suit la cellule la plus avancée,
//               s'arrête au bord (mesuré au lot L2D : rayon 39,6 à 41).
//   route       (sprint S1, S1-17 ; tâche S1-2a1 ; faux par défaut) à la décision du tic 0, une Route de JALONS_MAX jalons, à parts
//               égales du chemin prolongé jusqu'au point dehors (sans lui, jusqu'à la sortie), à la place des Appels de l'étape 2 ;
//               tant qu'elle court (une épingle Route au champ 9), ni point de passage, ni raccord, ni point dehors : ils
//               reprennent après elle ;
// Option parade false (Choix, au directeur : le § 3.5 nomme l'option sans la décrire) : ni l'étape 3 ni les étapes 4 et 5
// (le corps sans rendre, le cœur jamais déplacé).
// Le cœur de départ est la première ligne du champ 11 (rang 0 de coeurs[]) : le Scripté du Dédale ne fait ni relais ni
// fusion ; sous autoCoupe, le cœur provisoire d'un corps délié vient après lui.
import {
  PROPRIO_MUR, PROPRIO_LIBRE, JOUEUR, CO_X, CO_Y, CO_TRESOR, CO_PLAFOND, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, JE_PREMIER, JE_X, JE_Y, JE_LARGEUR, JE_LIGNES,
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, ST_NUMERO, ST_X, ST_Y, ST_ETAT, ST_LARGEUR, ST_LIGNES, VIDE, PI_ETAT,
  PI_OUVERTE, PI_PASSABLE, TB_CURIOSITE, TB_PHI_COEUR, TYPES_EPINGLE, tenuDe, rayonDe,
} from '../lecteur-trame.js';
import { LOIN } from '../vue-ecran.js';
import { JALONS_MAX, corpsRelie } from '../route.js';
import { decide, jetonsLibres, creerSuivi, suivreAtteintes, finDecision, ligneGisement, lever } from './scripte.js';

/**
 * LU (J3-81 b, partie 4 § 5 ; lot L2, tâche 4) : les champs de la trame que le Scripté lit pour décider, toutes options
 * comprises — `champ` (son numéro, trame-format.js), `nom` (la partie du champ, la clé de la vue du lecteur) et `colonnes`
 * (les colonnes lues, noms des constantes de trame-format.js ; vide pour un champ par cellule). Chacun figure dans la table
 * des grandeurs affichées (src/interface/grandeurs-affichees.js : GRANDEURS_AFFICHEES de l'acte II, GRANDEURS_J2 du § 5.8
 * du cahier du J2), ce que tests/donnees-lus.test.mjs vérifie ; le même essai relève, sur la graine 1, les clés de la vue
 * lues en jeu (J3-90) et les trouve ici.
 */
export const LU = Object.freeze([
  Object.freeze({ champ: 1, nom: 'entete', colonnes: Object.freeze(['EN_TIC', 'EN_W', 'EN_H']) }),
  Object.freeze({ champ: 3, nom: 'proprio', colonnes: Object.freeze([]) }),
  Object.freeze({ champ: 7, nom: 'gisements', colonnes: Object.freeze(['GI_NUMERO', 'GI_X', 'GI_Y', 'GI_RESTE', 'GI_TENU_RAYON']) }),
  Object.freeze({ champ: 9, nom: 'epingles', colonnes: Object.freeze(['EP_NUMERO', 'EP_X', 'EP_Y', 'EP_TYPE', 'EP_T0']) }),
  Object.freeze({ champ: 10, nom: 'jetons', colonnes: Object.freeze(['JE_LIBRES', 'JE_X', 'JE_Y']) }),
  Object.freeze({ champ: 11, nom: 'coeurs', colonnes: Object.freeze(['CO_X', 'CO_Y', 'CO_TRESOR', 'CO_PLAFOND']) }),
  Object.freeze({ champ: 15, nom: 'structures', colonnes: Object.freeze(['ST_NUMERO', 'ST_X', 'ST_Y', 'ST_ETAT']) }),
  Object.freeze({ champ: 29, nom: 'tableauBord', colonnes: Object.freeze(['TB_CURIOSITE', 'TB_PHI_COEUR']) }),
  Object.freeze({ champ: 30, nom: 'pioche', colonnes: Object.freeze(['PI_ETAT']) }),
]);

/** Le disque de l'objectif `sortie` du Dédale (dedale.json, objectif.zone) : la constante du lieu. */
export const ZONE = Object.freeze({ cx: 62, cy: 62, rayon: 42 });
/** Le numéro de G3, le gisement de la sortie (dedale.json). */
export const G3 = 3;
/**
 * (Lot L2-5, décision 118 a) Les types des commandes que ce Scripté émet, sous toutes ses options (chaque `sortie.push`
 * de ce fichier : étapes 2 à 8, garde, dehors, autoCoupe) ; tools/verifier-ecran.mjs en tire les commandes de l'acte II que
 * le lieu porte (une commande ne compte dans un lieu que si sa notion est ouverte et si le Scripté du lieu la porte).
 */
export const COMMANDES_DEDALE = Object.freeze(['appeler', 'remplacer', 'rappeler', 'regler', 'rendre', 'deplacerCoeur', 'couper', 'pioche']);
/** Étape 1 : un point de passage tous les PAS_POINTS pas. Étape 2 : deux Appels de chemin ; 4 cellules au moins du corps
 * (en cinquièmes : 20) ; un point épinglé à RAYON_EPINGLE cellules près ; un Appel (point ou G3) seulement sous PORTEE_APPEL
 * (cinquièmes, 55 cellules : la portée d'une intention, 60 cellules, moins une marge ; au-delà, « hors de portée »). */
export const PAS_POINTS = 25, APPELS_CHEMIN = 2, DISTANCE_MIN_APPEL = 20, RAYON_EPINGLE = 2, PORTEE_APPEL = 275;
/** Étape 3 : l'écart au chemin (cellules, à pied) au-delà duquel une branche est rendue. */
export const ECART_RENDRE = 6;
/** Étape 4 : pas du départ sur le chemin, et tic au plus tard, du premier deplacerCoeur. */
export const SEUIL_DEPLACER = 100, TIC_DEPLACER = 1800;
/** Étape 7 : le tic de la coupe (3:00), sa distance au front (pas du chemin), sa demi-longueur (cellules). */
export const TIC_AUTOCOUPE = 1800, COUPE_FRONT = 40, DEMI_COUPE = 7;

/** Marche économe (décision 108 a) : remplir le trésor jusqu'à PART_REMPLIR du plafond, au plus DUREE_REMPLIR tics ; la Garde
 * qui tire le plus de sucre au cœur (φC le plus bas de REGLAGES.garde, parametres.js). */
export const PART_REMPLIR = 0.9, DUREE_REMPLIR = 600, GARDE_BASSE = 0.45;

const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];

/**
 * La mémoire neuve du Scripté du Dédale ; options `parade`, `garde` et `dehors` (true par défaut ; garde et dehors depuis la
 * décision 115 a, lot L2, tâche 4 — forme d'avant : false par défaut, portées par les variantes de tools/verif-dedale.mjs),
 * `sansDeplacer`, `autoCoupe`, `remplir`, `sansGrandir`, `traine`, `route` (false par défaut), booléens (RangeError sinon) ; `zone` ({ cx, cy, rayon } : le disque de l'objectif, ZONE par défaut ; une autre
 * zone sert aux essais sur des trames fabriquées).
 */
export function creerMemoireDedale({ parade = true, sansDeplacer = false, autoCoupe = false, remplir = false, sansGrandir = false, traine = false, garde = true, dehors = true, route = false, zone = ZONE } = {}) {
  for (const [n, v] of [['parade', parade], ['sansDeplacer', sansDeplacer], ['autoCoupe', autoCoupe], ['remplir', remplir], ['sansGrandir', sansGrandir], ['traine', traine], ['garde', garde], ['dehors', dehors], ['route', route]]) {
    if (typeof v !== 'boolean') throw new RangeError(`politiqueDedale : ${n} ${v} (true ou false)`);
  }
  if (!(zone && Number.isInteger(zone.cx) && Number.isInteger(zone.cy) && zone.rayon > 0)) throw new RangeError(`politiqueDedale : zone ${JSON.stringify(zone)}`);
  return {
    parade, sansDeplacer, autoCoupe, remplir, sansGrandir, traine, garde, dehors, route, pointDehors: -1, zone, debut: false, suivi: creerSuivi(),
    // marche économe : phase (0 avant le déclencheur, 1 remplir, 2 marche), tic du début du remplissage, Curiosité d'avant
    phase: 0, debutRemplir: -1, curiositeAvant: -1, rappelees: 0, rendre3: 0, rendreTraine: 0,
    // étape 1 : longueur de sortie par cellule (−1 : mur ou hors d'atteinte), chemin (cellules du cœur à la sortie), points
    longueur: null, chemin: null, points: null, l0: -1, ecart: null,
    // étapes 3 à 5 et 7
    rendues: [], cible: -1, lCoeur: -1, deplacements: 0, coupe: false,
  };
}

// --------------------------------------------------------------------------------------------- géométrie (étape 1)

// la cellule (x, y) est-elle un mur (ou hors de la maille) pour la marche à pied ?
const murA = (vue, x, y) => x < 0 || y < 0 || x >= vue.W || y >= vue.H || vue.proprio[y * vue.W + x] === PROPRIO_MUR;

/**
 * BFS à pied depuis les cellules `sources` (indices) sur les cellules hors des murs de la vue, 8 voisines, diagonale
 * fermée si une cellule de coin est un mur : rend un Int32Array des pas (−1 hors d'atteinte).
 */
export function marche(vue, sources) {
  const W = vue.W, N = vue.N, d = new Int32Array(N).fill(-1), file = new Int32Array(N);
  let debut = 0, fin = 0;
  for (const s of sources) if (d[s] < 0) { d[s] = 0; file[fin++] = s; }
  while (debut < fin) {
    const i = file[debut++], x = i % W, y = (i - x) / W;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v];
      if (murA(vue, nx, ny)) continue;
      if (v >= 4 && (murA(vue, nx, y) || murA(vue, x, ny))) continue;
      const j = ny * W + nx;
      if (d[j] >= 0) continue;
      d[j] = d[i] + 1; file[fin++] = j;
    }
  }
  return d;
}

/** Les longueurs de sortie de la vue : pas à pied jusqu'à la première cellule hors du disque `zone` (marche). */
export function longueursSortieVue(vue, zone = ZONE) {
  const W = vue.W, sources = [], r2 = zone.rayon * zone.rayon;
  for (let i = 0; i < vue.N; i++) {
    const x = i % W, y = (i - x) / W, dx = x - zone.cx, dy = y - zone.cy;
    if (dx * dx + dy * dy > r2 && vue.proprio[i] !== PROPRIO_MUR) sources.push(i);
  }
  return marche(vue, sources);
}

/** Le chemin à pied de la cellule `depart` à la sortie (indices, `depart` en tête), en descendant `longueur` ; [] hors d'atteinte. */
export function cheminVers(vue, longueur, depart) {
  const W = vue.W, chemin = [];
  if (depart < 0 || longueur[depart] < 0) return chemin;
  let i = depart;
  chemin.push(i);
  while (longueur[i] > 0) {
    const x = i % W, y = (i - x) / W;
    let suivant = -1;
    for (let v = 0; v < 8 && suivant < 0; v++) {
      const nx = x + VX[v], ny = y + VY[v];
      if (murA(vue, nx, ny) || (v >= 4 && (murA(vue, nx, y) || murA(vue, x, ny)))) continue;
      const j = ny * W + nx;
      if (longueur[j] === longueur[i] - 1) suivant = j;
    }
    if (suivant < 0) break;
    i = suivant; chemin.push(i);
  }
  return chemin;
}

/** Les points de passage : une cellule tous les `pas` pas du chemin (la 25e, la 50e…), plus la dernière. */
export function pointsDePassage(chemin, pas = PAS_POINTS) {
  const p = [];
  for (let k = pas; k < chemin.length - 1; k += pas) p.push(chemin[k]);
  if (chemin.length > 1) p.push(chemin[chemin.length - 1]);
  return p;
}

// --------------------------------------------------------------------------------------------- lecture du corps

/** La plus petite longueur de sortie d'une cellule du joueur (LOIN sans cellule sur le chemin). */
function avanceCorps(vue, longueur) {
  let m = LOIN;
  for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === JOUEUR && longueur[i] >= 0 && longueur[i] < m) m = longueur[i];
  return m;
}

// un coin qui ferme une diagonale du corps : un mur ou une cellule d'un autre organisme (composerCorps, coeur.js : la
// diagonale est ouverte si chacun de ses deux coins est libre ou au joueur)
const bloqueCoin = p => p !== PROPRIO_LIBRE && p !== JOUEUR;

/**
 * La cellule du corps reliée au cœur (cellule `depart`, 8 voisines dans le corps, diagonale fermée par un coin de mur ou
 * d'un autre organisme, comme les corps du jeu : composerCorps) de plus petite longueur de sortie (puis de plus petit
 * indice) ; −1 sans corps. (Correction du lot L2, tâche 2 : la première écriture fermait aussi la diagonale entre deux
 * coins libres ; le corps du cœur s'y lisait coupé.)
 */
export function plusAvanceeReliee(vue, longueur, depart) {
  const W = vue.W, N = vue.N, P = vue.proprio;
  if (depart < 0 || P[depart] !== JOUEUR) return -1;
  const vu = new Uint8Array(N), file = new Int32Array(N);
  let debut = 0, fin = 0, meilleure = -1;
  vu[depart] = 1; file[fin++] = depart;
  while (debut < fin) {
    const i = file[debut++], x = i % W, y = (i - x) / W, l = longueur[i];
    if (l >= 0 && (meilleure < 0 || l < longueur[meilleure] || (l === longueur[meilleure] && i < meilleure))) meilleure = i;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v];
      if (nx < 0 || ny < 0 || nx >= W || ny >= vue.H) continue;
      const j = ny * W + nx;
      if (vu[j] || P[j] !== JOUEUR) continue;
      if (v >= 4 && (bloqueCoin(P[y * W + nx]) || bloqueCoin(P[ny * W + x]))) continue;
      vu[j] = 1; file[fin++] = j;
    }
  }
  return meilleure;
}

// une épingle (champ 9), une cible en attente (champ 10) ou un Appel de `sortie` à `r` cellules près de (x, y) ?
function epingleA(vue, x, y, r, sortie) {
  const r2 = r * r, E = vue.epingles, J = vue.jetons;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && (E[b + EP_X] - x) ** 2 + (E[b + EP_Y] - y) ** 2 <= r2) return true;
  }
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR;
    if (J[b + JE_X] >= 0 && (J[b + JE_X] - x) ** 2 + (J[b + JE_Y] - y) ** 2 <= r2) return true;
  }
  for (const c of sortie) if ((c.type === 'appeler' || c.type === 'remplacer') && (c.x - x) ** 2 + (c.y - y) ** 2 <= r2) return true;
  return false;
}

// l'épingle la plus ancienne (t0, puis numéro) qui n'est à RAYON_EPINGLE d'aucun des points `gardes` ({x, y}) et qu'aucune
// commande de `sortie` ne relève déjà (remplacer, rappeler : une épingle par point ; lot L2R, m3 de contre-l2-2.md), ou -1
function epingleLibre(vue, gardes, sortie) {
  const E = vue.epingles, r2 = RAYON_EPINGLE * RAYON_EPINGLE;
  let meilleure = -1, t0 = 0, nM = 0;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR, n = E[b + EP_NUMERO];
    if (n === VIDE || sortie.some(c => (c.type === 'remplacer' || c.type === 'rappeler') && c.epingle === n)) continue;
    if (gardes.some(g => (E[b + EP_X] - g.x) ** 2 + (E[b + EP_Y] - g.y) ** 2 <= r2)) continue;
    if (meilleure < 0 || E[b + EP_T0] < t0 || (E[b + EP_T0] === t0 && n < nM)) { meilleure = p; t0 = E[b + EP_T0]; nM = n; }
  }
  return meilleure;
}

// --------------------------------------------------------------------------------------------- politique

/**
 * Remplit `sortie` (vidée d'abord) des commandes du Scripté du Dédale pour la trame lue dans `vue`, avec `distances` la
 * distance d'écran de ses cellules (distancesCorps) et `memoire` (creerMemoireDedale) ; rend leur nombre (0 hors du tic 0
 * et des fins de pouls, sauf la pioche ouverte).
 */
export function politiqueDedale(vue, distances, sortie, memoire) {
  sortie.length = 0;
  // 8. la pioche ouverte
  const etatPioche = vue.pioche[PI_ETAT];
  if (etatPioche === PI_OUVERTE || etatPioche === PI_PASSABLE) { sortie.push({ type: 'pioche', carte: 0 }); return sortie.length; }
  if (!decide(vue.tic)) return 0;
  const W = vue.W;
  // 1. tic 0 : le chemin et ses points de passage
  if (!memoire.debut) {
    memoire.debut = true;
    const c = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X];
    memoire.longueur = longueursSortieVue(vue, memoire.zone);
    memoire.chemin = cheminVers(vue, memoire.longueur, c);
    memoire.points = pointsDePassage(memoire.chemin);
    memoire.l0 = memoire.longueur[c];
    memoire.ecart = marche(vue, memoire.chemin);
    if (memoire.dehors) memoire.pointDehors = pointDehors(vue, memoire);
  }
  suivreAtteintes(vue, memoire.suivi);
  let libres = jetonsLibres(vue);
  const Lg = memoire.longueur, best = avanceCorps(vue, Lg);
  // (option route) la Route du tic 0, puis aucun Appel d'étendue tant qu'elle court
  const poseRoute = memoire.route && vue.tic === 0 && libres > 0 ? jalonsDuChemin(vue, memoire) : null;
  if (poseRoute !== null) { sortie.push({ type: 'appeler', ordre: 'route', x: poseRoute[0][0], y: poseRoute[0][1], jalons: poseRoute }); libres--; }
  const appelsEtendue = econome(vue, sortie, memoire, best) && poseRoute === null && !routeEnCours(vue);
  // 2. deux Appels d'étendue sur les deux prochains points non atteints, à 4 cellules au moins du corps
  const voulus = [];
  for (const p of memoire.points) {
    if (!appelsEtendue || voulus.length >= APPELS_CHEMIN) break;
    if (!(Lg[p] < best) || distances[p] < DISTANCE_MIN_APPEL || !(distances[p] < PORTEE_APPEL)) continue;
    voulus.push({ x: p % W, y: (p - p % W) / W });
  }
  //    5 bis. le raccord (lot L2-5, D1 de contre-l2-5.md) : pendant la marche (deplacements > 0, jamais sous sansDeplacer
  //    ni autoCoupe), le corps du cœur coupé du front ; la cellule du chemin entre les deux la plus loin du corps, en tête
  const r = memoire.deplacements > 0 && appelsEtendue ? raccord(vue, distances, memoire, best) : -1;
  if (r >= 0) voulus.unshift({ x: r % W, y: (r - r % W) / W });
  //    (option dehors, lot L2D) le point au-delà de la sortie, tant que le corps en est à 4 cellules ou plus
  const pd = memoire.pointDehors;
  if (pd >= 0 && appelsEtendue && voulus.length < APPELS_CHEMIN && distances[pd] >= DISTANCE_MIN_APPEL && distances[pd] < PORTEE_APPEL) voulus.push({ x: pd % W, y: (pd - pd % W) / W });
  const g3 = ligneGisement(vue, G3), G = vue.gisements;
  const gardes = [...voulus];
  if (g3 >= 0) gardes.push({ x: G[g3 * GI_LARGEUR + GI_X], y: G[g3 * GI_LARGEUR + GI_Y] });
  for (const v of voulus) {
    if (epingleA(vue, v.x, v.y, RAYON_EPINGLE, sortie)) continue;
    if (libres > 0) { sortie.push({ type: 'appeler', x: v.x, y: v.y, typeAppel: 'etendue' }); libres--; continue; }
    const p = epingleLibre(vue, gardes, sortie);
    if (p < 0) break;
    const n = vue.epingles[p * EP_LARGEUR + EP_NUMERO];
    lever(memoire.suivi, n);
    sortie.push({ type: 'remplacer', epingle: n, x: v.x, y: v.y });
  }
  //    le troisième jeton : G3 révélé, non vide, non tenu, non épinglé, à portée, son centre pas encore au corps du cœur
  if (g3 >= 0 && libres > 0) {
    const b = g3 * GI_LARGEUR, x = G[b + GI_X], y = G[b + GI_Y];
    if (G[b + GI_RESTE] > 0 && tenuDe(G[b + GI_TENU_RAYON]) !== 1 && !epingleA(vue, x, y, rayonDe(G[b + GI_TENU_RAYON]), sortie)
      && distances[y * W + x] < PORTEE_APPEL && !corpsRelie(vue).includes(y * W + x)) { sortie.push({ type: 'appeler', x, y, typeAppel: 'gisement' }); libres--; }
  }
  if (memoire.parade) paradeDedale(vue, sortie, memoire);
  // 7. autoCoupe : à 3:00, couper à 40 pas derrière le front
  if (memoire.autoCoupe && !memoire.coupe && vue.tic + 1 >= TIC_AUTOCOUPE) {
    memoire.coupe = true;
    const c = coupeDuFront(vue, memoire);
    if (c !== null) sortie.push(c);
  }
  return finDecision(memoire.suivi, sortie);
}

// (option route) les JALONS_MAX jalons d'une Route le long du chemin, à parts égales de sa longueur (5 par pas, 7 en diagonale), le
// dernier au point dehors, ou à la sortie sans lui ; null sans chemin
function jalonsDuChemin(vue, memoire) {
  const W = vue.W, cellules = [...memoire.chemin];
  if (cellules.length < 2) return null;
  const fin = memoire.pointDehors, cumul = [0];
  for (let k = 1; k < cellules.length; k++) { const d = Math.abs(cellules[k] - cellules[k - 1]); cumul.push(cumul[k - 1] + (d === 1 || d === W ? 5 : 7)); }
  // (du bout du chemin au point dehors : au plus DELA_SORTIE cellules, presque droit)
  const e = cellules[cellules.length - 1], dx = fin < 0 ? 0 : Math.abs(fin % W - e % W), dy = fin < 0 ? 0 : Math.abs((fin - fin % W) / W - (e - e % W) / W);
  const total = cumul[cumul.length - 1] + 5 * Math.max(dx, dy) + 2 * Math.min(dx, dy), jalons = [];
  for (let j = 1; j < JALONS_MAX; j++) { const k = cumul.findIndex(c => c >= total * j / JALONS_MAX), i = cellules[k < 0 ? cellules.length - 1 : k]; jalons.push([i % W, (i - i % W) / W]); }
  const dernier = fin >= 0 ? fin : e;
  jalons.push([dernier % W, (dernier - dernier % W) / W]);
  return jalons;
}
// (option route) une épingle Route est-elle posée (champ 9) ?
function routeEnCours(vue) {
  const E = vue.epingles;
  for (let p = 0; p < EP_LIGNES; p++) { const b = p * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && E[b + EP_TYPE] === TYPES_EPINGLE.route) return true; }
  return false;
}

// 5 bis. le raccord : si la cellule la plus avancée reliée au cœur est derrière le front du corps (`best`), la cellule du
// chemin de longueur de sortie strictement entre les deux, à DISTANCE_MIN_APPEL au moins du corps et sous PORTEE_APPEL, la
// plus loin du corps (à égalité, la première du chemin) ; −1 sinon
function raccord(vue, distances, memoire, best) {
  const Lg = memoire.longueur, a = plusAvanceeReliee(vue, Lg, vue.coeurs[CO_Y] * vue.W + vue.coeurs[CO_X]);
  if (a < 0 || !(best < Lg[a])) return -1;
  let m = -1;
  for (const i of memoire.chemin) {
    if (!(Lg[i] > best && Lg[i] < Lg[a]) || distances[i] < DISTANCE_MIN_APPEL || !(distances[i] < PORTEE_APPEL)) continue;
    if (m < 0 || distances[i] > distances[m]) m = i;
  }
  return m;
}

/** (option dehors, lot L2D) le point dehors est à DELA_SORTIE cellules au plus au-delà de la sortie du chemin. */
export const DELA_SORTIE = 8;
// (option dehors) une cellule hors du disque (longueur de sortie 0), libre, à DELA_SORTIE cellules au plus au-delà de la
// dernière cellule du chemin, dans la direction du centre du disque vers elle (la plus loin d'abord) ; −1 sans chemin
function pointDehors(vue, memoire) {
  const ch = memoire.chemin, W = vue.W, z = memoire.zone;
  if (!ch || ch.length < 2) return -1;
  const e = ch[ch.length - 1], ex = e % W, ey = (e - ex) / W, n = Math.hypot(ex - z.cx, ey - z.cy) || 1, ux = (ex - z.cx) / n, uy = (ey - z.cy) / n;
  for (let k = DELA_SORTIE; k >= 1; k--) {
    const x = Math.round(ex + k * ux), y = Math.round(ey + k * uy);
    if (murA(vue, x, y)) continue;
    const i = y * W + x;
    if (memoire.longueur[i] === 0) return i;
  }
  return -1;
}

// le déclencheur de l'étape 4 : une cellule du corps reliée au cœur à SEUIL_DEPLACER pas du départ, ou le tic 1 799
function declencheur(vue, memoire) {
  const W = vue.W, Lg = memoire.longueur, c = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X], a = plusAvanceeReliee(vue, Lg, c);
  return (a >= 0 && memoire.l0 - Lg[a] >= SEUIL_DEPLACER) || vue.tic + 1 >= TIC_DEPLACER;
}

// rappeler toutes les épingles d'étendue (champ 9) ; rend leur nombre
function rappelerEtendue(vue, sortie, memoire) {
  const E = vue.epingles;
  let n = 0;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE || E[b + EP_TYPE] !== TYPES_EPINGLE.etendue) continue;
    lever(memoire.suivi, E[b + EP_NUMERO]);
    sortie.push({ type: 'rappeler', epingle: E[b + EP_NUMERO] }); n++;
  }
  return n;
}

/**
 * La marche économe (décision 108 a), avant l'étape 2 : au déclencheur de l'étape 4, la Garde la plus basse (option garde)
 * et, option remplir, les épingles d'étendue rappelées et la Curiosité à 0 jusqu'à un trésor de PART_REMPLIR du plafond ou
 * DUREE_REMPLIR tics, puis la Curiosité d'avant ; option sansGrandir, pendant la marche, plus d'Appel d'étendue une fois le
 * front au pas l0 (la sortie). Rend vrai si l'étape 2 garde ses Appels d'étendue.
 */
function econome(vue, sortie, memoire, best) {
  if (!memoire.parade || memoire.sansDeplacer || memoire.autoCoupe) return true;
  const tb = vue.tableauBord;
  if (memoire.phase === 0) {
    if (!declencheur(vue, memoire)) return true;
    memoire.phase = memoire.remplir ? 1 : 2;
    if (memoire.garde && tb[TB_PHI_COEUR] > GARDE_BASSE + 1e-9) sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_BASSE });
    if (memoire.remplir) {
      memoire.debutRemplir = vue.tic; memoire.curiositeAvant = tb[TB_CURIOSITE];
      memoire.rappelees += rappelerEtendue(vue, sortie, memoire);
      if (tb[TB_CURIOSITE] !== 0) sortie.push({ type: 'regler', parametre: 'curiosite', valeur: 0 });
      return false;
    }
  }
  if (memoire.phase === 1) {
    const t = vue.coeurs[CO_TRESOR], p = vue.coeurs[CO_PLAFOND];
    if (t < PART_REMPLIR * p && vue.tic - memoire.debutRemplir < DUREE_REMPLIR) return false;
    memoire.phase = 2;
    if (memoire.curiositeAvant > 0) sortie.push({ type: 'regler', parametre: 'curiosite', valeur: memoire.curiositeAvant });
  }
  if (memoire.sansGrandir && memoire.deplacements > 0 && best <= 0) { memoire.rappelees += rappelerEtendue(vue, sortie, memoire); return false; }
  return true;
}

/**
 * La parade écrite contre le défi (§ 3.5) : le corps par le seul chemin, en rendant les culs-de-sac (étape 3) ; puis le
 * cœur, par deplacerCoeur, nourri en marchant (étapes 4 et 5 ; aucune sous sansDeplacer ni autoCoupe). Ajoute ses
 * commandes à `sortie`.
 */
export function paradeDedale(vue, sortie, memoire) {
  const W = vue.W, Lg = memoire.longueur;
  // 3. rendre les branches à plus de 6 cellules du chemin, sans gisement tenu
  const S = vue.structures, G = vue.gisements;
  for (let s = 0; s < ST_LIGNES; s++) {
    const b = s * ST_LARGEUR, id = S[b + ST_NUMERO];
    if (id === VIDE || memoire.rendues.includes(id)) continue;
    const x = S[b + ST_X], y = S[b + ST_Y];
    if (x < 0 || y < 0 || x >= W || y >= vue.H) continue;
    const e = memoire.ecart[y * W + x];
    if (!(e > ECART_RENDRE)) continue;
    let surTenu = false;
    for (let r = 0; r < GI_LIGNES && !surTenu; r++) {
      const g = r * GI_LARGEUR;
      if (G[g + GI_NUMERO] < 0 || tenuDe(G[g + GI_TENU_RAYON]) !== 1) continue;
      const rr = rayonDe(G[g + GI_TENU_RAYON]) + 2;
      if ((G[g + GI_X] - x) ** 2 + (G[g + GI_Y] - y) ** 2 <= rr * rr) surTenu = true;
    }
    if (surTenu) continue;
    memoire.rendues.push(id); memoire.rendre3++;
    sortie.push({ type: 'rendre', structure: id });
  }
  if (memoire.sansDeplacer || memoire.autoCoupe) return;
  // marche économe, rendre la traîne (lot L2R) : pendant la marche, toute structure dont la puce est derrière le cœur de
  // plus que sa longueur + 2 (longueur de sortie plus grande) et derrière laquelle aucun gisement tenu non vide n'est
  if (memoire.traine && memoire.deplacements > 0) {
    const lc = Lg[vue.coeurs[CO_Y] * W + vue.coeurs[CO_X]];
    for (let s = 0; s < ST_LIGNES; s++) {
      const b = s * ST_LARGEUR, id = S[b + ST_NUMERO];
      if (id === VIDE || memoire.rendues.includes(id)) continue;
      const x = S[b + ST_X], y = S[b + ST_Y];
      // derrière le cœur de plus que la longueur de la structure (champ 15, état) : son empreinte ne touche pas le cœur
      // ni ses voisines, et ne coupe pas le cœur du front
      const ls = Lg[y * W + x], longueur = S[b + ST_ETAT] >> 1;
      if (x < 0 || y < 0 || x >= W || y >= vue.H || !(ls - lc > longueur + 2) || porteGisementTenu(G, Lg, W, ls)) continue;
      memoire.rendues.push(id); memoire.rendreTraine++;
      sortie.push({ type: 'rendre', structure: id });
    }
  }
  // 4 et 5. le cœur vers la cellule la plus avancée reliée à lui
  const c = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X];
  const a = plusAvanceeReliee(vue, Lg, c);
  if (a < 0 || a === c || !(Lg[a] < Lg[c])) return;
  if (memoire.deplacements === 0) {
    if (!(memoire.l0 - Lg[a] >= SEUIL_DEPLACER || vue.tic + 1 >= TIC_DEPLACER)) return;
    if (memoire.phase === 1) return;   // marche économe : le trésor se remplit d'abord
  } else {
    const t = memoire.cible, arrive = t === c, perdue = t >= 0 && vue.proprio[t] !== JOUEUR;
    const arrete = !arrive && Lg[c] >= memoire.lCoeur;
    memoire.lCoeur = Lg[c];
    if (!(arrive || perdue || arrete) || !(Lg[a] < Lg[t] || perdue || arrete)) return;
  }
  memoire.lCoeur = Lg[c];
  memoire.cible = a; memoire.deplacements++;
  sortie.push({ type: 'deplacerCoeur', coeur: 0, x: a % W, y: (a - a % W) / W });
}

// un gisement tenu et non vide est-il à la longueur de sortie `l` ou derrière (le chemin est un couloir : la branche aval
// d'une structure de la traîne porte ce qui est derrière sa puce) ?
function porteGisementTenu(G, Lg, W, l) {
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = r * GI_LARGEUR;
    if (G[g + GI_NUMERO] < 0 || tenuDe(G[g + GI_TENU_RAYON]) !== 1 || !(G[g + GI_RESTE] > 0)) continue;
    const lg = Lg[G[g + GI_Y] * W + G[g + GI_X]];
    if (lg >= l - rayonDe(G[g + GI_TENU_RAYON]) - 2) return true;
  }
  return false;
}

// 7. le segment de la coupe : en travers du chemin, à COUPE_FRONT pas derrière la cellule la plus avancée ; null sans corps
function coupeDuFront(vue, memoire) {
  const W = vue.W, Lg = memoire.longueur, ch = memoire.chemin, best = avanceCorps(vue, Lg);
  if (best === LOIN) return null;
  const l = best + COUPE_FRONT;
  let k = ch.findIndex(i => Lg[i] === l);
  if (k < 0) k = 0;
  const a = ch[Math.max(0, k - 2)], b = ch[Math.min(ch.length - 1, k + 2)], p = ch[k];
  const dx = (b % W) - (a % W), dy = ((b - b % W) / W) - ((a - a % W) / W), n = Math.hypot(dx, dy) || 1;
  const px = p % W, py = (p - px) / W, nx = -dy / n, ny = dx / n;
  const borne = (v, m) => Math.max(0, Math.min(m - 1, Math.round(v)));
  return { type: 'couper', x0: borne(px - DEMI_COUPE * nx, W), y0: borne(py - DEMI_COUPE * ny, vue.H), x1: borne(px + DEMI_COUPE * nx, W), y1: borne(py + DEMI_COUPE * ny, vue.H) };
}
