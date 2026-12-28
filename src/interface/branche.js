// PLASMODE v2 — la branche morte sous le doigt (lot T2b-1b, point 5 ; décisions 190 et 191 c du cahier du J3) : le bras de ton corps qui porte la cellule
// touchée et ne mène à rien, lu dans la trame. Rétracter le prend tout entier (`rendre { x, y }`, src/logique/branche.js, dont l'en-tête dit la règle : ce qui
// sert, la remontée vers le cœur, la fourche) ; un essai compare les deux, cellule par cellule (tests/branche-t2b1b.test.mjs). Des fonctions pures de la vue :
// ni dessin, ni geste, ni lecture du monde. Ses tableaux de travail sont repris d'un appel à l'autre ; à l'appel, pas à l'image.
import { JOUEUR, VIDE, TYPES_EPINGLE, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, GI_RESTE, GI_LARGEUR, OR_ORDRE, OR_X1, OR_LARGEUR, PP_EPINGLE, PP_N, PP_FAITES, PP_PREMIER, PAS_X, PAS_Y } from './lecteur-trame.js';
import { gisementDe } from './vue-ecran.js';
import { cheminRelier } from './relier.js';
import { distancesVers, INATTEIGNABLE } from './route.js';
import { teteAppel } from './passage-appel.js';

/** La plus petite branche qui se rentre, en cellules (src/logique/branche.js). */
export const BRANCHE_MIN = 5;
/** (T3-2) Au-delà de tant de pas de ton cœur, une cellule de ton corps est d'un côté de lui (src/logique/branche.js). */
export const RAYON_COEUR = 2;
/** (257) Le jeu d'une coupe et ce qu'un bout de bras prend au plus (src/logique/branche.js). */
export const TROU_BRAS = 4;
export const BOUT_MAX = 2 * BRANCHE_MIN;

let tampons = null;
function tamponsDe(N) {
  if (tampons === null || tampons.pas.length !== N) tampons = { pas: new Int32Array(N), file: new Int32Array(N), utile: new Uint8Array(N), boule: new Uint8Array(N), vu: new Uint8Array(N), dist: new Int32Array(N) };
  return tampons;
}
// la voisine du joueur par le pas d, ou −1 (hors de la maille, à un autre, ou un coin fermé par un mur ou un autre organisme)
function voisine(vue, i, d) {
  const { W, H, proprio } = vue, x = i % W, y = (i - x) / W, nx = x + PAS_X[d], ny = y + PAS_Y[d];
  if (nx < 0 || ny < 0 || nx >= W || ny >= H || proprio[ny * W + nx] !== JOUEUR) return -1;
  return d >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR) ? -1 : ny * W + nx;
}
// le corps vu des cœurs, hors de la boule, marqué dans `vu` ; `pas`, s'il est donné, la distance en pas
function parcourir(vue, coeurs, t, pas) {
  const { file, vu, boule } = t;
  let n = 0;
  vu.fill(0);
  for (const c of coeurs) if (boule[c] === 0 && vu[c] === 0) { vu[c] = 1; if (pas !== null) pas[c] = 0; file[n++] = c; }
  for (let q = 0; q < n; q++) for (let d = 0; d < 8; d++) {
    const i = file[q], j = voisine(vue, i, d);
    if (j < 0 || vu[j] !== 0 || boule[j] !== 0) continue;
    vu[j] = 1; if (pas !== null) pas[j] = pas[i] + 1; file[n++] = j;
  }
}
// ce qui sert, dans `utile` : un flocon où il reste à manger, la cellule reliée la plus proche d'une épingle en chemin, le bout du bras qui sert un Appel (199 b), le
// passage d'un Relier et ses deux bouts, la cellule d'où ta Poussée continue (un cœur se garde tout seul : le parcours part de chacun)
const TETE = { x: 0, y: 0 };
function noterUtiles(vue, t) {
  const { W, N, proprio } = vue, { utile, pas, dist } = t, points = [], P = vue.cheminsPoussee;
  utile.fill(0);
  for (let i = 0; i < N; i++) if (proprio[i] === JOUEUR) { const g = gisementDe(vue, i); if (g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0) utile[i] = 1; }
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, o = r * OR_LARGEUR;
    if (vue.epingles[b + EP_NUMERO] === VIDE) continue;
    if (P[PP_EPINGLE] === vue.epingles[b + EP_NUMERO] && P[PP_FAITES] < P[PP_N]) points.push(P[PP_PREMIER + P[PP_FAITES]]);
    points.push(vue.epingles[b + EP_Y] * W + vue.epingles[b + EP_X]);
    if (teteAppel(vue, r, TETE) && pas[TETE.y * W + TETE.x] >= 0) utile[TETE.y * W + TETE.x] = 1;
    if (vue.ordres === undefined || vue.ordres[o + OR_ORDRE] !== TYPES_EPINGLE.relier) continue;
    points.push(vue.ordres[o + OR_X1 + 3] * W + vue.ordres[o + OR_X1 + 2]);
    for (const i of cheminRelier(vue, r)) if (proprio[i] === JOUEUR) utile[i] = 1;
  }
  for (const c of points) {
    let m = -1, dm = INATTEIGNABLE;
    distancesVers(vue, c, dist);
    for (let i = 0; i < N; i++) if (proprio[i] === JOUEUR && pas[i] >= 0 && dist[i] < dm) { dm = dist[i]; m = i; }
    if (m >= 0) utile[m] = 1;
  }
}

