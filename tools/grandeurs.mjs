// PLASMODE v2 — les grandeurs des chroniques, définies une fois sur le monde (cahier du jalon 2, § 5.8 ; J2-51, part du
// lot L). Chaque fonction lit le monde sous Node (mondeDe(partie)) et rend la grandeur de la colonne « Grandeurs » des
// chroniques du § 4, dans le nom et l'unité du champ d'observer() que le § 5.8 lui donne, pour que J2-51 compare l'écran
// (observer(vue, écran), tiré de la trame seule) à ce que le monde dit. Rien n'est écrit dans le monde : aucune fonction
// n'y touche, et l'outil ne joue pas dans le tic (il alloue librement ; aucun état neuf).
//
// Conventions :
// - `o` est le numéro d'organisme (1 : le joueur, par défaut) ; les gisements portent leur numéro du lieu (numéro du
//   monde − 1), comme la trame ; le tic des grandeurs est celui de la dernière trame, monde.tic − 1 (0 avant le premier).
// - Les valeurs sont celles du monde, en nombres à double précision ; la trame en range certaines en Float32 : la
//   comparaison de J2-51 compare alors à Math.fround de la valeur d'ici (comparer, plus bas).
// - Distance d'écran (§ 2.2 ; vue-ecran.js) : chanfrein 5-7 sur les pas nominaux, b = 0 ; les murs bloquent ; une cellule
//   d'un autre organisme bloque si elle est révélée à l'organisme dont on mesure la distance (ce que son écran montre ;
//   option `masque: false` : toutes) ; un pas en diagonale est fermé si une de ses deux cellules de coin bloque ; les
//   sources sont les cellules vivantes de l'organisme ; la distance en cellules vaut d/5. Une cible bloquée par une
//   cellule étrangère prend la distance de sa voisine la plus proche plus un pas (5 ou 7), comme observer.js ; un mur
//   n'est jamais atteint (Infinity). La cible d'une tache ou d'un gisement est son centre (« Celles du J1 », § 4.7 du
//   cahier du jalon 1) ; celle d'une structure, ses cellules.
//
// Hors de l'outil (rapport du lot L, tâche 6 ; décision 77 f : sorti du § 5.8 au J2, rapporté au J3) : « longueur et entretien d'un bras » (le squelette de la
// dernière passe et l'entretien par cellule ne sont pas gardés dans le monde) ; l'addition du fantôme se lit sur la poignée
// du fantôme (fantome(F)), non sur le monde.

import { ouverte } from '../src/logique/monde.js';
import { gisementRevele, tache } from '../src/logique/sol.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { puceCellules } from '../src/logique/lieux/regle.js';
import { TYPES, NT } from '../src/logique/structures/types.js';
import { E_INIT, E_NPISTES, E_TB, M, NF, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A } from '../src/logique/structures/etat.js';
import { TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_EXPLORATRICES, TB_APERCU_GARDE, NOMS_TYPES_EPINGLE, GENRES_ANNONCE, GENRES_INTENTION } from '../src/logique/trame-format.js';
import { LIBRE, PRIS, IMMOBILISE, VERROUILLE, TYPE_MORSURE } from '../src/logique/intention.js';
import { RENDRE } from '../src/logique/parametres.js';
import { TENU_MIN } from '../src/logique/lieux/regle.js';
import { CLASSES } from '../src/interface/textes/eveil.js';
import { mondeDe } from '../src/jeu/partie.js';
import { resultatFantome } from '../src/jeu/fantome.js';
import { OBJECTIFS, TI_ATTENTE } from '../src/logique/trame-format.js';
import { SITES_MAX, SO_LARGEUR, S_OCCUPE, S_TYPE, S_NUM, S_X, S_Y, S_MATURITE, S_VOCATION, S_ETAT, S_CONSTRUIT, S_CARTE, S_SCORE_CARTE, S_VERROU, S_DRAPEAUX, DR_FERME, DR_SOIN, DR_TROISIEME } from '../src/logique/organes/sites-organe.js';
import { CRANS_POULS, CRAN_DEPART, RETENUE_LIGNES, SU_PREVU, SU_EPUISEMENT, SUIVI_LARGEUR, equilibreColonie } from '../src/logique/retenue.js';

const LOIN = 0x3fffffff, PAS = 5, DIAGONALE = 7;
// 1 − e^−3 (rendre.js : écrit en littéral, Math.exp n'étant pas tenu pour déterministe)
const UN_MOINS_E_M3 = 0.950212931632136;
// les 8 pas (monde.js) : 0 E, 1 O, 2 S, 3 N, puis 4 SE, 5 NO, 6 SO, 7 NE
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// la direction (monde.js) de l'arête « avant » c : E, S, SE, SO
const DIRECTION_ARETE = [0, 2, 4, 6];
const NOMS_GENRES_ANNONCE = [], NOMS_INTENTION = [];
for (const [nom, code] of Object.entries(GENRES_ANNONCE)) NOMS_GENRES_ANNONCE[code] = nom;
for (const [nom, code] of Object.entries(GENRES_INTENTION)) NOMS_INTENTION[code] = nom.startsWith('appel') ? 'appel' : nom;

/** Le tic des grandeurs : celui de la dernière trame (monde.tic − 1, 0 avant le premier tic). */
export const ticDe = monde => (monde.tic > 0 ? monde.tic - 1 : 0);
const organisme = (monde, o) => (o >= 1 && o < monde.organismes.length ? monde.organismes[o] : null);
const xy = (monde, i) => [i % monde.L, (i / monde.L) | 0];

// ---------------------------------------------------------------------------------------------- distance d'écran

/**
 * La distance d'écran (voir l'en-tête), en cinquièmes, de chaque cellule aux cellules vivantes de l'organisme o, dans un
 * Int32Array de N valeurs (LOIN là où rien n'arrive). `masque` : true (défaut), une cellule étrangère ne bloque que si
 * elle est révélée à o ; false, toutes bloquent.
 */
export function distancesOrganisme(monde, o, { masque = true } = {}) {
  const { L: W, H, N, proprio, mur } = monde, org = organisme(monde, o), revele = masque && org !== null ? org.revele : null;
  const bloque = new Uint8Array(N), dist = new Int32Array(N).fill(LOIN);
  for (let i = 0; i < N; i++) bloque[i] = mur[i] !== 0 || (proprio[i] !== 0 && proprio[i] !== o && (revele === null || revele[i] === 1)) ? 1 : 0;
  const seaux = Array.from({ length: 8 }, () => []);
  let attente = 0;
  for (let i = 0; i < N; i++) if (proprio[i] === o) { dist[i] = 0; seaux[0].push(i); attente++; }
  for (let d = 0; attente > 0; d++) {
    const s = seaux[d & 7]; seaux[d & 7] = [];
    attente -= s.length;
    for (const i of s) {
      if (dist[i] !== d) continue;
      const y = (i / W) | 0, x = i - y * W;
      for (let v = 0; v < 8; v++) {
        const nx = x + VX[v], ny = y + VY[v];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (bloque[j] === 1) continue;
        if (v >= 4 && (bloque[y * W + nx] === 1 || bloque[ny * W + x] === 1)) continue;
        const nd = d + (v < 4 ? PAS : DIAGONALE);
        if (nd >= dist[j]) continue;
        dist[j] = nd; seaux[nd & 7].push(j); attente++;
      }
    }
  }
  return { dist, bloque };
}

