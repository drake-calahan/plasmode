// PLASMODE v2 — le second chemin d'une rivale (décision 200, prototype, volet A1) : coupée deux fois par le joueur, elle joue un Relier de son
// flocon le plus riche hors de son coeur à la sortie de sa porte, par un passage qui s'écarte de son bras. Une Lame ne ferme alors qu'un des deux.
// Elle ne lit que son corps, les murs, et ce qu'elle voit du joueur.
import { enPlaie } from '../coupe.js';
import { poserRelier, TYPE_RELIER } from '../intention.js';
import { jetonDans, LIBRE } from '../intention.js';

/** `porte` : les cellules entre son coeur et le pied du second chemin ; `ecart` : ce qui sépare le chemin de son bras, en cellules ; `max` : sa longueur. */
export const SECOND = Object.freeze({ porte: 14, ecart: 4, max: 60, court: 8, prixPres: 6, prixPlaie: 6 });
const LOIN = 0x3fffffff;

function travailDe(monde) {
  const T = monde.travail, N = monde.N;
  return T.secondChemin ?? (T.secondChemin = { prix: new Uint8Array(N), de: new Int32Array(N), file: new Int32Array(N), dans: new Uint8Array(N) });
}
/** Son Relier en cours, ou null. */
export function relierDe(org) { const I = org.etat.intentions; for (let a = 0; a < I.length; a++) if (I[a].type === TYPE_RELIER) return I[a]; return null; }

// la cellule d'elle sur son flocon le plus riche hors du flocon natal, la plus proche du centre de ce flocon ; -1 sans aucun
function boutLointain(monde, org, natal) {
  const { L, H, gisement, proprio, reserve } = monde, Gs = monde.etat.gisements; let m = -1, mr = 0;
  for (let k = 1; k < Gs.length; k++) {
    const f = Gs[k], R = f.rayon; if (k === natal || !(f.reste > 0)) continue;
    let s = 0, c = -1, dc = LOIN;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = f.x + dx, Y = f.y + dy, d = dx * dx + dy * dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= H - 1) continue;
      const i = Y * L + X; if (gisement[i] !== f.numero || proprio[i] !== org.id) continue;
      for (let n = 0; n < reserve.length; n++) s += reserve[n][i];
      if (d < dc) { dc = d; c = i; }
    }
    if (c >= 0 && s > mr) { mr = s; m = c; }
  }
  return m;
}
// le pied : la cellule du corps de son coeur la plus proche de lui, à `porte` cellules ou plus ; sans elle, la plus lointaine
function pied(monde, org, h) {
  const L = monde.L, hx = h % L, hy = (h - hx) / L, corps = monde.corps[h], p2 = SECOND.porte * SECOND.porte; let m = -1, d1 = LOIN, z = -1, dz = -1;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if (monde.corps[i] !== corps) continue;
    const dx = i % L - hx, dy = (i - i % L) / L - hy, d = dx * dx + dy * dy;
    if (d >= p2 && (d < d1 || (d === d1 && i < m))) { d1 = d; m = i; }
    if (d > dz || (d === dz && i < z)) { dz = d; z = i; }
  }
  return m >= 0 ? m : z;
}

/** Le passage du second chemin de `org` (les deux bouts compris), ou null : aucun flocon à relier, aucun passage, ou trop long. */
export function secondChemin(monde, org) {
  const { L, H, N, mur, proprio, voisin, pasX, pasY, cicatrice, tic } = monde, id = org.id, cs = org.etat.coeurs; if (cs.length === 0 || cs[0].cellule < 0) return null;
  const h = cs[0].cellule, A = boutLointain(monde, org, monde.gisement[h]); if (A < 0) return null;
  const B = pied(monde, org, h), ax = A % L, ay = (A - ax) / L, bx = B % L, by = (B - bx) / L; if (B < 0) return null;
  if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) < SECOND.court) return null;
  const W = travailDe(monde), { prix, de, file, dans } = W, e = SECOND.ecart, vu = org.revele;
  for (let i = 0; i < N; i++) { prix[i] = mur[i] || (proprio[i] !== 0 && (proprio[i] === id || vu[i] === 1)) ? 0 : enPlaie(cicatrice[i], tic) === 1 ? SECOND.prixPlaie : 1; de[i] = LOIN; dans[i] = 0; }
  for (let a = 0; a < org.n; a++) {
    const c = org.liste[a], x = c % L, y = (c - x) / L;
    for (let j = y > e ? y - e : 0; j <= y + e && j < H; j++) for (let i = x > e ? x - e : 0; i <= x + e && i < L; i++) { const k = j * L + i; if (prix[k] === 1) prix[k] = SECOND.prixPres; }
  }
  prix[A] = 1; prix[B] = 1;
  const ferme = c => mur[c] !== 0 || (proprio[c] !== 0 && proprio[c] !== id && vu[c] === 1);
  let q = 0, n = 1; de[B] = 0; file[0] = B; dans[B] = 1;
  while (n > 0) {
    const i = file[q]; q = (q + 1) % N; n--; dans[i] = 0;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d]; if (j < 0 || j >= N || prix[j] === 0) continue;
      if (d >= 4 && (ferme(i + pasX[d]) || ferme(i + pasY[d]))) continue;
      const nd = de[i] + (d < 4 ? 5 : 7) * prix[j]; if (nd >= de[j]) continue;
      de[j] = nd; if (dans[j] === 0) { dans[j] = 1; file[(q + n) % N] = j; n++; }
    }
  }
  if (de[A] >= LOIN) return null;
  const chemin = [A];
  for (let i = A; i !== B;) {
    let s = -1;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (prix[j] === 0 || de[j] >= LOIN || de[j] + (d < 4 ? 5 : 7) * prix[i] !== de[i] || (d >= 4 && (ferme(i + pasX[d]) || ferme(i + pasY[d])))) continue; if (s < 0 || j < s) s = j; }
    if (s < 0 || chemin.length > SECOND.max) return null;
    chemin.push(s); i = s;
  }
  return chemin;
}
/** Pose le second chemin de `org` s'il lui reste un jeton et qu'un passage existe. @returns vrai s'il est posé. */
export function doubler(monde, org) {
  if (relierDe(org) !== null || jetonDans(org, LIBRE) < 0) return false;
  const c = secondChemin(monde, org);
  return c !== null && poserRelier(monde, org, c) >= 0;
}