// la cellule i touche-t-elle encore une cellule reliée hors de la coupe ? (non : elle part avec l'aval)
function tient(vue, vu, i) { for (let d = 0; d < 8; d++) { const j = voisine(vue, i, d); if (j >= 0 && vu[j] === 1) return true; } return false; }

// les cellules de tes cœurs qui sont à toi
function coeursDe(vue) {
  const l = [];
  for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR, i = vue.coeurs[b + CO_Y] * vue.W + vue.coeurs[b + CO_X]; if (vue.coeurs[b + CO_X] >= 0 && vue.proprio[i] === JOUEUR) l.push(i); }
  return l;
}
/** (T3-2) Les pas de chaque cellule de ton corps à ton cœur le plus proche (−1 : pas reliée), dans le tableau de travail. */
export function pasDuCoeur(vue) { const t = tamponsDe(vue.N); t.pas.fill(-1); t.boule.fill(0); parcourir(vue, coeursDe(vue), t, t.pas); return t.pas; }
/** (T3-2) La cellule (x, y) de ton corps est-elle assez loin de ton cœur pour n'être que d'un côté de lui ? */
export const loinDuCoeur = (vue, x, y) => pasDuCoeur(vue)[y * vue.W + x] > RAYON_COEUR;
/**
 * (T3-2) La cellule de la forme de rang `r` (champ 4) la plus proche du point (wx, wy) du monde : `{ x, y, loin, ailleurs }`, ou null sans elle. [Rétracter] part avec elle, et ne rend que son côté de ton
 * cœur (rendre.js) : `loin`, elle en a un ; `ailleurs`, une autre cellule de cette forme en a un.
 */
export function partTouchee(vue, r, wx, wy) {
  const { W, N, structure, proprio } = vue, pas = pasDuCoeur(vue);
  let m = -1, dm = Infinity, ailleurs = false;
  for (let i = 0; i < N; i++) {
    if (structure[i] !== r + 1 || proprio[i] !== JOUEUR) continue;
    const x = i % W, dx = x + 0.5 - wx, dy = (i - x) / W + 0.5 - wy, d = dx * dx + dy * dy;
    if (d < dm) { dm = d; m = i; } if (pas[i] > RAYON_COEUR) ailleurs = true;
  }
  return m < 0 ? null : { x: m % W, y: (m - m % W) / W, loin: pas[m] > RAYON_COEUR, ailleurs };
}

/**
 * (T2b-24) [Rétracter] sur la forme de rang `r`, touchée en `part` (partTouchee), emporte-t-il la cellule i de ton corps ? Les cellules de la forme, de ce côté de ton cœur si elle passe des deux ou le porte, et
 * tout ce qui ne tient à lui que par elles : la règle de rendre.js (coteTouche, marquerBranche), lue dans la trame.
 * Une cellule de deux formes n'en porte qu'une au champ 4 : l'écran en oublie parfois une, et la loupe demande.
 */
export function formeEmporte(vue, r, part, i) {
  if (part === null) return false;   // toutes ses cellules sont données à une autre au champ 4 (selection.js) : l'écran ne sait pas
  const { W, N, structure, proprio } = vue, pas = pasDuCoeur(vue), t = tamponsDe(N), { file, vu, boule } = t, cellules = []; let porte = false, reste = false;
  for (let j = 0; j < N; j++) if (structure[j] === r + 1 && proprio[j] === JOUEUR) { cellules.push(j); if (pas[j] === 0) porte = true; }
  if (porte && !part.loin) return false;   // elle porte ton cœur, touchée tout contre lui : elle ne se rend pas
  if (part.loin) {
    vu.fill(0); file[0] = part.y * W + part.x; vu[file[0]] = 1;
    for (let q = 0, n = 1; q < n; q++) for (let d = 0; d < 8; d++) { const j = voisine(vue, file[q], d); if (j >= 0 && vu[j] === 0 && pas[j] > RAYON_COEUR) { vu[j] = 1; file[n++] = j; } }
    reste = cellules.some(j => vu[j] === 0 && (pas[j] === 0 || pas[j] > RAYON_COEUR));
  }
  for (const j of cellules) if (!reste || vu[j] === 1) boule[j] = 1;
  parcourir(vue, coeursDe(vue), t, null); return pas[i] >= 0 && vu[i] === 0;
}

