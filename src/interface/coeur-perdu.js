// PLASMODE v2 — le cœur d'Azur sorti de ta vue (décision 216 b du cahier du J3, § 0.98 ; lot T2b-4) : l'écran se souvient de la dernière cellule où tu l'as vu. La trame ne donne sa
// place que tant que tu la vois (champ 51) ; le rang du cœur dont elle parle, toujours : on ne dit pas « vu ici » d'un autre de ses cœurs. Lu à chaque trame (suivreAzur), et non à
// chaque image : un cœur vu un instant, pendant qu'on ne dessine pas, a été vu.
import { VI_X, VI_Y, VI_COEUR } from './lecteur-trame.js';

const COEURS = 16;
/** Le rang du cœur d'Azur dont parle la trame, vu ou non ; − 1, elle ne parle d'aucun. */
export const rangCoeurAzur = vue => (vue.vivres === undefined ? -1 : vue.vivres[VI_COEUR]);
/** La mémoire d'une partie. `ou` : la cellule où tu as vu en dernier ce cœur que tu ne vois plus, ou − 1 (tu le vois, tu ne l'as jamais vu, ou il n'y en a pas) ; `au` : le tic où c'était (232 d). */
export function creerCoeurPerdu() {
  const vus = new Int32Array(COEURS).fill(-1), quand = new Int32Array(COEURS).fill(-1); let tic = -1;
  const m = {
    ou: -1, au: -1,
    lire(vue) {
      if (vue.tic < tic) vus.fill(-1);   // une autre partie
      tic = vue.tic; m.ou = m.au = -1; const r = rangCoeurAzur(vue), V = vue.vivres; if (!(r >= 0 && r < COEURS)) return;
      if (V[VI_X] >= 0 && V[VI_Y] >= 0) { vus[r] = V[VI_Y] * vue.W + V[VI_X]; quand[r] = tic; } else if (vus[r] >= 0) { m.ou = vus[r]; m.au = quand[r]; }
    },
  };
  return m;
}