/**
 * La distance d'écran, en cellules, de l'organisme o à la plus proche des cellules `cellules` (indices) ; Infinity sans
 * cible atteignable. Une cible étrangère bloquante : sa voisine la plus proche plus un pas ; un mur : jamais atteint.
 */
export function distanceA(monde, o, cellules, options = {}) {
  if (cellules.length === 0) return Infinity;
  const { dist, bloque } = options.distances ?? distancesOrganisme(monde, o, options), { L: W, H, N, mur } = monde;
  let best = LOIN;
  for (const i of cellules) {
    if (!(Number.isInteger(i) && i >= 0 && i < N) || mur[i] !== 0) continue;
    if (bloque[i] === 0) { if (dist[i] < best) best = dist[i]; continue; }
    const y = (i / W) | 0, x = i - y * W;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const d = dist[ny * W + nx];
      if (d < LOIN && d + (v < 4 ? PAS : DIAGONALE) < best) best = d + (v < 4 ? PAS : DIAGONALE);
    }
  }
  return best >= LOIN ? Infinity : best / 5;
}

/** La distance d'écran de l'organisme o au centre du gisement `numero` (numéro du lieu). */
export function distanceGisement(monde, o, numero, options = {}) {
  const f = monde.etat.gisements[numero + 1];
  if (f === undefined) throw new RangeError(`grandeurs : gisement ${numero} inconnu`);
  return distanceA(monde, o, [f.y * monde.L + f.x], options);
}

/** La distance d'écran de l'organisme o au centre de la tache floue du gisement `numero` (numéro du lieu ; sol.js, tache). */
export function distanceTache(monde, o, numero, options = {}) {
  const t = tache(monde, numero + 1);
  if (!(t.cx >= 0 && t.cy >= 0 && t.cx < monde.L && t.cy < monde.H)) return Infinity;
  return distanceA(monde, o, [t.cy * monde.L + t.cx], options);
}

// ---------------------------------------------------------------------------------------------- taches et flocons

/** Les taches floues que l'organisme o voit (§ 5.8, celles du J1) : gisements non révélés à o, hors sansTache. */
export function taches(monde, o = 1) {
  const G = monde.etat.gisements, st = monde.etatJ2 !== undefined ? monde.etatJ2.sansTache : null, org = organisme(monde, o), r = [];
  for (let g = 1; g < G.length; g++) {
    if (org !== null && gisementRevele(monde, g, org)) continue;
    if (st !== null && st[g] === 1) continue;
    const t = tache(monde, g);
    r.push({ numero: g - 1, cx: t.cx, cy: t.cy, rayon: t.rayon, classe: CLASSES[t.classe] });
  }
  return r;
}

/**
 * Le compte, par gisement (numéro du monde), des cellules de l'organisme o reliées à un de ses cœurs non provisoires
 * (parcours des pas ouverts entre ses cellules, coeur.js et regle.js), et tenu[g] : au moins TENU_MIN (8) cellules sur un
 * gisement non vide (§ 3.10.9).
 */
export function tenus(monde, o = 1) {
  const org = organisme(monde, o), G = monde.etat.gisements, compte = new Int32Array(G.length), tenu = new Uint8Array(G.length);
  if (org === null) return { compte, tenu };
  const { proprio, voisin, gisement, N } = monde, vu = new Uint8Array(N), file = [];
  for (const C of org.etat.coeurs ?? []) {
    const c = C.cellule;
    if (C.provisoire !== 0 || !(c >= 0) || proprio[c] !== o || vu[c] === 1) continue;
    vu[c] = 1; file.push(c);
  }
  for (let a = 0; a < file.length; a++) {
    const i = file[a];
    compte[gisement[i]]++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== o || vu[j] === 1 || !ouverte(monde, i, d)) continue;
      vu[j] = 1; file.push(j);
    }
  }
  for (let g = 1; g < G.length; g++) tenu[g] = compte[g] >= TENU_MIN && G[g].reste > 0 ? 1 : 0;
  return { compte, tenu };
}

/** Les gisements révélés à l'organisme o (flocons) : reste, reste initial, débit du dernier pouls, rayon et tenu. */
export function flocons(monde, o = 1) {
  const G = monde.etat.gisements, org = organisme(monde, o), lieu = monde.etat.lieu, { tenu } = tenus(monde, o), r = [];
  if (org === null) return r;
  for (let g = 1; g < G.length; g++) {
    if (!gisementRevele(monde, g, org)) continue;
    const f = G[g];
    r.push({ numero: g - 1, x: f.x, y: f.y, reste: f.reste, resteInitial: f.initial, debit: lieu ? lieu.gisements.debit[g] : 0, rayon: f.rayon, tenu: tenu[g] === 1 });
  }
  return r;
}

// ---------------------------------------------------------------------------------------------- jetons et épingles

/**
 * Les jetons de l'organisme o (champs 9 et 10, § 3.10.3 et § 3.10.4) : libres, pris, verrouillés, immobilisés ; la plus
 * proche fin de verrou (prochainLibre) et d'immobilisation datée (finImmobilisation), −1 sans ; les cibles en attente ;
 * la cause de chaque jeton (0, ou 1 Poussée, 2 coupe étrangère, 3 Morsure).
 */
export function jetons(monde, o = 1) {
  const org = organisme(monde, o), J = org !== null ? org.etat.jetons : [], C = org !== null ? org.etatJ2.jetons : [];
  const s = { libres: 0, pris: 0, verrouilles: 0, immobilises: 0, prochainLibre: -1, finImmobilisation: -1, attentes: [], causes: [] };
  for (let j = 0; j < J.length; j++) {
    const t = J[j];
    if (t.etat === LIBRE) s.libres++;
    else if (t.etat === PRIS) s.pris++;
    else if (t.etat === VERROUILLE) { s.verrouilles++; if (t.fin >= 0 && (s.prochainLibre < 0 || t.fin < s.prochainLibre)) s.prochainLibre = t.fin; }
    else if (t.etat === IMMOBILISE) { s.immobilises++; if (t.fin >= 0 && (s.finImmobilisation < 0 || t.fin < s.finImmobilisation)) s.finImmobilisation = t.fin; }
    if (t.x >= 0) s.attentes.push({ x: t.x, y: t.y, type: t.type });
    s.causes.push(C[j] !== undefined ? C[j].cause : 0);
  }
  return s;
}

/** Les épingles de l'organisme o : numéro, cible, type ('gisement', 'etendue', 'morsure'…), âge en tics. */
export function epingles(monde, o = 1) {
  const org = organisme(monde, o), tic = ticDe(monde);
  if (org === null) return [];
  return org.etat.intentions.map(p => ({ numero: p.n, x: p.x, y: p.y, type: p.type === TYPE_MORSURE ? 'morsure' : NOMS_TYPES_EPINGLE[p.type] ?? null, age: tic - p.t0 }));
}

// ---------------------------------------------------------------------------------------------- structures

const visible = (Pi, b) => Pi[b + P_CONFIRME] !== 0 && Pi[b + P_LATENT] === 0 && Pi[b + P_ETEINTE] === 0;

// les pistes visibles de org, dans l'ordre des types puis des pistes (celui de lireStructures) : [{ b, t, cellules }]
function pistesVisibles(org) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, r = [];
  if (!S || !Pi || !Ce) return r;
  const np = S[E_NPISTES];
  for (let t = 0; t < NT; t++) for (let k = 0; k < np; k++) {
    const b = k * NF;
    if (Pi[b + P_TYPE] !== t || !visible(Pi, b)) continue;
    r.push({ b, t, cellules: Array.from(Ce.subarray(Pi[b + P_DEB], Pi[b + P_DEB] + Pi[b + P_N])) });
  }
  return r;
}

