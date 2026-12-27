// PLASMODE v2 — ce que l'écran montre du passage d'un Appel (décision 199 b du cahier du J3, § 0.81, lot T2b-1c), lu du champ 59 seul (trame-format.js, PS_*) : des fonctions pures de la
// vue, sans dessin.
// - Le trait de service part du bras qui sert l'Appel, et montre ce que ce bras fera : droit jusqu'à l'épingle tant que son passage l'est à deux cases près ; sinon il le suit. Un trait
//   droit par-dessus un mur ou une rivale mentirait.
// - (Décision 205 c, § 0.87) Avant le clic, l'aperçu montre la même chose : le passage que la pose tracera, refait ici sur la trame seule, au bit près à monde égal
//   (tests/apercu-205.test.mjs), du bras qui servira. Une rivale que la trame ne montre pas ne le détourne pas, comme dans la règle.
// - L'Appel qui repart d'un autre bras le dit, une fois. La règle garde son bras à un Appel ; il en change quand l'ancien a trop reculé, ou qu'un autre a coupé son passage plus loin.
import {
  JOUEUR, PROPRIO_MUR, PL_SANS_APPEL, PS_TETE_X, PS_TETE_Y, PS_PREMIER, PS_SOMMETS, PS_LARGEUR, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, PP_EPINGLE, PP_N, PP_FAITES, PP_PREMIER, PP_LARGEUR, PP_LIGNES,
} from './lecteur-trame.js';
import { corpsMarque } from './route.js';

/** Le plus grand écart (cases) entre un trait droit et le passage que le bras suivra. */
export const ECART_TRAIT = 2;
/** Le bout du bras saute d'au moins tant de cases d'une trame à l'autre : ce n'est pas une pousse ; et à plus de tant de cases du passage d'avant : ce n'est pas le même bras. */
const SAUT_BRAS = 8, PRES_PASSAGE = 4;

/** La cellule (x, y) du corps d'où part le bras qui sert l'épingle de rang `r`, dans `p` ; faux sans passage, ou si elle n'est plus au joueur. */
export function teteAppel(vue, r, p) {
  const T = vue.passages, b = r * PS_LARGEUR;
  if (T === undefined || T[b + PS_TETE_X] < 0) return false;
  p.x = T[b + PS_TETE_X]; p.y = T[b + PS_TETE_Y];
  return vue.proprio[p.y * vue.W + p.x] === JOUEUR;
}
const sommets = (T, b) => { let n = 0; while (n < PS_SOMMETS && T[b + PS_PREMIER + 2 * n] >= 0) n++; return n; };
// le carré de la distance de (x, y) au segment de (ax, ay) à (bx, by)
function auSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, q = l === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l)), u = ax + q * dx - x, v = ay + q * dy - y;
  return u * u + v * v;
}
// le tronçon de la ligne brisée T (dès b, n sommets) le plus près de (x, y), le dernier à distance égale ; le carré de sa distance dans PRES
const PRES = new Float64Array(1);
function troncon(T, b, n, x, y) {
  let k = 0;
  PRES[0] = Infinity;
  for (let a = 0; a + 1 < n; a++) { const q = b + 2 * a, d = auSegment(x, y, T[q], T[q + 1], T[q + 2], T[q + 3]); if (d <= PRES[0]) { PRES[0] = d; k = a; } }
  return k;
}
// Ce que le trait de (x, y) au bout du passage T (dès b, n sommets) contourne : ses sommets d'après (x, y), sans l'épingle, à plat ; null si le trait droit suffit
function detour(T, b, n, x, y) {
  if (n < 3) return null;
  const k = troncon(T, b, n, x, y), f = b + 2 * (n - 1);
  let loin = 0;
  for (let a = k + 1; a < n - 1; a++) loin = Math.max(loin, auSegment(T[b + 2 * a], T[b + 2 * a + 1], x, y, T[f], T[f + 1]));
  return loin > ECART_TRAIT * ECART_TRAIT ? Array.from(T.subarray(b + 2 * (k + 1), f)) : null;
}
/** Ce que le trait de l'épingle de rang `r` contourne : les sommets de son passage entre le bout du bras (x, y) et elle, à plat ; null si le trait droit suffit. */
export const detourAppel = (vue, r, x, y) => detour(vue.passages, r * PS_LARGEUR + PS_PREMIER, sommets(vue.passages, r * PS_LARGEUR), x, y);
/**
 * (Décision 211 d) Une Poussée fait son propre chemin (champ 56), pas le passage de l'Appel : tant qu'elle court, ou que son aperçu est là, le trait de l'épingle de rang `r` est ce
 * chemin. Il part de la dernière cellule née, passe par celles qui restent, puis finit comme le bras finira : par la suite du passage. `{ x, y, detour }`, ou null sans Poussée vers elle.
 * Forme d'avant : le trait restait celui du passage, et allait tout droit quand la Poussée faisait le tour (l'écart nº 10 du huitième joueur neuf).
 */
