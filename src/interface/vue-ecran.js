// PLASMODE v2 — ce que l'écran calcule sur la trame (cahier du J1, § 2.2 et § 3.7) : la distance d'écran, le gisement ou
// la tache sous une cellule, l'état des jetons et le Lobe gras d'un cœur. Ces fonctions ne lisent que la vue du lecteur
// (lecteur-trame.js), jamais le monde. Elles n'allouent rien après leur premier appel sur une maille (tableaux de
// travail du module, refaits quand N change), sauf jetonsVus sans sortie, qui rend un objet neuf.
//
// Distance d'écran (§ 2.2) : chanfrein 5-7 sur les pas nominaux (5 droit, 7 en diagonale), la trame ne portant pas les
// facteurs de longueur ; les murs (255) et les cellules étrangères (2 à 4) bloquent, le sol libre et les cellules du
// joueur se traversent ; un pas en diagonale est fermé si une de ses deux cellules de coin bloque ; les sources sont les
// cellules vivantes du joueur. La distance est en cinquièmes de cellule (d/5 cellules), LOIN là où rien n'arrive. La
// maille n'a pas besoin d'un bord de murs.
import {
  OR_JALON, OR_NB_JALONS, OR_TENU, OR_SUIT, OR_LARGEUR, VE_D, ARETE_DX, ARETE_DY, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON,
  TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, TYPE_MORSURE, JE_LIBRES, JE_PREMIER, JE_FIN, JE_X, JE_Y, JE_TYPE, JE_LARGEUR,
  JE_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, CO_REPU, CO_TRESOR, REPU_PROVISOIRE, RL_HUMEUR, RL_PACTE, RL_PACTE_ROMPU, RL_FC_ACTIF,
  RL_FC_SEUIL, RL_FC_PART, RL_K1, RL_X, RL_K2, RL_Y, RL_FIN, RL_DONS, RL_RAID_PHASE, RL_RAID_PONT, RL_RAID_TA, RL_CONTACT_AMI, RL_V,
  RL_LARGEUR, RL_LIGNES, VE_LARGEUR, JOUEUR, PROPRIO_MUR, VIDE, OB_PROGRES, OB_CIBLE, OB_FIN, rayonDe, TENU_MIN,
  BI_SURPLUS, CO_CIBLE_X, CO_FAIM, EC_GENRE, EC_EFFET, EC_X, EC_Y, EC_ETAT, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE,
  CONTACT_SANS_PERTE, CT_LIGNES, CT_LARGEUR, CT_TENUE, CT_PRESSION, IA_LARGEUR, IA_LIGNES, SO_LARGEUR, SO_LIGNES, SO_VIVANT, SO_ALLELES, SO_GREFFES,
  SO_EPARGNEE, SO_DEVOREE, SO_A_MERCI, FE_LARGEUR, FE_LIGNES, FE_GENRE, FE_X, FE_Y, FE_U, FE_PRIX, AN_LARGEUR, AN_LIGNES,
  PO_LARGEUR, PO_LIGNES, ME_LIGNES, MC_LARGEUR, CI_PREMIERE, CI_LIGNES, SA_LARGEUR, SA_LIGNES, PI_CARTES, PI_CARTE_LARGEUR,
  PI_FOCUS, PI_LOCUS_ATTENTE, PI_ALLELE_ATTENTE, AC_APERCUS, AC_PROGRESSION, AC_PERTE, MA_LIEU, MA_CAMPAGNE, PF_LARGEUR,
  typeDeCode, classeDeCode, sursisDe, longueurDe, CO_PLAFOND, CP_MT, CP_SAT, CP_STOCK, CP_LARGEUR, TI_TYPE, TI_ATTENTE, RE_CRAN,
  RE_PLAFOND, RE_COLONIE, RE_EQUILIBRE, RE_EPUISEMENT, RE_PREVU, RE_EQ_0, RE_LARGEUR, RE_LIGNES,
  CASE_GREFFE, PH_ECHELLE, SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_VOCATION, SG_ETAT, SG_CONSTRUIT, SG_CARTES, SG_SCORES,
  SG_VERROU, SG_DRAPEAUX, SG_LARGEUR, SG_LIGNES, SG_FERME, SG_SOIN, SG_TROISIEME, ST_NUMERO, ST_TYPE, ST_LARGEUR, ST_LIGNES,
  CM_PAS, CM_PREMIER, CM_LARGEUR, CM_ORDONNE, PROPRIO_LIBRE, EP_X, EP_Y, OR_X1, PAS_X, PAS_Y, PAS_PAR_ENTIER, TJ_ETAT, TJ_PAS, TJ_AU_DELA, TJ_PREMIER, TJ_CHEMIN, TJ_LARGEUR, TJ_APERCU, ETATS_TRAJET, SO_NUMERO, SO_SOUCHE, SOUCHE_AZUR, RI_SOUCHE, SO_ETAT, SO_CELLULES, VI_X, VI_Y, VI_FLOCONS, VI_COEUR, VO_PRESSION, VO_PAS, VO_RESTE, VO_SIEGE, VO_ASSIEGEE, faimsDe, OBJECTIFS, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, GENRES_INTENTION, CE_SAT, CE_LARGEUR, SAT_LAMBEAU,
} from './lecteur-trame.js';
import { creerSuiviVivres, suivreVivres } from './vivres-azur.js';
import { creerCoeurPerdu } from './coeur-perdu.js';
import { creerSuiviRepas, suivreRepas } from './repas-azur.js';
import { creerSuiviCompte, suivreCompte } from './ce-qui-a-compte.js';
import { RELIER_MAX } from './relier.js';

/** La distance d'une cellule que rien n'atteint (la même que LOIN de src/logique/distances.js). */
export const LOIN = 0x3fffffff;
/** La portée du Lobe gras, en cinquièmes : 15 (3 cellules). */
export const PORTEE_LOBE = 15;
/** Le nombre de cellules au plus d'un Lobe gras (les cellules à 15 au plus d'une cellule, par les pas 5 et 7). */
export const LOBE_MAX = 29;

const PAS = 5, DIAGONALE = 7;
// Les 8 pas : 0 E, 1 O, 2 S, 3 N (droits), puis 4 SE, 5 NO, 6 SO, 7 NE (diagonales), comme dans monde.js.
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
const COTE = 7, CENTRE = 24;   // fenêtre du Lobe : 7 × 7 cellules autour du cœur (un chemin de 15 au plus fait 3 pas)

// Tableaux de travail, refaits quand la maille change de taille.
let nTravail = -1, seaux = null, marques = null, file = null;
const tailles = new Int32Array(8), generation = new Int32Array(2);   // la dernière marque posée ; combien de cellules marquerCorps vient de marquer
const fenetre = new Int32Array(COTE * COTE), fenetreAvant = new Int32Array(COTE * COTE), exclue = new Uint8Array(COTE * COTE);

function preparer(N) {
  if (N === nTravail) return;
  seaux = [];
  for (let s = 0; s < 8; s++) seaux.push(new Int32Array(N));
  marques = new Int32Array(N); file = new Int32Array(N); generation[0] = 0; nTravail = N;
}

/**
 * La distance d'écran de chaque cellule aux cellules du joueur (voir l'en-tête), en cinquièmes, écrite dans `sortie`
 * (un Int32Array d'au moins N valeurs ; RangeError sinon), rendue. Algorithme de Dial : huit seaux tournants (les pas
 * coûtent moins de 8), comme dans distances.js.
 */
export function distancesCorps(vue, sortie) {
  const W = vue.W, H = vue.H, N = vue.N, proprio = vue.proprio;
  if (!(sortie instanceof Int32Array) || sortie.length < N) throw new RangeError(`distancesCorps : la sortie est un Int32Array d'au moins ${N} valeurs`);
  preparer(N);
  tailles.fill(0);
  let attente = 0;
  const premier = seaux[0];
  for (let i = 0; i < N; i++) {
    if (proprio[i] === JOUEUR) { sortie[i] = 0; premier[tailles[0]++] = i; attente++; } else sortie[i] = LOIN;
  }
  for (let d = 0; attente > 0; d++) {
    const s = d & 7, seau = seaux[s], n = tailles[s];
    tailles[s] = 0; attente -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a];
      if (sortie[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      const y = (i / W) | 0, x = i - y * W;
      for (let v = 0; v < 8; v++) {
        const nx = x + VX[v], ny = y + VY[v];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const j = ny * W + nx;
        if (proprio[j] > JOUEUR) continue;   // mur ou cellule étrangère
        if (v >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)) continue;   // coin bloquant
        const nd = d + (v < 4 ? PAS : DIAGONALE);
        if (nd >= sortie[j]) continue;
        sortie[j] = nd;
        const t = nd & 7;
        seaux[t][tailles[t]++] = j; attente++;
      }
    }
  }
  return sortie;
}

/**
 * Le gisement révélé sous la cellule i, par la règle du disque : (x − gx)² + (y − gy)² ≤ rayon². Rend le rang de sa
 * ligne dans le champ 7 (vue.gisements, de 0 à 31), ou -1 si la cellule n'est dans aucun disque (ou si i n'est pas une
 * cellule de la maille). Dans plusieurs disques : celui du plus petit numéro.
 */
export function gisementDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return -1;
  const g = vue.gisements, y = (i / vue.W) | 0, x = i - y * vue.W;
  let rang = -1, numero = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = g[b + GI_NUMERO];
    if (n < 0) continue;   // ligne vide
    const dx = x - g[b + GI_X], dy = y - g[b + GI_Y], rayon = rayonDe(g[b + GI_TENU_RAYON]);
    if (dx * dx + dy * dy <= rayon * rayon && (rang < 0 || n < numero)) { rang = r; numero = n; }
  }
  return rang;
}

/** (Sprint S1, lot S1-1b, § 2.7) Le rayon de la zone Z d'une épingle Tenir posée sur le corps, en cellules (RAYON_TENIR de la logique). */
export const RAYON_Z = 6;
/** (S1-1b, § 2.7) Une épingle Tenir en (x, y) attire-t-elle (un flocon révélé, non vide) ? Sinon, posée sur le corps, elle garde ses veines (Z). */
export function tenirAttire(vue, x, y) {
  const g = x >= 0 && y >= 0 && x < vue.W && y < vue.H ? gisementDe(vue, y * vue.W + x) : -1;
  return g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0;
}
const PASSAGE = { faites: 0, n: 0, ouvert: false };
/** (S1-2c3 ; 158 d, 164 f) Le passage du Relier de la ligne r du champ 50 : ses cellules au corps, leur nombre, et s'il s'est ouvert. Repris d'un appel à l'autre. */
export function passageDe(vue, r) {
  const b = r * OR_LARGEUR, O = vue.ordres;
  PASSAGE.faites = O?.[b + OR_JALON] ?? 0; PASSAGE.n = O?.[b + OR_NB_JALONS] ?? 0; PASSAGE.ouvert = (O?.[b + OR_TENU] ?? 0) === 1;
  return PASSAGE;
}
/** (Décision 212 a) L'épingle du rang r suit-elle le cœur d'une rivale : 1, elle le suit ; 0, il est sorti de ta vue ; −1, elle ne suit rien. Une autre épingle qu'un Appel ou une
 * Morsure a un jalon à cette colonne. */
export function suitCoeur(vue, r) {
  const O = vue.ordres, type = vue.epingles[r * EP_LARGEUR + EP_TYPE];
  return O !== undefined && (type === TYPES_EPINGLE.etendue || type === TYPE_MORSURE) ? O[r * OR_LARGEUR + OR_SUIT] : -1;
}
/** (S1-1b, § 2.6) Tenir convient-il à la cellule (x, y), d'après la trame ? Une cellule du corps, ou un flocon révélé, non vide, où il a une cellule. */
export function tenirConvient(vue, x, y) {
  if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return false;
  if (vue.proprio[y * vue.W + x] === JOUEUR) return true;
  if (!tenirAttire(vue, x, y)) return false;
  const b = gisementDe(vue, y * vue.W + x) * GI_LARGEUR, gx = vue.gisements[b + GI_X], gy = vue.gisements[b + GI_Y], r = rayonDe(vue.gisements[b + GI_TENU_RAYON]);
  for (let j = Math.max(0, gy - r); j <= Math.min(vue.H - 1, gy + r); j++) for (let i = Math.max(0, gx - r); i <= Math.min(vue.W - 1, gx + r); i++) {
    if ((i - gx) ** 2 + (j - gy) ** 2 <= r * r && vue.proprio[j * vue.W + i] === JOUEUR) return true;
  }
  return false;
}

/**
 * (T2b-27, décision 272) Ton corps tient-il le flocon de la ligne `r` (champ 7) ? Le compte même par lequel la règle refuse un Appel, « ton corps y est déjà » (tenue.js, intention.js) : TENU_MIN de ses cases, ou toutes
 * s'il en a moins, reliées à un cœur qui n'est pas provisoire. Le champ « tenu » ne suffit pas : il est faux pour un flocon vide, et pour un petit.
 */
