// PLASMODE v2 — le dessin des signes de la carte (lot T2b-4, décisions 204 et 206 du cahier du J3) : chaque dessin dans un carré de − 1 à 1, sa pastille (ronde, elle parle de
// toi ; en losange, d'Azur) et l'anneau qui se vide quand un temps court. La carte (signes.js) et la page des gestes (« Les signes ») tracent les mêmes. Sans allocation.
export const COULEURS_SIGNES = Object.freeze({ or: '#ffd84a', bleu: '#5fc8ff', orange: '#ff9d3c', rouge: '#ff5a3c', gris: '#d3cfe6', blanc: '#fdfaf0', noir: 'rgba(6, 8, 4, 0.92)', plaque: '#ffe9e2', encre: '#3a0b00' });
const TAU = 2 * Math.PI, HAUT = -Math.PI / 2, PLEIN = [], RESTE = [0.5, 0.5], NOIR = COULEURS_SIGNES.noir;
/** Le lien rompu ne tient pas dans un rond : sa pastille s'allonge d'autant de rayons, de chaque côté. */
const LONG = 0.95;
export const allonge = nom => (nom === 'rompu' ? LONG : 0);
/** Le demi-losange, pour un disque de rayon 1 : les deux pastilles pèsent autant à l'œil. */
export const LOSANGE = 1.28;

const trait = (c, x0, y0, x1, y1) => { c.moveTo(x0, y0); c.lineTo(x1, y1); };
/** Chaque signe, à tracer d'un trait. */
export const DESSINS = Object.freeze({
  // un bras attend du sucre : une goutte vide
  goutte(c) { c.moveTo(0, -1); c.bezierCurveTo(0.35, -0.35, 0.7, 0, 0.7, 0.32); c.arc(0, 0.32, 0.7, 0, Math.PI); c.bezierCurveTo(-0.7, 0, -0.35, -0.35, 0, -1); },
  // un autre passe d'abord : une pause
  pause(c) { trait(c, -0.38, -0.7, -0.38, 0.7); trait(c, 0.38, -0.7, 0.38, 0.7); },
  // il est bloqué, qui que ce soit : une flèche contre une barre
  barre(c) { trait(c, -0.95, 0, 0.3, 0); c.moveTo(-0.15, -0.5); c.lineTo(0.3, 0); c.lineTo(-0.15, 0.5); trait(c, 0.8, -0.9, 0.8, 0.9); },
  // il est coupé de ton cœur : un cœur, la croix d'une rupture, et le bout de bras qui n'y tient plus
  rompu(c) {
    c.moveTo(-1.25, 0.62); c.bezierCurveTo(-2.2, -0.05, -1.95, -0.72, -1.58, -0.68); c.bezierCurveTo(-1.38, -0.66, -1.25, -0.48, -1.25, -0.32); c.bezierCurveTo(-1.25, -0.48, -1.12, -0.66, -0.92, -0.68); c.bezierCurveTo(-0.55, -0.72, -0.3, -0.05, -1.25, 0.62);
    trait(c, 0.02, -0.42, 0.86, 0.42); trait(c, 0.86, -0.42, 0.02, 0.42); trait(c, 1.3, 0, 1.95, 0);
  },
  // le cœur d'une autre
  coeur(c) { c.moveTo(0, 0.85); c.bezierCurveTo(-1.25, 0, -0.95, -0.85, -0.42, -0.8); c.bezierCurveTo(-0.15, -0.78, 0, -0.55, 0, -0.38); c.bezierCurveTo(0, -0.55, 0.15, -0.78, 0.42, -0.8); c.bezierCurveTo(0.95, -0.85, 1.25, 0, 0, 0.85); },
  // un reste, coupé de son cœur : le même, brisé
  brise(c) { DESSINS.coeur(c); c.moveTo(0.12, -0.42); c.lineTo(-0.22, -0.08); c.lineTo(0.18, 0.18); c.lineTo(-0.05, 0.6); },
  // elle vient manger ici : une goutte pleine
  mange(c) { DESSINS.goutte(c); },
  // sa coupe : une paire de ciseaux ouverte
  ciseaux(c) { trait(c, -0.35, 0.3, 0.75, -0.95); trait(c, 0.35, 0.3, -0.75, -0.95); c.moveTo(-0.18, 0.62); c.arc(-0.48, 0.62, 0.3, 0, TAU); c.moveTo(0.78, 0.62); c.arc(0.48, 0.62, 0.3, 0, TAU); },
  // ça mord : une gueule ouverte (des dents, à cette taille, faisaient quatre croix)
  machoires(c) { c.moveTo(0.05, 0); c.lineTo(0.78, -0.55); c.arc(0, 0, 0.95, -0.62, 0.62, true); c.lineTo(0.05, 0); },
});

const PLEINS = Object.freeze(new Set(['coeur', 'mange']));
/** Le dessin `nom` centré en (x, y), dans un carré de demi-côté `r` px. */
export function tracerDessin(ctx, nom, x, y, r, couleur, e) {
  ctx.setLineDash(PLEIN); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.beginPath(); DESSINS[nom](ctx); ctx.restore();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = couleur; ctx.lineWidth = Math.max(1.8, 2 * e); ctx.stroke();
  if (PLEINS.has(nom)) { ctx.fillStyle = couleur; ctx.fill(); }
}
// le tour d'une pastille à `r` px, allongée de `long` px de chaque côté, depuis midi : il rend sa longueur
function tour(ctx, x, y, r, azur, long) {
  ctx.beginPath();
  if (!azur && long === 0) { ctx.arc(x, y, r, HAUT, HAUT + TAU); ctx.closePath(); return TAU * r; }
  if (!azur) { ctx.moveTo(x, y - r); ctx.lineTo(x + long, y - r); ctx.arc(x + long, y, r, HAUT, -HAUT); ctx.lineTo(x - long, y + r); ctx.arc(x - long, y, r, -HAUT, HAUT + TAU); ctx.closePath(); return TAU * r + 4 * long; }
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
/** Ses deux longueurs, et sa largeur pour une longueur de 1. */
export const FLECHES = Object.freeze([22, 34]), LARGE_FLECHE = 0.76;
/** La place que prend une pastille, de son centre à son bord : avec l'anneau d'un temps qui court (`part` >= 0), ou sans. */
export const demiPastille = (r, azur, part, e) => (azur ? LOSANGE : 1) * (r + (part >= 0 ? 7.5 : 3) * e);
/** Une pastille : son fond, son dessin, et `part` (de 1 à 0, − 1 sans temps), ce qu'il reste de son anneau. */
export function tracerPastille(ctx, nom, x, y, r, couleur, azur, part, e) {
  const long = allonge(nom) * r; ctx.setLineDash(PLEIN); ctx.lineJoin = 'round'; tour(ctx, x, y, r + (part >= 0 ? 7 : 3) * e, azur, long); ctx.fillStyle = NOIR; ctx.fill();
  ctx.strokeStyle = couleur;
  if (part < 0) { tour(ctx, x, y, r + 0.5 * e, azur, long); ctx.lineWidth = 1.5 * e; ctx.stroke(); } else {
    const bord = tour(ctx, x, y, r + 4 * e, azur, long); ctx.lineWidth = 3.4 * e; ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1;
    RESTE[0] = bord * Math.min(1, part); RESTE[1] = bord; ctx.lineCap = 'butt'; ctx.setLineDash(RESTE); ctx.stroke(); ctx.setLineDash(PLEIN);
  }
  tracerDessin(ctx, nom, x, y, (azur ? 0.72 : 0.64) * r, couleur, e);
}
