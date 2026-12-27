// PLASMODE v2 — la coupe que l'écran propose (décision 221 b du cahier du J3, § 0.103 ; décision 224 ; lot T2b-10). Tant que tu vois son cœur, la carte dit d'où il mange (champ 57). Ce module
// cherche un trait de la Lame après lequel il ne mangera plus : le long de son repas, du cœur vers le flocon, un trait éclairé d'un bout à l'autre, aussi long que la lumière le permet.
// Il ne lit que ce que l'écran montre (217-2) : les cellules vues d'Azur, les chemins montrés, les flocons, la portée (champ 53), les veines vues (champ 5). Ce qu'il ne sait pas, il ne
// l'annonce pas : une veine épaisse prendrait le premier coup sans se couper (coupe.js, l'entaille) ; un flocon entamé compte en entier. Rien ne part seul : la proposition montre, le joueur trace.
import { PL_BOUT, PL_TRAIT, JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RF_NUMERO, RF_LARGEUR, RF_LIGNES, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, PROPRIO_MUR, rayonDe } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';
import { filetDit } from './filet-coeur.js';
import { refusCoupe, surLaLame } from './offre.js';

/** Les cases du trait de chaque côté de son départ, au plus ; ses inclinaisons ; à combien de cases du chemin il part. */
export const BRAS_TRAIT = 12, INCLINAISONS_TRAIT = 8, DEPART = 2;

let N = 0, vu = null, file = null, sol = null, cachees = null, tour = 0;
/** (essai) marge : cases autour d'un flocon qui comptent pour lui ; saut : cases d'un corps à l'autre qu'une naissance referme ; cache : pas dans l'ombre d'un détour possible ; murs : seul un mur ferme une diagonale. */
export const REGLAGES = { marge: 1, saut: 2, cache: 0, murs: true };
function preparer(vue, o) {
  if (N !== vue.N) { N = vue.N; vu = new Int32Array(N); file = new Int32Array(N); sol = new Uint8Array(N); cachees = new Int32Array(N); tour = 0; }
  const G = vue.gisements, F = vue.repasFlocons, W = vue.W; sol.fill(0);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (!(G[b + GI_RESTE] > 0)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]), S = R + o.marge;
    for (let y = Math.max(0, gy - S); y <= Math.min(vue.H - 1, gy + S); y++) for (let x = Math.max(0, gx - S); x <= Math.min(W - 1, gx + S); x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= S * S) sol[y * W + x] = 1;
  }
  for (let r = 0; r < RF_LIGNES; r++) if (F[r * RF_LARGEUR + RF_NUMERO] >= 0) sol[F[r * RF_LARGEUR + RF_CELLULE]] = 1;   // (un flocon que tu n'as pas vu, mais dont la carte montre le chemin)
}

/** Son cœur mangerait-il encore après ce trait ? Le parcours de l'annonce (src/logique/repas.js), sur les cellules vues et celles des chemins montrés. */
function mangeEncore(vue, coeur, c, o) {
  const { W, H, proprio: P, repas, revele } = vue, org = c.cible, t = ++tour; let n = 0;
  const ferme = i => (o.murs ? P[i] === PROPRIO_MUR : P[i] !== 0 && P[i] !== org), sien = (j, a, b) => (P[j] === org || (repas[j] & RP_MASQUE) !== 0) && !surLaLame(c, a, b);
  file[n++] = coeur; vu[coeur] = t;
  for (let k = 0; k < n; k++) {
    const i = file[k], x = i % W, y = (i - x) / W; if (sol[i] === 1) return true;
    for (let v = -o.saut; v <= o.saut; v++) for (let u = -o.saut; u <= o.saut; u++) {
      const a = x + u, b = y + v, j = b * W + a;
      if (a < 0 || b < 0 || a >= W || b >= H || vu[j] === t || !sien(j, a, b)) continue;
      if (Math.abs(u) === 1 && Math.abs(v) === 1 && (ferme(y * W + a) || ferme(b * W + x))) continue;
      vu[j] = t; file[n++] = j;
    }
  }
  if (o.cache === 0) return false;
  // un détour dans l'ombre : de ce qui reste, par des cases jamais vues, jusqu'à une autre cellule à elle ou à un flocon
  let q = 0; const loin = n; for (let k = 0; k < loin; k++) cachees[k] = 0;
  for (; q < n; q++) {
    const i = file[q], x = i % W, y = (i - x) / W; if (cachees[q] >= o.cache) continue;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const a = x + u, b = y + v, j = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || vu[j] === t) continue;
      if (u !== 0 && v !== 0 && (ferme(y * W + a) || ferme(b * W + x))) continue;
      if (q >= loin && sien(j, a, b)) return true;
      if (revele[j] !== 0 || P[j] === PROPRIO_MUR || surLaLame(c, a, b)) continue;
      if (sol[j] === 1) return true;
      vu[j] = t; cachees[n] = cachees[q] + 1; file[n++] = j;
    }
  }
  return false;
}