export function corpsTient(vue, r) {
  const b = r * GI_LARGEUR, G = vue.gisements, P = vue.proprio, W = vue.W, gx = G[b + GI_X], gy = G[b + GI_Y], R = Math.ceil(rayonDe(G[b + GI_TENU_RAYON])), x0 = Math.max(0, gx - R), x1 = Math.min(W - 1, gx + R), y1 = Math.min(vue.H - 1, gy + R);
  let n = 0, toi = 0;
  for (let y = Math.max(0, gy - R); y <= y1; y++) for (let x = x0; x <= x1; x++) if (gisementDe(vue, y * W + x) === r) { n++; if (P[y * W + x] === JOUEUR) toi++; }
  const seuil = Math.min(TENU_MIN, n); if (toi === 0 || toi < seuil) return false;
  if (!(vue.delieN >= 1) && !coeurProvisoire(vue)) return true;   // d'un seul tenant : toutes tes cases sont reliées
  const g0 = marquerRelies(vue, false); if (g0 === 0) return false;
  toi = 0; for (let y = Math.max(0, gy - R); y <= y1; y++) for (let x = x0; x <= x1; x++) if (P[y * W + x] === JOUEUR && marques[y * W + x] >= g0 && gisementDe(vue, y * W + x) === r) toi++;
  return toi >= seuil;
}
const coeurProvisoire = vue => { for (let c = 0; c < CO_LIGNES; c++) if (vue.coeurs[c * CO_LARGEUR + CO_X] >= 0 && (vue.coeurs[c * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) !== 0) return true; return false; };

/** La tache floue sous la cellule i (champ 8, disque de centre (cx, cy) et de rayon r + 6) : le rang de sa ligne, ou -1
 * (mêmes règles que gisementDe). */
export function tacheDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return -1;
  const t = vue.taches, y = (i / vue.W) | 0, x = i - y * vue.W;
  let rang = -1, numero = 0;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, n = t[b + TA_NUMERO];
    if (n < 0) continue;
    const dx = x - t[b + TA_CX], dy = y - t[b + TA_CY], rayon = t[b + TA_RAYON];
    if (dx * dx + dy * dy <= rayon * rayon && (rang < 0 || n < numero)) { rang = r; numero = n; }
  }
  return rang;
}

// Pour chaque objet de sortie de jetonsVus : 7 tableaux d'attentes (de 0 à 6 cibles) faits des mêmes 6 objets.
const RESERVES = new WeakMap();
function reserveDe(sortie) {
  let r = RESERVES.get(sortie);
  if (r === undefined) {
    const objets = [];
    for (let j = 0; j < JE_LIGNES; j++) objets.push({ x: 0, y: 0, type: 0 });
    r = [];
    for (let n = 0; n <= JE_LIGNES; n++) r.push(objets.slice(0, n));
    RESERVES.set(sortie, r);
  }
  return r;
}

/**
 * L'état des jetons (champs 9 et 10) : `{ libres, pris, verrouilles, prochainLibre, attentes }`. pris : les épingles
 * posées ; verrouilles : les jetons dont la fin du verrou est ≥ 0 ; prochainLibre : la plus proche de ces fins (un tic),
 * -1 sans verrou ; attentes : `[{ x, y, type }]`, les cibles en attente (x ≥ 0), type codé comme au champ 9
 * (TYPES_EPINGLE). Avec `sortie`, cet objet est rempli et rendu, et ses tableaux d'attentes sont réutilisés d'un appel à
 * l'autre (rien n'est alloué) ; sans, un objet neuf est rendu.
 */
export function jetonsVus(vue, sortie) {
  const J = vue.jetons, E = vue.epingles;
  let pris = 0, verrouilles = 0, prochain = -1, n = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE) pris++;
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR, fin = J[b + JE_FIN];
    if (fin >= 0) { verrouilles++; if (prochain < 0 || fin < prochain) prochain = fin; }
    if (J[b + JE_X] >= 0) n++;
  }
  const attentes = sortie === undefined ? [] : reserveDe(sortie)[n];
  for (let j = 0, a = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR;
    if (J[b + JE_X] < 0) continue;
    if (sortie === undefined) attentes.push({ x: J[b + JE_X], y: J[b + JE_Y], type: J[b + JE_TYPE] });
    else { const o = attentes[a]; o.x = J[b + JE_X]; o.y = J[b + JE_Y]; o.type = J[b + JE_TYPE]; }
    a++;
  }
  const s = sortie === undefined ? { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes } : sortie;
  s.libres = J[JE_LIBRES]; s.pris = pris; s.verrouilles = verrouilles; s.prochainLibre = prochain; s.attentes = attentes;
  return s;
}

