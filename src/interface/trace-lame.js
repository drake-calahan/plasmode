// PLASMODE v2 — le trait de la Lame, dessiné (décision 224 a du cahier du J3, § 0.106 ; lot T2b-10). Sous le doigt, à la croix du clavier et pour la coupe qu'une rivale annonce, la même
// écriture : plein là où la Lame coupera, fermé d'une barre en travers là où la portée l'arrête, en tirets pâles là où elle ne coupera pas. Une forme, jamais la couleur seule.
// Où il s'arrête, offre.js le dit (traitALaPortee : `de` et `a`, les parts du trait) ; ici, rien ne se juge. Rien d'alloué d'une image à l'autre.
import { versEcranDans } from './camera.js';
import { TC_ORG, TC_X0, TC_Y0, TC_X1, TC_Y1, TC_LARGEUR, TC_LIGNES } from './lecteur-trame.js';

export const COULEURS_LAME = Object.freeze({ trait: '#ff9a86', pale: 'rgba(255, 190, 176, 0.6)', noir: 'rgba(10, 9, 7, 0.8)' });
const PLEIN = Object.freeze([]), TIRETS = Object.freeze([8, 6]);
/** La demi-barre qui ferme un trait arrêté (px). */
export const BARRE = 8;

function ligne(ctx, x0, y0, x1, y1, couleur, tirets, e) {
  ctx.setLineDash(tirets);
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? COULEURS_LAME.noir : couleur; ctx.lineWidth = (k === 0 ? 6 : 2.5) * e; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
}
/** Le trait `r`, { x0, y0, x1, y1 } en px, `de` et `a` les parts qui coupent (0 et 1 : il coupe en entier), `valide` : faux, la coupe serait refusée, il n'y a que des tirets ; `e` : l'échelle de l'écran. */
export function tracerTraitLame(ctx, r, e = 1) {
  const dx = r.x1 - r.x0, dy = r.y1 - r.y0, l = Math.hypot(dx, dy); if (!(l > 0)) return;
  const { de, a } = r, ux = r.x0 + dx * de, uy = r.y0 + dy * de, vx = r.x0 + dx * a, vy = r.y0 + dy * a, bx = -BARRE * e * dy / l, by = BARRE * e * dx / l;
  if (r.valide !== true) ligne(ctx, r.x0, r.y0, r.x1, r.y1, COULEURS_LAME.pale, TIRETS, e);
  else {
    if (de > 0) ligne(ctx, r.x0, r.y0, ux, uy, COULEURS_LAME.pale, TIRETS, e);
    if (a < 1) ligne(ctx, vx, vy, r.x1, r.y1, COULEURS_LAME.pale, TIRETS, e);
    ligne(ctx, ux, uy, vx, vy, COULEURS_LAME.trait, PLEIN, e);
  }
  if (de > 0) ligne(ctx, ux - bx, uy - by, ux + bx, uy + by, COULEURS_LAME.trait, PLEIN, e);
  if (a < 1) ligne(ctx, vx - bx, vy - by, vx + bx, vy + by, COULEURS_LAME.trait, PLEIN, e);
  ctx.setLineDash(PLEIN);
}

const p = { x: 0.5, y: 0.5 }, R = { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 }, A = { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5, de: 0, a: 1, valide: true };
/** (Décision 224 d) Les coupes qu'une rivale t'annonce (champ 60) : leur trait sur ton corps, dans l'écriture du tien, là où tu le vois. Tout ce qui se dessine coupera : plein, sans barre. */
export function tracerTraitsAnnonces(ctx, camera, vue, e = 1) {
  const T = vue.traitsAnnonces; if (T === undefined) return;
  for (let b = 0; b < TC_LIGNES * TC_LARGEUR; b += TC_LARGEUR) {
    if (!(T[b + TC_ORG] > 0)) continue;
    versEcranDans(camera, 2 * T[b + TC_X0] + 1, 2 * T[b + TC_Y0] + 1, p, 0.5); A.x0 = p.x; A.y0 = p.y; versEcranDans(camera, 2 * T[b + TC_X1] + 1, 2 * T[b + TC_Y1] + 1, p, 0.5); A.x1 = p.x; A.y1 = p.y;
    tracerTraitLame(ctx, A, e);
  }
}
/** (Décision 221 b) Le trait que l'écran propose, `c` en cellules : des tirets vifs entre deux barres en travers. Celui que tu traces est plein : l'un montre par où, l'autre ce qui coupera. */
export function tracerTraitPropose(ctx, camera, c, e = 1) {
  versEcranDans(camera, 2 * c.x0 + 1, 2 * c.y0 + 1, p, 0.5); R.x0 = p.x; R.y0 = p.y; versEcranDans(camera, 2 * c.x1 + 1, 2 * c.y1 + 1, p, 0.5); R.x1 = p.x; R.y1 = p.y;
  const dx = R.x1 - R.x0, dy = R.y1 - R.y0, l = Math.hypot(dx, dy); if (!(l > 0)) return;
  const bx = -BARRE * e * dy / l, by = BARRE * e * dx / l;
  ligne(ctx, R.x0, R.y0, R.x1, R.y1, COULEURS_LAME.trait, TIRETS, e);
  ligne(ctx, R.x0 - bx, R.y0 - by, R.x0 + bx, R.y0 + by, COULEURS_LAME.trait, PLEIN, e); ligne(ctx, R.x1 - bx, R.y1 - by, R.x1 + bx, R.y1 + by, COULEURS_LAME.trait, PLEIN, e);
  ctx.setLineDash(PLEIN);
}
