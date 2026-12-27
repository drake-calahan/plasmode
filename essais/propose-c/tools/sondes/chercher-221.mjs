// essai de la décision 221 (b) : le trait après lequel son cœur ne mange plus, d'après ce que l'écran sait (champ 57). chercher(v) : [V1, V2, V3], voir propose-221.mjs
import { refusCoupe } from '../../src/interface/offre.js';
import { coeurMange } from '../../src/interface/nourrice.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { PL_BOUT, PL_TRAIT, JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RF_NUMERO, RF_LARGEUR, RF_LIGNES, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe } from '../../src/interface/lecteur-trame.js';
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

/** (Décision 223, bras C) Le trait raccourci à sa portée : de sa première case éclairée, tant que les suivantes le sont ; la même lecture que la règle (coupe.js, borner). */
export function borner(v, c) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0)))); let d = null, f = null;
  for (let s = 0; s <= n; s++) { const x = Math.round(c.x0 + (c.x1 - c.x0) * s / n), y = Math.round(c.y0 + (c.y1 - c.y0) * s / n); if ((v.porteeLame[y * v.W + x] & (PL_TRAIT | PL_BOUT)) === 0) { if (d !== null) break; continue; } d ??= [x, y]; f = [x, y]; }
  return d === null ? null : { ...c, x0: d[0], y0: d[1], x1: f[0], y1: f[1] };
}
/** V4 : un trait dont toutes les cases sont éclairées, aussi long que la portée le permet (douze cases de chaque côté au plus), après lequel son cœur ne mange plus. Du cœur vers le flocon. */
export function chercherC(v) {
  if (!filetDit(v) || v.jetons[JE_LIBRES] <= 0) return null; const coeur = coeurAzur(v); if (coeur < 0) return null;
  const W = v.W, H = v.H, l = [], lu = i => (v.porteeLame[i] & (PL_TRAIT | PL_BOUT)) !== 0, faits = new Set();
  for (let i = v.repasFlocons[RF_CELLULE], k = 0; k < v.N; k++) { l.push(i); const p = v.repas[i] & RP_MASQUE; if (p === RP_COEUR || p === 0) break; i += PAS_X[p - 1] + W * PAS_Y[p - 1]; }
  for (const i of l.reverse()) { const x = i % W, y = (i - x) / W;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const u = x + a, w = y + b; if (u < 0 || w < 0 || u >= W || w >= H || a * a + b * b > 4 || !lu(w * W + u)) continue;
      for (let q = 0; q < 8; q++) { const nx = Math.cos(q * Math.PI / 8), ny = Math.sin(q * Math.PI / 8), bout = s => { let e = [u, w]; for (let t = 1; t <= 12; t++) { const p = Math.round(u + s * t * nx), r = Math.round(w + s * t * ny); if (p < 0 || r < 0 || p >= W || r >= H || !lu(r * W + p)) break; e = [p, r]; } return e; }, A = bout(-1), B = bout(1), cle = `${A},${B}`;
        if (faits.has(cle)) continue; faits.add(cle);
        const c = { type: 'couper', x0: A[0], y0: A[1], x1: B[0], y1: B[1], cible: AZUR }; if (refusCoupe(v, c) !== 0) continue; const e = borner(v, c); if (e === null) continue;
        const o = ote(e, W), o2 = e.x0 === e.x1 && e.y0 === e.y1 ? j => ((j % W) - e.x0) ** 2 + (((j / W) | 0) - e.y0) ** 2 <= 2.25 : o; if (o2(coeur) || encore(v, coeur, o2)) continue; return c; } } }
  return null;
}
