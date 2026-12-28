// PLASMODE v2 — recoudre à la croix d'une rupture (lot T2b-1b, point 4 ; décisions 190, 191 c et 192 c du cahier du J3). La croix « Rompu ici »,
// ou le trou qui reste devant un bras arrivé, montre où ton corps s'est ouvert ; un Appel y envoyait un seul bras, qui s'arrêtait à la première
// cellule, et le trou restait (sixième joueur neuf, Le détour, graine 31, tics 3664 et 3794). Ce module trouve les deux bras de part et d'autre, et
// demande à l'aperçu de Relier (relier.js) si un passage les joint. Des fonctions pures de la vue : ni dessin, ni geste.
import { JOUEUR, RAISONS } from './lecteur-trame.js';
import { apercuRelier } from './relier.js';
import { corpsQuiTient } from './route.js';
import { MEME_PART } from './textes/ordres.js';

/** Un bras se cherche à ce nombre de cellules de la croix au plus ; un morceau plus petit que MORCEAU cellules n'en est pas un (ROMPU_MIN, ressenti.js). */
export const PORTEE_COUTURE = 14, MORCEAU = 5;
/** L'ordre qui recoud : sa notion, fermée, laisse l'Appel ordinaire sur la croix. */
export const ORDRE_COUTURE = 'relier';
const BRAS_MAX = 3, REFUS_PART = Object.freeze({ code: RAISONS.ordreInvalide, cause: MEME_PART });

// les cellules du joueur liées à i dans le disque, marquées `n` dans `de` ; rend la plus proche de la croix et sa distance
function groupe(vue, i, n, de, dedans, x, y) {
  const { W, H, proprio } = vue, file = [i];
  let i0 = i, d0 = Infinity;
  de.set(i, n);
  while (file.length > 0) {
    const c = file.pop(), u = c % W, v = (c - u) / W, d = (u - x) * (u - x) + (v - y) * (v - y);
    if (d < d0 || (d === d0 && c < i0)) { d0 = d; i0 = c; }
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const p = u + a, q = v + b, j = q * W + p;
      if (p >= 0 && q >= 0 && p < W && q < H && proprio[j] === JOUEUR && !de.has(j) && dedans(p, q)) { de.set(j, n); file.push(j); }
    }
  }
  return { i: i0, d: d0 };
}
// le morceau du corps qui porte la cellule i a-t-il MORCEAU cellules au moins ?
function assez(vue, i) {
  const { W, H, proprio } = vue, vus = new Set([i]), file = [i];
  while (file.length > 0 && vus.size < MORCEAU) {
    const c = file.pop(), u = c % W, v = (c - u) / W;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = u + a, q = v + b, j = q * W + p; if (p >= 0 && q >= 0 && p < W && q < H && proprio[j] === JOUEUR && !vus.has(j)) { vus.add(j); file.push(j); } }
  }
  return vus.size >= MORCEAU;
}

/**
 * Les deux bras à recoudre autour de la cellule (x, y) d'une croix : `{ x, y, a, b, refus, cellules, chemin }`, a et b les deux points d'un Relier ([x, y],
 * le plus proche de la croix d'abord), le reste comme apercuRelier. Des BRAS_MAX bras les plus proches, la première paire que Relier accepte ; sans
 * aucune, la première refusée, avec sa cause. null : moins de deux bras à PORTEE_COUTURE cellules, il n'y a rien à joindre.
 * (Décision 258) Une part coupée est là, avec ou sans son second cœur : la première paire qui la joint à ton premier cœur ; sans elle, le refus de celle qui l'aurait jointe, ou MEME_PART. Forme d'avant : la
 * première paire acceptée ; à Carmin, graine 4832, deux bras de la même part se sont joints, et un Appel est resté là 1:47 pour rien.
 */
export function couture(vue, x, y) {
  const { W, H, proprio } = vue, R = PORTEE_COUTURE, dedans = (p, q) => (p - x) * (p - x) + (q - y) * (q - y) <= R * R, de = new Map(), bras = [];
  for (let q = Math.max(0, y - R); q <= Math.min(H - 1, y + R); q++) for (let p = Math.max(0, x - R); p <= Math.min(W - 1, x + R); p++) {
    const i = q * W + p;
    if (proprio[i] !== JOUEUR || !dedans(p, q) || de.has(i)) continue;
    const g = groupe(vue, i, bras.length, de, dedans, x, y);
    if (assez(vue, g.i)) bras.push(g);
  }
  if (bras.length < 2) return null;
  const tient = corpsQuiTient(vue); for (const g of bras) g.tient = tient[g.i] === 1;
  bras.sort((a, b) => a.d - b.d || a.i - b.i);
  // les plus proches, et le plus proche de l'autre côté de la coupe s'il n'en est pas
  const autre = bras.findIndex(g => g.tient !== bras[0].tient), part = autre > 0 || !bras[0].tient; if (autre >= BRAS_MAX) bras[BRAS_MAX - 1] = bras[autre]; bras.length = Math.min(bras.length, BRAS_MAX);
  let refuse = null, dePart = null;
  for (let k = 1; k < bras.length; k++) for (let h = 0; h < k; h++) {
    const point = g => [g.i % W, (g.i - g.i % W) / W], a = point(bras[h]), b = point(bras[k]), r = apercuRelier(vue, a, b);
    if (part && bras[h].tient === bras[k].tient) { dePart ??= { x, y, a, b, ...r, refus: r.refus ?? REFUS_PART }; continue; }
    if (r.refus === null) return { x, y, a, b, ...r };
    refuse ??= { x, y, a, b, ...r };
  }
  return refuse ?? dePart ?? null;
}