// La cellule du cœur c (sa ligne au champ 11), si elle est une cellule du joueur de la maille ; -1 sinon (ligne vide :
// x = -1).
function celluleCoeur(vue, c) {
  const x = vue.coeurs[c * CO_LARGEUR + CO_X], y = vue.coeurs[c * CO_LARGEUR + CO_Y];
  if (!((x | 0) === x && (y | 0) === y && x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return -1;
  const i = y * vue.W + x;
  return vue.proprio[i] === JOUEUR ? i : -1;
}

// Marque le corps de la cellule h : sa composante connexe par les arêtes du champ 5 (D > 0) entre cellules du joueur.
// Rend la marque posée (marques[i] === elle : i est du corps).
function marquerCorps(vue, h) {
  if (generation[0] >= 0x3fffffff) { marques.fill(0); generation[0] = 0; }
  const g = ++generation[0], W = vue.W, H = vue.H, P = vue.proprio, V = vue.veines;
  marques[h] = g; file[0] = h; let fin = 1;
  for (let debut = 0; debut < fin;) {
    const i = file[debut++], y = (i / W) | 0, x = i - y * W;
    for (let k = 0; k < 4; k++) {
      // l'arête « avant » k de i, puis celle de la voisine d'en face qui arrive sur i
      let nx = x + ARETE_DX[k], ny = y + ARETE_DY[k];
      if (nx >= 0 && nx < W && ny < H && V[i * VE_LARGEUR + VE_D + k] > 0) {
        const j = ny * W + nx;
        if (P[j] === JOUEUR && marques[j] !== g) { marques[j] = g; file[fin++] = j; }
      }
      nx = x - ARETE_DX[k]; ny = y - ARETE_DY[k];
      if (nx >= 0 && nx < W && ny >= 0) {
        const j = ny * W + nx;
        if (V[j * VE_LARGEUR + VE_D + k] > 0 && P[j] === JOUEUR && marques[j] !== g) { marques[j] = g; file[fin++] = j; }
      }
    }
  }
  generation[1] = fin; return g;
}

// Les distances au plus PORTEE_LOBE depuis la cellule h, sur la fenêtre 7 × 7 centrée sur h (F[(dy + 3)·7 + dx + 3],
// LOIN au-delà ou hors de la maille) : pas nominaux, murs et cellules étrangères bloquants, règle du coin. Relaxation
// jusqu'à ce que rien ne change (trois tours au plus suffisent : un chemin de 15 fait au plus 3 pas).
function distancesLocales(vue, h, F) {
  const W = vue.W, H = vue.H, P = vue.proprio, hy = (h / W) | 0, hx = h - hy * W;
  F.fill(LOIN); F[CENTRE] = 0;
  for (let change = 1; change !== 0;) {
    change = 0;
    for (let k = 0; k < COTE * COTE; k++) {
      const d = F[k];
      if (d > PORTEE_LOBE - PAS) continue;
      const ly = ((k / COTE) | 0) - 3, lx = k - (ly + 3) * COTE - 3, x = hx + lx, y = hy + ly;
      for (let v = 0; v < 8; v++) {
        const mx = lx + VX[v], my = ly + VY[v], nx = x + VX[v], ny = y + VY[v];
        if (mx < -3 || mx > 3 || my < -3 || my > 3 || nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        if (P[ny * W + nx] > JOUEUR) continue;
        if (v >= 4 && (P[y * W + nx] > JOUEUR || P[ny * W + x] > JOUEUR)) continue;
        const nd = d + (v < 4 ? PAS : DIAGONALE), m = (my + 3) * COTE + mx + 3;
        if (nd <= PORTEE_LOBE && nd < F[m]) { F[m] = nd; change = 1; }
      }
    }
  }
}

/**
 * Le Lobe gras du cœur c (son rang dans coeurs[], de 0 à 3 ; RangeError sinon), calculé sur la trame (§ 3.7, définition
 * de la tâche 1 du § 7.3) : les cellules du joueur du même corps que le cœur (composante connexe des arêtes D > 0 du
 * champ 5) à distance ≤ 15 de sa cellule sur les pas nominaux (murs et cellules étrangères bloquants, règle du coin, sol
 * libre traversable), hors celles qui sont aussi à cette portée d'un cœur placé avant lui dans coeurs[] et du même corps
 * (une cellule à portée de deux cœurs va au premier). Écrit les indices de ses cellules, croissants, dans `sortie` (un
 * Int32Array d'au moins LOBE_MAX valeurs ; RangeError sinon) et rend leur nombre (0 pour une ligne de cœur vide ou un
 * cœur hors des cellules du joueur).
 */
export function lobeDe(vue, c, sortie) {
  if (!((c | 0) === c && c >= 0 && c < CO_LIGNES)) throw new RangeError(`lobeDe : cœur ${c} (son rang dans coeurs[], de 0 à ${CO_LIGNES - 1})`);
  if (!(sortie instanceof Int32Array) || sortie.length < LOBE_MAX) throw new RangeError(`lobeDe : la sortie est un Int32Array d'au moins ${LOBE_MAX} valeurs`);
  const h = celluleCoeur(vue, c);
  if (h < 0) return 0;
  preparer(vue.N);
  const g = marquerCorps(vue, h), W = vue.W, hy = (h / W) | 0, hx = h - hy * W;
  distancesLocales(vue, h, fenetre);
  exclue.fill(0);
  for (let c2 = 0; c2 < c; c2++) {
    const h2 = celluleCoeur(vue, c2);
    if (h2 < 0 || marques[h2] !== g) continue;   // pas de cœur, ou un autre corps : rien en commun
    const y2 = (h2 / W) | 0, x2 = h2 - y2 * W;
    if (x2 - hx > 6 || hx - x2 > 6 || y2 - hy > 6 || hy - y2 > 6) continue;
    distancesLocales(vue, h2, fenetreAvant);
    for (let k = 0; k < COTE * COTE; k++) {
      if (fenetre[k] > PORTEE_LOBE) continue;
      const ly = ((k / COTE) | 0) - 3, ox = hx + k - (ly + 3) * COTE - 3 - x2, oy = hy + ly - y2;
      if (ox >= -3 && ox <= 3 && oy >= -3 && oy <= 3 && fenetreAvant[(oy + 3) * COTE + ox + 3] <= PORTEE_LOBE) exclue[k] = 1;
    }
  }
  let n = 0;
  for (let k = 0; k < COTE * COTE; k++) {   // ligne après ligne : les indices sortent croissants
    if (fenetre[k] > PORTEE_LOBE || exclue[k] !== 0) continue;
    const ly = ((k / COTE) | 0) - 3, i = (hy + ly) * W + hx + k - (ly + 3) * COTE - 3;
    if (vue.proprio[i] === JOUEUR && marques[i] === g) sortie[n++] = i;
  }
  return n;
}

/**
 * Les flocons tenus de la carte de fin : `{ tenus, cible }`, le progrès et la cible de l'objectif (champ 14). Le progrès
 * est compté par la règle du lieu hors des flocons exclus (F0 à Éveil) ; les gisements tenus du champ 7, eux, comptent F0
 * et donnaient « 4 flocons tenus » pour un objectif de 3 (contrôle final du lot C).
 */
export function floconsFin(vue) {
  return { tenus: vue.objectif[OB_PROGRES], cible: vue.objectif[OB_CIBLE] };
}

// ---------------------------------------------------------------- champs 20 à 35 du J2 (cahier du jalon 2, § 3.5 ; I0)
//
// Chaque fonction lit la vue et rend un objet de données simples. Avec `sortie` (un objet rendu par un appel précédent de la
// même fonction, ou un objet vide), elle le remplit et le rend : ses objets de lignes et ses tableaux sont réutilisés d'un
// appel à l'autre, et rien n'est alloué après le premier remplissage. Une liste se rend sous la forme `{ n, lignes }` :
// les n premières lignes sont valides, les suivantes gardent des valeurs périmées.

const dansMaille = (vue, i) => (i | 0) === i && i >= 0 && i < vue.N;

// Une liste { n, lignes } de `max` objets faits par `fabrique`, reprise de `sortie` si elle en est une.
function liste(sortie, max, fabrique) {
  if (sortie !== undefined && sortie !== null && Array.isArray(sortie.lignes) && sortie.lignes.length >= max) return sortie;
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  s.n = 0; s.lignes = [];
  for (let k = 0; k < max; k++) s.lignes.push(fabrique());
  return s;
}

/** Le territoire de la cellule i (champ 20) : 0 à personne, 1 à 4 l'organisme, 255 mur ; −1 hors de la maille. */
export function territoireDe(vue, i) {
  return dansMaille(vue, i) ? vue.territoire[i] : -1;
}

/**
 * Le contact de la cellule i (champs 21 et 34) : `{ etat, tombe, tenue, pression, ligne }`. etat : 0 hors du contact,
 * 1 au contact et qui perd (tombe : « tombe dans N pouls », de 1 à 254), 2 au contact sans perte (255 au champ 21 ; tombe
 * 0). tenue R_j et pression N_j (S/s) viennent de la ligne de la cellule au champ 34 (ligne : son rang, −1 sans ligne ;
 * tenue et pression 0 alors).
 */
export function contactDe(vue, i, sortie) {
  const s = sortie !== undefined && sortie !== null ? sortie : { etat: 0, tombe: 0, tenue: 0, pression: 0, ligne: -1 };
  s.etat = 0; s.tombe = 0; s.tenue = 0; s.pression = 0; s.ligne = -1;
  if (!dansMaille(vue, i)) return s;
  const c = vue.contact[i];
  if (c !== 0) { s.etat = c === CONTACT_SANS_PERTE ? 2 : 1; s.tombe = c === CONTACT_SANS_PERTE ? 0 : c; }
  // champ 34 : lignes triées par indice croissant, VIDE au-delà
  let a = 0, b = CT_LIGNES - 1;
  const I = vue.contactIndices;
  while (b >= 0 && I[b] === VIDE) b--;
  while (a <= b) {
    const m = (a + b) >> 1, v = I[m];
    if (v === i) { s.ligne = m; s.tenue = vue.contactForces[m * CT_LARGEUR + CT_TENUE]; s.pression = vue.contactForces[m * CT_LARGEUR + CT_PRESSION]; break; }
    if (v < i) a = m + 1; else b = m - 1;
  }
  return s;
}

const ligneIntention = () => ({ org: 0, genre: 0, x: 0, y: 0, cible: 0, tEffet: -1, decompte: -1 });
/**
 * Les épingles des autres souches (champ 24) : `{ n, lignes }`, chaque ligne `{ org, genre, x, y, cible, tEffet, decompte }`
 * (genre : GENRES_INTENTION ; tEffet −1 pour une épingle d'Appel posée ; decompte : tEffet − tic, en tics, −1 sans tEffet).
 */
export function epinglesRivales(vue, sortie) {
  const s = liste(sortie, IA_LIGNES, ligneIntention), T = vue.intentionsAutres;
  let n = 0;
  for (let r = 0; r < IA_LIGNES; r++) {
    const b = r * IA_LARGEUR;
    if (T[b] === VIDE || T[b] <= 0) continue;
    const l = s.lignes[n++];
    l.org = T[b]; l.genre = T[b + 1]; l.x = T[b + 2]; l.y = T[b + 3]; l.cible = T[b + 4]; l.tEffet = T[b + 5];
    l.decompte = l.tEffet >= 0 ? Math.max(0, l.tEffet - vue.tic) : -1;
  }
  s.n = n;
  return s;
}

/**
 * (Décision 260 a, 2) Une menace datée est-elle arrivée depuis la dernière lecture ? Le geste d'une rivale que l'écran date (champ 24, un Troc proposé excepté), un scalpel, une lampe. `memoire` : `{ n, dates }`
 * (la même d'une trame à l'autre) garde les siennes : quatre nombres par menace, qui, quoi, où, quand. Celle qui change de cellule, ou de date, reste la même menace. Rien n'est alloué.
 */
export function menaceArrivee(vue, memoire) {
  const T = vue.intentionsAutres, A = vue.annonces, D = memoire.dates ??= [new Int32Array(4 * (IA_LIGNES + AN_LIGNES)), new Int32Array(4 * (IA_LIGNES + AN_LIGNES))], avant = D[0], ici = D[1];
  let n = 0, neuve = false;
  const lire = (qui, quoi, ou, quand) => {
    const b = 4 * n++; ici[b] = qui; ici[b + 1] = quoi; ici[b + 2] = ou; ici[b + 3] = quand;
    for (let k = 0; k < memoire.n; k++) if (avant[4 * k] === qui && avant[4 * k + 1] === quoi && (avant[4 * k + 2] === ou || Math.abs(avant[4 * k + 3] - quand) <= 1)) return;
    neuve = true;
  };
  if (T !== undefined) for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) if (T[b] > 0 && T[b + 5] >= vue.tic && T[b + 1] !== GENRES_INTENTION.trocPropose) lire(T[b], T[b + 1], T[b + 3] * vue.W + T[b + 2], T[b + 5]);
  if (A !== undefined) for (let b = 0; b < AN_LIGNES * AN_LARGEUR; b += AN_LARGEUR) if (A[b] > 0 && A[b + 11] !== 2) lire(-1, A[b], A[b + 6] * vue.W + A[b + 5], A[b + 2]);
  D[0] = ici; D[1] = avant; memoire.n = n;
  return neuve;
}

/**
 * (Lot I4c, décision 141 c) L'écart de l'épingle avec proposition hors de la case de contact, en px de l'écran : une
 * largeur de cible, le disque de l'épingle que le doigt vise (2 × RAYON_EPINGLE de selection.js, 16 px).
 */
export const ECART_PROPOSITION = 16;

/**
 * (Lot I4c, décision 141 c) Le centre où l'écran dessine et cherche l'épingle d'intention `l` (une ligne d'epinglesRivales),
 * en cellules du monde (le centre de la case x est x + 0,5), écrit dans `xy` (un Float64Array de 2 : x, y ; sans
 * allocation au redessin) et rendu. Une épingle avec proposition (trocPropose) quitte sa case quand elle touche les
 * cellules de la rivale (la case de contact, champ 24) : elle s'en écarte vers l'extérieur (à l'opposé des voisines de la
 * rivale parmi les huit cases autour, vers le haut à somme nulle), son centre à ECART_PROPOSITION px du bord de la case à
 * l'échelle `echelle` (px par cellule de la carte, celle de la caméra et non de la loupe, qui grossit la carte), gardé
 * dans la maille. Les autres épingles restent au centre de leur case.
 */
export function placeEpingleRivale(vue, l, echelle, xy) {
  const cx = l.x + 0.5, cy = l.y + 0.5;
  xy[0] = cx; xy[1] = cy;
  if (l.genre !== GENRES_INTENTION.trocPropose || !(echelle > 0)) return xy;
  const W = vue.W, H = vue.N / W, P = vue.proprio;
  let dx = 0, dy = 0, voisines = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const x = l.x + ox, y = l.y + oy;
    if ((ox === 0 && oy === 0) || x < 0 || y < 0 || x >= W || y >= H || P[y * W + x] !== l.org) continue;
    const n = ox !== 0 && oy !== 0 ? Math.SQRT2 : 1;   // la longueur de (ox, oy)
    dx -= ox / n; dy -= oy / n; voisines++;
  }
  if (voisines === 0) return xy;   // loin de la rivale : rien à écarter
  let n = Math.sqrt(dx * dx + dy * dy);
  if (n < 1e-9) { dx = 0; dy = -1; n = 1; }
  dx /= n; dy /= n;
  // du centre au bord de la case dans cette direction, puis l'écart
  const k = 0.5 / Math.max(Math.abs(dx), Math.abs(dy)) + ECART_PROPOSITION / echelle;
  xy[0] = Math.min(Math.max(cx + dx * k, 0.5), W - 0.5); xy[1] = Math.min(Math.max(cy + dy * k, 0.5), H - 0.5);
  return xy;
}

/**
 * (Lot I4, J3-85) Les relations de la rivale org, de 2 à 5, lues au champ 39 : `{ org, humeur, pacteFin, pacteRompuFin,
 * frontCommun: { actif, seuil, part }, propose, dons, raid, contactAmi, besoins }`. propose : la proposition de Troc
 * ouverte `{ k1, x, k2, y, fin, reste }` (la rivale donne x de k1 et demande y de k2 ; reste : fin − tic), null sans
 * proposition ou à tic ≥ fin ; raid : `{ phase, pont, tA }`, null sans raid ; besoins : v_0, v_1, v_2 (0, 1 ou 2 ; −1 hors
 * jeu). null hors de 2 à 5, et pour une ligne vide (0 partout : aucun organisme, ou l'acte I) : une ligne écrite porte −1
 * ou une fin au tic à RL_PACTE et à RL_FIN. Les objets de `sortie` sont repris.
 */
export function relationsDe(vue, org, sortie) {
  if (!((org | 0) === org && org >= 2 && org < 2 + RL_LIGNES) || vue.relations === undefined) return null;
  const R = vue.relations, b = (org - 2) * RL_LARGEUR;
  if (R[b + RL_PACTE] === 0 && R[b + RL_FIN] === 0) return null;
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  s.org = org; s.humeur = R[b + RL_HUMEUR]; s.pacteFin = R[b + RL_PACTE]; s.pacteRompuFin = R[b + RL_PACTE_ROMPU];
  const fc = s.frontCommun ?? (s.frontCommun = {});
  fc.actif = R[b + RL_FC_ACTIF] !== 0; fc.seuil = R[b + RL_FC_SEUIL] / 1000; fc.part = R[b + RL_FC_PART] / 1000;
  const fin = R[b + RL_FIN];
  if (fin >= 0 && vue.tic < fin) {
    const p = s.propose ?? (s.propose = {});
    p.k1 = R[b + RL_K1]; p.x = R[b + RL_X]; p.k2 = R[b + RL_K2]; p.y = R[b + RL_Y]; p.fin = fin; p.reste = fin - vue.tic;
  } else s.propose = null;
  s.dons = R[b + RL_DONS];
  if (R[b + RL_RAID_PHASE] > 0) { const r = s.raid ?? (s.raid = {}); r.phase = R[b + RL_RAID_PHASE]; r.pont = R[b + RL_RAID_PONT]; r.tA = R[b + RL_RAID_TA]; }
  else s.raid = null;
  s.contactAmi = R[b + RL_CONTACT_AMI];
  if (!Array.isArray(s.besoins) || s.besoins.length !== 3) s.besoins = [0, 0, 0];
  for (let k = 0; k < 3; k++) s.besoins[k] = R[b + RL_V + k];
  return s;
}
/** (Lot I4) Le Front commun du champ 39 (le même sur chaque ligne) : `{ actif, seuil, part }` de la première ligne non vide, null sans. */
export function frontCommunDe(vue) {
  for (let org = 2; org < 2 + RL_LIGNES; org++) { const r = relationsDe(vue, org); if (r !== null) return { ...r.frontCommun }; }
  return null;
}
/**
 * (Lot I4) La cellule de contact du joueur avec la rivale org : la plus petite cellule du joueur (champ 3) dont une des 4
 * voisines est à org, comme la logique la choisit pour un échange (troc.js) ; −1 sans contact.
 */
export function contactAvec(vue, org) {
  const W = vue.W, H = vue.H, p = vue.proprio;
  for (let i = 0; i < W * H; i++) {
    if (p[i] !== JOUEUR) continue;
    const x = i % W, y = (i - x) / W;
    if ((x > 0 && p[i - 1] === org) || (x < W - 1 && p[i + 1] === org) || (y > 0 && p[i - W] === org) || (y < H - 1 && p[i + W] === org)) return i;
  }
  return -1;
}
/**
 * (Lot I4, Choix) Le cœur qui traite avec la rivale org vu par l'écran : le cœur du joueur (champ 11) non provisoire le
 * plus proche, à vol d'oiseau, de la cellule de contact (le premier cœur vivant sans contact) ; −1 sans cœur. La logique
 * prend le plus proche en distance de chanfrein dans le corps (poussee.js) : l'écran en donne une approximation, et la
 * logique refuse « trésor insuffisant » (32) le cas que l'écran manquerait.
 */
export function coeurQuiTraite(vue, org) {
  const c = contactAvec(vue, org), C = vue.coeurs, W = vue.W;
  const cx = c >= 0 ? c % W : 0, cy = c >= 0 ? (c - cx) / W : 0;
  let meilleur = -1, d = Infinity;
  for (let r = 0; r < CO_LIGNES; r++) {
    const b = r * CO_LARGEUR;
    if (C[b + CO_X] < 0 || (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;
    if (c < 0) return r;
    const e = Math.hypot(C[b + CO_X] - cx, C[b + CO_Y] - cy);
    if (e < d) { d = e; meilleur = r; }
  }
  return meilleur;
}
const TRESOR_LU = { t: 0, plafond: 0, jauge: 0, plein: false };
/**
 * (Décision 228 e, T2b-12) La seule lecture du Trésor en S pour le bandeau : la ligne du Trésor, sa jauge en millièmes, « Trésor plein : dépense-le » (hud.js) et ce que le gain en dit (gain.js), à la même
 * trame, arrondis comme ils s'écrivent. `r` : le rang du cœur. Rend un objet réutilisé, à lire tout de suite.
 */
export function lireTresor(vue, r) {
  const b = r * CO_LARGEUR, L = TRESOR_LU; L.t = Math.round(vue.coeurs[b + CO_TRESOR]) | 0; L.plafond = Math.round(vue.coeurs[b + CO_PLAFOND]) | 0; L.plein = L.plafond > 0 && L.t >= L.plafond;
  L.jauge = L.plein ? 1000 : L.plafond > 0 ? Math.max(0, Math.min(999, Math.round(1000 * L.t / L.plafond))) | 0 : 0; return L;
}
/** (Lot I4) Le trésor en k du cœur de rang r (champ 11). */
export const tresorCoeur = (vue, r, k) => (r >= 0 ? vue.coeurs[r * CO_LARGEUR + CO_TRESOR + k] : 0);

/**
 * La feuille d'une rivale, l'organisme org de 2 à 4 (champs 23 et 25) : `{ org, souche, periode, phase, alleles, humeur,
 * vivant, epargnee, devoree, aMerci, cellules, matiere, tresor, pulsions, genre, x, y, U, prix }`. matiere et tresor en S
 * (le champ 23 les porte en millièmes) ; pulsions : les cinq g_p (Voracité, Expansion, Prudence, Rancune, Flair, S sur 10
 * pouls) ; genre, x, y : l'action préparée (GENRES_INTENTION). null pour le joueur, hors de 2 à 4, ou une souche jamais vue.
 */
export function feuilleRivale(vue, org, sortie) {
  if (!((org | 0) === org && org >= 2 && org <= SO_LIGNES)) return null;
  const S = vue.souches, b = (org - 1) * SO_LARGEUR;
  if (S[b] === VIDE || S[b] !== org) return null;
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  if (!Array.isArray(s.pulsions) || s.pulsions.length !== 5) s.pulsions = [0, 0, 0, 0, 0];
  const e = S[b + 6], Fe = vue.feuilles, f = (org - 2) * FE_LARGEUR;
  s.org = org; s.souche = S[b + 1]; s.periode = S[b + 2]; s.phase = S[b + 3]; s.alleles = S[b + 4]; s.humeur = S[b + 5];
  s.vivant = (e & SO_VIVANT) !== 0; s.epargnee = (e & SO_EPARGNEE) !== 0; s.devoree = (e & SO_DEVOREE) !== 0; s.aMerci = (e & SO_A_MERCI) !== 0;
  s.cellules = S[b + 7]; s.matiere = S[b + 8] / 1000; s.tresor = S[b + 9] / 1000;
  for (let k = 0; k < 5; k++) s.pulsions[k] = Fe[f + k];
  s.genre = Fe[f + FE_GENRE]; s.x = Fe[f + FE_X]; s.y = Fe[f + FE_Y]; s.U = Fe[f + FE_U]; s.prix = Fe[f + FE_PRIX];
  // (l'ordre des clés est celui de la première écriture : la sortie garde la forme d'un objet neuf)
  return s;
}

/**
 * Les greffes portées par l'organisme org de 1 à 4 (champ 23, colonne SO_ALLELES, bits 12-15 et 16-19 ; lot E3, décision
 * 106 c) : `[case 0, case 1]`, 0 pour une case vide, 1 à 7 sinon ; null hors des lignes ou pour une ligne vide.
 */
export function greffesPortees(vue, org) {
  if (!((org | 0) === org && org >= 1 && org <= SO_LIGNES)) return null;
  const S = vue.souches, b = (org - 1) * SO_LARGEUR;
  if (S[b] === VIDE || S[b] !== org) return null;
  const v = S[b + SO_ALLELES];
  return [(v >> SO_GREFFES) & 15, (v >> (SO_GREFFES + 4)) & 15];
}

/**
 * (Lot U1c du J3, U1-10 ; audit C1) La cellule d'Azur que l'écran désigne (son anneau et son étiquette, la bulle de sa
 * première rencontre) : parmi ses cellules révélées (champ 3 ; l'organisme de souche Azur au champ 23), la plus proche du
 * centre de toutes (la première dans l'ordre de lecture à égalité) ; elle ne saute pas d'un bout du corps à l'autre quand
 * Azur pousse. −1 sans Azur au champ 23 ou sans cellule révélée. Deux passes sur la maille, sans objet neuf.
 */
export function celluleAzur(vue) { const i = coeurAzur(vue); return i >= 0 ? i : celluleSouche(vue, soucheMontree(vue)); }
/**
 * (Décision 258 a) La souche de la rivale dont parle l'écran (champ 62) : ses signes, son cœur, ce qu'elle mange et où la couper sont ceux qu'Azur a depuis Premier contact, sous son nom à elle ; Azur sans ce
 * champ. Forme d'avant : Azur partout ; à Carmin, l'écran se taisait. Les noms des fonctions d'ici gardent « Azur ».
 */
export const soucheMontree = vue => (vue.rivale !== undefined && vue.rivale[RI_SOUCHE] > 0 ? vue.rivale[RI_SOUCHE] : SOUCHE_AZUR);
/**
 * La souche de l'organisme `org` (champ 23) ; celle de la rivale dont parle l'écran tant que la liste ne connaît ni lui ni elle (lot T3-6) ; 0 pour ton corps, personne, ou une autre rivale pas encore nommée. Forme d'avant : quatre copies, qui finissaient par le numéro
 * de l'organisme, par 0, lu « Azur », ou par Azur : à Carmin, « Ordre d'Azur » et « Cœur d'Azur. Cœur de Carmin. ».
 */
export function soucheDe(vue, org) {
  const S = vue.souches, montree = soucheMontree(vue); let ailleurs = false;
  for (let r = 0; S && r < SO_LIGNES; r++) { const n = S[r * SO_LARGEUR + SO_NUMERO], s = S[r * SO_LARGEUR + SO_SOUCHE] | 0; if (n === org) return s; if (n > JOUEUR && s === montree) ailleurs = true; }
  return org > JOUEUR && !ailleurs ? montree : 0;
}
/**
 * (Décision 162 e) La cellule du cœur d'Azur, dès qu'il est vu (champ 51), ou −1 : l'anneau, la bulle et le toucher d'Azur vont à lui,
 * et plus au milieu de son corps, qui ne disait ni où trancher ni quoi presser.
 */
export function coeurAzur(vue) { const V = vue.vivres; return V !== undefined && V[VI_X] >= 0 && V[VI_Y] >= 0 ? V[VI_Y] * vue.W + V[VI_X] : -1; }
/**
 * (Décision 258 a) Les joueurs simulés lisent-ils ce cœur ? La trame dit celui de toute rivale ; mais des parties d'archive rejouent Premier contact avec ses données d'avant le sprint S1 (tools/moteurs/lieux-s1.js),
 * où rien ne le disait et où la règle ne compte pas la faim de ce cœur (champ 47, VO_FAIMS) : leurs joueurs gardent leur plan. Le jeu livré n'a pas ce lieu, et l'écran ne lit pas ceci.
 */
export const coeurPourAutomate = vue => vue.vivres !== undefined && vue.vivres[VI_COEUR] >= 0 && !(vue.objectif?.[0] === OBJECTIFS.rivale && vue.voies?.[VO_PAS] > 0 && faimsDe(vue.voies[VO_SIEGE]) < 0);
/** (Décision 232 d) Azur a un cœur, et tu ne le vois pas : « Son cœur est caché. » */
export const coeurCache = vue => vue.vivres !== undefined && vue.vivres[VI_COEUR] >= 0 && coeurAzur(vue) < 0;
/**
 * (Lot I5-carmin) La cellule montrée d'une rivale de souche `souche` (celle de son corps la plus proche de son centre ;
 * celluleAzur pour Azur, la souche 2), ou −1 sans cellule vue ; Carmin est la souche 3. (Décision 163 i) Un lambeau éteint
 * (SAT_LAMBEAU) ne compte que s'il est tout ce qu'on voit d'elle.
 */
export function celluleSouche(vue, souche) {
  const S = vue.souches, Q = vue.proprio;
  if (!S || !Q) return -1;
  let org = 0;
  for (let r = 0; r < SO_LIGNES && org === 0; r++) { const b = r * SO_LARGEUR; if (S[b + SO_NUMERO] !== VIDE && S[b + SO_SOUCHE] === souche) org = S[b + SO_NUMERO] | 0; }
  if (org <= 0) return -1;
  const i = milieuDe(vue, org, true);
  return i >= 0 ? i : milieuDe(vue, org, false);
}
/** (Décision 172 c, point 5) La cellule i, montrée, est-elle un reste d'une rivale : grise, coupée de tout cœur (champ 2, SAT_LAMBEAU, décision 163 i) ? */
/** La souche de la seule rivale du lieu, 0 s'il n'y en a pas, ou plusieurs. */
export function seuleRivale(vue) { const S = vue.souches; let qui = 0; for (let r = 0; r < SO_LIGNES; r++) { const o = S[r * SO_LARGEUR + SO_NUMERO]; if (o <= JOUEUR || o > SO_LIGNES) continue; if (qui !== 0) return 0; qui = S[r * SO_LARGEUR + SO_SOUCHE]; } return qui; }
export const estReste = (vue, i) => vue.proprio[i] > JOUEUR && vue.proprio[i] !== PROPRIO_MUR && vue.cellules !== undefined && vue.cellules[CE_LARGEUR * i + CE_SAT] === SAT_LAMBEAU;
/** (Décision 184 f) Le reste dont la cellule i, grise, fait partie use-t-il ce qui le touche : une cellule du joueur voisine de l'une des siennes perd (champ 21) ? */
export function resteUse(vue, i) {
  const { W, proprio, contact } = vue, file = [i], vus = new Set(file);
  for (const c of file) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const j = c + dy * W + dx;
    if (proprio[j] === JOUEUR) { if (contact !== undefined && contact[j] > 0 && contact[j] !== CONTACT_SANS_PERTE) return true; } else if (proprio[j] === proprio[i] && !vus.has(j) && estReste(vue, j)) { vus.add(j); file.push(j); }
  }
  return false;
}
// la cellule montrée de `org` la plus proche du centre de ses cellules montrées (`vives` : sans les lambeaux éteints), ou −1
function milieuDe(vue, org, vives) {
  const Q = vue.proprio, C = vives ? vue.cellules : undefined, W = vue.W, N = vue.N;
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < N; i++) if (Q[i] === org && !(C !== undefined && C[CE_LARGEUR * i + CE_SAT] < 0)) { const x = i % W; n++; sx += x; sy += (i - x) / W; }
  if (n === 0) return -1;
  const mx = sx / n, my = sy / n;
  let meilleure = -1, d2 = Infinity;
  for (let i = 0; i < N; i++) {
    if (Q[i] !== org || (C !== undefined && C[CE_LARGEUR * i + CE_SAT] < 0)) continue;
    const x = i % W, dx = x - mx, dy = (i - x) / W - my, d = dx * dx + dy * dy;
    if (d < d2) { d2 = d; meilleure = i; }
  }
  return meilleure;
}

/**
 * (Lot U1e du J3, décision 138 b) L'état d'Azur au champ 23 (ses bits : SO_VIVANT, SO_EPARGNEE, SO_DEVOREE, SO_A_MERCI),
 * ou −1 tant que sa ligne est vide (une souche jamais vue). Sans objet neuf.
 */
export function etatAzur(vue) {
  const S = vue.souches, s = soucheMontree(vue);
  if (!S) return -1;
  for (let r = 0; r < SO_LIGNES; r++) { const b = r * SO_LARGEUR; if (S[b + SO_NUMERO] !== VIDE && S[b + SO_SOUCHE] === s) return S[b + SO_ETAT] | 0; }
  return -1;
}

/**
 * (Lot U1e du J3, décision 138 c) Le choix fait sur Azur, lu au champ 23, pour la carte de fin de Premier contact :
 * 'epargnee', 'devoree', 'aucune' (morte sans être dévorée : plus aucune cellule), ou null (vivante et non épargnée, ou
 * jamais vue).
 */
export function choixAzur(vue) {
  const e = etatAzur(vue);
  if (e < 0) return null;
  if ((e & SO_EPARGNEE) !== 0) return 'epargnee';
  if ((e & SO_DEVOREE) !== 0) return 'devoree';
  return (e & SO_VIVANT) === 0 ? 'aucune' : null;
}

/**
 * (Lot U1e du J3, décision 138 c, vu au banc final-2) Le suivi du choix fait sur Azur à travers les trames, pour la carte
 * de fin de Premier contact : `{ org, choix }`, org le numéro d'Azur vu au champ 23 (−1 avant), choix comme choixAzur.
 * Dévorer retire toutes les cellules d'Azur : sa ligne du champ 23 redevient VIDE et la dernière trame ne dit plus rien ;
 * le suivi garde ce qu'il a lu.
 *
 * (Décision 159 b du J3) Il garde aussi ce que la carte de défaite doit dire : `serie`, la plus longue suite de pas de merci tenue
 * sur Azur (champ 47), et `siege`, si elle l'était par le siège (assiégée) ou par la pression sur son cœur ; `pas`, ce qu'il en faut
 * (VO_PAS) ; `merci`, le sort de sa merci : null (jamais), 'tenue', 'coeurMort' (merciLeve, le cœur mort : rang −1) ou 'passee'
 * (merciLeve) ; `devore`, si Azur a dévoré le joueur. (Décision 162 g) `flocons` : un bit par flocon qui a nourri son cœur (champ 51).
 * (Décision 163 h) `vivres` : le plus haut de ses vivres et le flocon de plus, pour le panneau (vivres-azur.js).
 * (Décision 163 j) `compte` : ce que les coups du joueur lui ont pris (194 d), et les flocons tenus qu'elle visait (ce-qui-a-compte.js).
 * (Décision 194 e) `repas` : depuis quand chaque flocon la nourrit, et ceux que tu tenais (repas-azur.js) ; `vue` : la dernière trame lue, que la page garde
 * jusqu'à la suivante ; la carte de fin y relève où en était Azur (fin-azur.js).
 * (Décision 194, point 4) `melee` : cette suite de pas mêle la faim et la pression, `siege` dit alors faux ; `faims` : les pas de faim du compte qui court.
 * (216 b) `perdu` : où tu as vu en dernier son cœur sorti de ta vue (coeur-perdu.js).
 * (262) `retenue` : sa merci, ouverte à 0:00, retenait la fin du lieu, et s'est refermée.
 */
export function creerSuiviAzur() { return { org: -1, choix: null, coeur: false, serie: 0, siege: false, pas: 0, merci: null, devore: false, flocons: 0, vivres: creerSuiviVivres(), compte: creerSuiviCompte(), repas: creerSuiviRepas(), vue: null, melee: false, faims: 0, perdu: creerCoeurPerdu(), retenue: false }; }

// (159 b) le compte de pas du champ 47 dans le suivi ; −1 hors de l'objectif rivale : rien
// (194, point 4) Un pas compte pour la faim ou pour la pression (traiter.js) ; la règle dit combien sont de la faim. Un compte qui courait dans une sauvegarde d'avant ne le
// sait pas : la trame de ce pas, pour toute la suite, comme avant (forme d'avant ; 2 victoires sur 99 disaient « 6 s sans flocon » d'une Azur pressée une à trois secondes,
// tools/sondes/verite-194.mjs)
function suivreVoies(V, s) {
  const k = V[VO_PRESSION] | 0, f = faimsDe(V[VO_SIEGE]);
  if (V[VO_PAS] > 0) s.pas = V[VO_PAS] | 0;
  s.faims = k <= 0 ? 0 : f >= 0 ? f : (V[VO_SIEGE] & VO_ASSIEGEE) !== 0 ? k : 0;
  if (k > s.serie) { s.serie = k; s.siege = s.faims === k; s.melee = s.faims > 0 && s.faims < k; }
  if (s.pas > 0 && k >= s.pas) s.merci = 'tenue';
}

/** (Lot S1-1b, décision 153 c) Les cellules d'Azur que le joueur voit (champ 23, SO_CELLULES), 0 sans ligne. */
export function cellulesAzurVues(vue) {
  const S = vue.souches, s = soucheMontree(vue);
  if (S) for (let r = 0; r < SO_LIGNES; r++) { const b = r * SO_LARGEUR; if (S[b + SO_NUMERO] !== VIDE && S[b + SO_SOUCHE] === s) return S[b + SO_CELLULES] | 0; }
  return 0;
}

/**
 * Lit une trame dans le suivi `s` et rend `s.choix` : l'état épargnée (ou dévorée) d'Azur au champ 23 ; l'événement
 * devore ou epargne du joueur sur Azur au champ 17 ; organismeMort d'Azur quand aucun geste du joueur n'est lu
 * ('aucune'). Sans allocation.
 */
export function suivreAzur(vue, s) {
  const S = vue.souches;
  if (S) for (let r = 0; r < SO_LIGNES; r++) {
    const b = r * SO_LARGEUR;
    if (S[b + SO_NUMERO] === VIDE || S[b + SO_SOUCHE] !== SOUCHE_AZUR) continue;
    s.org = S[b + SO_NUMERO] | 0;
    const e = S[b + SO_ETAT] | 0;
    if ((e & SO_EPARGNEE) !== 0) s.choix = 'epargnee';
    else if ((e & SO_DEVOREE) !== 0) s.choix = 'devoree';
  }
  const V = vue.evenements;
  if (vue.voies) suivreVoies(vue.voies, s);
  if (vue.vivres && vue.vivres[VI_COEUR] >= 0) s.flocons |= vue.vivres[VI_FLOCONS];
  suivreVivres(vue, s.vivres); suivreCompte(vue, s.compte); suivreRepas(vue, s.repas); s.perdu.lire(vue); s.vue = vue;
  if (!V) return s.choix;
  let mort = false;
  for (let r = 0; r < EV_LIGNES; r++) {
    const b = r * EV_LARGEUR, t = V[b + EV_TYPE], a1 = V[b + EV_A1];
    // (159 b) merciLeve { coeur, org } et devore { org, par } : la merci d'Azur tombée, ou le joueur dévoré par elle
    if (t === EVENEMENTS.merciLeve && V[b + EV_A2] === s.org && s.merci !== null) { s.merci = a1 < 0 ? 'coeurMort' : 'passee'; s.retenue = vue.objectif[OB_FIN] >= 0 && vue.tic >= vue.objectif[OB_FIN]; }
    if (t === EVENEMENTS.devore && a1 === JOUEUR && V[b + EV_A2] === s.org) s.devore = true;
    if (s.org < 0 ? false : a1 !== s.org) continue;
    if (t === EVENEMENTS.devore && V[b + EV_A2] === JOUEUR) s.choix = 'devoree';
    else if (t === EVENEMENTS.epargne && V[b + EV_A2] === JOUEUR) s.choix = 'epargnee';
    else if (t === EVENEMENTS.organismeMort && s.org >= 0) mort = true;
  }
  // (lot S1-1b, décision 153 b) sa dernière cellule tombée, le lieu est gagné avant l'événement organismeMort (il suit à la
  // seconde, bilan.js) : la voie est lue au champ 47, le reste à 0 (−1 hors de l'objectif rivale)
  if ((mort || (vue.voies && vue.voies[VO_RESTE] === 0)) && s.choix === null) s.choix = 'aucune';
  // (décision 176) son dernier cœur mort, le lieu est gagné : le champ 51 en montrait un, il n'en montre plus
  if (vue.vivres) { if (vue.vivres[VI_COEUR] >= 0) s.coeur = true; else if (s.coeur && s.choix === null) s.choix = 'coeurMort'; }
  return s.choix;
}

/**
 * (Corrections d'U1e, m1 de contre-u1e ; décision 138 b) Le départ d'Azur (`depart`, de ecranDuLieu) où la toile pose son
 * repère, ou null. La trame seule ne distingue pas une Azur jamais vue d'une Azur dévorée (sa ligne du champ 23 redevient
 * VIDE, SO_DEVOREE n'étant pas écrit) : le suivi `s` (suivreAzur) le sait. Forme d'avant (principal.js) : le départ toujours.
 * (Décision 232 d) Le départ tant qu'aucune part d'elle n'a été vue (le suivi ne la connaît pas), null ensuite, et pour de bon : le cercle en tirets veut dire « elle est
 * par là, tu ne l'as pas encore vue », et rien d'autre. Forme d'avant : il revenait quand elle se cachait de nouveau.
 */
export function repereAzur(vue, s, depart) {
  if (!depart) return null;
  if (s && (s.org >= 0 || s.choix === 'devoree' || s.choix === 'aucune' || s.choix === 'coeurMort')) return null;
  return etatAzur(vue) >= 0 ? null : depart;
}

// marque les corps des cœurs du joueur (arêtes D > 0) ; rend la première marque de l'appel (les cellules reliées la portent, ou
// une plus haute), 0 sans veines ni cœur. (T2b-27) `provisoires` faux : sans ceux des cœurs nés d'une coupe
function marquerRelies(vue, provisoires = true) {
  if (!vue.veines || !vue.coeurs || !vue.proprio) return 0;
  preparer(vue.N);
  // (les marques de cet appel restent au-dessus de g0 : pas de remise à zéro entre deux cœurs)
  if (generation[0] >= 0x3fffffff - CO_LIGNES) { marques.fill(0); generation[0] = 0; }
  let g0 = 0, n = 0;
  for (let c = 0; c < CO_LIGNES; c++) {
    const h = provisoires || (vue.coeurs[c * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) === 0 ? celluleCoeur(vue, c) : -1;
    if (h < 0 || (g0 > 0 && marques[h] >= g0)) continue;
    const g = marquerCorps(vue, h);
    if (g0 === 0) g0 = g;
    n++;
  }
  return n === 0 ? 0 : g0;
}
/**
 * (Sprint S1, lot S1-1d, S1-03) Où un corps s'est séparé sans qu'une cellule meure : la cellule déliée qui touche une cellule
 * reliée (voisinage de 8), un coin du pas pris par une autre souche d'abord ; sinon celluleDeliee ; −1 sans part déliée.
 */
export function lieuSeparation(vue) {
  const g0 = marquerRelies(vue);
  if (g0 === 0) return -1;
  const W = vue.W, H = vue.H, P = vue.proprio;
  let bord = -1;
  for (let i = 0; i < vue.N; i++) {
    if (P[i] !== JOUEUR || marques[i] >= g0) continue;
    const x = i % W, y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const u = x + dx, v = y + dy;
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      const j = v * W + u;
      if (P[j] !== JOUEUR || marques[j] < g0) continue;
      const a = P[y * W + u], b = P[v * W + x];
      if ((a > JOUEUR && a !== PROPRIO_MUR) || (b > JOUEUR && b !== PROPRIO_MUR)) return i;
      if (bord < 0) bord = i;
    }
  }
  return bord >= 0 ? bord : celluleDeliee(vue);
}
/** (208 b, 5) L'organisme dont une cellule vue ferme, à un coin de la cellule i, un pas en diagonale vers une autre des tiennes ; 0, aucun. */
export function fermeur(vue, i) {
  const W = vue.W, P = vue.proprio, x = i % W, y = (i - x) / W;
  for (let dy = -1; dy <= 1; dy += 2) for (let dx = -1; dx <= 1; dx += 2) {
    const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= vue.H || P[v * W + u] !== JOUEUR) continue;
    for (const j of [y * W + u, v * W + x]) if (P[j] > JOUEUR && P[j] !== PROPRIO_MUR && vue.revele[j] === 1) return P[j];
  }
  return 0;
}