/**
 * Les structures visibles de l'organisme o (champ 15, § 5.8) : numéro, type et classe (noms de types.js), puce (x, y :
 * la cellule de l'empreinte la plus proche du barycentre, départage par indice), longueur (l'attribut arrondi, ou le
 * nombre de cellules), sursis (manques > 0), cellules ; débit : Σ|Qm| (tous nutriments, par seconde) sur les arêtes entre
 * deux cellules de l'empreinte, à l'état du monde.
 */
export function structures(monde, o = 1) {
  const org = organisme(monde, o), r = [];
  if (org === null) return r;
  const Pi = org.structPistes, { L: W, N, voisin, Qm, K } = monde, dans = new Uint8Array(N);
  for (const p of pistesVisibles(org)) {
    const { b, t, cellules } = p, T = TYPES[t], rl = T.attributs.indexOf('longueur');
    for (const i of cellules) dans[i] = 1;
    let debit = 0;
    for (const i of cellules) for (let c = 0; c < 4; c++) {
      const j = i + voisin[DIRECTION_ARETE[c]];
      if (j < 0 || j >= N || dans[j] !== 1) continue;
      for (let k = 0; k < K; k++) debit += Math.abs(Qm[k][4 * i + c]);
    }
    for (const i of cellules) dans[i] = 0;
    const puce = puceCellules(W, cellules, 0, cellules.length);
    r.push({ numero: Pi[b + P_NUM], type: T.nom, classe: T.classes[Pi[b + P_CLASSE]] ?? null, x: puce % W, y: (puce / W) | 0,
      longueur: rl >= 0 ? Math.round(Pi[b + P_A + rl]) : cellules.length, sursis: Pi[b + P_MANQUES] > 0, cellules: cellules.length, debit });
  }
  return r;
}

/** Le tableau de bord de l'organisme o (champ 29, colonnes 0 à 5 ; § 5.8) : Fragilité (null avant la première passe) et cran. */
export function tableau(monde, o = 1) {
  const org = organisme(monde, o);
  if (org === null) return null;
  const S = org.structEtat, init = S && S[E_INIT] !== 0, f = init ? S[E_TB + M.fragilite] : -1;
  return { fragilite: init && f >= 0 ? f : null, cran: org.etat.cran };
}

/**
 * L'aperçu de Rétracter (§ 3.10.5 ; § 5.8) pour la structure visible de numéro `numero` de l'organisme o : la branche
 * aval (l'empreinte, plus les cellules qui ne sont plus reliées à un cœur sans elle : 8 voisines, une diagonale fermée par
 * un mur ou une cellule d'un autre organisme), sa matière (composition du nutriment 0 × Σ m) et ce que Rétracter en rend
 * en 3 pouls, 0,8 × (1 − e^−3) de cette matière. null si la structure est inconnue (ou son numéro porté par deux
 * structures visibles) ou si son empreinte porte un cœur.
 */
export function retracter(monde, o, numero) {
  const org = organisme(monde, o);
  if (org === null) return null;
  const P = pistesVisibles(org).filter(p => org.structPistes[p.b + P_NUM] === numero);
  if (P.length !== 1) return null;
  const emp = P[0].cellules, coeurs = (org.etat.coeurs ?? []).map(C => C.cellule);
  if (emp.some(i => coeurs.includes(i))) return null;
  const { N, proprio, voisin, mur, pasX, pasY, m } = monde, dansEmp = new Uint8Array(N);
  for (const i of emp) if (proprio[i] === o) dansEmp[i] = 1;
  const parcours = sans => {
    const vu = new Uint8Array(N), pile = [];
    for (const c of coeurs) if (c >= 0 && proprio[c] === o && !(sans && dansEmp[c] === 1) && vu[c] === 0) { vu[c] = 1; pile.push(c); }
    while (pile.length > 0) {
      const i = pile.pop();
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
        const ouvert = mur[ca] === 0 && mur[cb] === 0 && (pa === 0 || pa === o) && (pb === 0 || pb === o);
        if (proprio[j] !== o || !ouvert || vu[j] === 1 || (sans && dansEmp[j] === 1)) continue;
        vu[j] = 1; pile.push(j);
      }
    }
    return vu;
  };
  const sansE = parcours(true), avecE = parcours(false);
  let n = 0, somme = 0;
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== o) continue;
    if (dansEmp[i] === 1 || (avecE[i] === 1 && sansE[i] === 0)) { n++; somme += m[i]; }
  }
  const matiere = org.P.composition[0] * somme;
  return { cellules: n, matiere, rendu: RENDRE.recyclage * UN_MOINS_E_M3 * matiere };
}

// ---------------------------------------------------------------------------------------------- bilan, cœur, aperçus

/** Le bilan du dernier pouls de l'organisme o, nutriment 0 (bilan du J1, L0 à L7 ; champs 12 et 18). */
export function bilan(monde, o = 1) {
  const org = organisme(monde, o), B = org !== null ? org.etat.bilan : undefined;
  if (B === undefined) return null;
  return { revenu: B.termes[0], entretien: B.termes[1], pertes: B.termes[2], echanges: B.termes[3], surplus: B.surplus[0], arrondi: B.arrondi[0], ecart: B.ecart[0],
    lignes: Array.from({ length: 8 }, (_, l) => B.lignes[l]) };
}

/** Le cœur de départ (coeurs[0]) de l'organisme o : cellule, trésor et son plafond (nutriment 0), repu au sens du J1, faim. */
export function coeur(monde, o = 1) {
  const org = organisme(monde, o), C = org !== null && org.etat.coeurs ? org.etat.coeurs[0] : undefined;
  if (C === undefined) return null;
  const [x, y] = xy(monde, C.cellule);
  return { x, y, tresor: C.tresor[0], plafond: plafondCoeur(monde, org, 0, 0), repu: !!C.repu[0], faim: C.faim, provisoire: C.provisoire === 1 };
}

/** Les aperçus de la dernière fin de pouls du joueur (champ 29 ; apercus.js) et ses réglages. */
export function apercus(monde, o = 1) {
  const T = monde.travail !== undefined ? monde.travail.apercus : undefined, org = organisme(monde, o);
  if (T === undefined || org === null) return null;
  const trois = k => [T[k], T[k + 1], T[k + 2]];
  return { cran: trois(TB_APERCU_CRAN), curiosite: trois(TB_APERCU_CURIOSITE), exploratrices: trois(TB_APERCU_EXPLORATRICES), garde: trois(TB_APERCU_GARDE),
    reglages: { cran: org.etat.cran, curiosite: org.etat.curiosite, garde: org.etat.garde } };
}

// ---------------------------------------------------------------------------------------------- délié

/** Délié (n, x) de l'organisme o (§ 3.10.11) : ses corps déliés d'au moins 3 cellules (nombre, cellules) et la matière perdue affichée. */
export function delie(monde, o = 1) {
  const org = organisme(monde, o), { proprio, corps, tDelie, N } = monde, par = new Map();
  for (let i = 0; i < N; i++) if (proprio[i] === o && tDelie[i] >= 0) par.set(corps[i], (par.get(corps[i]) ?? 0) + 1);
  let n = 0, cellules = 0;
  for (const c of par.values()) if (c >= 3) { n++; cellules += c; }
  const B = org !== null ? org.etat.bilan : undefined;
  return { n, cellules, x: B !== undefined ? B.delie[0] : 0 };
}

