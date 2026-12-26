// PLASMODE v2 — le bras qui nourrit le cœur d'une rivale, lu à l'écran (décision 162 e du J3).
//
// Le cœur d'Azur mange tant qu'il tient, par son propre corps, une cellule posée sur un flocon qui n'est pas vide (traiter.js,
// assiegee). L'écran refait ce compte sur ce qu'il voit : le corps au champ 3, les flocons révélés au champ 7, la place du cœur au
// champ 51. Il ne promet rien de ce qu'il ne voit pas : une voisine dans l'ombre peut nourrir ce cœur, il mange donc encore. Un flocon
// entamé compte en entier, même là où il est déjà vide : l'écran peut taire une coupe qui affame, jamais en annoncer une fausse.
import { GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, PROPRIO_MUR, rayonDe } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';

// tableaux de travail, refaits quand la maille change de taille
let nTravail = -1, sol = null, vues = null, file = null;
function preparer(N) {
  if (N !== nTravail) { sol = new Uint8Array(N); vues = new Uint8Array(N); file = new Int32Array(N); nTravail = N; }
}

function poserSols(vue) {
  const G = vue.gisements, W = vue.W, H = vue.H;
  sol.fill(0);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (!(G[b + GI_RESTE] > 0)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]);
    for (let y = Math.max(0, gy - R); y <= Math.min(H - 1, gy + R); y++) for (let x = Math.max(0, gx - R); x <= Math.min(W - 1, gx + R); x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= R * R) sol[y * W + x] = 1;
  }
}

// Le corps de ce cœur, suivi de proche en proche dans `file` (8 voisines ; une diagonale est fermée par un mur ou une cellule d'un autre à l'un de ses
// coins, comme composerCorps, coeur.js), sans les cellules que `ote(i)` retire. Combien de cellules ; ou −1 dès qu'il mange, si `premier`.
function parcourir(vue, coeur, ote, prudent, premier) {
  const W = vue.W, H = vue.H, P = vue.proprio, org = P[coeur];
  preparer(vue.N); if (premier) poserSols(vue); vues.fill(0);
  const ferme = i => P[i] !== 0 && P[i] !== org && !ote(i);
  let n = 0;
  file[n++] = coeur; vues[coeur] = 1;
  for (let k = 0; k < n; k++) {
    const i = file[k], x = i % W, y = (i - x) / W;
    if (premier && sol[i] === 1) return -1;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const a = x + u, b = y + v, j = b * W + a;
      if ((u === 0 && v === 0) || a < 0 || b < 0 || a >= W || b >= H || vues[j] === 1) continue;
      if (u !== 0 && v !== 0 && (ferme(y * W + a) || ferme(b * W + x))) continue;
      if (prudent && vue.revele[j] === 0 && P[j] !== PROPRIO_MUR) return -1;
      if (P[j] !== org || ote(j)) continue;
      vues[j] = 1; file[n++] = j;
    }
  }
  return n;
}

/** Le cœur posé sur la cellule `coeur` mange-t-il, sans les cellules que `ote(i)` retire ? `prudent` : une voisine dans l'ombre compte pour un flocon. */
export function coeurMange(vue, coeur, ote, prudent) {
  return parcourir(vue, coeur, ote, prudent, true) < 0;
}

/** Combien de flocons vus et non vides sous son corps, sans les cellules que `ote(i)` retire ? (décision 171, coupe-affame.js) */
export function floconsMange(vue, coeur, ote) {
  const W = vue.W, G = vue.gisements, n = parcourir(vue, coeur, ote, false, false);
  let total = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (!(G[b + GI_RESTE] > 0)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]);
    for (let k = 0; k < n; k++) { const x = file[k] % W, y = (file[k] - x) / W; if ((x - gx) ** 2 + (y - gy) ** 2 <= R * R) { total++; break; } }
  }
  return total;
}

const RIEN = () => false;
/**
 * L'aperçu calculé (champ 22, bit 1 : la cellule meurt) laisse-t-il le cœur d'Azur sans rien à manger ? Faux si ce cœur n'est pas vu,
 * ou s'il ne mangeait déjà plus.
 */
export function apercuAffame(vue) {
  const coeur = coeurAzur(vue);
  if (coeur < 0) return false;
  const meurt = i => (vue.fantome[i] & 1) === 1;
  return !meurt(coeur) && coeurMange(vue, coeur, RIEN, false) && !coeurMange(vue, coeur, meurt, true);
}