/** (Décision 203 d) La cellule i du joueur est-elle reliée, par les veines, à l'un de ses cœurs ? */
export function tenueParCoeur(vue, i) { const g0 = marquerRelies(vue); return g0 > 0 && vue.proprio[i] === JOUEUR && marques[i] >= g0; }

/**
 * (Lot U1e du J3, décision 138 c) Une cellule d'une part déliée du joueur : une cellule du joueur qu'aucun corps d'un cœur
 * (composante des arêtes D > 0 du champ 5, comme lobeDe) n'atteint ; parmi elles, la plus proche de leur centre. −1 s'il
 * n'y en a pas, ou sans veines ni cœur. Le travail (marques, file) est celui de lobeDe : rien de neuf après le premier
 * appel pour une maille.
 */
export function celluleDeliee(vue) {
  const g0 = marquerRelies(vue);
  if (g0 === 0) return -1;
  const W = vue.W, P = vue.proprio, N = vue.N;
  let k = 0, sx = 0, sy = 0;
  for (let i = 0; i < N; i++) if (P[i] === JOUEUR && marques[i] < g0) { const x = i % W; k++; sx += x; sy += (i - x) / W; }
  if (k === 0) return -1;
  const mx = sx / k, my = sy / k;
  let meilleure = -1, d2 = Infinity;
  for (let i = 0; i < N; i++) {
    if (P[i] !== JOUEUR || marques[i] >= g0) continue;
    const x = i % W, dx = x - mx, dy = (i - x) / W - my, d = dx * dx + dy * dy;
    if (d < d2) { d2 = d; meilleure = i; }
  }
  return meilleure;
}

