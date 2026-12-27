// PLASMODE v2 — les corps déliés que l'écran compte (lot T2b-4 ; décisions 193 c et 204 e du J3, cahier § 0.75 et 0.86) : la trame compte une part dès trois cellules (champ 13), et la
// plaque disait « 1 corps délié » d'une miette que rien d'autre ne nomme : une rupture ne se dit que de cinq cellules au moins (190 e, ROMPU_MIN), un corps délié aussi. Des lectures de
// la trame, sans allocation : le compte se relit une fois par trame, et seulement quand la trame en porte un.
import { JOUEUR } from './lecteur-trame.js';
import { corpsMarque } from './route.js';
import { ROMPU_MIN } from './ressenti.js';

const M = { proprio: null, tic: -1, n: 0, file: new Int32Array(0), vus: new Uint8Array(0) };

/** Combien de parts de ton corps, d'au moins ROMPU_MIN cellules, ne sont reliées à aucun cœur ; jamais plus que n'en porte la trame. */
export function deliesDits(vue) {
  if (!(vue.delieN >= 1)) return 0;
  if (M.proprio === vue.proprio && M.tic === vue.tic) return M.n;
  const { N, W, proprio: P } = vue, relie = corpsMarque(vue);
  if (M.file.length !== N) { M.file = new Int32Array(N); M.vus = new Uint8Array(N); }
  const Q = M.file, V = M.vus; V.fill(0);
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (P[i] !== JOUEUR || relie[i] !== 0 || V[i] !== 0) continue;
    let tete = 0, fin = 0; Q[fin++] = i; V[i] = 1;
    while (tete < fin) {
      const c = Q[tete++], x = c % W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx, j = c + dy * W + dx;
        if (u >= 0 && u < W && j >= 0 && j < N && V[j] === 0 && P[j] === JOUEUR && relie[j] === 0) { V[j] = 1; Q[fin++] = j; }
      }
    }
    if (fin >= ROMPU_MIN) n++;
  }
  M.proprio = vue.proprio; M.tic = vue.tic; M.n = Math.min(n, Math.round(vue.delieN));
  return M.n;
}
