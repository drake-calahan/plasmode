// PLASMODE v2 — le Scripté de Premier contact (cahier du jalon 2, § 4.4, Choix ; lot L, tâche 5), option `sort :
// 'devorer' | 'epargner'` (Dévorer par défaut). Il lit la trame à chaque fin de pouls (et celle du tic 0 ; scripte.js) et
// répond, dans cet ordre :
// 1. tic 0 : Appel d'étendue au centre de la tache moyenne la plus proche (F1), puis au centre de la tache riche (F2) ;
// 2. intentionAtteinte : le jeton revenu va à F2 s'il n'est pas tenu (Appel de gisement s'il est révélé, d'étendue sur sa
//    tache sinon), sinon reste libre ; décision 86 (c) : chaque jeton libre est servi, même sans atteinte, et F2 n'est pas
//    rappelé moins de DELAI_F2 tics après le précédent Appel de gisement : dans ce délai, le gisement révélé le plus riche
//    hors F2 ;
// 2 ter. (décision 86 c) F2 pris par Azur (une de ses cellules à 2 au plus du centre de F2, F2 non tenu) : rappeler les
//    épingles posées à 2 au plus de ce centre (au plus une fois par DELAI_F2) ; mordre les cellules d'Azur de cette zone
//    au contact de son corps (une même cellule au plus une fois par DELAI_MORSURE_F2) ;
// 2 bis. (décision 79 b) F2 tenu, la brèche pas encore coupée, un jeton libre : Appel d'étendue sur la bouche de la brèche
//    (boucheBreche : hors du rectangle, du côté opposé au cœur d'Azur, rangée du milieu), une fois ; rien si la bouche est
//    hors de l'écran ou un mur ; (décision 72 du J3, a1) l'Appel part aussi sans F2 tenu dès le tic DEBUT_BOUCHE (2 400) ;
//    pas quand F2 est seulement pris par Azur (la branche a2 de la décision 67 a n'est pas adoptée) ;
// 3. télégraphe d'une Morsure d'Azur sur une de ses cellules : rien (il garde ses jetons pour la coupe) ;
// 4. (décision 75 a, d'abord) une cellule d'Azur visible dans la brèche de l'objectif (option `breche`, celle de
//    contact.json par défaut), un bout de la coupe à 2 cellules au plus de son corps ou dans son territoire : couper la
//    brèche en travers (son côté court, par son centre, prolongé d'une cellule), quelle que soit la classe du lien, tant
//    qu'Azur y a une cellule ; la brèche vidée après une coupe vaut « pont tombé » pour l'étape 5. Puis
//    un Pont d'Azur visible (champ 32) dont la puce est à 2 cellules au plus de son corps (distance d'écran) ou dans son
//    territoire (champ 20) : couper en travers à sa puce, de puce − 2·n à puce + 2·n (n la normale du champ 32, arrondi
//    aux cellules), cible Azur ; le coup suivant dès qu'un jeton est libre, tant que le pont tient (sa ligne au champ 32) ;
// 4 bis. (décision 91 a, J2-38 ; décision 72 du J3) Azur dans la brèche, l'Appel de la bouche fait (2 bis), aucun bout de
//    la coupe à portée mais l'un à PROCHE_BOUT au plus (distance d'écran bloquée ; 8 cellules depuis la décision 72) pendant
//    DELAI_BOUT tics cumulés (la proximité se compte en cumul, remis à 0 à chaque Appel sur un bout et à la coupe) : Appel
//    d'étendue sur la cellule libre voisine de ce bout (8 voisines), hors du rectangle, de plus petite distance d'écran ;
//    répétable ; sans jeton libre, l'épingle de la bouche posée depuis plus de DELAI_F2 tics est relevée (remplacer) sur
//    cette cellule ;
// 5. pont d'Azur coupé par lui tombé (sa ligne disparue) et cicatrice finie (aucune ligne du champ 28 dont la fin est à
//    venir) : Appel d'étendue sur la cellule libre voisine du cœur d'Azur la plus proche de son corps (Choix : l'anneau
//    de cellules à r = 1, 2… du cœur, le premier qui porte une cellule libre, et sur cet anneau la cellule de plus petite
//    distance d'écran, puis de plus petit indice) ;
// 6. une cellule d'Azur voisine de son cœur (à une cellule au plus, 8 voisines) au contact de son corps (une de ses 8
//    voisines est au joueur) : mordre cette cellule (une fois par cellule) ;
// 5 bis. (sprint S1, lot S1-1a : l'usure des épingles) l'Appel de la bouche (2 bis) et celui du cœur d'Azur (5) ne se
//    posaient qu'une fois. L'épingle vue, puis partie sans que sa cellule soit au joueur, s'est usée : l'étape se rejoue
//    (la bouche tant que la brèche n'est pas coupée). Sans usure (service « max »), une épingle ne part qu'atteinte : rien ;
// 7. coeurAMerci, attaquant 1 (champ 28) : traiter avec l'acte de son option.
// 8. (décision 154 m) là où le corps ne pousse seul que sur les flocons (champ 49, colonne 7, au-dessus de 1), aucun Appel
//    posé ni décidé depuis DELAI_REPOS tics, un jeton libre : un Appel, au gisement révélé non tenu le plus riche, sinon à
//    l'étape 5 (au bord du cœur d'Azur) ; jugé après 2 bis, avant toute coupe. Avant, le corps explorait seul entre deux étapes ; il attend maintenant un ordre.
// 0 (décision 162 du J3). là où l'écran dit ce que mange son cœur (champ 51), l'étape 0 est tout son plan, avec 7 : les étapes 2 à 8 parlent
//    de la brèche et du cœur de départ, qu'Azur quitte (à la graine 5 il coupait encore la brèche, 300 cellules contre 100, sans aller à son
//    cœur). Au tic 0, l'odeur riche et les deux odeurs les plus proches de son cœur. Puis, dans cet ordre, tant qu'il a des jetons : trancher
//    le bras qui le nourrit (coupe-affame.js) dès qu'un trait est à portée ; s'approcher de ce bras (décision 171 ; avant, après les flocons :
//    chaque jeton rendu y repartait ; décision 224 a : jamais là où une épingle va déjà, ni là où l'une vient de s'user) ; prendre les flocons qu'elle visera, du plus proche d'elle au plus loin ; et si aucun trait ne peut
//    l'affamer (posée sur son flocon, ou perdue de vue), aller au bord de
//    son cœur et mordre ses voisines. Avant, il attendait à la brèche : il gagnait parce qu'elle mourait de faim toute seule.
//    (décision 253 a, lot T2b-2) Le flocon sous son cœur porte 65 S par cellule : elle y tient jusqu'à 0:00. Dès qu'il ne lui reste qu'un flocon, ou quand aucun trait ne
//    s'est offert depuis SANS_TRAIT tics, il force avant tout le reste : l'Appel au bord de son cœur, une Poussée dessus, une Morsure à ce qui barre la route (forcer).
// 0 bis (décision 158 e du J3, tâche S1-2a2). au même endroit, son propre cœur : affamé depuis FAIM_COEUR pouls (la faim où il marcherait seul),
//    il l'envoie (deplacerCoeur, aucun jeton) le long de son corps vers le flocon tenu le plus proche par le corps, jusqu'au bout : affamé, ses pas sont
//    gratuits (décision 164 g). (Décision 191 a, lot T2b-1a) Avant, d'autant de pas que son trésor en paie (2 S le pas), un choix gardé tant que le cœur
//    marchait aussi seul : trésor vide, il ne l'envoyait pas, et ce cœur mourait de faim en place. Un cœur qui marche déjà, seul ou envoyé, n'est pas envoyé ;
//    à LOIN_DU_FLOCON pas ou moins de son but, il n'est pas renvoyé.
// Le cœur d'Azur : la trame ne le marque pas avant le champ 51 ; le Scripté le lit dans ses options (`coeurAzur`, le départ de la rivale
// dans les données du lieu, (92, 57) par défaut : la goutte bleue que l'écran montre au départ).
import {
  PROPRIO_MUR, SA_ORG, SA_NUMERO, SA_TYPE, SA_X, SA_Y, SA_NX, SA_NY, SA_LARGEUR, SA_LIGNES, ME_ORG, ME_ATTAQUANT, CI_PREMIERE, CI_FIN,
  CI_LIGNES, MC_LARGEUR, TA_NUMERO, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, VIDE, JOUEUR, PROPRIO_LIBRE, TYPES_STRUCTURE, typeDeCode, BP_SEUL, VI_COEUR,
  CO_X, CO_Y, CO_FAIM, CO_CIBLE_X, TA_CX, TA_CY, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe,
} from '../lecteur-trame.js';
import { LOIN, coeurAzur } from '../vue-ecran.js';
import { LOIN_DU_FLOCON } from '../propositions.js';
import { coupeQuiAffame, coupeQuiPrive } from './coupe-affame.js';
import { traitQuiAffame } from '../coupe-proposee.js';
import { floconsDuCoeur } from '../vivres-azur.js';
import {
  decide, jetonsLibres, tacheProche, creerSuivi, suivreAtteintes, finDecision, centreTache, centreGisement, ligneGisement, tenu,
  distanceBloquee, MOYENNE, RICHE, gisementLePlusRiche, lever,
} from './scripte.js';