/** (T2b-14) encoreDeliee : ton corps est d'un seul tenant. */
export const RELIEES = -2;
/** (T2b-14) Une cellule d'une part encore déliée du joueur : `i` si elle l'est, sinon celluleDeliee ; RELIEES s'il n'y en a plus ; −1 sans veines ni cœur. */
export function encoreDeliee(vue, i) {
  const g0 = marquerRelies(vue); if (g0 === 0) return -1;
  if (i >= 0 && vue.proprio[i] === JOUEUR && marques[i] < g0) return i;
  const j = celluleDeliee(vue); return j < 0 ? RELIEES : j;
}

/** (Décisions 210-3 et 212 c) Touches-tu la part grise de la rivale `org` qui porte la cellule (x, y) ? Rien de neuf après le premier appel pour une maille. */
export function partTouchee(vue, org, x, y) {
  preparer(vue.N);
  const P = vue.proprio, W = vue.W, H = vue.H, i = y * W + x;
  if (P[i] !== org || !estReste(vue, i)) return false;
  const g = ++generation[0];
  marques[i] = g; file[0] = i;
  for (let debut = 0, fin = 1; debut < fin; debut++) {
    const c = file[debut], cx = c % W, cy = (c - cx) / W;
    for (let d = 0; d < 8; d++) {
      const u = cx + VX[d], v = cy + VY[d], j = v * W + u;
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      if (P[j] === JOUEUR) return true;
      if (P[j] !== org || marques[j] === g || !estReste(vue, j)) continue;
      marques[j] = g; file[fin++] = j;
    }
  }
  return false;
}

/**
 * (Décision 157 d du J3) Où poser l'Appel qui recoud la part détachée de la cellule i : la cellule de cette part la plus proche du
 * corps relié, par les cellules libres (voisinage de 8 ; ni mur ni autre souche). i si rien n'y mène ; −1 si i n'est pas d'une part
 * détachée. L'Appel posé là tire le bord du corps relié et tient jusqu'à la couture (décision 155 f, intention.js) ; au milieu
 * d'un grand trou, le bras arrive, l'épingle s'efface et le trou reste.
 */
export function bordARecoudre(vue, i) {
  const P = vue.proprio;
  if (!(i >= 0 && i < vue.N) || P[i] !== JOUEUR) return -1;
  const g0 = marquerRelies(vue);
  if (g0 === 0 || marques[i] >= g0) return -1;
  const g = ++generation[0], W = vue.W, H = vue.H, origine = new Map();
  marques[i] = g; file[0] = i;
  let fin = 1;
  // la part d'abord (libre = 0), puis le chemin par les cellules libres, depuis toute la part (libre = 1)
  for (let libre = 0; libre < 2; libre++) for (let debut = 0; debut < fin; debut++) {
    const c = file[debut], x = c % W, y = (c - x) / W;
    for (let d = 0; d < 8; d++) {
      const u = x + VX[d], v = y + VY[d], j = v * W + u;
      if (u < 0 || v < 0 || u >= W || v >= H || marques[j] === g) continue;
      if (P[j] === JOUEUR && marques[j] >= g0) { if (libre === 1) return origine.get(c) ?? c; continue; }
      if (P[j] !== (libre === 0 ? JOUEUR : 0)) continue;
      marques[j] = g; file[fin++] = j;
      if (libre === 1) origine.set(j, origine.get(c) ?? c);
    }
  }
  return i;
}