const BOUTS = new Int32Array(4);
// Le plus long trait éclairé qui passe par (u, w) dans la direction (nx, ny), écrit dans BOUTS
function etendre(vue, u, w, nx, ny) {
  const { W, H, porteeLame: Z } = vue;
  for (let s = 0; s < 2; s++) {
    let x = u, y = w;
    for (let t = 1; t <= BRAS_TRAIT; t++) {
      const p = Math.round(u + (s === 0 ? -t : t) * nx), q = Math.round(w + (s === 0 ? -t : t) * ny);
      if (p < 0 || q < 0 || p >= W || q >= H || (Z[q * W + p] & (PL_TRAIT | PL_BOUT)) === 0) break;
      x = p; y = q;
    }
    BOUTS[2 * s] = x; BOUTS[2 * s + 1] = y;
  }
}

/**
 * (Décision 221 b) Le trait après lequel son cœur ne mangera plus, ou null : `{ coupe, x, y }`, la commande de la Lame et la case du chemin par où elle passe. Null sans Appel libre, son cœur caché
 * ou déjà affamé, sans trait à portée, ou si ce qu'on voit d'elle le nourrirait encore.
 */
export function traitQuiAffame(vue, o = REGLAGES) {
  if (!filetDit(vue) || !(vue.jetons[JE_LIBRES] > 0)) return null;
  const coeur = coeurAzur(vue); if (coeur < 0) return null;
  const { W, H, porteeLame: Z, repas } = vue, chemin = [], faits = new Set(), cible = vue.proprio[coeur];
  for (let i = vue.repasFlocons[RF_CELLULE], k = 0; k < vue.N; k++) { chemin.push(i); const p = repas[i] & RP_MASQUE; if (p === RP_COEUR || p === 0) break; i += PAS_X[p - 1] + W * PAS_Y[p - 1]; }
  preparer(vue, o);
  for (let k = chemin.length - 1; k >= 0; k--) {
    const x = chemin[k] % W, y = (chemin[k] - x) / W;
    for (let b = -DEPART; b <= DEPART; b++) for (let a = -DEPART; a <= DEPART; a++) {
      const u = x + a, w = y + b;
      if (u < 0 || w < 0 || u >= W || w >= H || a * a + b * b > DEPART * DEPART || (Z[w * W + u] & (PL_TRAIT | PL_BOUT)) === 0) continue;
      for (let q = 0; q < INCLINAISONS_TRAIT; q++) {
        etendre(vue, u, w, Math.cos(q * Math.PI / INCLINAISONS_TRAIT), Math.sin(q * Math.PI / INCLINAISONS_TRAIT));
        const cle = (BOUTS[1] * W + BOUTS[0]) * vue.N + BOUTS[3] * W + BOUTS[2]; if (faits.has(cle)) continue; faits.add(cle);
        const c = { type: 'couper', x0: BOUTS[0], y0: BOUTS[1], x1: BOUTS[2], y1: BOUTS[3], cible };
        if (surLaLame(c, coeur % W, (coeur - coeur % W) / W) || refusCoupe(vue, c, x, y) !== 0 || mangeEncore(vue, coeur, c, o)) continue;
        return { coupe: c, x, y };
      }
    }
  }
  return null;
}
