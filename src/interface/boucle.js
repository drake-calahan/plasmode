// PLASMODE v2 — la boucle perdue (décision 211-6 du J3, cahier § 0.93) : une cellule meurt dans un bras, et de deux chemins de ton corps il n'en reste qu'un. Rien ne s'est détaché, ou un seul
// bout : la règle ne publie pas de rupture, ou d'un morceau trop petit pour se dire (190 e), et le corps qui tenait des deux côtés ne tient plus que d'un. Lu dans la seule trame, d'un tic à
// l'autre (champ 20) : les cellules mortes, d'un seul tenant, touchaient des cellules de ton corps ; si deux d'entre elles ne se rejoignent plus que par un détour d'au moins DETOUR_BOUCLE pas
// dans ton corps, elles tenaient une boucle. En deçà, ce n'était qu'un pore dans un bras épais : il s'en ferme et s'en ouvre une vingtaine par partie au Détour (tools/sondes/boucles-211.mjs).
import { JOUEUR, CO_LIGNES, SG_LIGNES, ETATS_SITE, PL_RENDUE } from './lecteur-trame.js';
import { corpsMarque } from './route.js';
import { siteDe } from './vue-ecran.js';

const DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, 1, -1, -1];
/** Les pas du détour, dans ton corps, qui font d'une rupture une boucle perdue. */
export const DETOUR_BOUCLE = 10;

/** Le pas `v` depuis la cellule i de la carte `P` : la cellule d'arrivée, ou −1 ; un coin tenu par un autre ou par un mur est fermé, comme pour la règle. */
function pas(vue, P, i, v) {
  const { W, H } = vue, x = i % W, y = (i - x) / W, a = x + DX[v], b = y + DY[v];
  return a < 0 || b < 0 || a >= W || b >= H || (v >= 4 && (P[y * W + a] > JOUEUR || P[b * W + x] > JOUEUR)) ? -1 : b * W + a;
}
/**
 * Le suivi d'une partie : `suivre(vue)` à chaque trame, dans l'ordre, rend la boucle perdue à ce tic, `{ c : la cellule morte, a, b : ses deux bords, detour }`, la plus longue s'il y en a
 * plusieurs, ou null ; le même objet d'un appel à l'autre. `la(c)` : la cellule morte `c` est-elle de cette brèche ? `refaite(vue, a, b)` : les deux bords se rejoignent-ils de nouveau par moins que
 * ce détour ? (Décision 254 c, 4, lot T3-5) Une brèche dont toutes les mortes étaient d'un bras que tu rétractes (champ 53, PL_RENDUE, à la trame d'avant) n'est pas une boucle perdue : tu l'as voulue. Une brèche : des cellules mortes au même tic, avec les bouts qui ne tiennent plus à un cœur entre elles ; ses bords, les cellules encore reliées à un cœur qu'elle touchait.
 */