export function traitPousse(vue, r) {
  const T = vue.cheminsPoussee, E = vue.epingles, e = r * EP_LARGEUR, W = vue.W;
  for (let l = 0; T !== undefined && l < PP_LIGNES; l++) {
    const b = l * PP_LARGEUR, c = b + PP_PREMIER, n = T[b + PP_N], de = Math.max(0, T[b + PP_FAITES] - 1);
    if (n === 0 || T[b + PP_EPINGLE] !== E[e + EP_NUMERO] || T[b + PP_FAITES] >= n) continue;
    const fin = T[c + n - 1], x = fin % W, y = (fin - x) / W, detour = [];
    // (chaque cellule, et pas ses seuls tournants : l'écran courbe la maille, une ligne droite y passerait à côté des ronds)
    for (let k = de + 1; k < n - 1; k++) detour.push(T[c + k] % W, Math.floor(T[c + k] / W));
    if (x !== E[e + EP_X] || y !== E[e + EP_Y]) detour.push(x, y, ...(vue.passages === undefined ? [] : detourAppel(vue, r, x, y) ?? []));
    return { x: T[c + de] % W, y: Math.floor(T[c + de] / W), detour };
  }
  return null;
}
/** Le trait à montrer avant la pose, pour un passage S de `nombre` nombres, au signe près (apercuAppel) : ses points à plat, de la cellule du bras à la cible, comme il se tracera après ; [] sans rien à tracer. */
export function traitDePassage(S, nombre) {
  const n = Math.abs(nombre);
  if (n < 4 || (n === 4 && S[0] === S[2] && S[1] === S[3])) return [];
  const m = detour(S, 0, n / 2, S[0], S[1]);
  return m === null ? [S[0], S[1], S[n - 2], S[n - 1]] : [S[0], S[1], ...m, S[n - 2], S[n - 1]];
}
/** (Décision 211 a) L'aperçu du clic d'un Appel, à la souris, dans la visée `v` du contrôle, ou null. Il a ses toiles à lui (survol.js) : la carte et les panneaux ne le lisent pas. */
export const apercuDuClic = v => (v !== null && v !== undefined && v.survol === true && v.nom === 'appel' ? v : null);

/**
 * La règle refuse un Appel à 60 cases ou plus, comptées avec le grain du sol (src/logique/intention.js, aPortee), que la trame ne porte pas. En cases nominales, sur 14 400 points : aucun
 * accepté au-delà de 65,4, aucun refusé en deçà de 61,6. À HORS_PORTEE, le refus est sûr ; de PORTEE_SURE à là, l'aperçu montre le passage sans rien promettre (« à la limite de ta portée »),
 * et la règle tranche.
 */
