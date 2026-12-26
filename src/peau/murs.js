// PLASMODE v2 — les murs à l'écran (lot P1 du J3, décision 122 a). Depuis la trame seule (champ 3, `proprio`), le masque
// des murs que la peau dessine en rocher, comme la v1 (render.js, wallM) : les cellules PROPRIO_MUR du dedans de la boîte,
// avec leurs brèches ouvertes (une brèche n'est pas un mur dans la trame). Le bord de la boîte ronde n'y est pas : c'est le
// verre que la composition dessine déjà (uDisque). Il se reconnaît sans lire la logique : les cellules de mur reliées au
// bord de la maille par des murs (quatre voisines). Choix du lot P1 (au directeur) : un mur intérieur qui toucherait le
// bord de la boîte serait pris pour lui ; aucun lieu livré n'en a (Premier contact, Le détour, Le dédale).
// Les murs ne changent pas en cours de partie (trame.js) : le masque se fait au chargement d'un lieu et à chaque reprise,
// jamais par tic. Le masque vaut 255 sur un mur intérieur, 0 ailleurs (une texture R8 de la maille, filtrée : le bord du
// mur passe à mi-chemin entre deux cellules, à la cellule près).
import { PROPRIO_MUR } from '../interface/lecteur-trame.js';

/** Valeur d'une cellule de mur intérieur dans le masque. */
export const MUR_INTERIEUR = 255;

/**
 * Le masque des murs intérieurs de la vue `vue` (lecteur-trame.js), écrit dans `sortie` (un Uint8Array d'au moins N
 * valeurs, réécrit en entier ; RangeError sinon) et rendu : 255 sur une cellule PROPRIO_MUR qui n'est pas reliée au bord de
 * la maille par des murs, 0 ailleurs. Ne change pas la vue.
 */
export function masqueMurs(vue, sortie = new Uint8Array(vue.N)) {
  const W = vue.W, H = vue.H, N = vue.N, pr = vue.proprio;
  if (!(sortie instanceof Uint8Array) || sortie.length < N) throw new RangeError(`masqueMurs : la sortie est un Uint8Array d'au moins ${N} valeurs`);
  // 1 : mur relié au bord (le verre de la boîte) ; d'abord toutes les cellules de mur à MUR_INTERIEUR, puis le bord efface
  sortie.fill(0);
  for (let i = 0; i < N; i++) if (pr[i] === PROPRIO_MUR) sortie[i] = MUR_INTERIEUR;
  const file = new Int32Array(N);
  let fin = 0;
  const semer = i => { if (sortie[i] === MUR_INTERIEUR) { sortie[i] = 1; file[fin++] = i; } };
  for (let x = 0; x < W; x++) { semer(x); semer((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { semer(y * W); semer(y * W + W - 1); }
  for (let debut = 0; debut < fin; debut++) {
    const i = file[debut], x = i % W, y = (i - x) / W;
    if (x > 0) semer(i - 1);
    if (x < W - 1) semer(i + 1);
    if (y > 0) semer(i - W);
    if (y < H - 1) semer(i + W);
  }
  for (let i = 0; i < N; i++) if (sortie[i] === 1) sortie[i] = 0;
  return sortie;
}
