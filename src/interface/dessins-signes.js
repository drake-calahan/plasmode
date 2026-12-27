// PLASMODE v2 — le dessin des signes de la carte (lot T2b-4, décisions 204 et 206 du cahier du J3) : chaque dessin dans un carré de − 1 à 1, sa pastille (ronde, elle parle de
// toi ; en losange, d'Azur) et l'anneau qui se vide quand un temps court. La carte (signes.js) et la page des gestes (« Les signes ») tracent les mêmes. Sans allocation.
import { RAYON_TETE, SOMMET_EPINGLE, TETE_EPINGLE } from './selection.js';

export const COULEURS_SIGNES = Object.freeze({ or: '#ffd84a', bleu: '#5fc8ff', orange: '#ff9d3c', rouge: '#ff5a3c', gris: '#d3cfe6', blanc: '#fdfaf0', creme: '#f1ead6', noir: 'rgba(6, 8, 4, 0.92)', plaque: '#ffe9e2', encre: '#3a0b00' });
const TAU = 2 * Math.PI, HAUT = -Math.PI / 2, PLEIN = [], RESTE = [0.5, 0.5], NOIR = COULEURS_SIGNES.noir;
/** Le demi-losange, pour un disque de rayon 1 : les deux pastilles pèsent autant à l'œil. */
export const LOSANGE = 1.28;

// ton épingle, dans un carré de − 1 à 1 : le milieu de sa tête, son rayon, et l'angle où ses flancs la touchent (selection.js)
const DEMI_EPINGLE = SOMMET_EPINGLE / 2, TETE = 1 - TETE_EPINGLE / DEMI_EPINGLE, RAYON = RAYON_TETE / DEMI_EPINGLE, FLANC = Math.PI / 2 + Math.acos(RAYON_TETE / TETE_EPINGLE), OEIL = 0.36;

const trait = (c, x0, y0, x1, y1) => { c.moveTo(x0, y0); c.lineTo(x1, y1); };
/** Chaque signe, à tracer d'un trait. */
export const DESSINS = Object.freeze({
  // un bras attend du sucre : une goutte vide
  goutte(c) { c.moveTo(0, -1); c.bezierCurveTo(0.35, -0.35, 0.7, 0, 0.7, 0.32); c.arc(0, 0.32, 0.7, 0, Math.PI); c.bezierCurveTo(-0.7, 0, -0.35, -0.35, 0, -1); },
  // un autre passe d'abord : une pause
  pause(c) { trait(c, -0.38, -0.7, -0.38, 0.7); trait(c, 0.38, -0.7, 0.38, 0.7); },
  // il est bloqué, qui que ce soit : une flèche contre une barre
  barre(c) { trait(c, -0.95, 0, 0.3, 0); c.moveTo(-0.15, -0.5); c.lineTo(0.3, 0); c.lineTo(-0.15, 0.5); trait(c, 0.8, -0.9, 0.8, 0.9); },
  // il est coupé de ton cœur : la croix de son trait (228 a)
  croix(c) { trait(c, -0.75, -0.75, 0.75, 0.75); trait(c, -0.75, 0.75, 0.75, -0.75); },
  // le cœur d'une autre
  coeur(c) { c.moveTo(0, 0.85); c.bezierCurveTo(-1.25, 0, -0.95, -0.85, -0.42, -0.8); c.bezierCurveTo(-0.15, -0.78, 0, -0.55, 0, -0.38); c.bezierCurveTo(0, -0.55, 0.15, -0.78, 0.42, -0.8); c.bezierCurveTo(0.95, -0.85, 1.25, 0, 0, 0.85); },
  // un second cœur, qui naît ou qui bat dans une part coupée : le même, creux ; et la part qui n'en aura pas : barré (T2b-5, 203 d ; forme d'avant, un cœur brisé pour tout reste)
  creux(c) { DESSINS.coeur(c); },
  creuxBarre(c) { DESSINS.coeur(c); trait(c, -0.95, 0.85, 0.95, -0.85); },
  // un ordre d'elle : ton épingle (lentilles.js, goutteEpingle), la pointe en bas (232 d ; forme d'avant, un losange sur sa tige, que presque aucun lecteur n'a compris)
  epingle(c) { c.moveTo(0, 1); c.arc(0, TETE, RAYON, FLANC, 3 * Math.PI - FLANC); c.closePath(); },
  // au milieu de sa tête, le losange d'une rivale : sans les couleurs, elle n'est pas à toi (204-4)
  oeil(c) { c.moveTo(0, TETE - OEIL); c.lineTo(OEIL, TETE); c.lineTo(0, TETE + OEIL); c.lineTo(-OEIL, TETE); c.closePath(); },
  // elle vient manger ici : une goutte pleine
  mange(c) { DESSINS.goutte(c); },
  // sa coupe : une paire de ciseaux ouverte
  ciseaux(c) { trait(c, -0.35, 0.3, 0.75, -0.95); trait(c, 0.35, 0.3, -0.75, -0.95); c.moveTo(-0.18, 0.62); c.arc(-0.48, 0.62, 0.3, 0, TAU); c.moveTo(0.78, 0.62); c.arc(0.48, 0.62, 0.3, 0, TAU); },
  // ça mord : une gueule ouverte (des dents, à cette taille, faisaient quatre croix)
  machoires(c) { c.moveTo(0.05, 0); c.lineTo(0.78, -0.55); c.arc(0, 0, 0.95, -0.62, 0.62, true); c.lineTo(0.05, 0); },
});