/** Azur : son numéro d'organisme ; F2 : son numéro dans le lieu ; la portée d'un Pont coupable (cinquièmes : 2 cellules). */
export const AZUR = 2, F2 = 2, PORTEE_PONT = 10;
/** Décision 86 (c) : le délai (tics) avant de rappeler F2 ou de relever ses épingles ; avant de remordre une même cellule sur F2. */
export const DELAI_F2 = 600, DELAI_MORSURE_F2 = 300;
/**
 * Décision 91 (a), étape 4 bis : un bout « proche » (cinquièmes : 8 cellules depuis la décision 72 du J3 ; 5 cellules, 25,
 * avant) ; les tics de proximité cumulés avant l'Appel sur ce bout.
 */
export const PROCHE_BOUT = 40, DELAI_BOUT = 600;
/** Décision 72 du J3 (a1) : le tic dès lequel l'Appel de la bouche (2 bis) part sans F2 tenu. */
export const DEBUT_BOUCHE = 2400;
/** Décision 154 (m), étape 8 : les tics sans Appel avant d'en poser un, là où le corps ne pousse plus seul (3 pouls : la mesure du lot S1-1f, graines 1 à 15 et campagnes 1 à 10) ; avant de rappeler le même gisement. */
export const DELAI_REPOS = 180, DELAI_REPOSE = 1200;
/** Décision 162, étape 0 : les tics avant de redemander un même flocon, ou de s'approcher encore du bras ; le flocon où elle est posée (cellules de son cœur : une odeur se montre à 6 au plus de son flocon). (décision 224 a) DELAI_VAINE : un endroit du bras où un Appel s'est usé n'est plus visé pendant ce temps. */
export const DELAI_VIVRES = 180, DELAI_BRAS = 240, DELAI_VAINE = 1200, CHEZ_ELLE = 6;
/** Décision 253, étape 0 : sa pression sur le dernier flocon : une Poussée à 20 cellules de son cœur au plus, une Morsure à 32 (à 20, son corps restait devant elle sans mordre : la graine 1 à l'écran), et combien de tics entre deux Poussées. */
export const PRES_DU_COEUR = 20, MORD_DE_LOIN = 32, DELAI_POUSSEE = 360, SANS_TRAIT = 1200;
/** Décision 158 (e), étape 0 bis : les pouls de faim avant de déplacer son cœur (coeur.js, pasGratuit : la faim où ses pas ne coûtent rien). */
export const FAIM_COEUR = 3;
/** Le cœur d'Azur par défaut (contact.json, rivales[0].depart) ; l'anneau le plus large cherché à l'étape 5. */
export const COEUR_AZUR = Object.freeze({ x: 92, y: 57 }), ANNEAU_MAX = 16;
/** La brèche de l'objectif (contact.json, objectif.breche ; 2 cellules depuis la décision 79 a) ; décision 75 (a). */
export const BRECHE = Object.freeze({ x0: 78, y0: 56, x1: 82, y1: 57 });

