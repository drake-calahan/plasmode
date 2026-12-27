// PLASMODE v2 — l'aperçu d'une Route avant le clic (sprint S1, docs/v2/s1/SPEC.md § 2.8 ; décision 158 c du cahier du J3 : « le chemin
// entier montré avant le clic, et chaque jalon hors de portée dit en son lieu avec sa cause » ; tâche S1-2a1). Une fonction pure de la
// dernière trame (la vue du lecteur) et des jalons posés jusqu'ici : ni dessin, ni geste (tâche S1-2c), ni lecture du monde.
//
// Elle refait la règle de la logique (src/logique/route.js) sur ce que la trame porte, au bit près pour les refus et le chemin, un
// essai les compare sur 300 Routes (tests/route-s1.test.mjs) :
// - un pas coûte 5, une diagonale 7, un mur ferme ses coins ; les cellules des autres se traversent, comme dans l'attrait ;
// - le chemin d'une étape va de proche en proche vers la voisine d'indice le plus petit sur un plus court chemin ;
// - la portée : moins de 60 cellules de chemin, depuis le corps pour le premier jalon, depuis le jalon précédent pour les autres ;
// - le corps : les cellules du joueur reliées à l'un de ses cœurs (décision 155 f : un morceau délié ne compte pas).
// Deux différences avec la commande. Après un jalon refusé, l'aperçu juge les suivants depuis le dernier accepté, pour tout dire
// en une fois ; la commande s'arrête au premier refusé, `refus` ici. Et la logique met à jour les morceaux déliés une fois par
// seconde : dans la seconde qui suit une rupture, l'aperçu les voit avant elle.
import { tronquer } from './garde.js';
import { JOUEUR, PROPRIO_MUR, RAISONS, CO_X, CO_Y, CO_REPU, REPU_PROVISOIRE, CO_LARGEUR, CO_LIGNES } from './lecteur-trame.js';

/** Le nombre de jalons d'une Route, et la portée d'un Appel en cellules (parametres.js, porteeIntention). */
export const JALONS_MIN = 2, JALONS_MAX = 4, PORTEE_JALON = 60;
/** Les causes d'un jalon refusé : dans un mur, hors de la maille (ou pas une cellule), trop loin du précédent ; trop de jalons. */
export const CAUSES_JALON = Object.freeze({ mur: 'mur', maille: 'maille', portee: 'portee', nombre: 'nombre' });

const PAS = 5, DIAGONALE = 7, LOIN = 0x3fffffff;
// (l'ordre des huit pas ne compte pas : le choix d'une voisine se fait par son indice)
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];

/**
 * Les tampons du calcul, repris d'un appel à l'autre : le chemin d'une Route se refait toutes les dix tics tant qu'elle est à l'écran, et un
 * redessin n'alloue rien (J1-21 ; contre-épreuve de S1-2c1, D3 — avant, 0,45 Mio par chemin). Une cellule entre trois fois au plus dans les
 * seaux : atteinte au pas d, elle vaut d + 7 au plus, et toute valeur donnée ensuite est plus petite, d + 5 au moins.
 */
