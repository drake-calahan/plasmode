// PLASMODE v2 — où montrer la chair sombre d'une rivale, la première fois (décision 249 c, 6 ; lot T2b-19). L'écran la nomme par la cellule qui te touche le plus (ressenti.js, restes) :
// c'est un bout, et les coins de la bulle y encadraient ton corps et la chair bleue (vu à l'image). Ici, la cellule de la même part qui a le plus de cette chair autour d'elle.
// Rien n'est alloué à une trame.
import { estReste } from './vue-ecran.js';

/** Cellules de chaque côté : ce que les quatre coins encadrent à la taille du téléphone couché. */
const AUTOUR = 3;

/** `gros(vue, x, y)` : la cellule à montrer pour la part sombre où est (x, y), la même tant qu'elle en est ; −1 si (x, y) n'en est pas une. */
export function creerChair() {
  let passes = new Int32Array(0), part = new Int32Array(0), passe = 0, la = -1;
  return function gros(vue, x, y) {
    const W = vue.W, H = vue.N / W, P = vue.proprio, i0 = y * W + x; if (!estReste(vue, i0)) return la = -1;
    if (passes.length !== vue.N) { passes = new Int32Array(vue.N); part = new Int32Array(vue.N); passe = 0; }
    let n = 0; passe++; passes[i0] = passe; part[n++] = i0;
    for (let k = 0; k < n; k++) {
      const c = part[k], cx = c % W, cy = (c - cx) / W;
      for (let b = Math.max(0, cy - 1); b <= Math.min(H - 1, cy + 1); b++) for (let a = Math.max(0, cx - 1); a <= Math.min(W - 1, cx + 1); a++) { const q = b * W + a; if (passes[q] !== passe && P[q] === P[i0] && estReste(vue, q)) { passes[q] = passe; part[n++] = q; } }
    }
    if (la >= 0 && la < vue.N && passes[la] === passe) return la;
    let mieux = 0; la = -1;
    for (let k = 0; k < n; k++) {
      const c = part[k], cx = c % W, cy = (c - cx) / W; let m = 0;
      for (let b = Math.max(0, cy - AUTOUR); b <= Math.min(H - 1, cy + AUTOUR); b++) for (let a = Math.max(0, cx - AUTOUR); a <= Math.min(W - 1, cx + AUTOUR); a++) if (passes[b * W + a] === passe) m++;
      if (m > mieux) { mieux = m; la = c; }
    }
    return la;
  };
}