export function creerBoucles(seuil = DETOUR_BOUCLE) {
  let N = -1, avant = null, rendue = null, file = null, dist = null, breche = null, dernier = -1; const bords = new Int32Array(256), B = { c: -1, a: -1, b: -1, detour: 0, n: 0 };
  function preparer(n) { if (n === N) return false; N = n; avant = new Uint8Array(n); rendue = new Uint8Array(n); file = new Int32Array(n); dist = new Int32Array(n); breche = new Int32Array(n); return true; }
  // depuis `i`, dans ton corps, les distances en pas ; s'arrête dès que les `n` premiers `bords` sont atteints. Rend le plus lointain d'entre eux qui l'est, −1 sans autre que lui
  function detourner(vue, P, i, n) {
    dist.fill(-1); dist[i] = 0; file[0] = i; let fin = 1, reste = 0, loin = -1;
    for (let k = 0; k < n; k++) if (bords[k] !== i) reste++;
    for (let q = 0; q < fin && reste > 0; q++) for (let v = 0; v < 8; v++) {
      const j = pas(vue, P, file[q], v); if (j < 0 || P[j] !== JOUEUR || dist[j] >= 0) continue;
      dist[j] = dist[file[q]] + 1; file[fin++] = j;
      for (let k = 0; k < n; k++) if (bords[k] === j) { reste--; loin = j; }
    }
    return loin;
  }
  // la brèche `n` qui part de la cellule morte `m` : ses bords, et sa cellule morte la plus proche de leur milieu. Puis le plus long détour d'un bord à l'autre
  function lire(vue, m, n, tenu) {
    const P = vue.proprio, W = vue.W; let fin = 1, nb = 0, nm = 0, nr = 0, sx = 0, sy = 0, c = m, mieux = Infinity; file[0] = m; breche[m] = n;
    for (let q = 0; q < fin; q++) {
      const i = file[q], x = i % W; if (P[i] !== JOUEUR) { nm++; nr += rendue[i]; sx += x; sy += (i - x) / W; }
      for (let v = 0; v < 8; v++) {
        const j = pas(vue, avant, i, v); if (j < 0 || avant[j] !== JOUEUR || breche[j] === n) continue;
        if (tenu[j] !== 1) { breche[j] = n; file[fin++] = j; } else if (nb < bords.length) { let vu = false; for (let b = 0; b < nb && !vu; b++) vu = bords[b] === j; if (!vu) bords[nb++] = j; }
      }
    }
    if (nb < 2 || nr === nm) return;
    for (let q = 0; q < fin; q++) { const i = file[q], x = i % W, u = x - sx / nm, w = (i - x) / W - sy / nm; if (P[i] !== JOUEUR && u * u + w * w < mieux) { mieux = u * u + w * w; c = i; } }
    for (let k = 0, part = 0; k < nb && part < CO_LIGNES; k++) {   // deux cœurs, deux parts : une boucle est d'un seul tenant
      if (k > 0 && dist[bords[k]] >= 0) continue;
      const a = bords[k], b = detourner(vue, P, a, nb); part++;
      if (b >= 0 && dist[b] >= seuil && dist[b] > B.detour) { B.c = c; B.a = a; B.b = b; B.detour = dist[b]; B.n = n; }
    }
  }
  return {
    suivre(vue) {
      const P = vue.proprio, suite = !preparer(vue.N) && vue.tic > dernier; let n = 0, tenu = null;
      dernier = vue.tic; B.detour = 0; breche.fill(0);
      if (suite) for (let i = 0; i < N; i++) if (avant[i] === JOUEUR && P[i] !== JOUEUR && breche[i] === 0) { tenu ??= corpsMarque(vue); lire(vue, i, ++n, tenu); }
      avant.set(P); for (let i = 0; i < N; i++) rendue[i] = (vue.porteeLame[i] & PL_RENDUE) !== 0 ? 1 : 0;
      return B.detour > 0 ? B : null;
    },
    la: c => breche !== null && B.detour > 0 && breche[c] === B.n,
    refaite(vue, a, b) { const P = vue.proprio; if (P[a] !== JOUEUR || P[b] !== JOUEUR) return false; bords[0] = b; return detourner(vue, P, a, 1) === b && dist[b] < seuil; },
  };
}

const SITE = {}, MORCEAU_ORGANE = 5, file_ = new Int32Array(MORCEAU_ORGANE);
/** Le petit morceau que la cellule morte `c` tenait porte-t-il un organe (en construction, actif ou étiolé) que plus rien ne relie à ton cœur ? Lu dans ses MORCEAU_ORGANE premières cellules : un morceau qui les a se dit de lui-même (190 e). */
export function organePerdu(vue, c) {
  const { W, H, proprio } = vue, x = c % W, y = (c - x) / W; let tenu = null;
  for (let r = 0; r < SG_LIGNES; r++) {
    const s = siteDe(vue, r, SITE); if (s === null || s.etat === ETATS_SITE.germe || s.etat === ETATS_SITE.mur || s.x < 0 || s.y < 0 || s.x >= W || s.y >= H) continue;
    const i = s.y * W + s.x; if (proprio[i] !== JOUEUR || Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) >= MORCEAU_ORGANE) continue;
    tenu ??= corpsMarque(vue); if (tenu[i] === 1) continue;
    let fin = 1; file_[0] = i;
    for (let q = 0; q < fin; q++) for (let v = 0; v < 8; v++) {
      const j = pas(vue, proprio, file_[q], v); if (j === c) return true;
      if (j >= 0 && fin < MORCEAU_ORGANE && proprio[j] === JOUEUR && !file_.subarray(0, fin).includes(j)) file_[fin++] = j;
    }
  }
  return false;
}
