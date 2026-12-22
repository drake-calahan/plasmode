// PLASMODE v2 — le noir à l'écran (cahier du J4, § 5.2 « Le noir » : ce qu'on ne voit pas se lit comme tel, les odeurs se
// voient ; lot L11, tâche 5). Appelé par lentilles.js (creerLentilles().dessiner, option `noir`) par un renvoi d'une
// ligne, sous la scène : un voile sombre sur les cellules non révélées (champ 6, revele), les odeurs (champ 61) en une
// teinte violette, voilées ou non (plus claires une fois révélées), et un losange clair sur chaque calcite vue (champ 7
// et champ 64). Ni l'or de l'objectif ni le rouge de la menace. L'image a une cellule par pixel, agrandie par la caméra
// (lissée) ; les ondes de la peau ne la courbent pas (au rapport). Rien n'est alloué d'une image à l'autre à maille égale.
import { GI_NUMERO, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, VIDE } from './lecteur-trame.js';
import { versEcranDans } from './camera.js';
import { odeurDe, natureGisement, oeilsDe, puceOeil } from './ecran-j4.js';

/** Le voile (RVB, opacité sur 255) d'une cellule non révélée sans odeur. */
export const VOILE = Object.freeze([6, 8, 16, 190]);
/** La teinte des odeurs (RVB) ; l'opacité d'une odeur révélée au plus fort (15). */
export const TEINTE_ODEUR = Object.freeze([150, 110, 255]), ODEUR_REVELEE = 110;
const COULEUR_CALCITE = '#e8f4ff', COULEUR_OEIL = '#cfe0ff';

/**
 * Remplit `pixels` (RVBA, 4 × N octets, une cellule par pixel, rang y·W + x) : voile sur le non révélé, teinte d'odeur
 * (mêlée au voile dans le noir, seule et plus claire sur le révélé), transparent ailleurs. Rend `pixels`.
 */
export function voileNoirDans(vue, pixels) {
  const N = vue.N, R = vue.revele, [vr, vg, vb, va] = VOILE, [tr, tg, tb] = TEINTE_ODEUR;
  for (let i = 0; i < N; i++) {
    const k = odeurDe(vue, i), q = 4 * i;
    if (R[i] === 0) {
      const f = k === 0 ? 0 : 0.25 + 0.5 * k / 15;
      pixels[q] = vr + (tr - vr) * f; pixels[q + 1] = vg + (tg - vg) * f; pixels[q + 2] = vb + (tb - vb) * f; pixels[q + 3] = va;
    } else if (k > 0) {
      pixels[q] = tr; pixels[q + 1] = tg; pixels[q + 2] = tb; pixels[q + 3] = Math.round(ODEUR_REVELEE * k / 15);
    } else { pixels[q] = 0; pixels[q + 1] = 0; pixels[q + 2] = 0; pixels[q + 3] = 0; }
  }
  return pixels;
}

const travail = { W: 0, H: 0, pixels: null, image: null, toile: null, ctx: null, a: { x: 0, y: 0 }, b: { x: 0, y: 0 } };
function toileDe(W, H) {
  const t = travail;
  if (t.W === W && t.H === H && t.toile !== null) return t;
  t.W = W; t.H = H; t.pixels = new Uint8ClampedArray(4 * W * H);
  if (typeof OffscreenCanvas === 'function') t.toile = new OffscreenCanvas(W, H);
  else if (globalThis.document && typeof globalThis.document.createElement === 'function') { t.toile = globalThis.document.createElement('canvas'); t.toile.width = W; t.toile.height = H; }
  else t.toile = null;
  t.ctx = t.toile ? t.toile.getContext('2d') : null;
  t.image = t.ctx && typeof ImageData === 'function' ? new ImageData(t.pixels, W, H) : null;
  return t;
}

/**
 * Dessine le noir sur `ctx` (la toile de la surcouche, en px CSS) : le voile et les odeurs, puis les calcites vues et la
 * puce de chaque Œil (portée et état). `options` : `{ echelle }` (les étiquettes, comme la toile).
 */
export function dessinerNoir(ctx, vue, camera, options = {}) {
  const t = toileDe(vue.W, vue.H);
  if (t.ctx !== null && t.image !== null) {
    voileNoirDans(vue, t.pixels);
    t.ctx.putImageData(t.image, 0, 0);
    const a = versEcranDans(camera, 0, 0, t.a), b = versEcranDans(camera, vue.W, vue.H, t.b);
    const lisse = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(t.toile, a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.imageSmoothingEnabled = lisse;
  }
  // les calcites vues : un losange clair
  const I = vue.gisements, e = camera.echelle, s = Math.max(5, 1.6 * e);
  ctx.setLineDash([]); ctx.strokeStyle = COULEUR_CALCITE; ctx.lineWidth = 2;
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = I[r * GI_LARGEUR + GI_NUMERO];
    if (g === VIDE || g < 0 || natureGisement(vue, g) !== 1) continue;
    const p = versEcranDans(camera, I[r * GI_LARGEUR + GI_X] + 0.5, I[r * GI_LARGEUR + GI_Y] + 0.5, t.a);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s, p.y); ctx.closePath(); ctx.stroke();
  }
  // la puce de chaque Œil (J4-64 : portée et état)
  const L = oeilsDe(vue);
  for (let k = 0; k < L.length; k++) {
    const u = puceOeil(L[k]), p = versEcranDans(camera, u.x + 0.5, u.y + 0.5, t.a);
    ctx.fillStyle = COULEUR_OEIL; ctx.fillText(u.texte, p.x, p.y - 14 * (options.echelle ?? 1));
  }
}