/**
 * La mémoire neuve du Scripté de Premier contact ; options : `sort` ('devorer' par défaut), `coeurAzur`, `sansCoupe`
 * (sprint S1, décision 151 e : le Scripté privé de la coupe, qui n'en joue aucune et garde le reste ; false par défaut).
 */
export function creerMemoireContact({ sort = 'devorer', coeurAzur = COEUR_AZUR, breche = BRECHE, sansCoupe = false } = {}) {
  if (sort !== 'devorer' && sort !== 'epargner') throw new RangeError(`politiqueContact : sort « ${sort} » (devorer ou epargner)`);
  return { sort, sansCoupe, coeurAzur: { x: coeurAzur.x, y: coeurAzur.y }, breche: { x0: breche.x0, y0: breche.y0, x1: breche.x1, y1: breche.y1 }, demandes: {}, coeurVers: -1, coeurDe: -1, coupeBreche: false, approche: false, bouche: -1, procheCumul: 0, procheVu: -1, debut: false, suivi: creerSuivi(), coupes: [], tombe: false, entree: false, mordues: [], traite: false, attendues: { bouche: null, entree: null }, f2t: -1, f2r: -1, mordF2: {}, repos: -1, reposes: {}, approches: [], plusieurs: false, poussee: -Infinity, trait: 1200 };
}

// une cellule du joueur parmi les 8 voisines de (x, y) ?
function auContact(P, W, H, x, y) {
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
    const a = x + u, c = y + v;
    if ((u !== 0 || v !== 0) && a >= 0 && c >= 0 && a < W && c < H && P[c * W + a] === JOUEUR) return true;
  }
  return false;
}
// une cellule d'Azur (visible : le propriétaire de la trame ne montre que le révélé) dans le rectangle B ?
function azurDansBreche(P, W, B) {
  for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) if (P[y * W + x] === AZUR) return true;
  return false;
}
/**
 * La bouche de la brèche B (décision 79 b) : la cellule hors du rectangle, du côté opposé au cœur d'Azur, sur la rangée
 * (ou la colonne) du milieu du rectangle ; le cœur dans la bande des x du rectangle : au nord ou au sud.
 */
export function boucheBreche(B, coeur) {
  const cx = (B.x0 + B.x1) >> 1, cy = (B.y0 + B.y1) >> 1;
  if (coeur.x > B.x1) return { x: B.x0 - 1, y: cy };
  if (coeur.x < B.x0) return { x: B.x1 + 1, y: cy };
  return coeur.y > B.y1 ? { x: cx, y: B.y0 - 1 } : { x: cx, y: B.y1 + 1 };
}
/**
 * L'Appel attendu `nom` de A ({ i : sa cellule, vue : son épingle a été vue }, ou null) s'est-il usé ? Son épingle vue, puis
 * partie, sans que la cellule soit au joueur (5 bis) ; jugé une fois, à la première décision sans elle.
 */
function appelUse(vue, A, nom) {
  const a = A[nom];
  if (a === null) return false;
  const E = vue.epingles, W = vue.W;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && E[b + EP_Y] * W + E[b + EP_X] === a.i) { a.vue = true; return false; }
  }
  if (!a.vue) return false;
  A[nom] = null;
  return vue.proprio[a.i] !== JOUEUR;
}
/**
 * La cellule libre voisine du cœur d'Azur la plus proche de son corps (étapes 5 et 8) : l'anneau de cellules à r = 1, 2…
 * du cœur, le premier qui porte une cellule libre, et sur lui la plus petite distance d'écran, puis le plus petit indice ;
 * −1 sans aucune à ANNEAU_MAX au plus.
 */
function bordDuCoeur(vue, distances, coeur) {
  const W = vue.W, H = vue.H, P = vue.proprio, cx = coeur.x, cy = coeur.y;
  let meilleure = -1, dM = LOIN;
  for (let a = 1; a <= ANNEAU_MAX && meilleure < 0; a++) {
    for (let y = cy - a; y <= cy + a; y++) for (let x = cx - a; x <= cx + a; x++) {
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== a || !(x >= 0 && y >= 0 && x < W && y < H)) continue;
      const i = y * W + x;
      if (P[i] !== PROPRIO_LIBRE) continue;
      const d = distances[i];
      if (meilleure < 0 || d < dM || (d === dM && i < meilleure)) { meilleure = i; dM = d; }
    }
  }
  return meilleure;
}
const presentPont = (vue, id) => {
  const T = vue.structuresAutres;
  for (let r = 0; r < SA_LIGNES; r++) { const b = r * SA_LARGEUR; if (T[b + SA_ORG] === AZUR && T[b + SA_NUMERO] === id) return true; }
  return false;
};