const PLEINS = Object.freeze(new Set(['coeur', 'mange', 'epingle']));
/** Le dessin `nom` centré en (x, y), dans un carré de demi-côté `r` px. */
export function tracerDessin(ctx, nom, x, y, r, couleur, e) {
  ctx.setLineDash(PLEIN); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.beginPath(); DESSINS[nom](ctx); ctx.restore();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = couleur; ctx.lineWidth = Math.max(1.8, 2 * e); ctx.stroke();
  if (PLEINS.has(nom)) { ctx.fillStyle = couleur; ctx.fill(); }
}
// le tour d'une pastille à `r` px, depuis midi : il rend sa longueur
function tour(ctx, x, y, r, azur) {
  ctx.beginPath();
  if (!azur) { ctx.arc(x, y, r, HAUT, HAUT + TAU); ctx.closePath(); return TAU * r; }
  const q = LOSANGE * r; ctx.moveTo(x, y - q); ctx.lineTo(x + q, y); ctx.lineTo(x, y + q); ctx.lineTo(x - q, y); ctx.closePath(); return 4 * Math.SQRT2 * q;
}
/**
 * La flèche d'un combat (décision 208 b, 2), de `long` px, centrée en (x, y), vers (ux, uy) : son pourtour sombre, puis la couleur de celui qui avance. Sans les couleurs, celle
 * d'Azur se distingue encore : sa queue est fendue (204-4).
 */
