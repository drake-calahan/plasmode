// PLASMODE v2 — la coupe que l'écran propose (décision 221 b du cahier du J3, § 0.103 ; décision 224 ; lot T2b-10). Tant que tu vois son cœur, la carte dit d'où il mange (champ 57). Ce module
// cherche un trait de la Lame après lequel il ne mangera plus : le long de son repas, du cœur vers le flocon, un trait éclairé d'un bout à l'autre, aussi long que la lumière le permet sans
// passer sur le corps du joueur quand il peut l'éviter (décision 244).
// Il ne lit que ce que l'écran montre (217-2) : les cellules vues d'Azur, les chemins montrés, les flocons, la portée (champ 53). Ce qu'il ne sait pas, il ne
// l'annonce pas : un flocon entamé compte en entier, et ce qu'une naissance referme n'est pas coupé. Rien ne part seul : la proposition montre, le joueur trace.
import { PL_BOUT, PL_TRAIT, JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RF_NUMERO, RF_LARGEUR, RF_LIGNES, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR, rayonDe } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';
import { filetDit } from './filet-coeur.js';
import { refusCoupe, surLaLame, traitALaPortee } from './offre.js';

/** Les cases du trait de chaque côté de son départ, au plus ; ses inclinaisons ; à combien de cases du chemin il part. */
export const BRAS_TRAIT = 12, INCLINAISONS_TRAIT = 8, DEPART = 2;
/** (Décision 236 c) Un trait proposé se voit : ses px au moins ; et ses cases au moins quand la page ne donne pas son échelle, celles de la plus petite carte (390 px, 3,6 px la case). */
export const TRAIT_MIN = 24, CASES_TRAIT = TRAIT_MIN / 3.6;
/** Comment un trait trop court se prolonge : la part de ce qui manque mise avant son départ ; le reste après sa fin. */
const PARTS = Object.freeze([0.5, 0, 1, 0.25, 0.75]);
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

// (236 c) La coupe de `c` : elle passe par son chemin (x, y), pas par son cœur, et il ne mange plus
function tient(vue, coeur, c, x, y) {
  if (refusCoupe(vue, c, x, y) !== 0) return false;
  const court = traitALaPortee(vue, c); return !surLaLame(court, coeur % vue.W, (coeur - coeur % vue.W) / vue.W) && !mangeEncore(vue, coeur, court);
}
/** (Décision 236 c) `c`, prolongé dans son axe (nx, ny s'il n'a qu'une case) jusqu'à `cases` cases, si la Lame y coupe pareil, (244) du côté où il passe sur le moins de cellules du joueur ; `c` même s'il est assez long ; null sinon. */
function assezLong(vue, coeur, c, x, y, nx, ny, cases) {
  const dx = c.x1 - c.x0, dy = c.y1 - c.y0, l = Math.hypot(dx, dy); if (l >= cases) return c;
  const ux = l > 0 ? dx / l : nx, uy = l > 0 ? dy / l : ny, manque = cases - l + 1; let mieux = null, sur = Infinity;   // (une case de plus : les bouts s'arrondissent)
  for (const part of PARTS) {
    const m = { ...c, x0: Math.round(c.x0 - ux * manque * part), y0: Math.round(c.y0 - uy * manque * part), x1: Math.round(c.x1 + ux * manque * (1 - part)), y1: Math.round(c.y1 + uy * manque * (1 - part)) };
    if (Math.min(m.x0, m.y0, m.x1, m.y1) < 0 || Math.max(m.x0, m.x1) >= vue.W || Math.max(m.y0, m.y1) >= vue.H || Math.hypot(m.x1 - m.x0, m.y1 - m.y0) < cases) continue;
    const n = surLeJoueur(vue, m); if (n < sur && tient(vue, coeur, m, x, y)) { mieux = m; sur = n; }
  }
  return mieux;
}
// les cellules du joueur sous la Lame de ce trait
function surLeJoueur(vue, c) { let n = 0; autour(vue, c, (i, x, y) => { if (vue.proprio[i] === JOUEUR && surLaLame(c, x, y)) n++; }); return n; }
function autour(vue, c, f) { for (let y = Math.max(0, Math.min(c.y0, c.y1) - 3); y <= Math.min(vue.H - 1, Math.max(c.y0, c.y1) + 3); y++) for (let x = Math.max(0, Math.min(c.x0, c.x1) - 3); x <= Math.min(vue.W - 1, Math.max(c.x0, c.x1) + 3); x++) f(y * vue.W + x, x, y); }
/**
 * (Décision 244) Le même trait, sans ce qui ne sert pas : à coupe égale (les mêmes cellules d'elle, et il ne mange plus), la part d'au moins `cases` cases qui passe sur le moins de cellules du joueur, la
 * plus longue. La Lame ne prend rien au joueur, mais le trait qui le traversait faisait croire que si (trois lecteurs sur quatre). `c` même si rien n'y gagne.
 */