/** (Décision 157 m du J3) Le cœur du rang r est-il repu du nutriment k ? Jamais un cœur provisoire : le panneau, sa puce et la bulle parlent du premier. */
export const coeurRepu = (vue, r, k = 0) => vue.coeurs[r * CO_LARGEUR + CO_X] >= 0 && ((vue.coeurs[r * CO_LARGEUR + CO_REPU] >> k) & 1) === 1 && (vue.coeurs[r * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) === 0;

/**
 * (Décision 157 m du J3, défaut N7 du second joueur neuf) La cellule i est-elle d'une part qui vit de son propre cœur provisoire ? Où poser
 * l'Appel qui la recoud : le milieu du plus court passage libre (voisinage de 8 ; ni mur ni autre souche) entre elle et le corps d'un
 * cœur qui n'est pas provisoire. `{ x, y, n }` (n : les cellules libres du passage) ; null sinon, ou sans passage. Une cellule de cette
 * part est tenue par un cœur : la commande y refuse l'Appel (« ton corps y est déjà »), et l'écran le disait.
 */
export function passageVersPart(vue, i) {
  const P = vue.proprio, C = vue.coeurs, W = vue.W, H = vue.H;
  if (!(i >= 0 && i < vue.N) || P[i] !== JOUEUR || !vue.veines || !C) return null;
  preparer(vue.N);
  if (generation[0] >= 0x3fffffff - 2 * CO_LIGNES) { marques.fill(0); generation[0] = 0; }
  // les parts des cœurs provisoires d'abord, puis les corps des autres : un corps qui porte les deux garde la seconde marque
  const debutParts = generation[0] + 1;
  let debutCorps = 0;
  for (let tour = 0; tour < 2; tour++) {
    if (tour === 1) debutCorps = generation[0] + 1;
    for (let c = 0; c < CO_LIGNES; c++) { const h = celluleCoeur(vue, c); if (h >= 0 && ((C[c * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) === 0) === (tour === 1)) marquerCorps(vue, h); }
  }
  const part = marques[i];
  if (part < debutParts || part >= debutCorps) return null;
  const g = ++generation[0], avant = new Map();
  let fin = 0;
  for (let j = 0; j < vue.N; j++) if (P[j] === JOUEUR && marques[j] === part) file[fin++] = j;
  for (let debut = 0; debut < fin; debut++) {
    const c = file[debut], x = c % W, y = (c - x) / W;
    for (let d = 0; d < 8; d++) {
      const u = x + VX[d], v = y + VY[d], j = v * W + u;
      if (u < 0 || v < 0 || u >= W || v >= H || marques[j] === g) continue;
      if (P[j] === JOUEUR && marques[j] >= debutCorps) {
        const passage = [];
        for (let q = c; P[q] === 0; q = avant.get(q)) passage.push(q);
        if (passage.length === 0) continue;   // elles se touchent : le corps se referme seul
        const m = passage[passage.length >> 1];
        return { x: m % W, y: (m - m % W) / W, n: passage.length };
      }
      if (P[j] !== 0) continue;
      marques[j] = g; avant.set(j, c); file[fin++] = j;
    }
  }
  return null;
}

/** Un trou entre deux bras : au plus ces cellules libres ; un détour d'au moins ces pas, par le corps, d'un bord à l'autre. */
export const TROU_MAX = 8, TROU_DETOUR = 24;
// marque les cellules du joueur à TROU_DETOUR − 1 pas au plus de i dans le corps (voisinage de 8 du champ propriétaire : une
// cellule née à ce tic n'a pas encore de veine) ; rend la marque
function marquerProches(vue, i) {
  preparer(vue.N);
  if (generation[0] >= 0x3fffffff) { marques.fill(0); generation[0] = 0; }
  const g = ++generation[0], W = vue.W, H = vue.H, P = vue.proprio;
  marques[i] = g; file[0] = i;
  for (let debut = 0, fin = 1, pas = 1; pas < TROU_DETOUR && debut < fin; pas++) {
    for (const bout = fin; debut < bout; debut++) {
      const c = file[debut], x = c % W, y = (c - x) / W;
      for (let d = 0; d < 8; d++) {
        const u = x + VX[d], v = y + VY[d], j = v * W + u;
        if (u >= 0 && v >= 0 && u < W && v < H && P[j] === JOUEUR && marques[j] !== g) { marques[j] = g; file[fin++] = j; }
      }
    }
  }
  return g;
}
/** Les cellules strictement entre (x0, y0) et (x1, y1), pas à pas, dans leur ordre : des indices. */
function entre(vue, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), l = [];
  for (let k = 1; k < n; k++) l.push(Math.round(y0 + (y1 - y0) * k / n) * vue.W + Math.round(x0 + (x1 - x0) * k / n));
  return l;
}
// le trou de (x0, y0) à (x1, y1) tel qu'il est à cette trame : ses cellules libres et celle du milieu ; null si une autre souche ou un
// mur le coupe, ou s'il est comblé
function trouEntre(vue, x0, y0, x1, y1) {
  const libres = [];
  for (const j of entre(vue, x0, y0, x1, y1)) { const p = vue.proprio[j]; if (p === 0) libres.push(j); else if (p !== JOUEUR) return null; }
  if (libres.length === 0) return null;
  const m = libres[libres.length >> 1];
  return { x0, y0, x1, y1, n: libres.length, x: m % vue.W, y: (m - m % vue.W) / vue.W };
}
/**
 * (Décision 155 f du J3) Le trou qui reste à la cellule i du joueur, où une épingle vient d'être atteinte : la cellule du joueur la
 * plus proche en face, à TROU_MAX cellules libres au plus en ligne droite, que le corps n'atteint pas en moins de TROU_DETOUR
 * pas (l'autre bras, ou une part déliée). `{ x0, y0, x1, y1, n, x, y }` : les deux bords, ses cellules, celle du milieu ; null sans trou.
 */
export function trouPres(vue, i) {
  const W = vue.W, H = vue.H, P = vue.proprio;
  if (!(i >= 0 && i < vue.N) || P[i] !== JOUEUR) return null;
  const g = marquerProches(vue, i), x0 = i % W, y0 = (i - x0) / W;
  let mieux = null, note = Infinity;
  for (let y = Math.max(0, y0 - TROU_MAX - 1); y <= Math.min(H - 1, y0 + TROU_MAX + 1); y++) for (let x = Math.max(0, x0 - TROU_MAX - 1); x <= Math.min(W - 1, x0 + TROU_MAX + 1); x++) {
    const j = y * W + x;
    if (P[j] !== JOUEUR || marques[j] === g) continue;
    const dx = x - x0, dy = y - y0, q = Math.max(Math.abs(dx), Math.abs(dy)) * 1000 + dx * dx + dy * dy;
    if (q >= note || !entre(vue, x0, y0, x, y).every(k => P[k] === 0)) continue;
    const t = trouEntre(vue, x0, y0, x, y);
    if (t !== null) { note = q; mieux = t; }
  }
  return mieux;
}
/** Le même trou, une trame plus tard : null si un bord est mort, si les deux bords se sont rejoints, ou s'il est comblé. */
export function suivreTrou(vue, t) {
  const a = t.y0 * vue.W + t.x0, b = t.y1 * vue.W + t.x1;
  if (vue.proprio[a] !== JOUEUR || vue.proprio[b] !== JOUEUR || marquerProches(vue, a) === marques[b]) return null;
  return trouEntre(vue, t.x0, t.y0, t.x1, t.y1);
}

const ligneAnnonce = () => ({ genre: 0, tAnnonce: 0, tEffet: 0, fin: 0, cible: 0, cx: 0, cy: 0, n: 0, cellules: [-1, -1, -1], etat: 0, decompte: 0 });
/**
 * L'observateur (champ 26) : `{ points, niveau, plafond, finRonde, part, extraction, gains, vigilance, n, annonces }`. part :
 * la part visible (fraction ; le champ la porte en dixièmes de %) ; extraction : S par pouls de référence (le champ en
 * dixièmes) ; annonces : les n annonces non vides, chacune `{ genre, tAnnonce, tEffet, fin, cible, cx, cy, n, cellules,
 * etat, decompte }` (cellules : c0, c1, c2 ; decompte : tEffet − tic, au moins 0).
 */
export function observateurDe(vue, sortie) {
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  if (!Array.isArray(s.annonces) || s.annonces.length < AN_LIGNES) { s.annonces = []; for (let k = 0; k < AN_LIGNES; k++) s.annonces.push(ligneAnnonce()); }
  const O = vue.observateur, A = vue.annonces;
  s.points = O[0]; s.niveau = O[1]; s.plafond = O[2]; s.finRonde = O[3]; s.part = O[4] / 1000; s.extraction = O[5] / 10;
  s.gains = O[6]; s.vigilance = O[7];
  let n = 0;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b] <= 0) continue;
    const l = s.annonces[n++];
    l.genre = A[b]; l.tAnnonce = A[b + 1]; l.tEffet = A[b + 2]; l.fin = A[b + 3]; l.cible = A[b + 4]; l.cx = A[b + 5]; l.cy = A[b + 6];
    l.n = A[b + 7]; l.cellules[0] = A[b + 8]; l.cellules[1] = A[b + 9]; l.cellules[2] = A[b + 10]; l.etat = A[b + 11];
    l.decompte = Math.max(0, l.tEffet - vue.tic);
  }
  s.n = n;
  return s;
}

/**
 * (Lot U1a du J3, U1-4 ; audit M6) Le temps qui reste à une annonce de l'observateur (une ligne d'observateurDe), en tics :
 * annoncée (état 0), jusqu'à son effet (tEffet − tic) ; en cours (état 1 : la lampe allumée), jusqu'à sa fin (fin − tic) ;
 * 0 au-delà. Le panneau Menace et la toile la lisent tous deux : une seule heure à l'écran.
 */
export function resteMenace(a, tic) {
  return Math.max(0, (a.etat === 1 ? a.fin : a.tEffet) - tic);
}

const lignePoussee = () => ({ org: 0, coeur: 0, epingle: 0, reste: 0, fin: 0 });
/** Les Poussées en cours (champ 27) : `{ n, lignes }`, chaque ligne `{ org, coeur, epingle, reste, fin }` (org > 0). */
export function poussees(vue, sortie) {
  const s = liste(sortie, PO_LIGNES, lignePoussee), T = vue.poussees;
  let n = 0;
  for (let r = 0; r < PO_LIGNES; r++) {
    const b = r * PO_LARGEUR;
    if (!(T[b] > 0)) continue;
    const l = s.lignes[n++];
    l.org = T[b]; l.coeur = T[b + 1]; l.epingle = T[b + 2]; l.reste = T[b + 3]; l.fin = T[b + 4];
  }
  s.n = n;
  return s;
}

const ligneCicatrice = () => ({ x: 0, y: 0, rayon: 0, fin: 0 });
/** Les cicatrices (champ 28, à partir de la ligne CI_PREMIERE) : `{ n, lignes }`, chaque ligne `{ x, y, rayon, fin }`. */
export function cicatrices(vue, sortie) {
  const s = liste(sortie, CI_LIGNES, ligneCicatrice), T = vue.mercisCicatrices;
  let n = 0;
  for (let r = 0; r < CI_LIGNES; r++) {
    const b = (CI_PREMIERE + r) * MC_LARGEUR;
    if (T[b] === VIDE) continue;
    const l = s.lignes[n++];
    l.x = T[b]; l.y = T[b + 1]; l.rayon = T[b + 2]; l.fin = T[b + 3];
  }
  s.n = n;
  return s;
}

const ligneMerci = () => ({ org: 0, coeur: 0, fin: 0, attaquant: 0, decompte: 0 });
/** Les cœurs à merci (champ 28, 4 premières lignes) : `{ n, lignes }`, chaque ligne `{ org, coeur, fin, attaquant, decompte }`
 * (decompte : fin − tic, au moins 0). */
export function mercis(vue, sortie) {
  const s = liste(sortie, ME_LIGNES, ligneMerci), T = vue.mercisCicatrices;
  let n = 0;
  for (let r = 0; r < ME_LIGNES; r++) {
    const b = r * MC_LARGEUR;
    if (T[b] === VIDE || T[b] <= 0) continue;
    const l = s.lignes[n++];
    l.org = T[b]; l.coeur = T[b + 1]; l.fin = T[b + 2]; l.attaquant = T[b + 3]; l.decompte = Math.max(0, l.fin - vue.tic);
  }
  s.n = n;
  return s;
}

const ligneStructureAutre = () => ({ org: 0, numero: 0, t: 0, c: 0, x: 0, y: 0, sursis: false, longueur: 0, nx: 0, ny: 0, gisements: 0, cellules: 0 });
/**
 * Les structures des autres souches (champ 32) : `{ n, lignes }`, chaque ligne `{ org, numero, t, c, x, y, sursis, longueur,
 * nx, ny, gisements, cellules }` (t et c décodés du type ; nx, ny : la normale unitaire au squelette à la puce ; gisements :
 * bits des numéros servis ; cellules : celles que la coupe délierait).
 */
