// Aide des essais de [Relier] et de [Cœur] (tâche S1-2c3 ; décisions 158 d, 161, 164 f et 165 du cahier du J3) : un corps à deux bras
// parallèles, l'un au-dessus de l'autre, et le champ 50 d'un Relier posé entre eux.
import { banc } from './ordres-s2c1.mjs';
import { goutte, segment } from './eveil-trame.mjs';
import { apercuRelier } from '../../src/interface/relier.js';
import { OR_ORDRE, OR_JALON, OR_NB_JALONS, OR_X1, OR_TENU, OR_RESTE, OR_SERVIE, OR_SEUIL, OR_LARGEUR, TYPES_EPINGLE, PAS_X, PAS_Y, PAS_PAR_ENTIER } from '../../src/interface/lecteur-trame.js';

const W = 104;
/** Deux bras de 22 cellules, à 14 cellules libres l'un de l'autre (lignes 45 et 60). */
export const DEUX_BRAS = [...goutte(52, 52), ...segment(52, 45, 52, 60), ...segment(52, 45, 74, 45), ...segment(52, 60, 74, 60)];
export const HAUT = [70, 45], BAS = [70, 60], MILIEU = [70, 52];
/** Deux bras séparés du cœur : aucun des deux ne tient à lui. */
export const DETACHES = [...goutte(52, 52), ...segment(60, 45, 74, 45), ...segment(60, 60, 74, 60)];
const mien = corps => new Set(corps.map(([x, y]) => `${x},${y}`));
/** Un mur en travers du lieu à la ligne 53, sauf là où est le corps : aucun passage du haut au bas. `de` : sa première colonne. */
export const mur = (corps = DEUX_BRAS, de = 0) => { const m = mien(corps), l = []; for (let x = de; x < W; x++) if (!m.has(`${x},53`)) l.push([x, 53, 255]); return l; };
/** Un banc sur ces deux bras, sans épingle ni flocon entre eux. */
export const bancBras = (o = {}) => banc({ ...o, monde: { corps: DEUX_BRAS, epingles: [], jetons: { libres: 3 }, structures: [], gisements: [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }], ...o.monde } });
/** La commande d'un Relier du premier bras au second. */
export const relier = (a, b) => ({ type: 'appeler', ordre: 'relier', x: a[0], y: a[1], x2: b[0], y2: b[1] });

/**
 * Une trame où un Relier est posé entre HAUT et BAS : `{ corps, epingles, s1 }`. `poussees` : les cellules du passage qui sont au corps,
 * depuis chaque bout tour à tour ; `tenu` : le passage s'est ouvert ; `manquent` : les rangs des cellules libres (à la place de `poussees`).
 */
export function relierPose({ vue, poussees = 0, tenu = 0, manquent = null, numero = 5, type = TYPES_EPINGLE.relier }) {
  const { chemin, cellules: n } = apercuRelier(vue, HAUT, BAS), pas = new Array(OR_LARGEUR).fill(0), faites = new Set();
  if (manquent !== null) { for (let k = 1; k <= n; k++) if (!manquent.includes(k)) faites.add(k); }
  else for (let k = 0; k < poussees; k++) faites.add(k % 2 === 0 ? 1 + k / 2 : n - (k - 1) / 2);
  pas[OR_ORDRE] = type; pas[OR_JALON] = faites.size; pas[OR_NB_JALONS] = n; pas[OR_SEUIL] = n; pas[OR_TENU] = tenu; pas[OR_RESTE] = tenu ? -1 : 900; pas[OR_SERVIE] = faites.size === n ? 0 : 2;
  const xy = i => [i % W, (i - (i % W)) / W], [x, y] = xy(chemin[0]), [x2, y2] = xy(chemin[n + 1]);
  pas[OR_X1] = x; pas[OR_X1 + 1] = y; pas[OR_X1 + 2] = x2; pas[OR_X1 + 3] = y2;
  for (let k = 0; k <= n; k++) {
    const d = chemin[k + 1] - chemin[k];
    let c = -1; for (let q = 0; q < 8; q++) if (PAS_X[q] + PAS_Y[q] * W === d) c = q;
    pas[OR_X1 + 4 + Math.floor(k / PAS_PAR_ENTIER)] |= c << (3 * (k % PAS_PAR_ENTIER));
  }
  return { chemin, n, corps: [...DEUX_BRAS, ...[...faites].map(k => xy(chemin[k]))], epingles: [{ numero, x, y, type, t0: 100 }], s1: { ordres: [pas, ...Array.from({ length: 5 }, () => [])] } };
}