/** Les cellules (leurs indices, dans l'ordre) de la branche morte qui porte la cellule (x, y) de ton corps ; null si elle sert, si elle n'est pas à toi ou reliée à un de tes cœurs. */
export function brancheMorte(vue, x, y) {
  const { W, H, N, proprio } = vue, c = y * W + x;
  if (!(x >= 0 && y >= 0 && x < W && y < H) || proprio[c] !== JOUEUR) return null;
  const t = tamponsDe(N), { pas, utile, boule, vu } = t, coeurs = coeursDe(vue);
  pas.fill(-1); boule.fill(0);
  parcourir(vue, coeurs, t, pas);
  if (pas[c] <= 0) return null;
  noterUtiles(vue, t);
  let mieux = null;
  for (let p = c; pas[p] > 0;) {
    boule.fill(0); boule[p] = 1;
    for (let d = 0; d < 8; d++) { const j = voisine(vue, p, d); if (j >= 0) boule[j] = 1; }
    if (coeurs.some(h => boule[h] === 1)) break;
    parcourir(vue, coeurs, t, null);
    if (vu[c] === 0 && (boule[c] === 0 || !tient(vue, vu, c))) {
      const aval = [];
      let sert = false;
      for (let i = 0; i < N; i++) if (pas[i] >= 0 && vu[i] === 0) { if (utile[i] === 1) sert = true; if (boule[i] === 0 || !tient(vue, vu, i)) aval.push(i); }
      if (sert) break;
      if (aval.length > (mieux === null ? 0 : mieux.length)) mieux = aval;
    }
    let s = -1;
    for (let d = 0; d < 8; d++) { const j = voisine(vue, p, d); if (j >= 0 && pas[j] === pas[p] - 1 && (s < 0 || j < s)) s = j; }
    p = s;
  }
  return mieux !== null && mieux.length >= BRANCHE_MIN ? mieux : null;
}

/**
 * (Décision 257) Le bras vivant qui porte la cellule (x, y) de ton corps, de l'endroit touché jusqu'à son bout : `{ cellules, refus }`. Sans lui, `cellules` est null et `refus` dit pourquoi : 'coeur' (contre
 * lui), 'moignon' (moins de BRANCHE_MIN cellules), 'boucle' (il tient à ton corps par deux endroits, ou à deux cœurs), 'part' (elle n'est pas à toi, ou n'est reliée à aucun de tes cœurs). La même recherche
 * que la règle (src/logique/branche.js, brancheVive) ; à n'appeler que sans bras mort là (brancheMorte), qui passe d'abord.
 */
export function brancheVive(vue, x, y) {
  const { W, H, N, proprio } = vue, c = y * W + x, sans = refus => ({ cellules: null, refus });
  if (!(x >= 0 && y >= 0 && x < W && y < H) || proprio[c] !== JOUEUR) return sans('part');
  const pas = pasDuCoeur(vue), { file, vu, boule } = tamponsDe(N);
  if (pas[c] < 0) return sans('part');
  if (pas[c] <= RAYON_COEUR) return sans('coeur');
  for (let s = c; pas[s] > RAYON_COEUR;) {
    const p = pas[s]; let n = 1, k = 1;
    vu.fill(0); vu[s] = 1; file[0] = s;
    for (let q = 0; q < n; q++) for (let d = 0; d < 8; d++) { const j = voisine(vue, file[q], d); if (j >= 0 && vu[j] === 0 && pas[j] >= p) { vu[j] = 1; file[n++] = j; } }
    if (n >= BRANCHE_MIN) {
      if (s !== c && n > BOUT_MAX) return sans('moignon');
      boule.fill(0); boule[s] = 1; file[0] = s;
      for (let q = 0; q < k; q++) for (let d = 0; d < 8; d++) { const j = voisine(vue, file[q], d); if (j >= 0 && boule[j] === 0 && pas[j] >= Math.max(0, p - TROU_BRAS) && pas[j] <= p) { boule[j] = 1; file[k++] = j; } }
      const cellules = []; for (let i = 0; i < N; i++) if (vu[i] === 1) { cellules.push(i); if (pas[i] === p && boule[i] === 0) return sans('boucle'); }
      return { cellules, refus: null };
    }
    let m = -1; for (let d = 0; d < 8; d++) { const j = voisine(vue, s, d); if (j >= 0 && pas[j] === p - 1 && (m < 0 || j < m)) m = j; }
    s = m;
  }
  return sans('moignon');
}