export function structuresAutres(vue, sortie) {
  const s = liste(sortie, SA_LIGNES, ligneStructureAutre), T = vue.structuresAutres;
  let n = 0;
  for (let r = 0; r < SA_LIGNES; r++) {
    const b = r * SA_LARGEUR;
    if (T[b] === VIDE || T[b] <= 0) continue;
    const l = s.lignes[n++];
    l.org = T[b]; l.numero = T[b + 1]; l.t = typeDeCode(T[b + 2]); l.c = classeDeCode(T[b + 2]); l.x = T[b + 3]; l.y = T[b + 4];
    l.sursis = sursisDe(T[b + 5]) === 1; l.longueur = longueurDe(T[b + 5]); l.nx = T[b + 6] / 1000; l.ny = T[b + 7] / 1000;
    l.gisements = T[b + 8]; l.cellules = T[b + 9];
  }
  s.n = n;
  return s;
}

const ligneCarte = () => ({ locus: 0, allele: 0, greffe: 0 });
/**
 * La pioche (champ 30) : `{ etat, nombre, cartes, focus, attente, apercus, progression, perte }`. etat : 0 fermée, 1 ouverte,
 * 2 choisie, 3 ouverte et passable (acte II) ; cartes : 5 objets `{ locus, allele, greffe }`, les `nombre` premiers
 * valides ; attente : `{ locus, allele, greffe, case }` de l'expression en attente (une greffe : locus CASE_GREFFE + case,
 * allèle et greffe son numéro ; un allèle : greffe 0, case −1), null sans ; apercus : les 5 × 2 aperçus de carte ; progression du fantôme de carte ; perte
 * de biomasse du lieu (part).
 */
export function piocheDe(vue, sortie) {
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  if (!Array.isArray(s.cartes) || s.cartes.length < 5) { s.cartes = []; for (let k = 0; k < 5; k++) s.cartes.push(ligneCarte()); }
  if (!Array.isArray(s.apercus) || s.apercus.length !== 10) s.apercus = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  if (s.reserveAttente === undefined) Object.defineProperty(s, 'reserveAttente', { value: { locus: -1, allele: -1, greffe: 0, case: -1 }, enumerable: false });
  const P = vue.pioche, A = vue.apercusCartes;
  s.etat = P[0]; s.nombre = P[1];
  for (let k = 0; k < 5; k++) { const b = PI_CARTES + k * PI_CARTE_LARGEUR, c = s.cartes[k]; c.locus = P[b]; c.allele = P[b + 1]; c.greffe = P[b + 2]; }
  s.focus = P[PI_FOCUS];
  // (décision 97 e du J3, lot I3) une greffe en attente : locus CASE_GREFFE + case, allèle son numéro
  if (P[PI_LOCUS_ATTENTE] >= 0) {
    const R = s.reserveAttente, l = P[PI_LOCUS_ATTENTE], g = l >= CASE_GREFFE;
    R.locus = l; R.allele = P[PI_ALLELE_ATTENTE]; R.greffe = g ? R.allele : 0; R.case = g ? l - CASE_GREFFE : -1; s.attente = R;
  }
  else s.attente = null;
  for (let k = 0; k < 10; k++) s.apercus[k] = A[AC_APERCUS + k];
  s.progression = A[AC_PROGRESSION]; s.perte = A[AC_PERTE];
  return s;
}

/** Les marques (champ 33) : `{ lieu, campagne, profil }` : 7 comptes par catégorie (CATEGORIES_MARQUE − 1), du lieu et de la
 * campagne, puis les s_c des 6 catégories de fin. */
export function marquesDe(vue, sortie) {
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  if (!Array.isArray(s.lieu) || s.lieu.length !== 7) s.lieu = [0, 0, 0, 0, 0, 0, 0];
  if (!Array.isArray(s.campagne) || s.campagne.length !== 7) s.campagne = [0, 0, 0, 0, 0, 0, 0];
  if (!Array.isArray(s.profil) || s.profil.length !== PF_LARGEUR) s.profil = [0, 0, 0, 0, 0, 0];
  const M = vue.marques;
  for (let k = 0; k < 7; k++) { s.lieu[k] = M[MA_LIEU + k]; s.campagne[k] = M[MA_CAMPAGNE + k]; }
  for (let k = 0; k < PF_LARGEUR; k++) s.profil[k] = vue.profilFin[k];
  return s;
}

/** (Sprint S1, lot S1-1d, § 3.4) Combien de cœurs du joueur battent dans la trame (champ 11), provisoires compris. */
export function coeursVivants(vue) {
  let n = 0;
  for (let r = 0; r < CO_LIGNES; r++) if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0) n++;
  return n;
}

// ---------------------------------------------------------------- l'acte II (cahier du jalon 3, partie 5 ; lot I1, J3-85)

/**
 * Les nutriments en jeu dans la trame (K, de 1 à 3) : la trame n'écrit le plafond du trésor d'un cœur (champ 11,
 * CO_PLAFOND + k) que pour les nutriments du monde (k < K, trame.js), 0 au-delà ; K est donc 1 plus le plus grand k dont
 * un cœur vivant a un plafond positif. Sans cœur : 1 (S seul). Lecture du lot I1 (la trame n'a pas de champ K).
 */
export function nutrimentsEnJeu(vue) {
  const C = vue.coeurs;
  let K = 1;
  for (let r = 0; r < CO_LIGNES; r++) {
    const b = r * CO_LARGEUR;
    if (C[b + CO_X] < 0) continue;
    for (let k = K; k < 3; k++) if (C[b + CO_PLAFOND + k] > 0) K = k + 1;
  }
  return K;
}

/**
 * Ce que l'écran lit d'une cellule aux champs 36 et 37 : `{ mt, sat, stock, type, attente }` (mt[1], satisfaction en P,
 * stock de P ; type de tissu, bits 0 à 2 ; attente, le bit 7 : un changement de type en attente). 0 et faux hors des
 * cellules vivantes du joueur, et partout à K = 1. Rend `sortie` (remplie ; un objet neuf sans elle), ou null hors de la
 * maille.
 */
export function celluleActe2(vue, i, sortie) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return null;
  const s = sortie !== undefined && sortie !== null ? sortie : {}, c = vue.cellulesP, t = vue.tissus[i];
  s.mt = c[CP_LARGEUR * i + CP_MT]; s.sat = c[CP_LARGEUR * i + CP_SAT]; s.stock = c[CP_LARGEUR * i + CP_STOCK];
  s.type = t & TI_TYPE; s.attente = (t & TI_ATTENTE) !== 0;
  return s;
}

/**
 * La Retenue de la ligne `rang` du champ 7 (champ 38, ligne pour ligne) : `{ rang, numero, cran, plafond, colonie,
 * equilibre, epuisement, prevu }` (numero : GI_NUMERO, le numéro du gisement dans le lieu, celui de la commande
 * `retenue` ; cran 0 Cueillir, 1 Récolter, 2 Piller ; plafond en P par pouls, −1 sans plafond ; colonie N ; équilibre N*
 * au rythme prévu, −1 s'il n'existe pas ; épuisement en pouls, −1 jamais ; prévu en P par pouls), ou null sans colonie
 * (RE_CRAN < 0) ou hors des 32 lignes. Rend `sortie` remplie, ou un objet neuf.
 */
export function retenueDe(vue, rang, sortie) {
  if (!((rang | 0) === rang && rang >= 0 && rang < RE_LIGNES)) return null;
  const R = vue.retenue, b = RE_LARGEUR * rang;
  if (!(R[b + RE_CRAN] >= 0) || vue.gisements[GI_LARGEUR * rang + GI_NUMERO] < 0) return null;
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  s.rang = rang; s.numero = vue.gisements[GI_LARGEUR * rang + GI_NUMERO];
  s.cran = R[b + RE_CRAN]; s.plafond = R[b + RE_PLAFOND]; s.colonie = R[b + RE_COLONIE]; s.equilibre = R[b + RE_EQUILIBRE];
  s.epuisement = R[b + RE_EPUISEMENT]; s.prevu = R[b + RE_PREVU];
  return s;
}

/**
 * (Décision 82 d du J3, tâche I1b) N* du cran `cran` (0 Cueillir, 1 Récolter, 2 Piller) sur la colonie de la ligne `rang`
 * du champ 7 (champ 38, RE_EQ_0 + cran ; −1 s'il n'existe pas), ou null sans colonie, hors des 32 lignes ou des crans.
 */
export function equilibreCran(vue, rang, cran) {
  if (!((rang | 0) === rang && rang >= 0 && rang < RE_LIGNES) || !(cran === 0 || cran === 1 || cran === 2)) return null;
  const R = vue.retenue, b = RE_LARGEUR * rang;
  if (!(R[b + RE_CRAN] >= 0) || vue.gisements[GI_LARGEUR * rang + GI_NUMERO] < 0) return null;
  return R[b + RE_EQ_0 + cran];
}

/**
 * (Lot I3, J3-85) ι du Phage sur la cellule i (champ 40 : octet / PH_ECHELLE ; 0 sur une cellule cachée, sans organisme,
 * ou hors de la maille).
 */
export function iotaDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return 0;
  return vue.phage[i] / PH_ECHELLE;
}

/** Une annonce de ce `genre` et de cette `cible` (champ 24) est-elle une coupe contre toi, portée par la cellule où elle se montre ? */
export const seTranche = (genre, cible) => genre === GENRES_INTENTION.coupeEtrangere && cible === -JOUEUR;
/** Jusqu'où l'on cherche les cellules d'un organe autour de sa place. */
const AUTOUR_ORGANE = 12, voisinSite = {}, TISSU_ORGANE = 1;
/**
 * (Lot T3-6, décisions 276 b et 279 d) L'organe voué de la ligne `rang` du champ 41, compté sur la carte : `{ faites, cellules, garde }`, ses cellules déjà d'organe, elles et celles qui doivent le devenir (champ 37), et le P
 * qu'elles portent (champ 36). Une cellule est à l'organe voué le plus proche.
 */
export function organeCompte(vue, rang) {
  const r = { faites: 0, cellules: 0, garde: 0 }, G = vue.sitesOrgane, b = rang * SG_LARGEUR, X = G[b + SG_X], Y = G[b + SG_Y], autres = [];
  for (let q = 0; q < SG_LIGNES; q++) { const s = q === rang ? null : siteDe(vue, q, voisinSite); if (s !== null && s.vocation > 0) autres.push([s.x, s.y]); }
  for (let y = Math.max(0, Y - AUTOUR_ORGANE); y <= Math.min(vue.H - 1, Y + AUTOUR_ORGANE); y++) for (let x = Math.max(0, X - AUTOUR_ORGANE); x <= Math.min(vue.W - 1, X + AUTOUR_ORGANE); x++) {
    const i = y * vue.W + x, t = vue.tissus[i], d = (x - X) * (x - X) + (y - Y) * (y - Y); if (vue.proprio[i] !== JOUEUR || ((t & TI_TYPE) !== TISSU_ORGANE && (t & TI_ATTENTE) === 0)) continue;
    if (autres.some(([u, v]) => (x - u) * (x - u) + (y - v) * (y - v) < d)) continue;
    r.cellules++; r.garde += (t & TI_TYPE) === TISSU_ORGANE ? vue.cellulesP[CP_LARGEUR * i + CP_STOCK] : 0; if ((t & TI_TYPE) === TISSU_ORGANE) r.faites++;
  }
  return r;
}

/**
 * (Lot I3, J3-85) Le site d'organe de la ligne `rang` du champ 41, en clair : `{ rang, piste, type, x, y, maturite,
 * vocation, etat, construit, cartes, scores, finVerrou, ferme, soin, troisieme }` (cartes : les codes des vocations
 * offertes, dans l'ordre ; scores : leurs scores × 1 000), ou null pour une ligne vide (−1 en colonne piste et 0 ailleurs)
 * ou hors des 32 lignes. Un site fabriqué sans piste (−1 en colonne piste, essais et scènes) a une place ou un type non nuls :
 * il est lu (Choix du lot I3 ; écart 4 du lot E4). Une ligne de piste 0 est vide aussi : la logique numérote les
 * structures à partir de 1 (structures/suivi.js), et une trame fabriquée sans sites porte 0 partout. Rend `sortie`
 * remplie, ou un objet neuf.
 */
export function siteDe(vue, rang, sortie) {
  if (!((rang | 0) === rang && rang >= 0 && rang < SG_LIGNES)) return null;
  const G = vue.sitesOrgane, b = rang * SG_LARGEUR;
  if (G[b + SG_PISTE] === 0) return null;
  if (G[b + SG_PISTE] === -1) {
    let vide = true;
    for (let c = 1; c < SG_LARGEUR; c++) if (G[b + c] !== 0) { vide = false; break; }
    if (vide) return null;
  }
  const s = sortie !== undefined && sortie !== null ? sortie : {};
  if (!Array.isArray(s.cartes)) s.cartes = [];
  if (!Array.isArray(s.scores)) s.scores = [];
  s.rang = rang; s.piste = G[b + SG_PISTE]; s.type = G[b + SG_TYPE]; s.x = G[b + SG_X]; s.y = G[b + SG_Y];
  s.maturite = G[b + SG_MATURITE]; s.vocation = G[b + SG_VOCATION]; s.etat = G[b + SG_ETAT]; s.construit = G[b + SG_CONSTRUIT];
  s.cartes.length = 0; s.scores.length = 0;
  for (let k = 0; k < 3; k++) if (G[b + SG_CARTES + k] > 0) { s.cartes.push(G[b + SG_CARTES + k]); s.scores.push(G[b + SG_SCORES + k]); }
  s.finVerrou = G[b + SG_VERROU];
  const d = G[b + SG_DRAPEAUX];
  s.ferme = (d & SG_FERME) !== 0; s.soin = (d & SG_SOIN) !== 0; s.troisieme = (d & SG_TROISIEME) !== 0;
  return s;
}