// ---------------------------------------------------------------------------------------------- observateur

const octantsDe = masque => { const r = []; for (let k = 0; k < 8; k++) if ((masque >> k) & 1) r.push(k); return r; };

/**
 * L'observateur (§ 3.10.10, champ 26) : points, niveau, plafond, fin de ronde, Vigilance de départ ; ses annonces (genre,
 * tics, cible, secteurs d'une lampe, centre, zone d'un prélèvement, état, décompte tEffet − tic borné à 0) ; l'extraction
 * de la ronde de chaque gisement tenu par le joueur ; la lampe : cellules du joueur éclairées et fin de la lampe allumée
 * (−1 sans).
 */
export function observateur(monde) {
  const J = monde.etatJ2;
  if (J === undefined) return null;
  const O = J.observateur, tic = ticDe(monde), W = monde.L;
  const annonces = [];
  for (const a of O.annonces) {
    if (a.genre === 0) continue;
    const zone = [];
    for (const c of [a.c0, a.c1, a.c2].slice(0, a.n)) if (c >= 0) zone.push(xy(monde, c));
    annonces.push({ genre: NOMS_GENRES_ANNONCE[a.genre] ?? null, tAnnonce: a.tAnnonce, tEffet: a.tEffet, fin: a.fin, cible: a.cible,
      secteurs: a.genre === GENRES_ANNONCE.lampe ? octantsDe(a.cible) : [], cx: a.cx, cy: a.cy, zone, etat: a.etat, decompte: Math.max(0, a.tEffet - tic) });
  }
  const A = O.accumulateurs, extraction = [];
  if (A !== undefined && A.gisements !== undefined) {
    const { tenu } = tenus(monde, 1);
    for (let g = 1; g < tenu.length; g++) if (tenu[g] === 1) extraction.push({ numero: g - 1, extraction: A.gisements[g] });
  }
  let cellules = 0, fin = -1;
  if (monde.lampe !== undefined) for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 1 && monde.lampe[i] > 0) cellules++;
  for (const a of O.annonces) if (a.genre === GENRES_ANNONCE.lampe && a.etat === 1) fin = a.fin;
  void W;
  return { points: O.points, niveau: O.niveau, plafond: O.plafond, finRonde: O.finRonde, vigilance: O.vigilanceDepart, annonces, extraction, lampe: { cellules, fin } };
}

// ---------------------------------------------------------------------------------------------- rivales

/**
 * Les organismes 2 à 4 (champs 23 à 25, § 3.10.8) : souche, Humeur envers le joueur, cellules, vues (ses cellules
 * révélées au joueur, comme le champ 23 de l'écran : décision 77 f), trésor (somme des cœurs,
 * nutriment 0), vivant, épargnée, à merci (une ligne de merci de cet organisme qui finit après le tic) ; pulsions g_p,
 * action préparée, U et prix (la feuille) ; épingles : ses Appels et Morsures (cible : l'organisme visé, 0 pour un Appel ;
 * tEffet −1), puis ses télégraphes (genre, lieu, cible, tEffet), décompte tEffet − tic borné à 0 (−1 sans tEffet).
 */
export function rivales(monde) {
  const orgs = monde.organismes, tic = ticDe(monde), J = monde.etatJ2, r = [];
  const j = organisme(monde, 1), revele = j !== null ? j.revele : null;
  for (let o = 2; o < orgs.length; o++) {
    const x = orgs[o];
    if (x === undefined || x === null || x.etatJ2 === undefined) continue;
    // vues : ses cellules révélées au joueur, comme le champ 23 (SO_CELLULES) de l'écran (décision 77 f)
    let vues = 0;
    if (revele !== null) for (let a = 0; a < x.n; a++) vues += revele[x.liste[a]];
    let tresor = 0;
    for (const C of x.etat.coeurs ?? []) tresor += C.tresor[0];
    let aMerci = false;
    if (J !== undefined) for (const l of J.mercis) if (l.org === o && l.fin > tic) aMerci = true;
    const F = x.etatJ2.feuille, epingles = [];
    for (const p of x.etat.intentions ?? []) epingles.push({ genre: p.type === TYPE_MORSURE ? 'morsure' : NOMS_INTENTION[p.type] ?? null, x: p.x, y: p.y, cible: p.cible ?? 0, tEffet: -1, decompte: -1 });
    for (const t of x.etatJ2.telegraphes ?? []) {
      if (t.genre === 0 || t.x < 0 || t.y < 0) continue;
      epingles.push({ genre: NOMS_INTENTION[t.genre] ?? null, x: t.x, y: t.y, cible: t.cible, tEffet: t.tEffet, decompte: t.tEffet >= 0 ? Math.max(0, t.tEffet - tic) : -1 });
    }
    r.push({ org: o, souche: x.etatJ2.souche, humeur: x.humeur[0], cellules: x.n, vues, tresor, vivant: x.n > 0, epargnee: !!x.etatJ2.epargnee, aMerci,
      pulsions: Array.from(F.g), action: { genre: NOMS_INTENTION[F.genre] ?? null, x: F.x, y: F.y }, U: F.U, prix: F.prix, epingles });
  }
  return r;
}

// ---------------------------------------------------------------------------------------------- contact, territoires

/**
 * Le contact (§ 3.10.1 ; champs 21, 28, 34) vu par l'organisme `pour` (1 par défaut : ses cellules et les cellules
 * révélées) : chaque cellule au contact, par indice, avec son organisme, son état (1 : elle perd, « tombe dans N pouls » ;
 * 2 : elle ne perd pas), sa tenue R_j et sa pression N_j du dernier pas ; les voisines au contact des cœurs des autres
 * organismes ; les cœurs à merci (décompte fin − tic borné à 0) et les cicatrices en cours (fin > tic).
 */
export function contact(monde, { pour = 1 } = {}) {
  const { N, proprio, contactN, voisin } = monde, org = organisme(monde, pour), revele = org !== null ? org.revele : null, tic = ticDe(monde);
  const R = monde.contactTenue, Np = monde.contactPression, cellules = [], vues = [];
  if (contactN !== undefined) for (let i = 0; i < N; i++) {
    const p = proprio[i];
    if (contactN[i] === 0 || p === 0 || !(p === pour || (revele !== null && revele[i] === 1))) continue;
    const [x, y] = xy(monde, i), c = contactN[i];
    cellules.push({ x, y, org: p, etat: c === 255 ? 2 : 1, tombe: c === 255 ? 0 : c, tenue: R !== undefined ? R[i] : 0, pression: Np !== undefined ? Np[i] : 0 });
    vues.push(i);
  }
  const voisinesCoeur = [];
  for (let a = 0; a < vues.length; a++) {
    const i = vues[a], q = proprio[i];
    if (q === pour) continue;
    const H = monde.organismes[q].etat.coeurs ?? [];
    let voisine = false;
    for (const C of H) for (let d = 0; d < 8; d++) if (C.cellule >= 0 && i + voisin[d] === C.cellule) voisine = true;
    if (voisine) { const c = cellules[a]; voisinesCoeur.push({ org: q, x: c.x, y: c.y, tenue: c.tenue, pression: c.pression }); }
  }
  const J = monde.etatJ2, mercis = [], cicatrices = [];
  if (J !== undefined) {
    for (const l of J.mercis) if (l.org !== 0 && l.fin >= 0) mercis.push({ org: l.org, coeur: l.coeur, fin: l.fin, attaquant: l.attaquant, decompte: Math.max(0, l.fin - tic) });
    // (« Champ 28 », § 5.8 : centre et rayon rangés en Int32, donc tronqués, comme l'écran les lit)
    for (const c of J.cicatrices) if (c.rayon > 0 && c.fin > tic) cicatrices.push({ x: c.x | 0, y: c.y | 0, rayon: c.rayon | 0, fin: c.fin });
  }
  return { cellules, voisinesCoeur, mercis, cicatrices };
}