let tampons = null;
function tamponsDe(N) {
  if (tampons === null || tampons.dist.length !== N) {
    tampons = { dist: new Int32Array(N), seaux: new Int32Array(8), cellule: new Int32Array(3 * N + 1), suite: new Int32Array(3 * N + 1), vu: new Uint8Array(N), corps: new Int32Array(N), depart: -1, tient: null };
    tampons.tient = { vu: new Uint8Array(N), corps: tampons.corps };   // (208) les mêmes, sans les parts qui vivent d'un second cœur
  }
  return tampons;
}
/** Dans `t.dist` : la distance de chaque cellule à la cellule c, en cinquièmes de cellule, murs contournés ; LOIN sans chemin (Dial, huit seaux chaînés). */
function distancesA(vue, c, t) {
  const { W, H, proprio } = vue, { dist, seaux, cellule, suite } = t;
  dist.fill(LOIN); seaux.fill(-1);
  dist[c] = 0; cellule[0] = c; suite[0] = -1; seaux[0] = 0;
  for (let d = 0, n = 1, attente = 1; attente > 0; d++) {
    let e = seaux[d & 7]; seaux[d & 7] = -1;
    while (e >= 0) {
      const i = cellule[e]; e = suite[e]; attente--;
      if (dist[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      const x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const j = pasOuvert(proprio, W, H, x, y, v), nd = d + (v < 4 ? PAS : DIAGONALE);
        if (j < 0 || nd >= dist[j]) continue;
        dist[j] = nd; cellule[n] = j; suite[n] = seaux[nd & 7]; seaux[nd & 7] = n++; attente++;
      }
    }
  }
}
// la voisine de (x, y) par le pas v, ou −1 (hors de la maille, mur, coin fermé par un mur)
function pasOuvert(proprio, W, H, x, y, v) {
  const nx = x + VX[v], ny = y + VY[v];
  if (nx < 0 || ny < 0 || nx >= W || ny >= H || proprio[ny * W + nx] === PROPRIO_MUR) return -1;
  if (v >= 4 && (proprio[y * W + nx] === PROPRIO_MUR || proprio[ny * W + x] === PROPRIO_MUR)) return -1;
  return ny * W + nx;
}
/** Écrit dans `sortie`, à partir du rang `n`, les cellules du plus court chemin de `a` à la cible de `dist`, les deux bouts compris ; rend le rang d'après. */
function cheminDans(vue, dist, a, sortie, n) {
  const { W, H, proprio } = vue;
  sortie[n++] = a;
  for (let i = a; dist[i] > 0;) {
    const x = i % W, y = (i - x) / W;
    let suivant = -1;
    for (let v = 0; v < 8; v++) {
      const j = pasOuvert(proprio, W, H, x, y, v);
      if (j >= 0 && dist[j] + (v < 4 ? PAS : DIAGONALE) === dist[i] && (suivant < 0 || j < suivant)) suivant = j;
    }
    sortie[n++] = suivant; i = suivant;
  }
  return n;
}
/** Dans `t.corps` : les cellules du joueur reliées à l'un de ses cœurs (coeur.js, composerCorps : un coin tenu par un autre ou un mur est fermé) ; rend leur nombre. `seconds` : ses cœurs provisoires en sont. */
function corpsRelieDans(vue, t, seconds = true) {
  const { W, proprio, coeurs } = vue, { vu, corps } = t;
  let n = 0;
  vu.fill(0);
  for (let r = 0; r < CO_LIGNES; r++) {
    const x = coeurs[r * CO_LARGEUR + CO_X], c = coeurs[r * CO_LARGEUR + CO_Y] * W + x;
    if (x >= 0 && proprio[c] === JOUEUR && vu[c] === 0 && (seconds || (coeurs[r * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) === 0)) { vu[c] = 1; corps[n++] = c; }
  }
  return repandre(vue, t, 0, n);
}
// depuis les cellules de `t.corps` rangées de `q` à `n`, déjà marquées dans `t.vu` : celles du joueur qu'elles atteignent, à la suite ; rend leur fin
function repandre(vue, t, q, n) {
  const { W, H, proprio } = vue, { vu, corps } = t;
  for (; q < n; q++) {
    const i = corps[q], x = i % W, y = (i - x) / W;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v], j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || vu[j] !== 0 || proprio[j] !== JOUEUR) continue;
      if (v >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)) continue;
      vu[j] = 1; corps[n++] = j;
    }
  }
  return n;
}
/** Les mêmes, en une liste neuve : relier.js et la politique du Dédale la gardent le temps d'un calcul, les tampons se reprennent (S1-2a1, D1 ; S1-2a2). */
export function corpsRelie(vue) {
  const t = tamponsDe(vue.N);
  return Array.from(t.corps.subarray(0, corpsRelieDans(vue, t)));
}
/** Les mêmes, marquées : un octet par cellule, 1 si elle est au joueur et reliée ; le tableau est repris, le lire tout de suite (arret.js, décision 183). */
export function corpsMarque(vue) { const t = tamponsDe(vue.N); corpsRelieDans(vue, t); return t.vu; }
/** (Décision 208, lot T2b-4) De même, celles qui tiennent un flocon (tenue.js) : reliées à un cœur qui n'est pas provisoire. Un autre tableau que corpsMarque. */
export function corpsQuiTient(vue) { const t = tamponsDe(vue.N).tient; corpsRelieDans(vue, t, false); return t.vu; }
/**
 * (Décision 190 e) Où ton corps vient de se rompre : combien de cellules a le plus gros morceau, encore vivant et relié à aucun de tes cœurs, qui touche la cellule
 * morte `c` (un des huit pas) ; 0 sans morceau.
 */
export function morceauRompu(vue, c) {
  const { W, H, proprio } = vue, t = tamponsDe(vue.N), x = c % W, y = (c - x) / W;
  let n = corpsRelieDans(vue, t), mieux = 0;
  for (let v = 0; v < 8; v++) {
    const nx = x + VX[v], ny = y + VY[v], j = ny * W + nx;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || proprio[j] !== JOUEUR || t.vu[j] !== 0) continue;
    const debut = n; t.vu[j] = 1; t.corps[n++] = j;
    n = repandre(vue, t, debut, n); mieux = Math.max(mieux, n - debut);
  }
  return mieux;
}
/** Dans `dist` (Int32Array de N cases) : les distances à la cellule c (distancesA), INATTEIGNABLE sans chemin. */
export function distancesVers(vue, c, dist) { const t = tamponsDe(vue.N); distancesA(vue, c, t); dist.set(t.dist); }
export const INATTEIGNABLE = LOIN;
/**
 * Juge le jalon (x, y), étape partie de la cellule `depart` (−1 : le corps) : rend sa cause (CAUSES_JALON ; null s'il est accepté), et laisse
 * dans `t.dist` les distances à lui, dans `t.depart` la cellule d'où part l'étape, −1 si elle n'a pas de chemin.
 */
