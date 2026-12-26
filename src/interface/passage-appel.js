// PLASMODE v2 — ce que l'écran montre du passage d'un Appel (décision 199 b du cahier du J3, § 0.81, lot T2b-1c), lu du champ 59 seul (trame-format.js, PS_*) : des fonctions pures de la
// vue, sans dessin.
// - Le trait de service part du bras qui sert l'Appel, et montre ce que ce bras fera : droit jusqu'à l'épingle tant que son passage l'est à deux cases près ; sinon il le suit. Un trait
//   droit par-dessus un mur ou une rivale mentirait.
// - L'Appel qui repart d'un autre bras le dit, une fois. La règle garde son bras à un Appel ; il en change quand l'ancien a trop reculé, ou qu'un autre a coupé son passage plus loin.
import { JOUEUR, PS_TETE_X, PS_TETE_Y, PS_PREMIER, PS_SOMMETS, PS_LARGEUR } from './lecteur-trame.js';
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
/** Ce que le trait de l'épingle de rang `r` contourne : les sommets de son passage entre le bout du bras (x, y) et elle, à plat ; null si le trait droit suffit. */
export function detourAppel(vue, r, x, y) {
  const T = vue.passages, b = r * PS_LARGEUR + PS_PREMIER, n = sommets(T, r * PS_LARGEUR);
  if (n < 3) return null;
  const k = troncon(T, b, n, x, y), f = b + 2 * (n - 1);
  let loin = 0;
  for (let a = k + 1; a < n - 1; a++) loin = Math.max(loin, auSegment(T[b + 2 * a], T[b + 2 * a + 1], x, y, T[f], T[f + 1]));
  return loin > ECART_TRAIT * ECART_TRAIT ? Array.from(T.subarray(b + 2 * (k + 1), f)) : null;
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
