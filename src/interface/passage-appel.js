// PLASMODE v2 — ce que l'écran montre du passage d'un Appel (décision 199 b du cahier du J3, § 0.81, lot T2b-1c), lu du champ 59 seul (trame-format.js, PS_*) : des fonctions pures de la
// vue, sans dessin.
// - Le trait de service part du bras qui sert l'Appel, et montre ce que ce bras fera : droit jusqu'à l'épingle tant que son passage l'est à deux cases près ; sinon il le suit. Un trait
//   droit par-dessus un mur ou une rivale mentirait.
// - (Décision 205 c, § 0.87) Avant le clic, l'aperçu montre la même chose : le passage que la pose tracera, refait ici sur la trame seule, au bit près à monde égal
//   (tests/apercu-205.test.mjs), du bras qui servira. Une rivale que la trame ne montre pas ne le détourne pas, comme dans la règle.
// - L'Appel qui repart d'un autre bras le dit, une fois. La règle garde son bras à un Appel ; il en change quand l'ancien a trop reculé, ou qu'un autre a coupé son passage plus loin.
import { JOUEUR, PROPRIO_MUR, PL_SANS_APPEL, PS_TETE_X, PS_TETE_Y, PS_PREMIER, PS_SOMMETS, PS_LARGEUR } from './lecteur-trame.js';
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
/** Le trait à montrer avant la pose, pour un passage S de `n` nombres (apercuAppel) : ses points à plat, de la cellule du bras à la cible, comme il se tracera après ; [] sans rien à tracer. */
export function traitDePassage(S, n) {
  if (n < 4 || (n === 4 && S[0] === S[2] && S[1] === S[3])) return [];
  const m = detour(S, 0, n / 2, S[0], S[1]);
  return m === null ? [S[0], S[1], S[n - 2], S[n - 1]] : [S[0], S[1], ...m, S[n - 2], S[n - 1]];
}

/**
 * La règle refuse un Appel à 60 cases ou plus, comptées avec le grain du sol (src/logique/intention.js, aPortee), que la trame ne porte pas. En cases nominales, sur 14 400 points : aucun
 * accepté au-delà de 65,4, aucun refusé en deçà de 61,6. À HORS_PORTEE, le refus est sûr ; entre les deux, l'aperçu montre le passage et la règle tranche.
 */