/**
 * Les territoires (§ 3.10.2, champ 20) : les cellules de territoire de chaque organisme 1 à 4. `pour` (null par défaut :
 * tout le monde) : le masque de l'écran de cet organisme (ses territoires partout, ceux des autres sur ses cellules
 * révélées seulement).
 */
export function territoires(monde, { pour = null } = {}) {
  const T = monde.territoire, comptes = [0, 0, 0, 0];
  if (T === undefined) return { comptes };
  const org = pour !== null ? organisme(monde, pour) : null, revele = org !== null ? org.revele : null;
  for (let i = 0; i < monde.N; i++) {
    const t = T[i];
    if (t < 1 || t > 4) continue;
    if (revele !== null && t !== pour && revele[i] !== 1) continue;
    comptes[t - 1]++;
  }
  return { comptes };
}

// ---------------------------------------------------------------------------------------------- pioche, objectif, fantôme

/** La pioche (champ 30 ; § 3.10.14) : état, cartes (locus ≥ 0), focus, carte en attente d'expression du joueur, perte. */
export function pioche(monde) {
  const J = monde.etatJ2;
  if (J === undefined) return null;
  const Pi = J.pioche, cartes = Pi.cartes.filter(c => c.locus >= 0).map(c => ({ locus: c.locus, allele: c.allele, greffe: c.greffe }));
  const org = organisme(monde, 1), X = org !== null ? org.etatJ2.expressionEnAttente : null;
  return { etat: Pi.etat, nombre: cartes.length, cartes, focus: Pi.focus, attente: X !== null && X !== undefined ? { locus: X.locus, allele: X.allele } : null, perte: Pi.perte };
}

/** L'objectif (goal(), champ 14 ; § 3.10.9). */
export function objectif(monde, o = 1) { return { ...goal(monde, o) }; }

/**
 * L'addition du fantôme de la Poussée (§ 5.8 : resultatFantome de F, § 3.3), dans les noms du champ 31 : revenu,
 * entretien, pertes, échanges, surplus, cellules qui meurent et qui tombent, effet sur l'Humeur ; null tant que le
 * fantôme n'est pas fini.
 */
export function fantome(F) {
  const R = resultatFantome(F);
  if (R === null) return null;
  return { ...R.addition, meurent: R.morts.length, tombent: R.chutes.length, humeur: R.humeur };
}

// ---------------------------------------------------------------------------------------------- l'acte II (lot I2b)

// une ronde de l'acte II : 1 800 tics, 30 pouls (décision 92 b : « ronde·1 800 »)
const RONDE_ACTE2 = 1800, POULS_RONDE_ACTE2 = 30;

/**
 * (Contre-épreuve d'I2b, m5) L'objectif des types 7 à 12 sur le monde, d'après la définition du lieu
 * (monde.etat.lieu.objectif), l'état de son évaluation (etatObjectif : progrès, tenus, l0, ι max, revenus) et la
 * décision 92 (b) : seuil = quantite (stock, sain), duree (rive, pôles), l0 (sortie), part1000 (revenu) ; fin = a (stock,
 * sain), avant (sortie qui en a un), ronde·1 800 (revenu), sinon la fin du lieu ; R de référence = le R de la ronde
 * rondeRef, R de la ronde = l'extrait du joueur depuis le début de la ronde, par pouls ; ι max et R en millièmes. Rend
 * { type, progres, tenus, seuil, rRef, rRonde, iotaMax, fin }, ou null hors des types 7 à 12. Écrit sans la fonction
 * qui écrit le champ 44 (objectifs-acte2.js) : la comparaison de l'écran au monde éprouve la grandeur, pas seulement
 * son transport par la trame.
 */
export function objectifActe2(monde) {
  const L = monde.etat.lieu, ob = L ? L.objectif : null;
  if (ob === null || ob === undefined || !Object.hasOwn(OBJECTIFS, ob.type) || !(OBJECTIFS[ob.type] >= 7 && OBJECTIFS[ob.type] <= 12)) return null;
  const E = L.etatObjectif, m = x => Math.round(1000 * x);
  const r = { type: OBJECTIFS[ob.type], progres: E.progres, tenus: 0, seuil: 0, rRef: 0, rRonde: 0, iotaMax: 0, fin: L.fin };
  switch (ob.type) {
    case 'stock': r.seuil = ob.quantite; r.fin = ob.a; break;
    case 'sain': r.seuil = ob.quantite; r.iotaMax = m(E.iotaMax); r.fin = ob.a; break;
    case 'rive': case 'poles': r.tenus = E.tenus; r.seuil = ob.duree; break;
    case 'sortie': r.seuil = E.l0; if (ob.avant !== undefined) r.fin = ob.avant; break;
    case 'revenu': {
      const org = monde.organismes[1];
      let extrait = E.cumul0;
      if (org !== undefined && org !== null) { extrait = 0; for (const x of org.etat.cumul.extraitGisement) extrait += x; }
      r.seuil = ob.part1000; r.rRef = m(E.revenus[ob.rondeRef - 1]); r.rRonde = m((extrait - E.cumul0) / POULS_RONDE_ACTE2); r.fin = RONDE_ACTE2 * ob.ronde;
      break;
    }
  }
  return r;
}

/**
 * Les grandeurs de l'acte II (cahier du jalon 3, partie 5 § 5.2 ; GRANDEURS_AFFICHEES, lot I2b), dans les noms et les
 * unités de la sortie `acte2` d'observer() : `K` (les nutriments dont un cœur a un plafond > 0, ce que l'écran compte),
 * `bandeau` (K ≥ 2 : l'addition du nutriment choisi, les surplus, trésor et plafond du premier cœur, les cœurs repus du
 * nutriment choisi, les déliés), `traces` (avec `traces` : le sel sur les cases révélées, l'habituation de ses cellules au
 * centième), `objectif` (champ 44 des types 7 à 12, depuis l'objectif du lieu et son état), `autodigestion` (la perte du
 * dernier pouls, org.etatJ2.autodigestionDernier). Le fantôme se lit sur sa poignée (fantome(F)).
 *
 * (Lot I3b, décision 96 f et lignes 40 et 41 de GRANDEURS_AFFICHEES) Calculés ici sur le monde, sans les fonctions qui
 * écrivent la trame (trame.js ecrireJ3, retenue.js ecrireRetenueTrame, sites-organe.js ecrireSitesTrame) :
 * - `tissus` (K ≥ 2 ; null sinon) : sur les cellules vivantes de l'organisme, monde.typeTissu, plus TI_ATTENTE quand
 *   monde.typeCible (≠ 255) en diffère ; 0 ailleurs ;
 * - `besoins` (avec `besoins`, la lentille Besoins ; null sinon) : `{ sat, stock }` par case, sur les cellules vivantes de
 *   l'organisme (0 ailleurs, et partout à monde.K < 2) : sat = monde.travail.sK[1] (la satisfaction en P du dernier
 *   transport), stock = (capacite[1]·m + capaciteVeine[1]·vol)·facteurC·phi[1] + provision[1]
 *   (facteurC : 4 dans une Citerne active, décision 100 c du J3) ;
 * - `phage` : `{ iota }`, ι du Phage (monde.iota) sur les cases révélées à l'organisme et tenues par un organisme, 0
 *   ailleurs et partout sans Phage (l'écran le lit à 1/255 près : octet de la trame) ;
 * - `sites` : les sites d'organe occupés de org.sitesOrgane, dans l'ordre des lignes, `{ rang, piste, type, x, y,
 *   maturite, vocation, etat, construit, cartes, scores, finVerrou, ferme, soin, troisieme }` (scores au millième ;
 *   finVerrou : la fin du verrou si elle n'est pas passée au tic du monde, −1 sinon) ; un site de piste 0 n'est pas montré
 *   (siteDe de vue-ecran.js) ;
 * - `gisement` (avec `gisement`, le numéro du lieu d'un gisement à colonie ; null sinon ou sans colonie) : la feuille du
 *   gisement, `{ numero, reste, cran, plafond, colonie, equilibre, epuisement, prevu }` : le cran de org.retenue
 *   (CRAN_DEPART au-delà des 32 lignes), son plafond par pouls (CRANS_POULS, −1 sans plafond), N (la réserve des cases
 *   du gisement), N* au P prévu (equilibreColonie, −1 s'il n'existe pas), épuisement et P prévu de org.retenueSuivi.
 */
