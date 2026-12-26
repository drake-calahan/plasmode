// PLASMODE v2 — le dessin des signes de la carte (lot T2b-4, décisions 204 et 206 du cahier du J3) : chaque dessin dans un carré de − 1 à 1, sa pastille (ronde, elle parle de
// toi ; en losange, d'Azur) et l'anneau qui se vide quand un temps court. La carte (signes.js) et la page des gestes (« Les signes ») tracent les mêmes. Sans allocation.
export const COULEURS_SIGNES = Object.freeze({ or: '#ffd84a', bleu: '#5fc8ff', orange: '#ff9d3c', rouge: '#ff5a3c', gris: '#d3cfe6', blanc: '#fdfaf0', noir: 'rgba(6, 8, 4, 0.92)', plaque: '#ffe9e2', encre: '#3a0b00' });
const TAU = 2 * Math.PI, HAUT = -Math.PI / 2, PLEIN = [], RESTE = [0.5, 0.5], NOIR = COULEURS_SIGNES.noir;
/** Le demi-losange, pour un disque de rayon 1 : les deux pastilles pèsent autant à l'œil. */
export const LOSANGE = 1.28;

const trait = (c, x0, y0, x1, y1) => { c.moveTo(x0, y0); c.lineTo(x1, y1); };
/** Chaque signe, à tracer d'un trait. */
export const DESSINS = Object.freeze({
  // sa coupe : une paire de ciseaux ouverte
  ciseaux(c) { trait(c, -0.35, 0.3, 0.75, -0.95); trait(c, 0.35, 0.3, -0.75, -0.95); c.moveTo(-0.18, 0.62); c.arc(-0.48, 0.62, 0.3, 0, TAU); c.moveTo(0.78, 0.62); c.arc(0.48, 0.62, 0.3, 0, TAU); },
  // elle dévore : deux mâchoires
  machoires(c) {
    c.moveTo(-0.95, -0.75); c.lineTo(-0.6, -0.1); c.lineTo(-0.3, -0.65); c.lineTo(0, -0.1); c.lineTo(0.3, -0.65); c.lineTo(0.6, -0.1); c.lineTo(0.95, -0.75);
    c.moveTo(-0.95, 0.75); c.lineTo(-0.6, 0.15); c.lineTo(-0.3, 0.7); c.lineTo(0, 0.15); c.lineTo(0.3, 0.7); c.lineTo(0.6, 0.15); c.lineTo(0.95, 0.75);
  },
});

/** Le dessin `nom` centré en (x, y), dans un carré de demi-côté `r` px. */
export function tracerDessin(ctx, nom, x, y, r, couleur, e) {
  ctx.setLineDash(PLEIN); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.beginPath(); DESSINS[nom](ctx); ctx.restore();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = couleur; ctx.lineWidth = Math.max(1.8, 2 * e); ctx.stroke();
}
// le tour d'une pastille à `r` px, depuis midi : il rend sa longueur
function tour(ctx, x, y, r, azur) {
  ctx.beginPath();
  if (!azur) { ctx.arc(x, y, r, HAUT, HAUT + TAU); ctx.closePath(); return TAU * r; }
  const q = LOSANGE * r; ctx.moveTo(x, y - q); ctx.lineTo(x + q, y); ctx.lineTo(x, y + q); ctx.lineTo(x - q, y); ctx.closePath(); return 4 * Math.SQRT2 * q;
}
/** La place que prend une pastille, de son centre à son bord : avec l'anneau d'un temps qui court (`part` >= 0), ou sans. */
export const demiPastille = (r, azur, part, e) => (azur ? LOSANGE : 1) * (r + (part >= 0 ? 7.5 : 3) * e);
/** Une pastille : son fond, son dessin, et `part` (de 1 à 0, − 1 sans temps), ce qu'il reste de son anneau. */
export function tracerPastille(ctx, nom, x, y, r, couleur, azur, part, e) {
  ctx.setLineDash(PLEIN); ctx.lineJoin = 'round'; tour(ctx, x, y, r + (part >= 0 ? 7 : 3) * e, azur); ctx.fillStyle = NOIR; ctx.fill();
  ctx.strokeStyle = couleur;
  if (part < 0) { tour(ctx, x, y, r + 0.5 * e, azur); ctx.lineWidth = 1.5 * e; ctx.stroke(); } else {
    const long = tour(ctx, x, y, r + 4 * e, azur); ctx.lineWidth = 3.4 * e; ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1;
    RESTE[0] = long * Math.min(1, part); RESTE[1] = long; ctx.lineCap = 'butt'; ctx.setLineDash(RESTE); ctx.stroke(); ctx.setLineDash(PLEIN);
  }
  tracerDessin(ctx, nom, x, y, (azur ? 0.72 : 0.64) * r, couleur, e);
}