export function tracerFleche(ctx, x, y, ux, uy, long, couleur, azur, e) {
  const a = long / 2, b = a - 0.5 * long, w = 0.38 * long, s = 0.17 * long;
  ctx.setLineDash(PLEIN); ctx.lineJoin = 'round'; ctx.beginPath();
  ctx.moveTo(x + a * ux, y + a * uy); ctx.lineTo(x + b * ux - w * uy, y + b * uy + w * ux); ctx.lineTo(x + b * ux - s * uy, y + b * uy + s * ux); ctx.lineTo(x - a * ux - s * uy, y - a * uy + s * ux);
  if (azur) ctx.lineTo(x - (a - 0.24 * long) * ux, y - (a - 0.24 * long) * uy);
  ctx.lineTo(x - a * ux + s * uy, y - a * uy - s * ux); ctx.lineTo(x + b * ux + s * uy, y + b * uy - s * ux); ctx.lineTo(x + b * ux + w * uy, y + b * uy - w * ux); ctx.closePath();
  ctx.strokeStyle = NOIR; ctx.lineWidth = 5 * e; ctx.stroke(); ctx.fillStyle = couleur; ctx.fill();
}
/** Ses deux longueurs. */
export const FLECHES = Object.freeze([22, 34]);
/** La place que prend une pastille, de son centre à son bord : avec l'anneau d'un temps qui court (`part` >= 0), ou sans. */
export const demiPastille = (r, azur, part, e) => (azur ? LOSANGE : 1) * (r + (part >= 0 ? 7.5 : 3) * e);
/** Une pastille : son fond, son dessin, et `part` (de 1 à 0, − 1 sans temps), ce qu'il reste de son anneau. */
export function tracerPastille(ctx, nom, x, y, r, couleur, azur, part, e) {
  ctx.setLineDash(PLEIN); ctx.lineJoin = 'round'; tour(ctx, x, y, r + (part >= 0 ? 7 : 3) * e, azur); ctx.fillStyle = NOIR; ctx.fill();
  ctx.strokeStyle = couleur;
  if (part < 0) { tour(ctx, x, y, r + 0.5 * e, azur); ctx.lineWidth = 1.5 * e; ctx.stroke(); } else {
    const bord = tour(ctx, x, y, r + 4 * e, azur); ctx.lineWidth = 3.4 * e; ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1;
    RESTE[0] = bord * Math.min(1, part); RESTE[1] = bord; ctx.lineCap = 'butt'; ctx.setLineDash(RESTE); ctx.stroke(); ctx.setLineDash(PLEIN);
  }
  tracerDessin(ctx, nom, x, y, (azur ? 0.72 : 0.64) * r, couleur, e);
}

const forme = (ctx, nom, x, y, haut, sens) => { ctx.save(); ctx.translate(x, y - sens * haut / 2); ctx.scale(haut / 2, sens * haut / 2); ctx.beginPath(); DESSINS[nom](ctx); ctx.restore(); };
/**
 * (219 d, 232 d) Une épingle d'une rivale, de `haut` px, sa pointe en (x, y) ; `sens` : 1, sa tête au-dessus, − 1, au-dessous. La même que la tienne, en bleu ; cerclée de sombre, elle se
 * voit sur un corps bleu comme sur un flocon.
 */
export function tracerEpingle(ctx, x, y, haut, sens, couleur, e) {
  ctx.setLineDash(PLEIN); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  forme(ctx, 'epingle', x, y, haut, sens); ctx.strokeStyle = NOIR; ctx.lineWidth = 5 * e; ctx.stroke(); ctx.fillStyle = couleur; ctx.fill();
  forme(ctx, 'oeil', x, y, haut, sens); ctx.fillStyle = NOIR; ctx.fill();
}

/** Quatre coins crème, bordés de noir, autour du rectangle de centre (x, y), large de l et haut de h : ce qu'une phrase du bas de l'écran désigne (décision 206 b, 5). */
export function tracerCoins(c, x, y, l, h, e) {
  const u = l / 2, v = h / 2, b = Math.min(12 * e, 0.3 * l, 0.3 * h);
  c.setLineDash(PLEIN); c.beginPath();
  for (let k = 0; k < 4; k++) { const sx = k % 2 === 0 ? -1 : 1, sy = k < 2 ? -1 : 1; c.moveTo(x + sx * (u - b), y + sy * v); c.lineTo(x + sx * u, y + sy * v); c.lineTo(x + sx * u, y + sy * (v - b)); }
  for (let k = 0; k < 2; k++) { c.strokeStyle = k === 0 ? NOIR : COULEURS_SIGNES.creme; c.lineWidth = (k === 0 ? 6 : 3) * e; c.stroke(); }
}
