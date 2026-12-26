// PLASMODE v2 — structures du réseau : les lignes des autres souches (cahier du jalon 2, § 3.10.12 ; champ 32 de la trame).
// À la fin de la passe d'un organisme o ≥ 2, ses Ponts, Charnières, Isthmes et Troncs visibles, dans cet ordre puis par
// numéro croissant, 32 au plus, sont rangés dans org.structAutres (champ du J2, déclaré par installation.js), une ligne
// de AU_LARGEUR valeurs par structure :
//   piste + 1 (0 : ligne vide), rang de son type dans cet ordre (0 pont, 1 charnière, 2 isthme, 3 tronc),
//   nx et ny de la normale unitaire au squelette à la puce (millièmes ; la puce est la cellule de l'empreinte la plus
//   proche de son centre, comme dans trame.js ; sens des y croissants, puis des x croissants),
//   gisements servis (bit n − 1 pour le gisement numéro n ≤ 32 du monde : numéros 0 à 31 du champ 7) et cellules que la
//   coupe délierait : ceux et celles de l'organisme qu'aucun chemin d'arêtes vivantes (D > 0) ne relie plus à l'un de ses
//   cœurs quand on ôte les cellules de l'empreinte (la connexité de composerCorps), l'empreinte non comptée.
// trame.js écrit le champ 32 d'après ces lignes (fusion des organismes 2 à 4 par rang de type, puis par organisme).
// Rien n'est alloué : tableaux de travail X (vis, pile, tampon) et tampons monotones.

import { T_PONT, T_CHARNIERE, T_ISTHME, T_TRONC } from './types.js';
import { E_NPISTES, NF, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_DEB, P_N } from './etat.js';

export const AU_LIGNES = 32, AU_LARGEUR = 6, AU_PISTE = 0, AU_RANG = 1, AU_NX = 2, AU_NY = 3, AU_GISEMENTS = 4, AU_CELLULES = 5;
const ORDRE = Int32Array.of(T_PONT, T_CHARNIERE, T_ISTHME, T_TRONC);
const RAYON_NORMALE = 3;   // cellules de l'empreinte à au plus 3 cellules de la puce : la direction locale du squelette

/** Range les lignes des autres souches de l'organisme `org` (rien pour l'organisme 1 : ses lignes restent vides). */
export function lignesAutres(monde, X, org) {
  const A = org.structAutres; A.fill(0);
  if (org.id < 2) return;
  const S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES];
  let n = 0;
  for (let r = 0; r < ORDRE.length; r++) {
    const ty = ORDRE[r]; let dernier = -1;
    while (n < AU_LIGNES) {
      let k0 = -1, num0 = Infinity;
      for (let k = 0; k < np; k++) {
        const b = k * NF;
        if (Pi[b + P_TYPE] !== ty || Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
        const num = Pi[b + P_NUM]; if (num > dernier && num < num0) { num0 = num; k0 = k; }
      }
      if (k0 < 0) break;
      dernier = num0;
      ligne(monde, X, org, k0, r, A, n * AU_LARGEUR);
      n++;
    }
  }
}

