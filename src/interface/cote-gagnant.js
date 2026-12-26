// PLASMODE v2 — de quel côté se pose la flèche d'un combat (lot T2b-4, décision 208 b, 2 du cahier du J3, § 0.90, retouchée le 26/12) : sur le corps de celui qui avance, ou entre lui
// et le contact ; jamais du côté vide, d'où elle ne montrerait personne (vu à L05 et L06). Lu dans la seule trame : à qui est chaque cellule vue.
import { JOUEUR, SO_LIGNES } from './lecteur-trame.js';

/**
 * (Cases) De la boîte de la flèche à la cellule qui tombe, au plus ; de la flèche au corps du gagnant, au plus ; de la cellule qui tombe, jusqu'où le corps du perdant peut couvrir le
 * trait ; et de la boîte à la cellule du contact la plus proche, au moins. Pour prendre une place, puis pour la garder : le contact bouge de case en case, elle non.
 */
export const PRENDRE = Object.freeze({ loin: 8, corps: 2, bout: 1.5, contact: 1.4 }), GARDER = Object.freeze({ loin: 11, corps: 5, bout: 3.5, contact: 0.8 });
/** (Cases) Un corps que le trait ne fait qu'effleurer, par un coin, ne se voit pas derrière elle. */
const EFFLEURE = 0.3;
const PORTEE = 14;

/** Les écarts où la chercher, en cases, du plus près au plus loin. */
const E = []; for (let y = -PORTEE; y <= PORTEE; y++) for (let x = -PORTEE; x <= PORTEE; x++) if (x * x + y * y <= PORTEE * PORTEE) E.push([x, y]);
E.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[1] - b[1] || a[0] - b[0]);
export const ECARTS_X = Int8Array.from(E, q => q[0]), ECARTS_Y = Int8Array.from(E, q => q[1]);

/**
 * La flèche au point (u, w), en cases, et de demi-côté `demi` (la petite), vient-elle de chez celui qui avance ? De là à la cellule (x, y) qui tombe, le premier corps rencontré est le sien,
 * contre elle ; et aucun de l'autre avant le contact. `toi` : c'est toi qui avances ; `jusqu` : PRENDRE ou GARDER.
 */
export function duCoteGagnant(vue, x, y, toi, u, w, demi, jusqu) {
  const dx = x + 0.5 - u, dy = y + 0.5 - w, d = Math.hypot(dx, dy), px = dx < 0 ? -1 : 1, py = dy < 0 ? -1 : 1, tx = d / Math.abs(dx), ty = d / Math.abs(dy);
  // de case en case, chacune de celles que ce trait traverse : `s`, où il y entre ; `sx`, `sy`, où il change de colonne et de ligne
  let X = Math.floor(u), Y = Math.floor(w), s = 0, sx = tx * (px > 0 ? X + 1 - u : u - X), sy = ty * (py > 0 ? Y + 1 - w : w - Y), vu = false;
  while (s < d) {
    const o = X < 0 || Y < 0 || X >= vue.W || Y >= vue.H || vue.revele[Y * vue.W + X] !== 1 ? 0 : vue.proprio[Y * vue.W + X];
    if (o === JOUEUR || (o > JOUEUR && o <= SO_LIGNES)) { if ((o === JOUEUR) === toi) { if (!vu && s > demi + jusqu.corps) return false; vu = vu || Math.min(sx, sy) - s >= EFFLEURE; } else if (d - s > jusqu.bout) return false; }
    if (sx < sy) { s = sx; sx += tx; X += px; } else { s = sy; sy += ty; Y += py; }
  }
  return vu;
}