function jugerJalon(vue, x, y, depart, t) {
  const { W, H, proprio } = vue;
  t.depart = -1;
  if (!(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < W && y < H)) return CAUSES_JALON.maille;
  if (proprio[y * W + x] === PROPRIO_MUR) return CAUSES_JALON.mur;
  distancesA(vue, y * W + x, t);
  const { dist, corps } = t;
  let a = depart;
  if (a < 0) for (let q = 0, n = corpsRelieDans(vue, t); q < n; q++) { const i = corps[q]; if (a < 0 || dist[i] < dist[a] || (dist[i] === dist[a] && i < a)) a = i; }
  if (a >= 0 && dist[a] < LOIN) t.depart = a;
  return a < 0 || !(dist[a] < PORTEE_JALON * PAS) ? CAUSES_JALON.portee : null;
}

/**
 * L'aperçu de la Route par `jalons` ([[x, y], …], dans l'ordre du tracé), sur la vue `vue` du lecteur de trame :
 * - `jalons` : pour chacun, `rang` (de 1), `x`, `y`, `refus` (0 accepté, ou le code de RAISONS : 33 hors de portée, 34) et `cause`
 *   (CAUSES_JALON, null s'il est accepté) ;
 * - `etapes` : une par jalon qui a un chemin, accepté ou trop loin : `rang` ; `depuis`, le rang du jalon d'où elle part (0 : le corps) ;
 *   `accepte` ; `longueur`, en cellules ; `cellules`, leurs indices, les deux bouts compris ;
 * - `chemin` : les cellules des étapes acceptées, bout à bout, chaque jalon une fois ;
 * - `refus` : le refus que la commande publierait, `{ rang, code, cause }` (rang 0 : trop de jalons), ou null ;
 * - `complete` : la Route peut partir (2 à 4 jalons, aucun refusé). Un seul jalon n'est pas un refus : la Route se trace encore.
 * Tout ce qui est rendu est neuf, la vue n'est pas touchée (seuls les tampons du calcul se reprennent). Un calcul de distance sur la maille par jalon.
 */
export function apercuRoute(vue, jalons) {
  const { W, N } = vue, sortie = { refus: null, complete: false, jalons: [], etapes: [], chemin: [] }, t = tamponsDe(N);
  let depart = -1, depuis = 0;
  for (let k = 0; k < jalons.length && k < JALONS_MAX; k++) {
    const x = jalons[k][0], y = jalons[k][1], rang = k + 1, cause = jugerJalon(vue, x, y, depart, t);
    if (t.depart >= 0) {
      const cellules = [];
      cheminDans(vue, t.dist, t.depart, cellules, 0);
      sortie.etapes.push({ rang, depuis, accepte: cause === null, longueur: t.dist[t.depart] / PAS, cellules });
      if (cause === null) for (let q = depart < 0 ? 0 : 1; q < cellules.length; q++) sortie.chemin.push(cellules[q]);
    }
    if (cause === null) { depart = y * W + x; depuis = rang; }
    const refus = cause === null ? 0 : cause === CAUSES_JALON.portee ? RAISONS.jalonHorsDePortee : RAISONS.ordreInvalide;
    sortie.jalons.push({ rang, x, y, refus, cause });
    if (cause !== null && sortie.refus === null) sortie.refus = { rang, code: refus, cause };
  }
  if (jalons.length > JALONS_MAX) sortie.refus = { rang: 0, code: RAISONS.ordreInvalide, cause: CAUSES_JALON.nombre };
  sortie.complete = sortie.refus === null && jalons.length >= JALONS_MIN;
  return sortie;
}
/** Le `chemin` d'apercuRoute seul, écrit dans la liste `sortie`, reprise d'un appel à l'autre : il n'alloue rien (trace-ordres.js). */
export function cheminRouteDans(vue, jalons, sortie) {
  const t = tamponsDe(vue.N);
  let n = 0, depart = -1;
  for (let k = 0; k < jalons.length && k < JALONS_MAX; k++) {
    const x = jalons[k][0], y = jalons[k][1];
    if (jugerJalon(vue, x, y, depart, t) !== null) continue;
    n = cheminDans(vue, t.dist, t.depart, sortie, n > 0 ? n - 1 : 0);   // le jalon d'avant finit une étape et commence l'autre
    depart = y * vue.W + x;
  }
  return tronquer(sortie, n);
}