export function acte2(monde, { o = 1, nutriment = 0, traces = false, bilan = true, besoins = false, gisement = null } = {}) {
  const org = organisme(monde, o), coeurs = org !== null && org.etat.coeurs ? org.etat.coeurs : [], Km = monde.K;
  let K = 1;
  for (let h = 0; h < Math.min(coeurs.length, 4); h++) for (let k = K; k < Math.min(3, Km); k++) if (plafondCoeur(monde, org, k, h) > 0) K = k + 1;
  let bandeau = null;
  if (K >= 2 && org !== null) {
    const B = org.etat.bilan, choisi = nutriment >= 0 && nutriment < K ? nutriment : 0, H = coeurs.length > 0 ? coeurs[0] : null;
    bandeau = {
      nutriment: choisi,
      termes: { revenu: B.termes[4 * choisi], entretien: B.termes[4 * choisi + 1], pertes: B.termes[4 * choisi + 2], echanges: B.termes[4 * choisi + 3], surplus: B.surplus[choisi] },
      surplus: Array.from({ length: K }, (_, k) => B.surplus[k]),
      tresor: Array.from({ length: K }, (_, k) => (H !== null ? H.tresor[k] : 0)),
      plafond: Array.from({ length: K }, (_, k) => (H !== null ? plafondCoeur(monde, org, k, 0) : 0)),
      repus: coeurs.slice(0, 4).filter(C => C.repu[choisi]).length,
      delies: delie(monde, o).n,
    };
  }
  let tr = null;
  if (traces && org !== null && monde.sel !== undefined && monde.hab !== undefined) {
    const N = monde.N, sel = new Uint8Array(N), hab = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      sel[i] = org.revele[i] !== 0 && monde.sel[i] !== 0 ? 1 : 0;
      hab[i] = monde.proprio[i] === o ? Math.round(100 * monde.hab[i]) / 100 : 0;
    }
    tr = { sel, hab };
  }
  const objectif = objectifActe2(monde);
  const dernier = org !== null && org.etatJ2 ? org.etatJ2.autodigestionDernier : undefined;
  // la feuille du bilan ouverte (`bilan`, par défaut) : l'autodigestion du dernier pouls ; fermée : null
  const autodigestion = bilan ? [0, 1, 2].map(k => (dernier !== undefined && k < dernier.length ? dernier[k] : 0)) : null;
  const N = monde.N, proprio = monde.proprio;
  let tissus = null;
  if (K >= 2) {
    tissus = new Uint8Array(N);
    if (org !== null && monde.K >= 2) for (let i = 0; i < N; i++) {
      if (proprio[i] !== o) continue;
      const t = monde.typeTissu[i], c = monde.typeCible[i];
      tissus[i] = c !== 255 && c !== t ? t | TI_ATTENTE : t;
    }
  }
  let be = null;
  if (besoins) {
    const sat = new Float64Array(N), stock = new Float64Array(N), T = monde.travail;
    if (org !== null && monde.K >= 2) {
      const sK = T !== undefined && T.sK !== undefined ? T.sK[1] : null, P = org.P, cap = P.capacite[1], capV = P.capaciteVeine[1];
      for (let i = 0; i < N; i++) {
        if (proprio[i] !== o) continue;
        sat[i] = sK !== null ? sK[i] : 0;
        stock[i] = (cap * monde.m[i] + capV * monde.vol[i]) * monde.facteurC[i] * monde.phi[1][i] + monde.provision[1][i];
      }
    }
    be = { sat, stock };
  }
  const iota = new Float64Array(N);
  if (org !== null && monde.iota !== undefined && monde.etatJ2 !== undefined && monde.etatJ2.phage !== undefined) {
    for (let i = 0; i < N; i++) if (org.revele[i] !== 0 && proprio[i] !== 0) iota[i] = monde.iota[i];
  }
  const sites = [], S = org !== null ? org.sitesOrgane : undefined;
  if (S !== undefined) for (let r = 0; r < SITES_MAX; r++) {
    const b = r * SO_LARGEUR;
    if (S[b + S_OCCUPE] === 0 || S[b + S_NUM] === 0) continue;
    const cartes = [], scores = [];
    for (let k = 0; k < 3; k++) if (S[b + S_CARTE + k] > 0) { cartes.push(S[b + S_CARTE + k]); scores.push(Math.round(1000 * S[b + S_SCORE_CARTE + k])); }
    const d = S[b + S_DRAPEAUX];
    sites.push({ rang: r, piste: S[b + S_NUM], type: S[b + S_TYPE], x: S[b + S_X], y: S[b + S_Y], maturite: S[b + S_MATURITE],
      vocation: S[b + S_VOCATION], etat: S[b + S_ETAT], construit: S[b + S_CONSTRUIT], cartes, scores,
      finVerrou: S[b + S_VERROU] >= monde.tic ? S[b + S_VERROU] : -1, ferme: (d & DR_FERME) !== 0, soin: (d & DR_SOIN) !== 0, troisieme: (d & DR_TROISIEME) !== 0 });
  }
  return { K, bandeau, traces: tr, objectif, autodigestion, tissus, besoins: be, phage: { iota }, sites, gisement: feuilleGisementMonde(monde, org, gisement) };
}

// (lot I3b, décision 96 f) la feuille du gisement à colonie de numéro `numero` dans le lieu, ou null
function feuilleGisementMonde(monde, org, numero) {
  const J = monde.etatJ2, g = numero === null || numero === undefined ? -1 : numero + 1;
  if (org === null || org.retenue === undefined || J === undefined || J.colonieK === undefined || !(g >= 1 && g < J.colonieK.length && J.colonieK[g] > 0)) return null;
  const f = monde.etat.gisements[g], cran = numero < RETENUE_LIGNES ? org.retenue[numero] : CRAN_DEPART, plafond = CRANS_POULS[cran];
  let colonie = -0;
  const reserve = monde.reserve[f.k];
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) colonie += reserve[i];
  let prevu = 0, epuisement = -1;
  if (numero < RETENUE_LIGNES) { const b = numero * SUIVI_LARGEUR; prevu = org.retenueSuivi[b + SU_PREVU]; epuisement = org.retenueSuivi[b + SU_EPUISEMENT]; }
  return { numero, reste: f.reste, cran, plafond: plafond === Infinity ? -1 : plafond, colonie, equilibre: equilibreColonie(J.colonieK[g], J.colonieTaux[g], prevu), epuisement, prevu };
}