const PORTEE_SURE = 61, HORS_PORTEE = 66;
// L'ordre des huit pas compte : à égalité, la règle prend le premier (src/logique/monde.js, voisin)
const PAS = 5, DIAGONALE = 7, LOIN = 0x3fffffff, VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// Les tampons, repris d'un aperçu à l'autre : viser n'alloue rien. Une cellule entre huit fois au plus dans les seaux, une par voisine. `bord` : la maille est bordée de murs
let tampons = null;
const BOITE = new Int32Array(4);
function tamponsDe(vue) {
  const { N, W, H } = vue;
  if (tampons !== null && tampons.W === W && tampons.N === N) return tampons;
  const t = tampons = { N, W, dist: new Int32Array(N).fill(LOIN), n: 0, bord: new Uint8Array(N), seaux: new Int32Array(16), cellule: new Int32Array(8 * N + 1), suite: new Int32Array(8 * N + 1), chemin: new Int32Array(N) };
  for (let x = 0; x < W; x++) t.bord[x] = t.bord[N - W + x] = 1;
  for (let y = 0; y < H; y++) t.bord[y * W] = t.bord[y * W + W - 1] = 1;
  return t;
}
/** La boîte de ton corps, [x0, y0, x1, y1], dans `b` ; sans une cellule, une boîte vide. */
export function encadrer(vue, b) {
  const { W, H, proprio } = vue;
  b[0] = W; b[1] = H; b[2] = b[3] = -1;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (proprio[i] === JOUEUR) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; b[3] = y; }
}
// ce qu'il reste au moins de la cellule i à cette boîte
function reste(b, W, i) {
  const x = i % W, y = (i - x) / W, u = x < b[0] ? b[0] - x : x > b[2] ? x - b[2] : 0, v = y < b[1] ? b[1] - y : y > b[3] ? y - b[3] : 0;
  return u > v ? PAS * u + (DIAGONALE - PAS) * v : PAS * v + (DIAGONALE - PAS) * u;
}
// la cellule j ferme-t-elle le passage vers la cible c ? Un mur, le bord, et une souche au-delà de `autre` : JOUEUR, les autres que la trame montre ; PROPRIO_MUR − 1, les murs seuls. Jamais la cible
const ferme = (proprio, bord, autre, c, j) => (proprio[j] > autre || bord[j] !== 0) && j !== c;
// De la cible c, de proche en proche, jusqu'à la première distance où une cellule du corps peut servir : la plus proche à vol d'oiseau, puis d'indice le plus petit ; −1 : aucune. Les
// cellules passent dans l'ordre de leur distance à c, plus ce qu'il reste au moins jusqu'à la boîte du corps (A*) : le résultat est celui d'un parcours entier, sans les cellules qui
// tournent le dos au corps. `autre` : voir ferme ; `toutes` : une cellule d'où ne part aucun Appel compte aussi
function chercherDepart(vue, t, boite, c, autre, toutes) {
  const { W, proprio, porteeLame } = vue, { dist, bord, seaux, cellule, suite } = t, cx = c % W, cy = (c - cx) / W;
  for (let k = 0; k < t.n; k++) dist[cellule[k]] = LOIN;
  seaux.fill(-1);
  dist[c] = 0; cellule[0] = c; suite[0] = -1;
  let s = -1, vol = 0, n = 1, d = reste(boite, W, c);
  seaux[d & 15] = 0;
  for (let attente = 1; attente > 0 && s < 0; d++) for (let e = seaux[d & 15]; e >= 0; e = seaux[d & 15]) {
    const i = cellule[e], g = dist[i];
    seaux[d & 15] = suite[e]; attente--;
    if (g + reste(boite, W, i) !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
    if (proprio[i] === JOUEUR && (toutes === 1 || (porteeLame[i] & PL_SANS_APPEL) === 0)) {
      const x = i % W, dx = x - cx, dy = (i - x) / W - cy, q = dx * dx + dy * dy;
      if (s < 0 || q < vol || (q === vol && i < s)) { s = i; vol = q; }
    }
    for (let v = 0; v < 8; v++) {
      const u = VY[v] * W, j = i + VX[v] + u, nd = g + (v < 4 ? PAS : DIAGONALE);
      if (nd >= dist[j] || ferme(proprio, bord, autre, c, j) || (v >= 4 && (ferme(proprio, bord, autre, c, i + VX[v]) || ferme(proprio, bord, autre, c, i + u)))) continue;
      const f = (nd + reste(boite, W, j)) & 15;
      dist[j] = nd; cellule[n] = j; suite[n] = seaux[f]; seaux[f] = n++; attente++;
    }
  }
  t.n = n;
  return s;
}
// la ligne droite de la cellule a à la cellule b est-elle ouverte, ses coins compris ? (src/logique/passage.js, tirer et droite)
function droite(proprio, bord, W, autre, c, a, b) {
  let x = a % W, y = (a - x) / W, i = a, non = false;
  const dx = b % W - x, dy = (b - b % W) / W - y, n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let q = 0, u = n, v = n; q < n && !non; q++) {
    const x0 = x;
    u += 2 * dx; v += 2 * dy;
    if (u >= 2 * n) { u -= 2 * n; x++; } else if (u < 0) { u += 2 * n; x--; }
    if (v >= 2 * n) { v -= 2 * n; y++; } else if (v < 0) { v += 2 * n; y--; }
    const j = y * W + x;
    non = ferme(proprio, bord, autre, c, j) || ferme(proprio, bord, autre, c, i - x0 + x) || ferme(proprio, bord, autre, c, j - x + x0); i = j;
  }
  return !non;
}
/**
 * (Décision 205 c) Le passage que tracerait un Appel posé maintenant à la cellule (x, y), de la règle de la logique (src/logique/passage.js, tracerPassage), refaite sur la trame seule : ses
 * sommets à plat dans `S` (2 × PS_SOMMETS entiers, −1 au-delà). Rend le nombre de ses coordonnées, compté en négatif à la limite de la portée, où la pose peut être refusée ; 0, elle le serait,
 * trop loin ou sans chemin. N'alloue rien.
 * `boite` : celle du corps (encadrer), lue une fois par trame ; null, elle se relit.
 */
