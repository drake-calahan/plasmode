// PLASMODE v2 — le trait d'un bras coupé de ton cœur (lot T2b-4, décision 208 b, 3 du cahier du J3) : de l'épingle au bout du bras, puis jusqu'à la croix de la rupture, où il
// s'arrête. Ici, où est cette croix : celle de la rupture que l'écran vient de dire, si elle est au bord de la part ; sinon entre les deux bords, à deux cases du sien au plus.
// Des lectures de la trame seule ; le dessin est dans ressenti.js (tracerRessenti), les mots dans textes/ressenti.js (phraseArret).
import { JOUEUR } from './lecteur-trame.js';
import { corpsMarque, matiereDe } from './route.js';
import { bordARecoudre } from './vue-ecran.js';

/** Un trait se relit une fois par seconde ; sa croix ne bouge que si le bord s'en éloigne de plus de PRES_CROIX cases ; elle est à RECUL cases du bord au plus. */
export const REFAIT = 10, PRES_CROIX = 6, RECUL = 2;

/** Entre les deux bords, là où recoudre la part qui porte la cellule `a` : le sien `u`, `w`, et le point, à RECUL cases de lui au plus vers ton corps. */
export function entreLesBords(vue, a) {
  const { W, N, proprio: P } = vue, relie = corpsMarque(vue), o = bordARecoudre(vue, a), u = o % W, w = (o - u) / W; let b = -1, d0 = Infinity;
  for (let j = 0; j < N; j++) if (P[j] === JOUEUR && relie[j] === 1) { const c = j % W, d = (c - u) * (c - u) + ((j - c) / W - w) * ((j - c) / W - w); if (d < d0) { d0 = d; b = j; } }
  if (b < 0) return { u, w, x: u, y: w };
  const dx = b % W - u, dy = Math.floor(b / W) - w, d = Math.hypot(dx, dy), k = Math.min(d / 2, RECUL) / d; return { u, w, x: u + k * dx, y: w + k * dy };
}
/** Les traits d'une partie. `de(vue, numero, x, y, ruptures)`, par trame : `{ ax, ay, x, y, masse }`, le bout du bras le plus près de l'épingle (x, y), la croix, et la matière de sa part (228 a) ; null sans part détachée. */
export function creerFils() {
  const fils = new Map();
  function de(vue, numero, x, y, ruptures) {
    const { W, N, proprio: P, tic } = vue, avant = fils.get(numero);
    if (avant !== undefined && tic >= avant.t0 && tic - avant.t0 < REFAIT && P[avant.bout] === JOUEUR) return avant;
    const relie = corpsMarque(vue); let a = -1, d0 = Infinity;
    for (let j = 0; j < N; j++) if (P[j] === JOUEUR && relie[j] === 0) { const c = j % W, d = (c - x) * (c - x) + ((j - c) / W - y) * ((j - c) / W - y); if (d < d0) { d0 = d; a = j; } }
    if (a < 0) { fils.delete(numero); return null; }
    const milieu = entreLesBords(vue, a), { u, w } = milieu, loin = (q, r) => Math.max(Math.abs(q - u), Math.abs(r - w));
    let c = null;
    for (const q of ruptures) if (q.soi === true && loin(q.x, q.y) <= PRES_CROIX) c = q;
    if (c === null && avant !== undefined && tic >= avant.t0 && loin(avant.x, avant.y) <= PRES_CROIX) c = avant;
    const f = { bout: a, ax: a % W, ay: Math.floor(a / W), x: milieu.x, y: milieu.y, t0: tic, masse: matiereDe(vue, a) };
    if (c !== null) { f.x = c.x; f.y = c.y; }
    if (Math.hypot(f.x - x, f.y - y) < Math.hypot(f.ax - x, f.ay - y)) { f.ax = f.x; f.ay = f.y; }   // la croix est avant le bras : il y va droit
    fils.set(numero, f); return f;
  }
  return { de };
}