/**
 * Compare la sortie `a` = observer(vue, écran).acte2 et les grandeurs `g` = acte2(monde, …) du même tic : rend la liste
 * des écarts `[{ champ, ecran, monde }]` (vide : tout est égal ; Float32 de la trame : à Math.fround près).
 */
export function comparerActe2(a, g) {
  const ecarts = [], voir = (champ, e, m) => { if (!egal(e, m)) ecarts.push({ champ, ecran: e, monde: m }); };
  voir('K', a.K, g.K);
  voir('bandeau', a.bandeau === null, g.bandeau === null);
  if (a.bandeau !== null && g.bandeau !== null) {
    voir('bandeau.nutriment', a.bandeau.nutriment, g.bandeau.nutriment);
    for (const k of ['revenu', 'entretien', 'pertes', 'echanges', 'surplus']) voir(`bandeau.termes.${k}`, a.bandeau.termes[k], g.bandeau.termes[k]);
    for (const cle of ['surplus', 'tresor', 'plafond']) for (let k = 0; k < g.K; k++) voir(`bandeau.${cle}[${k}]`, a.bandeau[cle][k], g.bandeau[cle][k]);
    voir('bandeau.repus', a.bandeau.repus, g.bandeau.repus); voir('bandeau.delies', a.bandeau.delies, g.bandeau.delies);
  }
  voir('objectif', JSON.stringify(a.objectif), JSON.stringify(g.objectif));
  // (contre-épreuve d'I2b, m5) un côté null et l'autre non est un écart
  voir('traces', a.traces === null, g.traces === null);
  if (a.traces !== null && g.traces !== null) {
    let sel = 0, hab = 0;
    for (let i = 0; i < g.traces.sel.length; i++) { if (a.traces.sel[i] !== g.traces.sel[i]) sel++; if (a.traces.hab[i] !== g.traces.hab[i]) hab++; }
    voir('traces.sel (cases différentes)', sel, 0); voir('traces.hab (cases différentes)', hab, 0);
  }
  const auto = a.feuille !== null && a.feuille !== undefined && a.feuille.genre === 'bilan' ? a.feuille.autodigestion : null;
  voir('feuille.autodigestion', auto === null, g.autodigestion === null);
  if (auto !== null && g.autodigestion !== null) for (let k = 0; k < 3; k++) voir(`feuille.autodigestion[${k}]`, auto[k], g.autodigestion[k]);
  // (lot I3b, décision 96 f) le tissu, les Besoins (Float32 de la trame), la feuille du gisement ; un champ absent d'un
  // côté vaut null (les sorties faites à la main des essais m5 n'en portent pas)
  const nul = x => (x === undefined ? null : x);
  const ta = nul(a.tissus), tg = nul(g.tissus);
  voir('tissus', ta === null, tg === null);
  if (ta !== null && tg !== null) {
    let n = 0;
    for (let i = 0; i < tg.length; i++) if (ta[i] !== tg[i]) n++;
    voir('tissus (cases différentes)', n, 0);
  }
  const ba = nul(a.besoins), bg = nul(g.besoins);
  voir('besoins', ba === null, bg === null);
  if (ba !== null && bg !== null) for (const cle of ['sat', 'stock']) {
    let n = 0;
    for (let i = 0; i < bg[cle].length; i++) if (ba[cle][i] !== Math.fround(bg[cle][i])) n++;
    voir(`besoins.${cle} (cases différentes)`, n, 0);
  }
  const gi = a.feuille !== null && a.feuille !== undefined && a.feuille.genre === 'gisement' ? a.feuille.gisement : null, gm = nul(g.gisement);
  voir('feuille.gisement', gi === null, gm === null);
  if (gi !== null && gm !== null) for (const cle of ['numero', 'reste', 'cran', 'plafond', 'colonie', 'equilibre', 'epuisement', 'prevu']) voir(`feuille.gisement.${cle}`, gi[cle], gm[cle]);
  // (lot I3b, lignes 40 et 41) ι du Phage (octet de la trame : à un demi-octet près, l'arrondi) et les sites
  const pa = nul(a.phage), pg = nul(g.phage);
  voir('phage', pa === null, pg === null);
  if (pa !== null && pg !== null) {
    let n = 0;
    for (let i = 0; i < pg.iota.length; i++) if (!(Math.abs(pa.iota[i] - pg.iota[i]) <= 0.5 / 255 + 1e-9)) n++;
    voir('phage.iota (cases différentes)', n, 0);
  }
  const sa = nul(a.sites), sg = nul(g.sites);
  voir('sites', sa === null, sg === null);
  if (sa !== null && sg !== null) {
    voir('sites.length', sa.length, sg.length);
    for (let s = 0; s < Math.min(sa.length, sg.length); s++) {
      const e = sa[s], m = sg[s];
      for (const cle of ['rang', 'piste', 'type', 'x', 'y', 'maturite', 'vocation', 'etat', 'construit', 'finVerrou', 'ferme', 'soin', 'troisieme']) voir(`sites[${s}].${cle}`, e[cle], m[cle]);
      voir(`sites[${s}].cartes`, JSON.stringify(e.cartes), JSON.stringify(m.cartes)); voir(`sites[${s}].scores`, JSON.stringify(e.scores), JSON.stringify(m.scores));
    }
  }
  return ecarts;
}

// ---------------------------------------------------------------------------------------------- tout

/** Toutes les grandeurs du monde pour l'organisme o (le joueur par défaut). */
export function grandeurs(monde, { o = 1 } = {}) {
  return {
    tic: ticDe(monde), taches: taches(monde, o), flocons: flocons(monde, o), jetons: jetons(monde, o), epingles: epingles(monde, o),
    structures: structures(monde, o), tableau: tableau(monde, o), bilan: bilan(monde, o), coeur: coeur(monde, o), apercus: apercus(monde, o),
    delie: delie(monde, o), observateur: observateur(monde), rivales: rivales(monde), contact: contact(monde, { pour: o }),
    territoires: territoires(monde), pioche: pioche(monde), objectif: objectif(monde, o),
  };
}

/** grandeurs(mondeDe(partie)) : les grandeurs d'une partie, lues sur son monde (§ 5.8). */
export function grandeursDe(P, options) { return grandeurs(mondeDe(P), options); }

// ---------------------------------------------------------------------------------------------- comparaison (J2-51)

/**
 * Les ancrages des chroniques (§ 4 : colonne « Temps », m:ss de jeu → tics, 10 par seconde) des lieux 2 à 4 ; Éveil (lieu
 * 1, chronique du J1) : toutes les 300 tics jusqu'à 1 800 (**Choix** de l'outil, sa chronique ayant été recalée).
 */
export const ANCRAGES = Object.freeze({
  eveil: [0, 300, 600, 900, 1200, 1500, 1800],
  detour: [0, 400, 1100, 1800, 2100, 2500, 2800, 3200, 3400, 3600, 4200, 4800, 5400],
  contact: [0, 500, 1200, 1800, 2400, 2700, 4200, 4800],
  lampe: [0, 600, 1800, 3600, 4200, 5100, 5400],
});

// égalité d'une valeur de l'écran `e` et de celle du monde `m` : exacte, ou à l'arrondi Float32 de la trame, ou en
// millièmes (champs 23 et 26 de la trame, rangés en millièmes entiers)
const egal = (e, m) => e === m || (typeof e === 'number' && typeof m === 'number' && (Math.fround(m) === e || Math.round(1000 * m) === e || Math.round(1000 * m) / 1000 === e));