const HORS_PORTEE = 66;
// L'ordre des huit pas compte : à égalité, la règle prend le premier (src/logique/monde.js, voisin)
const PAS = 5, DIAGONALE = 7, LOIN = 0x3fffffff, VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// Les tampons, repris d'un aperçu à l'autre : viser n'alloue rien. Une cellule entre trois fois au plus dans les seaux (route.js)
let tampons = null;
const tamponsDe = N => (tampons !== null && tampons.dist.length === N ? tampons : (tampons = { dist: new Int32Array(N), ferme: new Uint8Array(N), seaux: new Int32Array(8), cellule: new Int32Array(3 * N + 1), suite: new Int32Array(3 * N + 1), chemin: new Int32Array(N) }));
// ce qui ferme le passage : les murs, et, avec `corps`, les cellules d'une autre que la trame montre
function fermer(vue, F, corps) {
  const { W, H, N, proprio } = vue, autre = corps === 1 ? JOUEUR : PROPRIO_MUR - 1;
  for (let i = 0; i < N; i++) F[i] = proprio[i] > autre ? 1 : 0;
  for (let x = 0; x < W; x++) F[x] = F[N - W + x] = 1;
  for (let y = 0; y < H; y++) F[y * W] = F[y * W + W - 1] = 1;   // (la maille est bordée de murs)
}
// De la cible c, de proche en proche (Dial), jusqu'à la première distance où une cellule du corps peut servir : la plus proche à vol d'oiseau, puis d'indice le plus petit ; −1 : aucune.
// S'arrêter là ne change rien : toute cellule du chemin est plus près de la cible. `corps` : voir fermer ; `toutes` : une cellule d'où ne part aucun Appel compte aussi
function chercherDepart(vue, t, c, corps, toutes) {
  const { W, proprio, porteeLame } = vue, { dist, ferme, seaux, cellule, suite } = t, cx = c % W, cy = (c - cx) / W;
  fermer(vue, ferme, corps); ferme[c] = 0;
  dist.fill(LOIN); seaux.fill(-1);
  dist[c] = 0; cellule[0] = c; suite[0] = -1; seaux[0] = 0;
  let s = -1, vol = 0;
  for (let d = 0, n = 1, attente = 1; attente > 0 && s < 0; d++) {
    let e = seaux[d & 7]; seaux[d & 7] = -1;
    while (e >= 0) {
      const i = cellule[e]; e = suite[e]; attente--;
      if (dist[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      if (proprio[i] === JOUEUR && (toutes === 1 || (porteeLame[i] & PL_SANS_APPEL) === 0)) {
        const x = i % W, dx = x - cx, dy = (i - x) / W - cy, q = dx * dx + dy * dy;
        if (s < 0 || q < vol || (q === vol && i < s)) { s = i; vol = q; }
      }
      for (let v = 0; v < 8; v++) {
        const j = i + VX[v] + VY[v] * W, nd = d + (v < 4 ? PAS : DIAGONALE);
        if (ferme[j] !== 0 || nd >= dist[j] || (v >= 4 && (ferme[i + VX[v]] | ferme[i + VY[v] * W]) !== 0)) continue;
        dist[j] = nd; cellule[n] = j; suite[n] = seaux[nd & 7]; seaux[nd & 7] = n++; attente++;
      }
    }
  }
  return s;
}
// la ligne droite de la cellule a à la cellule b est-elle ouverte, ses coins compris ? (src/logique/passage.js, tirer et droite)
function droite(F, W, a, b) {
  let x = a % W, y = (a - x) / W, i = a, ferme = 0;
  const dx = b % W - x, dy = (b - b % W) / W - y, n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let q = 0, u = n, v = n; q < n && ferme === 0; q++) {
    const x0 = x;
    u += 2 * dx; v += 2 * dy;
    if (u >= 2 * n) { u -= 2 * n; x++; } else if (u < 0) { u += 2 * n; x--; }
    if (v >= 2 * n) { v -= 2 * n; y++; } else if (v < 0) { v += 2 * n; y--; }
    const j = y * W + x;
    ferme = F[j] | F[i - x0 + x] | F[j - x + x0]; i = j;
  }
  return ferme === 0;
}
/**
 * (Décision 205 c) Le passage que tracerait un Appel posé maintenant à la cellule (x, y), de la règle de la logique (src/logique/passage.js, tracerPassage), refaite sur la trame seule : ses
 * sommets à plat dans `S` (2 × PS_SOMMETS entiers, −1 au-delà). Rend le nombre de ses coordonnées ; 0, la pose serait refusée, trop loin ou sans chemin. N'alloue rien.
 */
export function apercuAppel(vue, x, y, S) {
  const { W, H, N, proprio } = vue, c = y * W + x, t = tamponsDe(N), F = t.ferme, C = t.chemin, de = t.dist;
  let s, n = 0, m = 0;
  S.fill(-1);
  if (!(x > 0 && y > 0 && x < W - 1 && y < H - 1) || proprio[c] === PROPRIO_MUR) return 0;
  let corps = 1;
  s = chercherDepart(vue, t, c, 1, 0);
  if (s < 0) { corps = 0; s = chercherDepart(vue, t, c, 0, 0); }
  if (s < 0) return 0;
  if (de[s] >= HORS_PORTEE * PAS) {
    // la portée ne se juge que par les murs : le détour autour d'une autre n'y compte pas
    if (de[chercherDepart(vue, t, c, 0, 1)] >= HORS_PORTEE * PAS) return 0;
    s = chercherDepart(vue, t, c, corps, 0);
  }
  C[n++] = s;
  for (let i = s; de[i] > 0; C[n++] = i) {
    let v = 0;
    while (de[i + VX[v] + VY[v] * W] !== de[i] - (v < 4 ? PAS : DIAGONALE) || (v >= 4 && (F[i + VX[v]] | F[i + VY[v] * W]) !== 0)) v++;
    i += VX[v] + VY[v] * W;
  }
  S[m++] = s % W; S[m++] = (s - s % W) / W;
  for (let k = 0; k < n - 1 || m < 4;) {
    let q = n - 1;
    if (m < 2 * PS_SOMMETS - 2) while (q > k + 1 && !droite(F, W, C[k], C[q])) q--;
    S[m++] = C[q] % W; S[m++] = (C[q] - C[q] % W) / W; k = q;
  }
  return m;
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