export function apercuAppel(vue, x, y, S, boite = null) {
  const { W, H, proprio } = vue, c = y * W + x, t = tamponsDe(vue), B = t.bord, C = t.chemin, de = t.dist;
  let s, n = 0, m = 0, limite = false;
  S.fill(-1);
  if (!(x > 0 && y > 0 && x < W - 1 && y < H - 1) || proprio[c] === PROPRIO_MUR) return 0;
  if (boite === null) { boite = BOITE; encadrer(vue, boite); }
  let autre = JOUEUR;
  s = chercherDepart(vue, t, boite, c, autre, 0);
  if (s < 0) { autre = PROPRIO_MUR - 1; s = chercherDepart(vue, t, boite, c, autre, 0); }
  if (s < 0) return 0;
  if (de[s] >= PORTEE_SURE * PAS) {
    // la portée ne se juge que par les murs : le détour autour d'une autre n'y compte pas. D'une cellule d'où ne part aucun Appel, la règle y compte le bras qui se rétracte, pas le
    // morceau délié, et la trame ne dit pas lequel des deux : la plus loin des deux réponses décide de promettre, la plus près, de refuser
    limite = de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 0)] >= PORTEE_SURE * PAS;
    if (limite && de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 1)] >= HORS_PORTEE * PAS) return 0;
    s = chercherDepart(vue, t, boite, c, autre, 0);
  }
  C[n++] = s;
  for (let i = s; de[i] > 0; C[n++] = i) {
    let v = 0;
    while (de[i + VX[v] + VY[v] * W] !== de[i] - (v < 4 ? PAS : DIAGONALE) || (v >= 4 && (ferme(proprio, B, autre, c, i + VX[v]) || ferme(proprio, B, autre, c, i + VY[v] * W)))) v++;
    i += VX[v] + VY[v] * W;
  }
  S[m++] = s % W; S[m++] = (s - s % W) / W;
  for (let k = 0; k < n - 1 || m < 4;) {
    let q = n - 1;
    if (m < 2 * PS_SOMMETS - 2) while (q > k + 1 && !droite(proprio, B, W, autre, c, C[k], C[q])) q--;
    S[m++] = C[q] % W; S[m++] = (C[q] - C[q] % W) / W; k = q;
  }
  return limite ? -m : m;
}

/**
 * Suit le bras de chaque Appel, une trame après l'autre : `repart(vue, r, numero, x, y)`, vrai quand l'épingle `numero`, de rang `r`, part maintenant d'un autre bras, au bout (x, y) ; une
 * fois par Appel. Le bout qui recule le long du même bras (coupé, mort) ne change pas de bras.
 */
export function creerSuiviBras() {
  const suivis = new Map(), dits = new Set();
  return {
    repart(vue, r, numero, x, y) {
      const T = vue.passages, b = r * PS_LARGEUR + PS_PREMIER, n = sommets(T, r * PS_LARGEUR);
      let s = suivis.get(numero), oui = false;
      if (s === undefined) suivis.set(numero, s = { x, y, n: 0, passage: new Int32Array(2 * PS_SOMMETS) });
      else if (!dits.has(numero) && Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) >= SAUT_BRAS) {
        if (s.n >= 2) troncon(s.passage, 0, s.n, x, y);
        oui = corpsMarque(vue)[s.y * vue.W + s.x] === 1 || (s.n >= 2 && PRES[0] > PRES_PASSAGE * PRES_PASSAGE);
        if (oui) dits.add(numero);
      }
      s.x = x; s.y = y; s.n = n;
      for (let k = 0; k < 2 * n; k++) s.passage[k] = T[b + k];
      return oui;
    },
    oublier() { suivis.clear(); dits.clear(); },
  };
}
