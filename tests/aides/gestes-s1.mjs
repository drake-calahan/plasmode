// Aide des essais de geste du lot S1-1d : les champs du J2 d'une trame où Azur (organisme 2) est vue, et à merci au besoin.
import { VIDE } from '../../src/logique/trame-format.js';
const PIOCHE_FERMEE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1];
export const codeAzur = (moi, elle, { merci = false } = {}) => ({
  souches: [[1, 1, 60, 0, 0, 0, 1, moi, 0, 0], [2, 2, 54, 0, 0, -1, merci ? 9 : 1, elle, 5000, 2000]],
  mercisCicatrices: merci ? [[2, 0, 480, 1]] : [[VIDE, 0, 0, 0]],
  pioche: [PIOCHE_FERMEE],
});
