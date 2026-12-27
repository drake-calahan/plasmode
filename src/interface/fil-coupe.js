// PLASMODE v2 — le trait d'un bras coupé de ton cœur (lot T2b-4, décision 208 b, 3 du cahier du J3) : de l'épingle au bout du bras, puis jusqu'à la croix de la rupture, où il
// s'arrête. Ici, où est cette croix : celle de la rupture que l'écran vient de dire, si elle est au bord de la part ; sinon entre les deux bords, à deux cases du sien au plus.
// Des lectures de la trame seule ; le dessin est dans ressenti.js (tracerRessenti), les mots dans textes/ressenti.js (phraseArret).
import { JOUEUR } from './lecteur-trame.js';
import { corpsMarque, matiereDe } from './route.js';
import { bordARecoudre } from './vue-ecran.js';

/** Un trait se relit une fois par seconde ; sa croix ne bouge que si le bord s'en éloigne de plus de PRES_CROIX cases ; elle est à RECUL cases du bord au plus. */
export const REFAIT = 10, PRES_CROIX = 6, RECUL = 2;

/** Les traits d'une partie. `de(vue, numero, x, y, ruptures)`, par trame : `{ ax, ay, x, y, masse }`, le bout du bras le plus près de l'épingle (x, y), la croix, et la matière de sa part (228 a) ; null sans part détachée. */
export function creerFils() {
  const fils = new Map();
  function de(vue, numero, x, y, ruptures) {
    const { W, N, proprio: P, tic } = vue, avant = fils.get(numero);
    if (avant !== undefined && tic >= avant.t0 && tic - avant.t0 < REFAIT && P[avant.bout] === JOUEUR) return avant;
    const relie = corpsMarque(vue), pres = (u, w, r) => { let i = -1, d0 = Infinity; for (let j = 0; j < N; j++) if (P[j] === JOUEUR && relie[j] === r) { const c = j % W, d = (c - u) * (c - u) + ((j - c) / W - w) * ((j - c) / W - w); if (d < d0) { d0 = d; i = j; } } return i; };
    const a = pres(x, y, 0); if (a < 0) { fils.delete(numero); return null; }
    const o = bordARecoudre(vue, a), u = o % W, w = (o - u) / W, b = pres(u, w, 1), loin = (q, r) => Math.max(Math.abs(q - u), Math.abs(r - w));
    let c = null;
    for (const q of ruptures) if (q.soi === true && loin(q.x, q.y) <= PRES_CROIX) c = q;
    if (c === null && avant !== undefined && tic >= avant.t0 && loin(avant.x, avant.y) <= PRES_CROIX) c = avant;
    const f = { bout: a, ax: a % W, ay: Math.floor(a / W), x: u, y: w, t0: tic, masse: matiereDe(vue, a) };
    if (c !== null) { f.x = c.x; f.y = c.y; } else if (b >= 0) { const dx = b % W - u, dy = Math.floor(b / W) - w, d = Math.hypot(dx, dy), k = Math.min(d / 2, RECUL) / d; f.x += k * dx; f.y += k * dy; }
    if (Math.hypot(f.x - x, f.y - y) < Math.hypot(f.ax - x, f.ay - y)) { f.ax = f.x; f.ay = f.y; }   // la croix est avant le bras : il y va droit
    fils.set(numero, f); return f;
  }
  return { de };
}