/**
 * (Lot I3, partie 5 § 3.1) La cellule de l'Appel de soin (Nourrir d'abord) du site de la ligne `rang` du champ 41 : la
 * cellule du corps (propriétaire JOUEUR) de la structure du site — au champ 4, le rang de la ligne du champ 15 qui porte
 * sa piste (numéro) et son type — la plus proche de la place du site (x, y), à égalité le plus petit indice ; pour un site
 * sans piste, ou dont la structure n'est pas au champ 15, la place du site si c'est une cellule du corps. −1 sinon.
 * Choix du lot I3 : la trame ne porte pas l'empreinte d'un site (128 cellules au plus de la piste, sites-organe.js), et la
 * logique tient le soin quand l'épingle est sur une cellule de l'empreinte ; le champ 4 ne porte qu'un rang par cellule.
 */
export function cibleSoin(vue, rang) {
  const G = vue.sitesOrgane, b = rang * SG_LARGEUR;
  if (siteDe(vue, rang, celluleSite) === null) return -1;
  const W = vue.W, sx = G[b + SG_X], sy = G[b + SG_Y], piste = G[b + SG_PISTE], type = G[b + SG_TYPE];
  let r = -1;
  if (piste > 0) for (let k = 0; k < ST_LIGNES; k++) {
    const q = k * ST_LARGEUR;
    if (vue.structures[q + ST_NUMERO] === piste && (vue.structures[q + ST_TYPE] & 15) === type) { r = k; break; }
  }
  let meilleure = -1, dMin = Infinity;
  if (r >= 0) for (let i = 0; i < vue.N; i++) {
    if (vue.structure[i] !== r + 1 || vue.proprio[i] !== JOUEUR) continue;
    const x = i % W, y = (i - x) / W, d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
    if (d < dMin) { dMin = d; meilleure = i; }
  }
  if (meilleure >= 0) return meilleure;
  if (!(sx >= 0 && sy >= 0 && sx < W && sy < vue.H)) return -1;
  return vue.proprio[sy * W + sx] === JOUEUR ? sy * W + sx : -1;
}
const celluleSite = {};

/** Le pouls de l'écran, en tics. */
const POULS_FAIM = 60;
/**
 * (décision 157 e, défaut N3 du second joueur neuf de S1-1) Un cœur en place depuis 3 pouls sans sucre de trop, dans un corps qui
 * gagne : le corps pousse, le sucre part au front ; rien ne manque, et rien ne s'annonce (« Le sucre n'arrive pas » se lisait
 * 102 fois sur 119 à l'Éveil, le Trésor montant).
 */
export const FAIM_MUETTE = -2;
/**
 * (Décision 186 b) Les pas qui restent au cœur du rang `r` que le joueur envoie quelque part ; 0 sans ordre en cours. (Décision 230 a, lot T3-1) Jusqu'à sa cible, au-delà de son corps compris, lus
 * au champ 60 ; une trame qui ne le remplit pas (les cartes d'essai), au champ 52. Forme d'avant : le champ 52 seul, 80 pas au plus, et 0 d'un cœur qui attend.
 */
export function ordreDuCoeur(vue, r) {
  const T = vue.trajets, t = r * TJ_LARGEUR; if (T !== undefined && T[t + TJ_ETAT] !== 0) return r === 0 && borne.vue === vue && borne.tic === vue.tic && borne.coeur > 0 ? borne.coeur : T[t + TJ_PAS] + T[t + TJ_AU_DELA];
  const C = vue.chemins, b = r * CM_LARGEUR;
  return C !== undefined && (C[b + CM_PREMIER] & CM_ORDONNE) !== 0 ? C[b + CM_PAS] : 0;
}
/**
 * (Décision 242 a 4, lot T3-1) Là où ton premier cœur sort du lieu, la partie est gagnée : les pas d'après ne se feront pas, et aucun compte ne les dit. Écrit par creerSortie (reperes.js), pour cette trame : les
 * pas de son trajet jusque là, et ceux de l'aperçu ; −1, il n'en sort pas. Ailleurs qu'au dédale, rien n'est écrit et rien ne change.
 */
export function bornerTrajets(vue, coeur, apercu) { borne.vue = vue; borne.tic = vue.tic; borne.coeur = coeur; borne.apercu = apercu; }
const borne = { vue: null, tic: -1, coeur: -1, apercu: -1 };
/** Ce qui reste au trajet de l'aperçu une fois les `pas` de ton corps faits (TJ_AU_DELA), la sortie comprise. */
export function auDelaApercu(vue, pas) {
  if (vue.trajets === undefined) return 0; const n = vue.trajets[TJ_APERCU * TJ_LARGEUR + TJ_AU_DELA];
  return borne.vue === vue && borne.tic === vue.tic && borne.apercu >= pas ? Math.min(n, borne.apercu - pas) : n;
}
/** (Décision 230 a) Le cœur du rang `r` est-il au bout de ton corps, son ordre plus loin ? Il attend que ton corps avance. */
export const coeurAttendCorps = (vue, r) => vue.trajets !== undefined && vue.trajets[r * TJ_LARGEUR + TJ_ETAT] === ETATS_TRAJET.attend;
const coupure = { vue: null, tic: -1, r: -1, dit: 0 };   // (la dernière lue : l'étiquette, la feuille et la phrase d'une image la partagent)
/**
 * (T3-1, jugement 3 de 230) Le cœur du rang `r` attend-il au bout d'un morceau coupé de ton corps ? 0 non ; 1 oui, et [Relier] peut joindre les deux (relier.js, RELIER_MAX cellules libres au plus) ; 2 oui,
 * et il ne le peut pas. Coupé : une autre part de ton corps, de cinq cellules au moins (190 e), est plus grosse que la sienne ; sinon c'est elle qui est coupée de lui, et « Bras coupé » le dit.
 */
export function coeurCoupe(vue, r) {
  if (!coeurAttendCorps(vue, r)) return 0;
  if (coupure.vue !== vue || coupure.tic !== vue.tic || coupure.r !== r) { coupure.vue = vue; coupure.tic = vue.tic; coupure.r = r; coupure.dit = lireCoupure(vue, celluleCoeur(vue, r)); }
  return coupure.dit;
}
/** (Décision 261 b) L'Appel qui le fait repartir : là où il va, à APPEL_LOIN pas au plus de son bras ; un ordre à APPEL_PRES cases ou moins de là, ton corps y vient déjà. Posé, il repart dans la minute (docs/v2/s1/lot-t3-5.md, § 7). */
export const APPEL_LOIN = 12, APPEL_PRES = 5;
/** Où appeler ton corps pour ton cœur du rang `r`, qui l'attend au bout de son bras : `{ x, y }` ; null s'il n'attend pas, s'il en est coupé (Relier, ou l'autre part), sans un Appel libre, ou si un ordre y tire déjà. */
export function ouAppeler(vue, r) {
  if (!coeurAttendCorps(vue, r) || !(vue.jetons[JE_LIBRES] > 0) || coeurCoupe(vue, r) !== 0) return null;
  const T = vue.trajets, t = r * TJ_LARGEUR, n = Math.min(APPEL_LOIN, T[t + TJ_AU_DELA], TJ_CHEMIN), E = vue.epingles, O = vue.ordres; let x = vue.coeurs[r * CO_LARGEUR + CO_X], y = vue.coeurs[r * CO_LARGEUR + CO_Y];
  for (let k = 0; k < n; k++) { const d = (T[t + TJ_PREMIER + ((k / PAS_PAR_ENTIER) | 0)] >> (3 * (k % PAS_PAR_ENTIER))) & 7; x += PAS_X[d]; y += PAS_Y[d]; }
  if (n <= 0 || vue.proprio[y * vue.W + x] !== PROPRIO_LIBRE) return null;
  const pres = (u, v) => Math.abs(u - x) <= APPEL_PRES && Math.abs(v - y) <= APPEL_PRES;
  for (let e = 0; e < EP_LIGNES; e++) {
    const b = e * EP_LARGEUR, o = e * OR_LARGEUR; if (E[b + EP_NUMERO] === VIDE || E[b + EP_TYPE] === TYPE_MORSURE) continue;
    if (pres(E[b + EP_X], E[b + EP_Y])) return null;
    if (E[b + EP_TYPE] === TYPES_EPINGLE.route) for (let j = 0; j < O[o + OR_NB_JALONS]; j++) if (pres(O[o + OR_X1 + 2 * j], O[o + OR_X1 + 2 * j + 1])) return null;
  }
  return { x, y };
}
/** Le premier de tes cœurs qui attend ton corps : où l'appeler, ou null. */
export function appelerIci(vue) { for (let r = 0; vue.trajets !== undefined && r < CO_LIGNES; r++) { const c = ouAppeler(vue, r); if (c !== null) return c; } return null; }
const PART_MIN = 5;
function lireCoupure(vue, h) {
  if (h < 0 || !vue.veines) return 0;
  preparer(vue.N); if (generation[0] >= 0x3fffffff - vue.N) { marques.fill(0); generation[0] = 0; }
  const { W, H, N, proprio: P } = vue, sien = marquerCorps(vue, h); let gros = Math.max(PART_MIN - 1, generation[1]), autre = 0;
  for (let i = 0; i < N; i++) if (P[i] === JOUEUR && marques[i] < sien) { const g = marquerCorps(vue, i); if (generation[1] > gros) { gros = generation[1]; autre = g; } }
  if (autre === 0) return 0;
  // le plus court trou entre les deux, par les cellules libres ; un coin de mur ou d'une rivale ferme une diagonale. Collées, elles se referment seules
  const vues = ++generation[0]; let fin = 0, debut = 0; for (let i = 0; i < N; i++) if (marques[i] === sien) file[fin++] = i;
  for (let n = 0; debut < fin; n++) for (const bord = fin; debut < bord; debut++) {
    const c = file[debut], x = c % W, y = (c - x) / W;
    for (let d = 0; d < 8; d++) {
      const u = x + VX[d], v = y + VY[d], j = v * W + u; if (u < 0 || v < 0 || u >= W || v >= H || (d >= 4 && (P[y * W + u] > JOUEUR || P[v * W + x] > JOUEUR))) continue;
      if (P[j] === JOUEUR && marques[j] === autre) return n === 0 ? 0 : n <= RELIER_MAX ? 1 : 2;
      if (P[j] === 0 && marques[j] !== vues) { marques[j] = vues; file[fin++] = j; }
    }
  }
  return 2;
}
/** (T2b-4, 206 b) Dans combien de tics part le cœur du rang `r` dont marcheDuCoeur dit le départ (champ 48) ; − 1 sans date. */
export function departDuCoeur(vue, r) {
  const T = vue.echeances, C = vue.coeurs, c = r * CO_LARGEUR;
  for (let l = 0; T !== undefined && l < EC_LIGNES; l++) { const b = l * EC_LARGEUR; if (T[b + EC_GENRE] === GENRES_ECHEANCE.faim && T[b + EC_X] === C[c + CO_X] && T[b + EC_Y] === C[c + CO_Y]) return T[b + EC_EFFET] < 0 ? -1 : Math.max(0, T[b + EC_EFFET] - vue.tic); }
  return -1;
}
/** Le même départ, en secondes (208 b, 5 : le même chiffre à son signe, à sa feuille et au carnet) ; undefined sans date. */
export const departEnSecondes = (vue, r) => { const t = departDuCoeur(vue, r); return t < 0 ? undefined : Math.max(1, Math.ceil(t / 10)); };
/**
 * (décisions 155 c, 157 e) Ce que la faim du cœur du rang `r` (champ 11) va donner, lu à son échéance (champ 48) : −1, il reste en
 * place et ton corps perd ; sinon les pouls avant son premier pas (0 : il marche, sa cible est au champ 11) ; null, rien à
 * dire : aucune faim, moins de 3 pouls de faim d'un cœur qui n'ira nulle part ; FAIM_MUETTE, le corps gagne. (Décision 181 b) La première faim ne
 * date rien : une fois sur deux, elle retombe au pouls suivant, et le départ annoncé n'avait pas lieu ; il se dit dès la deuxième de suite. (Décision
 * 186 b) null aussi pendant un ordre : il va où le joueur l'envoie (ordreDuCoeur), et la règle ne le fait plus partir de lui-même.
 */
export function marcheDuCoeur(vue, r) {
  const T = vue.echeances, C = vue.coeurs, c = r * CO_LARGEUR;
  if (T === undefined || !(C[c + CO_FAIM] > 0) || (C[c + CO_REPU] & REPU_PROVISOIRE) !== 0 || ordreDuCoeur(vue, r) > 0) return null;   // (157 m : le second cœur ne parle pas à la place du premier)
  for (let l = 0; l < EC_LIGNES; l++) {
    const b = l * EC_LARGEUR;
    if (T[b + EC_GENRE] !== GENRES_ECHEANCE.faim || T[b + EC_X] !== C[c + CO_X] || T[b + EC_Y] !== C[c + CO_Y]) continue;
    if (T[b + EC_EFFET] < 0) return T[b + EC_ETAT] >= 3 ? (Math.round(vue.bilan[BI_SURPLUS]) > 0 ? FAIM_MUETTE : -1) : null;
    if (C[c + CO_FAIM] < 2) return null;
    return T[b + EC_ETAT] >= 3 && C[c + CO_CIBLE_X] >= 0 ? 0 : Math.max(1, Math.ceil((T[b + EC_EFFET] - vue.tic) / POULS_FAIM));
  }
  return null;
}
