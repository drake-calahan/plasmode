// PLASMODE v2 — la lumière de la Lame armée (cahier du J3, § 0.54, décision 172 c, point 2). Un joueur neuf a tracé 40 traits, 19 refusés « Trop
// loin » : rien ne montrait où elle porte. Armée, elle éclaire donc, sur la toile, là où un trait est accepté chez une rivale à cet instant : la zone
// vient de la trame (champ 53), écrite par la règle elle-même (src/logique/coupe.js, porteeLame) ; ce module ne juge rien. Les cellules de la
// rivale qui y sont, un carré clair chacune, forme et lumière, jamais la couleur seule ; le sol, un voile à peine ; ton corps et les murs, rien ;
// et le bord de la zone, d'un trait. Sans Appel libre, aucune cellule d'elle ne se coupe : rien ne s'éclaire (la case et la ligne d'aide le disent).
// Les places se refont quand le tic ou la vue change, dans des tableaux gardés, en pixels entiers : rien d'alloué d'une image à l'autre.
import { JE_LIBRES, JOUEUR, PL_BOUT, PL_TRAIT, PROPRIO_LIBRE, PROPRIO_MUR } from './lecteur-trame.js';
import { PointEcran, versEcranDans } from './camera.js';

export const COULEURS_LUMIERE = Object.freeze({ coupe: 'rgba(255, 255, 255, 0.5)', sol: 'rgba(255, 255, 255, 0.13)', bord: 'rgba(255, 255, 255, 0.6)' });
const ZONE = PL_TRAIT | PL_BOUT, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
const p = new PointEcran();
const M = { tic: -2, W: 0, cx: 0.5, cy: 0.5, echelle: 0.5, l: 0, h: 0, champ: null, n: 0, nb: 0, places: new Int32Array(0), fortes: new Uint8Array(0), bords: new Int32Array(0) };

function refaire(vue, camera) {
  const { W, H, N, proprio, porteeLame } = vue, e = camera.echelle, demi = e / 2;
  if (M.fortes.length < N) { M.fortes = new Uint8Array(N); M.places = new Int32Array(2 * N); M.bords = new Int32Array(16 * N); }
  const P = M.places, F = M.fortes, B = M.bords;
  let n = 0, nb = 0;
  for (let i = 0; i < N; i++) {
    if ((porteeLame[i] & ZONE) === 0 || proprio[i] === PROPRIO_MUR) continue;
    const x = i % W, y = (i - x) / W, q = proprio[i];
    for (let d = 0; d < 4; d++) {
      const a = x + DX[d], b = y + DY[d];
      if (a < 0 || b < 0 || a >= W || b >= H || (porteeLame[b * W + a] & ZONE) !== 0 || proprio[b * W + a] === PROPRIO_MUR) continue;
      const u = d === 0 ? 1 : 0, v = d === 2 ? 1 : 0, droit = d < 2;   // le côté commun, de coin à coin
      versEcranDans(camera, x + u, y + v, p); B[nb++] = Math.round(p.x); B[nb++] = Math.round(p.y);
      versEcranDans(camera, x + (droit ? u : 1), y + (droit ? 1 : v), p); B[nb++] = Math.round(p.x); B[nb++] = Math.round(p.y);
    }
    if (q === JOUEUR) continue;
    versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5);
    P[2 * n] = Math.round(p.x - demi); P[2 * n + 1] = Math.round(p.y - demi); F[n++] = q === PROPRIO_LIBRE ? 0 : 1;
  }
  M.n = n; M.nb = nb;
}

/** (Décisions 184 e et 244) La rivale sur qui la lumière tombe à cet instant, que nomme la ligne de la Lame ; 0 : aucune, ou deux. */
export function rivaleEclairee(vue) {
  const { N, proprio, porteeLame } = vue; let org = 0;
  if (porteeLame === undefined || vue.jetons[JE_LIBRES] <= 0) return 0;
  for (let i = 0; i < N; i++) if ((porteeLame[i] & ZONE) !== 0 && proprio[i] > JOUEUR && proprio[i] !== PROPRIO_MUR && proprio[i] !== org) { if (org > 0) return 0; org = proprio[i]; }
  return org;
}

/** La lumière de la Lame armée, tracée dans `ctx` ; `echelle` : celle de l'écran (l'épaisseur du bord). */
export function tracerLumiereLame(ctx, vue, camera, echelle = 1) {
  if (vue.porteeLame === undefined || vue.jetons[JE_LIBRES] <= 0) return;
  if (M.tic !== vue.tic || M.champ !== vue.porteeLame || M.W !== vue.W || M.cx !== camera.cx || M.cy !== camera.cy || M.echelle !== camera.echelle || M.l !== camera.largeurEcran || M.h !== camera.hauteurEcran) {
    M.tic = vue.tic; M.champ = vue.porteeLame; M.W = vue.W; M.cx = camera.cx; M.cy = camera.cy; M.echelle = camera.echelle; M.l = camera.largeurEcran; M.h = camera.hauteurEcran;
    refaire(vue, camera);
  }
  const P = M.places, F = M.fortes, B = M.bords, cote = Math.max(1, Math.round(camera.echelle)), marge = cote >= 6 ? Math.round(cote / 7) : 0, dedans = cote - 2 * marge;
  ctx.fillStyle = COULEURS_LUMIERE.sol;
  for (let k = 0; k < M.n; k++) if (F[k] === 0) ctx.fillRect(P[2 * k], P[2 * k + 1], cote, cote);
  ctx.fillStyle = COULEURS_LUMIERE.coupe;
  for (let k = 0; k < M.n; k++) if (F[k] === 1) ctx.fillRect(P[2 * k] + marge, P[2 * k + 1] + marge, dedans, dedans);
  if (M.nb === 0) return;
  ctx.strokeStyle = COULEURS_LUMIERE.bord; ctx.lineWidth = Math.max(1, Math.round(echelle)); ctx.beginPath();
  for (let k = 0; k < M.nb; k += 4) { ctx.moveTo(B[k], B[k + 1]); ctx.lineTo(B[k + 2], B[k + 3]); }
  ctx.stroke();
}
