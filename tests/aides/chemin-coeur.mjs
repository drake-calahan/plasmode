// Le chemin du cœur d'une trame fabriquée (champ 52, décision 172 c) : du cœur à sa cible, écrit d'une carte et sans la règle, pour que
// tests/aides/fabrique-trame.mjs pose un champ juste quand l'essai ne donne que la cible (champ 11). Un plus court chemin de pas 5 et 7 dans les
// cellules du joueur, sans coin de mur ni d'une autre ; vers une cible hors du corps (une carte d'essai), la ligne droite.
import { CM_LARGEUR, CM_PREMIER, PAS_X, PAS_Y, PAS_PAR_ENTIER } from '../../src/logique/trame-format.js';

const JOUEUR = 1;

/** Les cellules du chemin, le cœur compris ; `proprio` : la carte (W × H). */
export function cellulesDuChemin({ W, H, proprio }, [x, y], [cx, cy]) {
  const en = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? proprio[j * W + i] : 255), libre = q => q === 0 || q === JOUEUR;
  const d = new Map([[cy * W + cx, 0]]), file = [[0, cx, cy]], vu = new Set();
  while (file.length > 0) {
    file.sort((a, b) => a[0] - b[0]); const [t, i, j] = file.shift();
    if (vu.has(j * W + i)) continue; vu.add(j * W + i);
    for (let k = 0; k < 8; k++) {
      const a = i + PAS_X[k], b = j + PAS_Y[k], u = t + (k < 4 ? 5 : 7);
      if ((en(a, b) !== JOUEUR && !(a === x && b === y)) || (k >= 4 && !(libre(en(a, j)) && libre(en(i, b)))) || u >= (d.get(b * W + a) ?? Infinity)) continue;
      d.set(b * W + a, u); file.push([u, a, b]);
    }
  }
  const l = [[x, y]]; let i = x, j = y;
  while (i !== cx || j !== cy) {
    let m = null;
    if (d.has(j * W + i)) for (let k = 0; k < 8; k++) {
      const a = i + PAS_X[k], b = j + PAS_Y[k], v = d.get(b * W + a); if (v === undefined || (k >= 4 && !(libre(en(a, j)) && libre(en(i, b))))) continue;
      if (m === null || v + (k < 4 ? 5 : 7) < m[0]) m = [v + (k < 4 ? 5 : 7), a, b];
    }
    [i, j] = m === null ? [i + Math.sign(cx - i), j + Math.sign(cy - j)] : [m[1], m[2]];
    l.push([i, j]);
  }
  return l;
}

/** La ligne CM_* d'un chemin donné par ses cellules (80 pas au plus). */
export function ligneDuChemin(cellules) {
  const l = new Array(CM_LARGEUR).fill(0), n = Math.min(cellules.length - 1, (CM_LARGEUR - CM_PREMIER) * PAS_PAR_ENTIER); l[0] = n;
  for (let k = 0; k < n; k++) {
    const dx = cellules[k + 1][0] - cellules[k][0], dy = cellules[k + 1][1] - cellules[k][1], d = PAS_X.findIndex((v, a) => v === dx && PAS_Y[a] === dy);
    l[CM_PREMIER + Math.floor(k / PAS_PAR_ENTIER)] |= d << (3 * (k % PAS_PAR_ENTIER));
  }
  return l;
}

/** Les cellules d'une ligne du champ 52 lue dans une vue, le cœur compris ; [] sans chemin. */
export function cheminLu(chemins, r, x, y) {
  const b = r * CM_LARGEUR, l = []; if (chemins[b] === 0) return l;
  l.push([x, y]);
  for (let k = 0; k < chemins[b]; k++) {
    const d = (chemins[b + CM_PREMIER + Math.floor(k / PAS_PAR_ENTIER)] >> (3 * (k % PAS_PAR_ENTIER))) & 7;
    l.push([l[k][0] + PAS_X[d], l[k][1] + PAS_Y[d]]);
  }
  return l;
}