/**
 * Compare, sur la vue `o` = observer(vue, { j2: true }) et les grandeurs `g` du même tic, les grandeurs que l'écran et le
 * monde portent tous deux ; rend la liste des écarts `[{ champ, ecran, monde }]` (vide : tout est égal).
 */
export function comparer(o, g, monde) {
  const ecarts = [], voir = (champ, e, m) => { if (!egal(e, m)) ecarts.push({ champ, ecran: e, monde: m }); };
  voir('tic', o.tic, g.tic);
  const cle = l => l.map(x => x.numero).join(',');
  voir('taches.numeros', cle(o.taches), cle(g.taches));
  for (const t of o.taches) { const u = g.taches.find(x => x.numero === t.numero); if (u) for (const k of ['cx', 'cy', 'rayon', 'classe']) voir(`taches[${t.numero}].${k}`, t[k], u[k]); }
  voir('flocons.numeros', cle(o.flocons), cle(g.flocons));
  for (const f of o.flocons) {
    const u = g.flocons.find(x => x.numero === f.numero);
    if (u) for (const k of ['x', 'y', 'reste', 'resteInitial', 'debit', 'rayon', 'tenu']) voir(`flocons[${f.numero}].${k}`, f[k], u[k]);
    if (u && monde) voir(`flocons[${f.numero}].distance`, f.distance, distanceGisement(monde, 1, f.numero));
  }
  if (monde) for (const t of o.taches) voir(`taches[${t.numero}].distance`, t.distance, distanceTache(monde, 1, t.numero));
  for (const k of ['libres', 'verrouilles', 'prochainLibre']) voir(`jetons.${k}`, o.jetons[k], g.jetons[k]);
  // (l'écran compte « pris » par les épingles posées, Morsure comprise ; le monde, par l'état des jetons)
  voir('jetons.pris (épingles)', o.jetons.pris, g.epingles.length);
  voir('epingles', o.epingles.map(e => `${e.numero}:${e.x},${e.y}:${e.type}:${e.age}`).join(' '), g.epingles.map(e => `${e.numero}:${e.x},${e.y}:${e.type}:${e.age}`).join(' '));
  if (o.coeur && g.coeur) for (const k of ['x', 'y', 'tresor', 'plafond', 'repu']) voir(`coeur.${k}`, o.coeur[k], g.coeur[k]);
  else voir('coeur', o.coeur === null, g.coeur === null);
  if (g.bilan) for (const k of ['revenu', 'entretien', 'pertes', 'echanges', 'surplus', 'arrondi', 'ecart']) voir(`bilan.${k}`, o.bilan[k], g.bilan[k]);
  voir('delie.n', o.delie.n, g.delie.n); voir('delie.x', o.delie.x, g.delie.x);
  voir('objectif.progres', o.objectif.progres, g.objectif.progres);
  for (const s of o.structures) {
    const u = g.structures.find(x => x.numero === s.numero && x.type === s.type);
    if (!u) { voir(`structures[${s.type}${s.numero}]`, 'présente', 'absente'); continue; }
    for (const k of ['x', 'y', 'longueur', 'sursis']) voir(`structures[${s.type}${s.numero}].${k}`, s[k], u[k]);
  }
  if (o.territoires && monde) voir('territoires', o.territoires.comptes.join(','), territoires(monde, { pour: 1 }).comptes.join(','));
  if (o.rivales) for (const r of o.rivales) {
    const u = g.rivales.find(x => x.org === r.org);
    if (!u) { voir(`rivales[${r.org}]`, 'présente', 'absente'); continue; }
    for (const k of ['souche', 'humeur', 'vivant', 'epargnee', 'aMerci', 'tresor', 'U', 'prix']) voir(`rivales[${r.org}].${k}`, r[k], u[k]);
    // l'écran ne compte que les cellules révélées (champ 23) : l'outil les compte de même (décision 77 f)
    voir(`rivales[${r.org}].cellules (vues)`, r.cellules, u.vues);
    voir(`rivales[${r.org}].action`, `${r.action.genre}:${r.action.x},${r.action.y}`, `${u.action.genre}:${u.action.x},${u.action.y}`);
  }
  if (o.observateur && g.observateur) for (const k of ['points', 'niveau', 'plafond', 'finRonde', 'vigilance']) voir(`observateur.${k}`, o.observateur[k], g.observateur[k]);
  if (o.contact) {
    voir('contact.cellules', o.contact.cellules.length, g.contact.cellules.length);
    voir('contact.mercis', JSON.stringify(o.contact.mercis), JSON.stringify(g.contact.mercis.map(({ org, coeur: c, fin, attaquant, decompte }) => ({ org, coeur: c, fin, attaquant, decompte }))));
    voir('contact.cicatrices', JSON.stringify(o.contact.cicatrices), JSON.stringify(g.contact.cicatrices));
  }
  if (o.apercus && g.apercus) for (const k of ['cran', 'curiosite', 'exploratrices', 'garde']) for (let c = 0; c < 3; c++) voir(`apercus.${k}[${c}]`, o.apercus[k][c], g.apercus[k][c]);
  if (o.pioche && g.pioche) { voir('pioche.etat', o.pioche.etat, g.pioche.etat); voir('pioche.nombre', o.pioche.nombre, g.pioche.nombre); }
  return ecarts;
}

// ligne de commande : node tools/grandeurs.mjs --lieu detour [--graine 1] [--tics 0,400,…] [--comparer] [--duree 7200]
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  const lieu = val('--lieu', 'detour'), graine = +val('--graine', '1'), comparerOui = args.includes('--comparer');
  const tics = val('--tics', null) !== null ? val('--tics').split(',').map(Number) : ANCRAGES[lieu];
  if (!tics) throw new RangeError(`grandeurs : lieu « ${lieu} » sans ancrages (--tics)`);
  const { jouerScripte } = await import('./automates/scriptes.mjs');
  const { creerEcrivain, ecrireTrame } = await import('../src/logique/trame.js');
  const { tailleTrame } = await import('../src/logique/trame-format.js');
  const { creerLecteur } = await import('../src/interface/lecteur-trame.js');
  const { observer } = await import('../src/interface/observer.js');
  const fin = Math.max(...tics) + 1, sortie = [];
  let E = null, tampon = null;
  const lecteur = creerLecteur();
  jouerScripte(lieu, {
    graine, duree: +val('--duree', String(fin)),
    suivre(P, ev, t) {
      if (!tics.includes(t)) return;
      const monde = mondeDe(P), g = grandeurs(monde);
      const ligne = { tic: t, grandeurs: g };
      if (comparerOui) {
        // une trame écrite par un écrivain à part (son propre tampon, sa propre file d'événements) : la partie et son
        // Scripté ne voient rien
        if (E === null) { tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)); E = creerEcrivain(monde, [tampon]); }
        ecrireTrame(E, 0);
        const o = observer(lecteur.lire(tampon), { j2: true });
        ligne.ecarts = comparer(o, g, monde);
        delete ligne.grandeurs;
      }
      sortie.push(ligne);
    },
  });
  console.log(JSON.stringify({ outil: 'grandeurs', critere: 'J2-51', lieu, graine, comparer: comparerOui, ancrages: sortie }, (k, v) => (v === Infinity ? 'Infinity' : v), comparerOui ? 1 : 0));
}