function horsDuJoueur(vue, coeur, c, x, y, cases) {
  const dx = c.x1 - c.x0, dy = c.y1 - c.y0, n = Math.max(Math.abs(dx), Math.abs(dy)), siennes = [], miennes = [];
  autour(vue, c, (i, u, w) => { if (vue.proprio[i] === c.cible) siennes.push([u, w, surLaLame(c, u, w)]); else if (vue.proprio[i] === JOUEUR && surLaLame(c, u, w)) miennes.push([u, w]); });
  if (miennes.length === 0) return c;
  const L = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b <= n; b++) {
    const m = { ...c, x0: Math.round(c.x0 + dx * a / n), y0: Math.round(c.y0 + dy * a / n), x1: Math.round(c.x0 + dx * b / n), y1: Math.round(c.y0 + dy * b / n) }, long = Math.hypot(m.x1 - m.x0, m.y1 - m.y0); if (long < cases) continue;
    let sur = 0; for (const [u, w] of miennes) if (surLaLame(m, u, w)) sur++;
    if (sur < miennes.length && siennes.every(([u, w, prise]) => surLaLame(m, u, w) === prise)) L.push({ m, sur, long });
  }
  for (const { m } of L.sort((p, q) => p.sur - q.sur || q.long - p.long)) if (traitALaPortee(vue, m) === m && tient(vue, coeur, m, x, y)) return m;
  return c;
}

/**
 * (Décision 221 b) Le trait après lequel son cœur ne mangera plus, ou null : `{ coupe, x, y }`, la commande de la Lame et la case du chemin par où elle passe. Null sans Appel libre, son cœur caché
 * ou déjà affamé, sans trait à portée, ou si ce qu'on voit d'elle le nourrirait encore. (236 c) `echelle` : les px d'une case à l'écran ; un trait qui n'y ferait pas TRAIT_MIN px ne se propose pas.
 */
export function traitQuiAffame(vue, _etat = null, echelle = 0) {
  const cases = echelle > 0 ? TRAIT_MIN / echelle : CASES_TRAIT;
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
        const nx = Math.cos(q * Math.PI / INCLINAISONS_TRAIT), ny = Math.sin(q * Math.PI / INCLINAISONS_TRAIT); etendre(vue, u, w, nx, ny);
        const cle = (BOUTS[1] * W + BOUTS[0]) * vue.N + BOUTS[3] * W + BOUTS[2]; if (faits.has(cle)) continue; faits.add(cle);
        const c = { type: 'couper', x0: BOUTS[0], y0: BOUTS[1], x1: BOUTS[2], y1: BOUTS[3], cible };
        // (la Lame s'arrête à la première case sans portée, lue par demi-pas : le trait proposé coupe d'un bout à l'autre, ou ne se propose pas)
        if (traitALaPortee(vue, c) !== c || surLaLame(c, coeur % W, (coeur - coeur % W) / W) || refusCoupe(vue, c, x, y) !== 0 || mangeEncore(vue, coeur, c)) continue;
        const m = assezLong(vue, coeur, c, x, y, nx, ny, cases); if (m !== null) return { coupe: m === c ? horsDuJoueur(vue, coeur, c, x, y, cases) : m, x, y };
      }
    }
  }
  return null;
}
