// PLASMODE v2 — la coupe que l'écran propose (décision 221 b du cahier du J3, § 0.103 ; décision 224 ; lot T2b-10). Tant que tu vois son cœur, la carte dit d'où il mange (champ 57). Ce module
// cherche un trait de la Lame après lequel il ne mangera plus : le long de son repas, du cœur vers le flocon, un trait éclairé d'un bout à l'autre, aussi long que la lumière le permet.
// Il ne lit que ce que l'écran montre (217-2) : les cellules vues d'Azur, les chemins montrés, les flocons, la portée (champ 53). Ce qu'il ne sait pas, il ne
// l'annonce pas : un flocon entamé compte en entier, et ce qu'une naissance referme n'est pas coupé. Rien ne part seul : la proposition montre, le joueur trace.
import { PL_BOUT, PL_TRAIT, JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RF_NUMERO, RF_LARGEUR, RF_LIGNES, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, PROPRIO_LIBRE, PROPRIO_MUR, rayonDe } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';
import { filetDit } from './filet-coeur.js';
import { refusCoupe, surLaLame, traitALaPortee } from './offre.js';

/** Les cases du trait de chaque côté de son départ, au plus ; ses inclinaisons ; à combien de cases du chemin il part. */
export const BRAS_TRAIT = 12, INCLINAISONS_TRAIT = 8, DEPART = 2;
/** À combien de cases d'un flocon ce qui reste de son corps y mangera bientôt. */
const TOUT_PRES = 1;

let N = 0, vu = null, file = null, sol = null, tour = 0;
function preparer(vue) {
  if (N !== vue.N) { N = vue.N; vu = new Int32Array(N); file = new Int32Array(N); sol = new Uint8Array(N); tour = 0; }
  const G = vue.gisements, F = vue.repasFlocons, W = vue.W; sol.fill(0);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (!(G[b + GI_RESTE] > 0)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]) + TOUT_PRES;
    for (let y = Math.max(0, gy - R); y <= Math.min(vue.H - 1, gy + R); y++) for (let x = Math.max(0, gx - R); x <= Math.min(W - 1, gx + R); x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= R * R) sol[y * W + x] = 1;
  }
  for (let r = 0; r < RF_LIGNES; r++) if (F[r * RF_LARGEUR + RF_NUMERO] >= 0) sol[F[r * RF_LARGEUR + RF_CELLULE]] = 1;   // (un flocon que tu n'as pas vu, mais dont la carte montre le chemin)
}

/**
 * Son cœur mangerait-il encore, dans les trois secondes, après ce trait ? Le parcours de l'annonce (src/logique/repas.js), sur les cellules vues et celles des chemins montrés ; mais ce qu'une naissance
 * referme compte pour fermé : un flocon à TOUT_PRES case de ce qui reste, une case libre entre deux de ses bouts, une diagonale que tient une cellule à toi. Un mur, lui, reste ; la plaie de la Lame aussi.
 */
function mangeEncore(vue, coeur, c) {
  const { W, H, proprio: P, repas } = vue, org = c.cible, t = ++tour; let n = 0;
  file[n++] = coeur; vu[coeur] = t;
  for (let k = 0; k < n; k++) {
    const i = file[k], x = i % W, y = (i - x) / W, sienne = P[i] === org || (repas[i] & RP_MASQUE) !== 0; if (sienne && sol[i] === 1) return true;
    for (let d = 0; d < 8; d++) {
      const a = x + PAS_X[d], b = y + PAS_Y[d], j = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || vu[j] === t || surLaLame(c, a, b)) continue;
      if (P[j] !== org && (repas[j] & RP_MASQUE) === 0 && !(sienne && P[j] === PROPRIO_LIBRE)) continue;   // (d'une case libre, on ne passe qu'à une cellule à elle)
      if (PAS_X[d] !== 0 && PAS_Y[d] !== 0 && (P[y * W + a] === PROPRIO_MUR || P[b * W + x] === PROPRIO_MUR)) continue;
      vu[j] = t; file[n++] = j;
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
export function traitQuiAffame(vue) {
  if (!filetDit(vue) || !(vue.jetons[JE_LIBRES] > 0)) return null;
  const coeur = coeurAzur(vue); if (coeur < 0) return null;
  const { W, H, porteeLame: Z, repas } = vue, chemin = [], faits = new Set(), cible = vue.proprio[coeur];
  for (let i = vue.repasFlocons[RF_CELLULE], k = 0; k < vue.N; k++) { chemin.push(i); const p = repas[i] & RP_MASQUE; if (p === RP_COEUR || p === 0) break; i += PAS_X[p - 1] + W * PAS_Y[p - 1]; }
  preparer(vue);
  for (let k = chemin.length - 1; k >= 0; k--) {
    const x = chemin[k] % W, y = (chemin[k] - x) / W;
    for (let b = -DEPART; b <= DEPART; b++) for (let a = -DEPART; a <= DEPART; a++) {
      const u = x + a, w = y + b;
      if (u < 0 || w < 0 || u >= W || w >= H || a * a + b * b > DEPART * DEPART || (Z[w * W + u] & (PL_TRAIT | PL_BOUT)) === 0) continue;
      for (let q = 0; q < INCLINAISONS_TRAIT; q++) {
        etendre(vue, u, w, Math.cos(q * Math.PI / INCLINAISONS_TRAIT), Math.sin(q * Math.PI / INCLINAISONS_TRAIT));
        const cle = (BOUTS[1] * W + BOUTS[0]) * vue.N + BOUTS[3] * W + BOUTS[2]; if (faits.has(cle)) continue; faits.add(cle);
        const c = { type: 'couper', x0: BOUTS[0], y0: BOUTS[1], x1: BOUTS[2], y1: BOUTS[3], cible };
        // (la Lame s'arrête à la première case sans portée, lue par demi-pas : le trait proposé coupe d'un bout à l'autre, ou ne se propose pas)
        if (traitALaPortee(vue, c) !== c || surLaLame(c, coeur % W, (coeur - coeur % W) / W) || refusCoupe(vue, c, x, y) !== 0 || mangeEncore(vue, coeur, c)) continue;
        return { coupe: c, x, y };
      }
    }
  }
  return null;
}
