// PLASMODE v2 — de quel côté se pose la flèche d'un combat (lot T2b-4, décision 208 b, 2 du cahier du J3, § 0.90, retouchée le 26/12) : sur le corps de celui qui avance, ou entre lui
// et le contact ; jamais du côté vide, d'où elle ne montrerait personne (vu à L05 et L06). Sa pointe touche le contact qu'elle juge ; si rien n'y tient, un trait court l'y relie (219 b :
// à L18, elle était à soixante pixels, entre deux combats, et aucun lecteur ne savait lequel elle disait). Lu dans la seule trame : à qui est chaque cellule vue.
import { JOUEUR, SO_LIGNES } from './lecteur-trame.js';

/** (219 b ; px) De la pointe à une cellule du contact, au plus : elle le touche. Plus loin, un trait court y va : tant de px au plus, de la taille de l'écran. */
export const TOUCHE = 12;
/**
 * (px) La longueur du trait, au plus ; (cases) de la flèche au corps du gagnant, au plus ; de la cellule qui tombe, jusqu'où le corps du perdant peut être sur son chemin ; de sa boîte à
 * la cellule du contact la plus proche, au moins ; et les cellules du perdant qu'elle couvre, au plus. Pour prendre une place, puis pour la garder : le contact bouge de case en case,
 * elle non. TOUCHER et TENIR : sa pointe y est née ; PRENDRE et GARDER : un trait l'y relie.
 */
export const TOUCHER = Object.freeze({ trait: 0, corps: 2, bout: 1.5, contact: 0, couvre: 0 }), TENIR = Object.freeze({ trait: 24, corps: 5, bout: 3.5, contact: 0, couvre: 4 });
export const PRENDRE = Object.freeze({ trait: 40, corps: 2, bout: 1.5, contact: 1.4, couvre: 0 }), GARDER = Object.freeze({ trait: 56, corps: 5, bout: 3.5, contact: 0.8, couvre: 4 });
const PORTEE = 14, AUTOUR = 4, FROLE = 0.15;     // un coin de case à peine touché n'est pas le corps du gagnant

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
    const o = camp(vue, X, Y);
    if (o === JOUEUR || (o > JOUEUR && o <= SO_LIGNES)) { if ((o === JOUEUR) === toi) { if (!vu && s > demi + jusqu.corps) return false; vu = vu || Math.min(sx, sy, d) - s > FROLE; } else if (!vu || d - s > jusqu.bout) return false; }
    if (sx < sy) { s = sx; sx += tx; X += px; } else { s = sy; sy += ty; Y += py; }
  }
  return vu;
}
const camp = (vue, X, Y) => (X < 0 || Y < 0 || X >= vue.W || Y >= vue.H || vue.revele[Y * vue.W + X] !== 1 ? 0 : vue.proprio[Y * vue.W + X]);
/** Combien de cellules du perdant couvre une flèche au point (u, w), en cases, de sens (dx, dy) et de demi-longueur `demi` ? Sa tête, un triangle ; sa hampe, une bande (dessins-signes.js). */
export function couvertes(vue, toi, u, w, dx, dy, demi) {
  let n = 0;
  for (let Y = Math.floor(w - demi); Y <= w + demi; Y++) for (let X = Math.floor(u - demi); X <= u + demi; X++) {
    const o = camp(vue, X, Y); if (o === 0 || o > SO_LIGNES || (o === JOUEUR) === toi) continue;
    const a = (X + 0.5 - u) * dx + (Y + 0.5 - w) * dy, b = Math.abs((Y + 0.5 - w) * dx - (X + 0.5 - u) * dy); if (Math.abs(a) <= demi && b <= (a > 0 ? 0.76 * (demi - a) : 0.34 * demi)) n++;
  }
  return n;
}
/** L'angle qui va du corps de celui qui avance, autour de la cellule (x, y) qui tombe, à cette cellule : la flèche arrive par là. */
export function parOu(vue, x, y, toi) {
  let u = 0, w = 0;
  for (let Y = y - AUTOUR; Y <= y + AUTOUR; Y++) for (let X = x - AUTOUR; X <= x + AUTOUR; X++) { const o = camp(vue, X, Y); if (o === 0 || o > SO_LIGNES || (o === JOUEUR) !== toi) continue; const d = 1 / (1 + (X - x) ** 2 + (Y - y) ** 2); u += (x - X) * d; w += (y - Y) * d; }
  return Math.atan2(w, u);
}
