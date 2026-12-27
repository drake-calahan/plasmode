// PLASMODE v2 — le cœur d'Azur sorti de ta vue (décision 216 b du cahier du J3, § 0.98 ; lot T2b-4) : l'écran se souvient de la dernière cellule où tu l'as vu. La trame ne donne sa
// place que tant que tu la vois (champ 51) ; le rang du cœur dont elle parle, toujours : on ne dit pas « vu ici » d'un autre de ses cœurs.
import { VI_COEUR } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';

const COEURS = 16;
/** La mémoire d'une partie ; `lire(vue)` à chaque image : la cellule où tu as vu en dernier ce cœur que tu ne vois plus, ou − 1 (tu le vois, tu ne l'as jamais vu, ou il n'y en a pas). */
export function creerCoeurPerdu() {
  const vus = new Int32Array(COEURS).fill(-1); let tic = -1;
  return {
    lire(vue) {
      if (vue.tic < tic) vus.fill(-1);   // une autre partie
      tic = vue.tic; const r = rangCoeurAzur(vue), i = coeurAzur(vue); if (r < 0 || r >= COEURS) return -1;
      if (i < 0) return vus[r];
      vus[r] = i; return -1;
    },
  };
}
/** Le rang du cœur d'Azur dont parle la trame, vu ou non ; − 1, elle ne parle d'aucun. */
export const rangCoeurAzur = vue => (vue.vivres === undefined ? -1 : vue.vivres[VI_COEUR]);