// la cellule du flocon la plus proche de son milieu qui n'est ni à Azur ni un mur (à l'écran, un trait vers une cellule d'Azur prépare une
// Morsure), ou null si elle le tient en entier
function placeLibre(vue, gx, gy, R) {
  let m = null, dm = Infinity;
  for (let y = gy - R; y <= gy + R; y++) for (let x = gx - R; x <= gx + R; x++) {
    const d = (x - gx) ** 2 + (y - gy) ** 2;
    if (d > R * R || d >= dm || x < 0 || y < 0 || x >= vue.W || y >= vue.H) continue;
    const p = vue.proprio[y * vue.W + x];
    if (p !== AZUR && p !== PROPRIO_MUR) { m = { x, y }; dm = d; }
  }
  return m;
}
/**
 * (Décision 162, étape 0) Les flocons vus et les odeurs qu'Azur visera, du plus proche de son cœur au plus loin : `{ x, y, typeAppel }`, sans
 * celui où il est posé, ni ceux que le joueur tient, ni les vides. Un flocon vu se demande comme un flocon : là où son corps touche le
 * milieu sans le tenir, un Appel d'étendue serait refusé (« ton corps y est déjà »).
 */
function vivresAPrendre(vue, coeur) {
  const L = [], G = vue.gisements, T = vue.taches, loin = (x, y) => Math.hypot(x - coeur.x, y - coeur.y);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] === VIDE || !(G[b + GI_RESTE] > 0) || tenu(vue, r)) continue;
    const c = placeLibre(vue, G[b + GI_X], G[b + GI_Y], rayonDe(G[b + GI_TENU_RAYON]));
    if (c !== null) L.push({ x: c.x, y: c.y, typeAppel: 'gisement', d: loin(G[b + GI_X], G[b + GI_Y]) });
  }
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR;
    if (T[b + TA_NUMERO] !== VIDE) L.push({ x: T[b + TA_CX], y: T[b + TA_CY], typeAppel: 'etendue', d: loin(T[b + TA_CX], T[b + TA_CY]) });
  }
  return L.filter(v => v.d > CHEZ_ELLE).sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
}
// un Appel en `v`, sauf si une épingle ou une commande décidée y est déjà (3 cellules), ou si on vient de le demander
function demander(vue, sortie, memoire, v, delai) {
  const i = v.y * vue.W + v.x, E = vue.epingles, pres = (x, y) => Math.abs(x - v.x) <= 3 && Math.abs(y - v.y) <= 3;
  if (vue.tic - (memoire.demandes[i] ?? -Infinity) < delai) return false;
  for (const c of sortie) if (c.type === 'appeler' && pres(c.x, c.y)) return false;
  for (let p = 0; p < EP_LIGNES; p++) { const b = p * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && pres(E[b + EP_X], E[b + EP_Y])) return false; }
  memoire.demandes[i] = vue.tic; sortie.push({ type: 'appeler', x: v.x, y: v.y, typeAppel: v.typeAppel });
  return true;
}
const etendue = (i, W) => ({ x: i % W, y: (i - (i % W)) / W, typeAppel: 'etendue' });
// mordre les voisines du cœur `coeur` au contact du corps, puis un Appel à son bord ; rend les jetons qui restent
function presser(vue, distances, sortie, memoire, coeur, libres) {
  const W = vue.W, H = vue.H, P = vue.proprio;
  for (let y = coeur.y - 1; y <= coeur.y + 1; y++) for (let x = coeur.x - 1; x <= coeur.x + 1; x++) {
    const i = y * W + x;
    if (libres <= 0 || x < 0 || y < 0 || x >= W || y >= H || (x === coeur.x && y === coeur.y) || P[i] !== AZUR || !auContact(P, W, H, x, y) || vue.tic - (memoire.mordF2[i] ?? -Infinity) < DELAI_MORSURE_F2) continue;
    memoire.mordF2[i] = vue.tic; sortie.push({ type: 'mordre', cible: AZUR, x, y }); libres--;
  }
  const i = libres > 0 ? bordDuCoeur(vue, distances, coeur) : -1;
  if (i >= 0 && demander(vue, sortie, memoire, etendue(i, W), DELAI_BRAS)) libres--;
  return libres;
}
// (décision 253) son dernier flocon est sous son cœur, et ses cellules barrent la route : l'Appel au bord de ce cœur, une Poussée dessus, et une Morsure à celle qui, au contact du corps, en est la plus proche ; rend les jetons qui restent
function forcer(vue, distances, sortie, memoire, coeur, libres) {
  const W = vue.W, H = vue.H, P = vue.proprio, E = vue.epingles, R = PRES_DU_COEUR, M = MORD_DE_LOIN;
  let i = -1, dm = Infinity;
  for (let y = Math.max(0, coeur.y - M); y <= Math.min(H - 1, coeur.y + M); y++) for (let x = Math.max(0, coeur.x - M); x <= Math.min(W - 1, coeur.x + M); x++) {
    const j = y * W + x, d = (x - coeur.x) ** 2 + (y - coeur.y) ** 2;
    if (P[j] === AZUR && d > 0 && d < dm && auContact(P, W, H, x, y) && vue.tic - (memoire.mordF2[j] ?? -Infinity) >= DELAI_MORSURE_F2) { i = j; dm = d; }
  }
  if (i >= 0 && libres > 0) { memoire.mordF2[i] = vue.tic; sortie.push({ type: 'mordre', cible: AZUR, x: i % W, y: (i - (i % W)) / W }); libres--; }
  for (let p = 0; p < EP_LIGNES && libres > 0; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE || Math.max(Math.abs(E[b + EP_X] - coeur.x), Math.abs(E[b + EP_Y] - coeur.y)) > R || vue.tic - memoire.poussee < DELAI_POUSSEE) continue;
    memoire.poussee = vue.tic; sortie.push({ type: 'pousser', epingle: E[b + EP_NUMERO] }); libres--;
  }
  const bord = libres > 0 ? bordDuCoeur(vue, distances, coeur) : -1;
  if (bord >= 0 && demander(vue, sortie, memoire, etendue(bord, W), DELAI_BRAS)) libres--;
  return libres;
}
// (décision 224 a) s'approcher d'un bras prend plusieurs Appels : un endroit qu'une épingle vise déjà, ou d'où l'épingle est partie usée depuis moins de DELAI_VAINE tics, ne se demande pas ;
// il vise le même bras un peu plus loin
function approcheVaine(vue, memoire) {
  const W = vue.W, E = vue.epingles, L = [], visee = i => { for (let p = 0; p < EP_LIGNES; p++) { const b = p * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && E[b + EP_Y] * W + E[b + EP_X] === i) return true; } return false; };
  for (let p = 0; p < EP_LIGNES; p++) { const b = p * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE) L.push(E[b + EP_Y] * W + E[b + EP_X]); }
  memoire.approches = memoire.approches.filter(a => {
    if (a.finie < 0) { if (visee(a.i)) a.vue = true; else if (a.vue) { if (vue.proprio[a.i] === JOUEUR) return false; a.finie = vue.tic; } }
    if (a.finie >= 0 && vue.tic - a.finie >= DELAI_VAINE) return false;
    if (a.finie >= 0) L.push(a.i);
    return true;
  });
  return j => L.some(i => Math.abs(i % W - j % W) <= 3 && Math.abs(Math.trunc(i / W) - Math.trunc(j / W)) <= 3);
}
const propose = vue => { const t = traitQuiAffame(vue); return t === null ? {} : { coupe: t.coupe, lieu: -1 }; };
// l'étape 0, avec `libres` jetons ; le cœur perdu de vue reste au dernier endroit où il l'a vu
function suivreSonCoeur(vue, distances, sortie, memoire, libres) {
  const flocons = floconsDuCoeur(vue); if (flocons > 1) memoire.plusieurs = true;   // (décision 253 d) compté sans jeton aussi
  if (libres <= 0) return;
  const W = vue.W, vu = coeurAzur(vue);
  if (vu >= 0) memoire.coeurAzur = { x: vu % W, y: (vu - (vu % W)) / W };
  const coeur = memoire.coeurAzur;
  const vaine = approcheVaine(vue, memoire);
  let bras = coupeQuiAffame(vue, vu, distances, vaine);
  // (décision 224 a : la Lame s'arrête où s'arrête sa portée) un trait de quatre cases n'atteint plus le bras de loin ; celui que l'écran propose (221 b) est éclairé d'un bout à l'autre, aussi long qu'il le faut
  if (bras.etat === 'nourri' && bras.coupe === null) bras = { ...bras, ...propose(vue) };
  if (bras.etat === 'nourri' && bras.coupe === null && bras.lieu < 0 && libres > 0) bras = { etat: 'nourri', ...coupeQuiPrive(vue, vu, distances, vaine) };
  if (bras.coupe !== null && !memoire.sansCoupe) { sortie.push(bras.coupe); libres--; }
  // (décision 224 a) une approche s'est usée : il va aussi à son cœur, d'abord ; viser le même bras plus loin, encore et encore, laissait passer le temps (J2-38, graine 3)
  if (bras.etat === 'nourri' && bras.coupe === null && memoire.approches.some(a => a.finie >= 0)) libres = presser(vue, distances, sortie, memoire, coeur, libres);
  // (décision 253 a et d) « Il ne lui reste qu'un flocon » : plus rien à lui prendre au loin, la pression d'abord. Avant, il prenait encore les flocons où elle ne mangeait pas, et elle tenait jusqu'à 0:00 sur celui de son cœur, à 65 S par cellule (J2-38, graines 4 et 5)
  if (bras.coupe !== null) memoire.trait = vue.tic;
  if (bras.coupe === null && ((flocons === 1 && memoire.plusieurs) || vue.tic - memoire.trait >= SANS_TRAIT)) libres = forcer(vue, distances, sortie, memoire, coeur, libres);
  if (bras.lieu >= 0 && libres > 0 && !memoire.sansCoupe && demander(vue, sortie, memoire, etendue(bras.lieu, W), DELAI_BRAS)) { libres--; memoire.approches.push({ i: bras.lieu, vue: false, finie: -1 }); }
  for (const v of vivresAPrendre(vue, coeur)) if (libres > 0 && demander(vue, sortie, memoire, v, DELAI_VIVRES)) libres--;
  if (bras.lieu < 0 && bras.coupe === null && bras.etat !== 'affame') presser(vue, distances, sortie, memoire, coeur, libres);
}
// 0 bis. son cœur affamé va, le long du corps, vers le flocon tenu et non vide le plus proche
function deplacerSonCoeur(vue, sortie, memoire) {
  const C = vue.coeurs, W = vue.W, P = vue.proprio, depart = C[CO_Y] * W + C[CO_X];
  // (sa cible n'est pas vide : il y va déjà seul)
  if (C[CO_X] < 0 || !(C[CO_FAIM] >= FAIM_COEUR) || C[CO_CIBLE_X] >= 0 || P[depart] !== JOUEUR) return;
  // les milieux des flocons tenus : la cellule de son corps la plus proche de chacun, dans son disque
  const buts = new Set(), G = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] === VIDE || !(G[b + GI_RESTE] > 0) || !tenu(vue, r)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]);
    let m = -1, dm = Infinity;
    for (let y = Math.max(0, gy - R); y <= Math.min(vue.H - 1, gy + R); y++) for (let x = Math.max(0, gx - R); x <= Math.min(W - 1, gx + R); x++) {
      const d = (x - gx) ** 2 + (y - gy) ** 2;
      if (d <= R * R && d < dm && P[y * W + x] === JOUEUR) { m = y * W + x; dm = d; }
    }
    if (m >= 0) buts.add(m);
  }
  if (buts.size === 0 || buts.has(depart)) return;
  // par le corps, comme le cœur y marche (8 voisines ; aucun pas en biais au coin d'un mur ou d'un autre corps)
  const de = new Map([[depart, -1]]), file = [depart], barre = i => P[i] !== PROPRIO_LIBRE && P[i] !== JOUEUR;
  let but = -1;
  for (let q = 0; q < file.length && but < 0; q++) {
    const i = file[q], x = i % W, y = (i - x) / W;
    for (let v = -1; v <= 1 && but < 0; v++) for (let u = -1; u <= 1; u++) {
      const j = i + v * W + u;
      if (x + u < 0 || x + u >= W || y + v < 0 || y + v >= vue.H || P[j] !== JOUEUR || de.has(j) || (u !== 0 && v !== 0 && (barre(i + u) || barre(i + v * W)))) continue;
      de.set(j, i); file.push(j);
      if (buts.has(j)) { but = j; break; }
    }
  }
  // (envoyé au même endroit et parti : il a fait son pas de ce pouls, l'ordre court encore)
  const parti = but === memoire.coeurVers && depart !== memoire.coeurDe;
  memoire.coeurDe = depart;
  if (but < 0 || parti) return;
  // (décision 191 a, lot T2b-1a) sur le flocon ou à son bord, aucun pas ne le nourrirait mieux : l'écran ne propose plus de l'en rapprocher (propositions.js), il ne l'envoie plus
  let pas = 0;
  for (let i = but; i !== depart; i = de.get(i)) pas++;
  if (pas <= LOIN_DU_FLOCON) return;
  memoire.coeurVers = but;
  sortie.push({ type: 'deplacerCoeur', coeur: 0, x: but % W, y: (but - (but % W)) / W });
}
// 7. son cœur à merci : traiter, une fois
function traiter(vue, sortie, memoire) {
  const M = vue.mercisCicatrices;
  for (let r = 0; r < 4 && !memoire.traite; r++) {
    const b = r * MC_LARGEUR;
    if (M[b + ME_ORG] === AZUR && M[b + ME_ATTAQUANT] === JOUEUR) { memoire.traite = true; sortie.push({ type: 'traiter', cible: AZUR, acte: memoire.sort }); }
  }
}