function ligne(monde, X, org, k, r, A, a) {
  const Pi = org.structPistes, Ce = org.structCellules, b = k * NF, deb = Pi[b + P_DEB], nc = Pi[b + P_N], L = monde.L;
  A[a + AU_PISTE] = k + 1; A[a + AU_RANG] = r;
  // puce : la cellule la plus proche du centre de l'empreinte (départage : le plus petit indice), comme trame.js
  let sx = 0, sy = 0;
  for (let c = 0; c < nc; c++) { const i = Ce[deb + c]; sx += i % L; sy += (i / L) | 0; }
  let puce = -1, bd = Infinity;
  for (let c = 0; c < nc; c++) {
    const i = Ce[deb + c], ex = nc * (i % L) - sx, ey = nc * ((i / L) | 0) - sy, dd = ex * ex + ey * ey;
    if (dd < bd || (dd === bd && i < puce)) { bd = dd; puce = i; }
  }
  // normale : axe principal des cellules de l'empreinte proches de la puce (moments d'ordre 2), tourné d'un quart de tour
  const px = puce % L, py = (puce / L) | 0; let m = 0, mx = 0, my = 0;
  for (let c = 0; c < nc; c++) { const i = Ce[deb + c], dx = i % L - px, dy = ((i / L) | 0) - py; if (dx * dx + dy * dy <= RAYON_NORMALE * RAYON_NORMALE) { m++; mx += dx; my += dy; } }
  let sxx = 0, syy = 0, sxy = 0;
  if (m > 1) {
    const cx = mx / m, cy = my / m;
    for (let c = 0; c < nc; c++) {
      const i = Ce[deb + c], dx = i % L - px, dy = ((i / L) | 0) - py;
      if (dx * dx + dy * dy <= RAYON_NORMALE * RAYON_NORMALE) { const u = dx - cx, v = dy - cy; sxx += u * u; syy += v * v; sxy += u * v; }
    }
  }
  let nx = 0, ny = 0;
  if (sxx + syy > 0) {
    // angle double de l'axe principal sans trigonométrie (Math.sqrt est exact en IEEE 754, sin et cos ne le sont pas
    // d'un moteur à l'autre) : cos 2θ = (sxx − syy) / r, sin 2θ = 2 sxy / r ; θ dans ]−π/2, π/2]
    const d = sxx - syy, r = Math.sqrt(d * d + 4 * sxy * sxy), c2 = r > 0 ? d / r : 1;
    const cth = Math.sqrt(Math.max(0, (1 + c2) / 2)), sth = (sxy < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (1 - c2) / 2));
    nx = -sth; ny = cth;
    if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
  }
  A[a + AU_NX] = Math.round(1000 * nx) + 0; A[a + AU_NY] = Math.round(1000 * ny) + 0;
  // cellules déliées et gisements servis : parcours depuis les cœurs, l'empreinte ôtée
  const st = ++X.stTampon, tampon = X.tampon;
  for (let c = 0; c < nc; c++) tampon[Ce[deb + c]] = st;
  const vis = X.vis, pile = X.pile, sv = ++X.stVis, proprio = monde.proprio, id = org.id, D = monde.D, vDecal = X.vDecal, aDecal = X.aDecal;
  const cs = org.etat.coeurs; let sp = 0;
  for (let q = 0; q < cs.length; q++) {
    const c0 = cs[q].cellule;
    if (Number.isInteger(c0) && c0 >= 0 && c0 < monde.N && proprio[c0] === id && tampon[c0] !== st && vis[c0] !== sv) { vis[c0] = sv; pile[sp++] = c0; }
  }
  const relie = sp > 0;
  while (sp > 0) {
    const i = pile[--sp], e = 4 * i;
    for (let d = 0; d < 8; d++) {
      if (!(D[e + aDecal[d]] > 0)) continue;
      const j = i + vDecal[d]; if (proprio[j] !== id || tampon[j] === st || vis[j] === sv) continue;
      vis[j] = sv; pile[sp++] = j;
    }
  }
  let delies = 0, bits = 0;
  if (relie) {
    const cel = X.cellules, gis = monde.gisement, siteGis = X.siteGis, gVivant = X.gVivant, nIdx = X.nGisIndex;
    for (let c = 0; c < X.nCellules; c++) {
      const i = cel[c]; if (tampon[i] === st || vis[i] === sv) continue;
      delies++;
      const g = gis[i]; if (g > 0 && g <= 32 && g <= nIdx && siteGis[g] >= 0 && gVivant[siteGis[g]] !== 0) bits |= 1 << (g - 1);
    }
  }
  A[a + AU_GISEMENTS] = bits; A[a + AU_CELLULES] = delies;
}
