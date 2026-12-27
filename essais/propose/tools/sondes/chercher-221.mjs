// essai de la décision 221 (b) : le trait après lequel son cœur ne mange plus, d'après ce que l'écran sait (champ 57). chercher(v) : [V1, V2, V3], voir propose-221.mjs
import { refusCoupe } from '../../src/interface/offre.js';
import { coeurMange } from '../../src/interface/nourrice.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { PL_BOUT, JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RF_NUMERO, RF_LARGEUR, RF_LIGNES, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe } from '../../src/interface/lecteur-trame.js';
const N4 = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]], AZUR = 2;
const ote = (c, W) => { const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy; return i => { const x = i % W, y = (i - x) / W, t = Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)), p = x - c.x0 - t * ux, q = y - c.y0 - t * uy; return p * p + q * q <= 2.25; }; };
// V1 : le parcours de l'annonce (repas.js), sur les cellules vues et celles des chemins
function encore(v, coeur, o) {
  const W = v.W, H = v.H, P = v.proprio, vu = new Uint8Array(v.N), file = [coeur]; vu[coeur] = 1;
  const sien = j => (P[j] === AZUR || (v.repas[j] & RP_MASQUE) !== 0) && !o(j), mange = new Set(); for (let q = 0; q < RF_LIGNES; q++) if (v.repasFlocons[q * RF_LARGEUR + RF_NUMERO] >= 0) mange.add(v.repasFlocons[q * RF_LARGEUR + RF_CELLULE]);
  const sol = i => { if (mange.has(i)) return true; const x = i % W, y = (i - x) / W; for (let r = 0; r < GI_LIGNES; r++) { const g = r * GI_LARGEUR; if (v.gisements[g + GI_RESTE] > 0 && (x - v.gisements[g + GI_X]) ** 2 + (y - v.gisements[g + GI_Y]) ** 2 <= rayonDe(v.gisements[g + GI_TENU_RAYON]) ** 2) return true; } return false; };
  for (let k = 0; k < file.length; k++) { const i = file[k], x = i % W, y = (i - x) / W; if (sol(i)) return true;
    for (let d = 0; d < 8; d++) { const p = x + PAS_X[d], q = y + PAS_Y[d], j = q * W + p; if (p < 0 || q < 0 || p >= W || q >= H || vu[j] || !sien(j)) continue; const u = y * W + p, w = q * W + x, f = z => P[z] !== 0 && P[z] !== AZUR; if (PAS_X[d] !== 0 && PAS_Y[d] !== 0 && (f(u) || f(w))) continue; vu[j] = 1; file.push(j); } }
  return false;
}
export function chercher(v) {
  const r = [null, null, null]; if (!filetDit(v) || v.jetons[JE_LIBRES] <= 0) return r; const coeur = coeurAzur(v); if (coeur < 0) return r;
  const W = v.W, H = v.H, l = []; for (let i = v.repasFlocons[RF_CELLULE], k = 0; k < v.N; k++) { l.push(i); const p = v.repas[i] & RP_MASQUE; if (p === RP_COEUR || p === 0) break; i += PAS_X[p - 1] + W * PAS_Y[p - 1]; }
  for (const i of l.reverse()) { const x = i % W, y = (i - x) / W;
    for (const [nx, ny] of N4) {
      const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
      if (c.x0 < 0 || c.y0 < 0 || c.x1 < 0 || c.y1 < 0 || c.x0 >= W || c.x1 >= W || c.y0 >= H || c.y1 >= H || refusCoupe(v, c) !== 0) continue; const o = ote(c, W); if (o(coeur)) continue;
      if (r[0] === null && !encore(v, coeur, o)) r[0] = c; if (r[1] === null && !coeurMange(v, coeur, o, true)) r[1] = c; if (r[0] !== null && r[1] !== null) break;
    } if (r[0] !== null && r[1] !== null) break; }
  if (r[0] !== null) { r[2] = r[0]; return r; }
  const zone = []; for (let i = 0; i < v.N; i++) if ((v.porteeLame[i] & PL_BOUT) !== 0) zone.push(i); if (zone.length === 0) return r;
  let mieux = Infinity;
  for (const i of l) { const x = i % W, y = (i - x) / W, prets = zone.map(j => [(j % W - x) ** 2 + (((j / W) | 0) - y) ** 2, j]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).slice(0, 6);
    for (const [d2, j] of prets) { const d = Math.sqrt(d2); if (d >= mieux || d < 0.5) continue; const u = j % W, w = (j - u) / W, c = { type: 'couper', x0: u, y0: w, x1: Math.round(x + 2 * (x - u) / d), y1: Math.round(y + 2 * (y - w) / d), cible: AZUR };
      if (c.x1 < 0 || c.y1 < 0 || c.x1 >= W || c.y1 >= H || refusCoupe(v, c) !== 0) continue; const o = ote(c, W); if (o(coeur) || encore(v, coeur, o)) continue; mieux = d; r[2] = c; } }
  return r;
}