/**
 * Remplit `sortie` (vidée d'abord) des commandes du Scripté de Premier contact pour la trame lue dans `vue`, avec
 * `distances` la distance d'écran de ses cellules et `memoire` (creerMemoireContact) ; rend leur nombre.
 */
export function politiqueContact(vue, distances, sortie, memoire) {
  sortie.length = 0;
  if (!decide(vue.tic)) return 0;
  const W = vue.W, H = vue.H, P = vue.proprio;
  let libres = jetonsLibres(vue);
  const atteintes = suivreAtteintes(vue, memoire.suivi);
  const nourrie = vue.vivres !== undefined && vue.vivres[VI_COEUR] >= 0;   // (décision 162) l'écran dit ce que mange son cœur
  // 1. tic 0
  if (!memoire.debut) {
    memoire.debut = true;
    if (nourrie) {
      const t = tacheProche(vue, distances, RICHE, sortie, true);
      if (t >= 0 && libres > 0) { demander(vue, sortie, memoire, { ...centreTache(vue, t), typeAppel: 'etendue' }, 0); libres--; }
      for (const v of vivresAPrendre(vue, memoire.coeurAzur)) if (libres > 0 && demander(vue, sortie, memoire, v, 0)) libres--;
      return finDecision(memoire.suivi, sortie);
    }
    for (const classe of [MOYENNE, RICHE]) {
      const t = tacheProche(vue, distances, classe, sortie, true);
      if (t >= 0 && libres > 0) { const c = centreTache(vue, t); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
    }
    return finDecision(memoire.suivi, sortie);
  }
  // 0 (décision 162). son cœur et ses vivres : tout le plan, avec 7
  if (nourrie) { suivreSonCoeur(vue, distances, sortie, memoire, libres); deplacerSonCoeur(vue, sortie, memoire); traiter(vue, sortie, memoire); return finDecision(memoire.suivi, sortie); }
  // 2. intentionAtteinte : F2 s'il n'est pas tenu
  for (let k = 0; k < Math.max(atteintes, libres) && libres > 0; k++) {
    const g = ligneGisement(vue, F2);
    if (g >= 0) {
      if (tenu(vue, g)) break;
      // décision 86 (c) : F2 pas rappelé avant DELAI_F2 ; dans ce délai, le gisement révélé le plus riche hors F2
      if (memoire.f2t >= 0 && vue.tic - memoire.f2t < DELAI_F2) {
        const c0 = centreGisement(vue, g), h = gisementLePlusRiche(vue, sortie, (x, y) => x === c0.x && y === c0.y);
        if (h >= 0) { const c2 = centreGisement(vue, h); sortie.push({ type: 'appeler', x: c2.x, y: c2.y, typeAppel: 'gisement' }); libres--; }
        break;
      }
      memoire.f2t = vue.tic;
      const c = centreGisement(vue, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--;
      break;
    }
    const T = vue.taches;
    let t = -1;
    for (let r = 0; r < TA_LIGNES; r++) if (T[r * TA_LARGEUR + TA_NUMERO] === F2) { t = r; break; }
    if (t < 0) break;
    const c = centreTache(vue, t); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--;
    break;
  }
  // 5 bis (S1). les Appels d'une seule fois qui se sont usés se rejouent
  {
    const A = memoire.attendues;
    if (appelUse(vue, A, 'bouche') && memoire.bouche >= 0 && !memoire.coupeBreche) memoire.approche = false;
    if (appelUse(vue, A, 'entree')) memoire.entree = false;
  }
  // 2 bis (décision 79 b). F2 tenu (ou, décision 72 du J3, dès le tic DEBUT_BOUCHE), la brèche pas coupée : un Appel
  // d'étendue sur sa bouche, une fois
  if (!memoire.approche && !memoire.coupeBreche && libres > 0) {
    const g = ligneGisement(vue, F2);
    if ((g >= 0 && tenu(vue, g)) || vue.tic >= DEBUT_BOUCHE) {
      const b = boucheBreche(memoire.breche, memoire.coeurAzur);
      if (b.x >= 0 && b.y >= 0 && b.x < W && b.y < H && P[b.y * W + b.x] !== PROPRIO_MUR) {
        memoire.approche = true; memoire.bouche = vue.tic; memoire.attendues.bouche = { i: b.y * W + b.x, vue: false };
        sortie.push({ type: 'appeler', x: b.x, y: b.y, typeAppel: 'etendue' }); libres--;
      }
    }
  }
  // 8 (décision 154 m). le corps ne pousse plus seul : sans Appel posé, un jeton est gardé pour lui (ses coupes répétées à
  // la brèche les tiendraient tous) ; sans Appel depuis DELAI_REPOS tics, un Appel, pas là où il vient d'en poser un
  let garde = 0;
  if (vue.budget[BP_SEUL] > 1) {
    let repos = true;
    for (const c of sortie) if (c.type === 'appeler') repos = false;
    for (let p = 0; p < EP_LIGNES && repos; p++) if (vue.epingles[p * EP_LARGEUR + EP_NUMERO] !== VIDE) repos = false;
    if (!repos) memoire.repos = -1;
    else {
      garde = 1;
      if (memoire.repos < 0) memoire.repos = vue.tic;
      if (vue.tic - memoire.repos >= DELAI_REPOS && libres > 0) {
        const recent = (x, y) => vue.tic - (memoire.reposes[y * W + x] ?? -Infinity) < DELAI_REPOSE;
        const g = gisementLePlusRiche(vue, sortie, recent), i = g >= 0 ? -1 : bordDuCoeur(vue, distances, memoire.coeurAzur);
        if (g >= 0) { const c = centreGisement(vue, g); memoire.reposes[c.y * W + c.x] = vue.tic; sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--; }
        else if (i >= 0) { sortie.push({ type: 'appeler', x: i % W, y: (i - (i % W)) / W, typeAppel: 'etendue' }); libres--; }
        memoire.repos = -1; garde = 0;
      }
    }
  }
  // 2 ter (décision 86 c). F2 pris par Azur (une cellule d'Azur à 2 au plus de son centre, F2 non tenu) : rappeler les
  // épingles de la zone (au plus une fois par DELAI_F2) ; mordre les cellules d'Azur de la zone au contact du corps (une
  // même cellule au plus une fois par DELAI_MORSURE_F2)
  {
    const g = ligneGisement(vue, F2);
    if (g >= 0 && !tenu(vue, g)) {
      const c = centreGisement(vue, g);
      let pris = false;
      for (let y = c.y - 2; y <= c.y + 2 && !pris; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (x >= 0 && y >= 0 && x < W && y < H && P[y * W + x] === AZUR) { pris = true; break; }
      if (pris) {
        if (!(memoire.f2r >= 0) || vue.tic - memoire.f2r >= DELAI_F2) {
          memoire.f2r = vue.tic;
          const E = vue.epingles;
          for (let p = 0; p < EP_LIGNES; p++) {
            const b = p * EP_LARGEUR, n = E[b + EP_NUMERO];
            if (n === VIDE || Math.abs(E[b + EP_X] - c.x) > 2 || Math.abs(E[b + EP_Y] - c.y) > 2) continue;
            lever(memoire.suivi, n); sortie.push({ type: 'rappeler', epingle: n });
          }
        }
        for (let y = c.y - 2; y <= c.y + 2 && libres > 0; y++) for (let x = c.x - 2; x <= c.x + 2 && libres > 0; x++) {
          if (!(x >= 0 && y >= 0 && x < W && y < H) || P[y * W + x] !== AZUR) continue;
          const i = y * W + x, t0 = memoire.mordF2[i];
          if (t0 !== undefined && vue.tic - t0 < DELAI_MORSURE_F2) continue;
          if (!auContact(P, W, H, x, y)) continue;
          memoire.mordF2[i] = vue.tic; sortie.push({ type: 'mordre', cible: AZUR, x, y }); libres--;
        }
      }
    }
  }
  // 3. télégraphe d'une Morsure d'Azur : rien.
  // 4 (décision 75 a). une cellule d'Azur visible dans la brèche, un bout à portée : couper la brèche en travers (son côté
  // court, par son centre, prolongé d'une cellule), quelle que soit la classe du lien ; tant qu'Azur y a une cellule
  {
    const B = memoire.breche, azurDans = azurDansBreche(P, W, B);
    let suivi = false;
    if (azurDans) {
      const cx = (B.x0 + B.x1) >> 1, cy = (B.y0 + B.y1) >> 1;
      const s = B.x1 - B.x0 >= B.y1 - B.y0 ? { x0: cx, y0: B.y0 - 1, x1: cx, y1: B.y1 + 1 } : { x0: B.x0 - 1, y0: cy, x1: B.x1 + 1, y1: cy };
      const aPortee = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (distanceBloquee(vue, distances, x, y) <= PORTEE_PONT || vue.territoire[y * W + x] === JOUEUR);
      if (aPortee(s.x0, s.y0) || aPortee(s.x1, s.y1)) {
        if (libres > garde && !memoire.sansCoupe) {
          sortie.push({ type: 'couper', x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, cible: AZUR }); libres--;
          memoire.coupeBreche = true;
          memoire.procheCumul = 0;
        }
      } else if (memoire.approche) {
        // 4 bis (décision 72 du J3 : répétable, proximité en cumul) : un bout à PROCHE_BOUT au plus sans être à portée,
        // DELAI_BOUT tics cumulés : Appel d'étendue à la voisine libre de ce bout, hors du rectangle, la plus proche du corps
        const d0 = distanceBloquee(vue, distances, s.x0, s.y0), d1 = distanceBloquee(vue, distances, s.x1, s.y1);
        if (Math.min(d0, d1) <= PROCHE_BOUT) {
          suivi = true;
          if (memoire.procheVu >= 0) memoire.procheCumul += vue.tic - memoire.procheVu;
          memoire.procheVu = vue.tic;
          if (memoire.procheCumul >= DELAI_BOUT) {
            const bx = d0 <= d1 ? s.x0 : s.x1, by = d0 <= d1 ? s.y0 : s.y1;
            let m = -1, dm = LOIN;
            for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
              const x = bx + u, y = by + v;
              if (!(x >= 0 && y >= 0 && x < W && y < H) || (x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1)) continue;
              const i = y * W + x;
              if (P[i] !== PROPRIO_LIBRE || !(distances[i] < dm)) continue;
              m = i; dm = distances[i];
            }
            if (m >= 0) {
              const ax = m % W, ay = (m - (m % W)) / W;
              if (libres > 0) { memoire.procheCumul = 0; sortie.push({ type: 'appeler', x: ax, y: ay, typeAppel: 'etendue' }); libres--; }
              else if (memoire.bouche >= 0 && vue.tic - memoire.bouche > DELAI_F2) {
                // aucun jeton libre : l'épingle de la bouche, posée depuis plus de DELAI_F2, est relevée pour cet Appel
                const b = boucheBreche(B, memoire.coeurAzur), E = vue.epingles;
                for (let p = 0; p < EP_LIGNES; p++) {
                  const q = p * EP_LARGEUR, n = E[q + EP_NUMERO];
                  if (n === VIDE || E[q + EP_X] !== b.x || E[q + EP_Y] !== b.y) continue;
                  memoire.bouche = -1; memoire.procheCumul = 0;
                  lever(memoire.suivi, n); sortie.push({ type: 'remplacer', epingle: n, x: ax, y: ay });
                  break;
                }
              }
            }
          }
        }
      }
    }
    if (!suivi) memoire.procheVu = -1;
    if (memoire.coupeBreche && !azurDans) memoire.tombe = true;
  }
  // 4. un Pont d'Azur à portée : couper en travers à sa puce
  const S = vue.structuresAutres;
  for (let r = 0; r < SA_LIGNES && libres > garde && !memoire.sansCoupe; r++) {
    const b = r * SA_LARGEUR;
    if (S[b + SA_ORG] !== AZUR || typeDeCode(S[b + SA_TYPE]) !== TYPES_STRUCTURE.pont) continue;
    const x = S[b + SA_X], y = S[b + SA_Y];
    if (!(x >= 0 && y >= 0 && x < W && y < H)) continue;
    const proche = distanceBloquee(vue, distances, x, y) <= PORTEE_PONT || vue.territoire[y * W + x] === JOUEUR;
    if (!proche) continue;
    const nx = S[b + SA_NX] / 1000, ny = S[b + SA_NY] / 1000, id = S[b + SA_NUMERO];
    sortie.push({ type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR });
    libres--;
    if (!memoire.coupes.includes(id)) memoire.coupes.push(id);
  }
  // 5. le pont tombé et la cicatrice finie : un Appel au bord du cœur d'Azur
  if (!memoire.tombe) for (const id of memoire.coupes) if (!presentPont(vue, id)) { memoire.tombe = true; break; }
  if (memoire.tombe && !memoire.entree && libres > 0) {
    const M = vue.mercisCicatrices;
    let cicatrice = false;
    for (let r = 0; r < CI_LIGNES; r++) { const b = (CI_PREMIERE + r) * MC_LARGEUR; if (M[b] !== VIDE && M[b + CI_FIN] > vue.tic) { cicatrice = true; break; } }
    if (!cicatrice) {
      const meilleure = bordDuCoeur(vue, distances, memoire.coeurAzur);
      if (meilleure >= 0) {
        memoire.entree = true; memoire.attendues.entree = { i: meilleure, vue: false };
        sortie.push({ type: 'appeler', x: meilleure % W, y: (meilleure - (meilleure % W)) / W, typeAppel: 'etendue' }); libres--;
      }
    }
  }
  // 6. une voisine du cœur d'Azur au contact de son corps : mordre
  {
    const cx = memoire.coeurAzur.x, cy = memoire.coeurAzur.y;
    for (let y = cy - 1; y <= cy + 1 && libres > 0; y++) for (let x = cx - 1; x <= cx + 1 && libres > 0; x++) {
      if (!(x >= 0 && y >= 0 && x < W && y < H) || P[y * W + x] !== AZUR) continue;
      const i = y * W + x;
      if (memoire.mordues.includes(i)) continue;
      let contact = false;
      for (let v = -1; v <= 1 && !contact; v++) for (let u = -1; u <= 1; u++) {
        const a = x + u, c = y + v;
        if ((u !== 0 || v !== 0) && a >= 0 && c >= 0 && a < W && c < H && P[c * W + a] === JOUEUR) { contact = true; break; }
      }
      if (!contact) continue;
      memoire.mordues.push(i);
      sortie.push({ type: 'mordre', cible: AZUR, x, y }); libres--;
    }
  }
  // 7. coeurAMerci, attaquant 1 : traiter
  traiter(vue, sortie, memoire);
  return finDecision(memoire.suivi, sortie);
}
