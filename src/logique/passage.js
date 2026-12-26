// PLASMODE v2 — le passage d'un Appel (décision 199 b du cahier du J3, lot T2b-1c) : l'Appel du joueur va droit.
// Avant, une pointe ne lisait que la distance à l'épingle, voisine par voisine. Un pas en diagonale approche de 7, un pas droit de 5 : elle prenait toutes ses diagonales d'abord, et
// l'élan de sa naissance (pointes.js, wInertie) lui faisait manquer son tournant. Vu : l'épingle droit à l'est, le bras à 45° vers le bas, quarante secondes perdues.
// - Un Appel garde son passage : le plus court passage ouvert, ni mur ni corps d'une autre, de la cellule du corps la plus proche à l'épingle, tendu comme un fil (une ligne brisée,
//   droite tant que rien ne la ferme). Tout fermé : le plus court par les murs seuls. C'est de l'état : { passage : [x0, y0, x1, y1, …] }, COORDONNEES nombres, −1 au-delà
//   de ses sommets, dans l'épingle (intention.js).
// - Il est celui de ce que l'organisme a vu : une autre dans l'ombre (sol.js, revele) n'y ferme rien, sinon le détour dirait qu'elle s'y cache. Les murs sont vus de tous, à l'écran aussi.
// - Hors de lui, une case coûte HORS_PASSAGE fois plus : l'attrait mène au passage, puis le long de lui. Le bruit, l'élan, l'odeur et le grain du sol jouent comme avant : le bras ondule
//   à une ou deux cases de la ligne, et y revient. Un bras à côté n'est pas servi, l'attrait d'une case dehors étant plus bas que la fenêtre de service en trois ou quatre cases.
// - À ARRIVEE cases de l'épingle, l'Appel est arrivé : une case y vaut une case, le bras s'étale et prend le flocon comme avant. Étroit jusqu'au bout, il le touchait sans le prendre.
// - Il reste tel quel pendant que le bras avance. Il se refait, du corps de cet instant, si l'épingle bouge, si une autre se montre dessus, ou si plus aucune de ses cellules n'est au corps.
// - Un bras qui se rétracte (`rendue`, rendre.js) ne pousse plus : aucun passage n'en part, il ne sert aucune épingle, et le passage qui ne tient plus qu'à lui se refait (la troisième
//   réunion, § 0.87). Avant, l'Appel posé près d'un tel bras attendait qu'il soit fondu.
// - Une Route (route.js) a déjà le sien, celui que l'écran montre : la même règle, dans son couloir.
// La donnée `appelDroit` du lieu (lieux/charger.js) la pose, pour toutes les souches ; sans elle, l'attrait d'avant. Rien ici ne s'alloue, et tout s'y compte en entiers : un passage se refait en
// pleine partie, dans du code peu chaud, où l'interpréteur met en boîte chaque nombre à virgule (tests/alloc-s1.test.mjs).
import { PAS, DIAGONALE, LOIN } from './distances.js';
import { VOLETS } from './traiter.js';

/** Ce que coûte une case hors du passage, en cases ; à ARRIVEE cases de l'épingle au plus, une case en vaut une. */
export const HORS_PASSAGE = 2, ARRIVEE = 4;
/** Les sommets d'un passage au plus (au-delà, le dernier tronçon va droit à l'épingle), et ses cellules. */
export const SOMMETS_MAX = 8, COORDONNEES = 2 * SOMMETS_MAX, CELLULES_MAX = 512;

/** Les tableaux de travail (jamais l'état). `sommets` : le dernier passage tracé, à plat. */
export function installerPassage(monde) {
  const N = monde.N;
  monde.travail.passage = { aucune: new Uint8Array(N), ferme: new Uint8Array(N), chemin: new Int32Array(N), sommets: new Int32Array(COORDONNEES), ligne: new Int32Array(2 * N), sur: new Uint8Array(N), facteur: new Float64Array(4 * N) };
}
/** Les Appels vont-ils droit dans ce lieu ? */
export function appelDroit(monde) { return monde.etatJ2.lieu.appelDroit === 1; }
/** Les cellules qui se rétractent, et ne servent donc aucune épingle (`rendue`, > 0) ; aucune dans un lieu où l'Appel ne va pas droit, dont la règle ne change pas. */
export function quiSeRetracte(monde) { return appelDroit(monde) ? monde.rendue : monde.travail.passage.aucune; }

// la ligne droite de la cellule a à la cellule b, sans a : ses cases dans `sortie` dès `base`, `max` au plus ; rend leur nombre. La q-ième est l'arrondi de a + q·(b − a)/n sur chaque
// axe, n le plus grand des deux écarts ; tenu par un reste entier
function tirer(L, a, b, sortie, base, max) {
  let x = a % L, y = (a - x) / L;
  const dx = b % L - x, dy = (b - b % L) / L - y, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, n = ax > ay ? ax : ay, m = n < max ? n : max;
  for (let q = 0, u = n, v = n; q < m; q++) {
    u += 2 * dx; v += 2 * dy;
    if (u >= 2 * n) { u -= 2 * n; x++; } else if (u < 0) { u += 2 * n; x--; }
    if (v >= 2 * n) { v -= 2 * n; y++; } else if (v < 0) { v += 2 * n; y--; }
    sortie[base + q] = y * L + x;
  }
  return m;
}
// la ligne droite de la cellule a à la cellule b est-elle ouverte, ses coins compris ?
function droite(F, L, a, b, ligne) {
  const n = tirer(L, a, b, ligne, 0, ligne.length);
  let ferme = 0;
  for (let q = 0, i = a; q < n; q++) { const j = ligne[q], x = i % L, u = j % L; ferme |= F[j] | F[i - x + u] | F[j - u + x]; i = j; }
  return ferme === 0;
}
// la cellule de `org` la plus proche du but (distances du calcul en cours), la plus proche à vol d'oiseau à distance égale, puis d'indice le plus petit ; −1 : aucune.
// Ni déliée (sauf `tous`), ni d'un bras qui se rétracte
function depart(monde, org, tous, x, y) {
  const de = monde.travail.distances.de, liste = org.liste, tDelie = monde.tDelie, rendue = quiSeRetracte(monde), L = monde.L;
  let s = -1, vol = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a], d = de[i];
    if ((tous === 0 && tDelie[i] >= 0) || rendue[i] !== 0 || d >= LOIN) continue;
    const u = i % L, v = (i - u) / L, q = (u - x) * (u - x) + (v - y) * (v - y);
    if (s < 0 || d < de[s] || (d === de[s] && (q < vol || (q === vol && i < s)))) { s = i; vol = q; }
  }
  return s;
}

/**
 * Trace le passage du corps de `org` à (x, y) dans monde.travail.passage.sommets. `tous` : 1, une cellule déliée vaut le corps (intention.js, compteDelies).
 * @returns le nombre de ses coordonnées, 4 au moins, −1 au-delà ; 0 : aucun chemin.
 */
export function tracerPassage(monde, org, x, y, tous) {
  if (VOLETS.tour === 1) {
    const { L, H, proprio } = monde, c = y * L + x, q = proprio[c], S = monde.travail.passage.sommets;
    if (q !== 0 && q !== org.id && org.revele[c] === 1) {
      let best = -1, bd = 0, bc = 0;
      const R = 10;
      for (let v = Math.max(1, y - R); v <= Math.min(H - 2, y + R); v++) for (let u = Math.max(1, x - R); u <= Math.min(L - 2, x + R); u++) {
        const i = v * L + u, d = (u - x) * (u - x) + (v - y) * (v - y); if ((proprio[i] !== 0 && proprio[i] !== org.id) || monde.mur[i] !== 0 || org.revele[i] !== 1 || (best >= 0 && d > bd)) continue;
        let dc = 1e9; for (let a = 0; a < org.n; a++) { const j = org.liste[a]; if (tous === 0 && monde.tDelie[j] >= 0) continue; const w = (j % L - u) ** 2 + (((j / L) | 0) - v) ** 2; if (w < dc) dc = w; }
        if (best < 0 || d < bd || dc < bc) { best = i; bd = d; bc = dc; }
      }
      if (best >= 0) {
        const n = tracer(monde, org, best % L, (best / L) | 0, tous); if (n === 0) return 0;
        const m = n < COORDONNEES ? n : COORDONNEES - 2; S[m] = x; S[m + 1] = y; return m + 2;
      }
    }
  }
  return tracer(monde, org, x, y, tous);
}
function tracer(monde, org, x, y, tous) {
  const W = monde.travail.passage, D = monde.travail.distances, cible = monde.travail.cibles, F = W.ferme, C = W.chemin, S = W.sommets, { mur, proprio, voisin, pasX, pasY, L, N } = monde, id = org.id, revele = org.revele;
  let s = -1;
  for (let corps = 1; corps >= 0 && s < 0; corps--) {
    for (let i = 0; i < N; i++) { const p = proprio[i]; F[i] = mur[i] !== 0 || (corps === 1 && p !== 0 && p !== id && revele[i] === 1) ? 1 : 0; }
    cible[0] = y * L + x; F[cible[0]] = mur[cible[0]];
    D.calculer(F, cible, 1);
    s = depart(monde, org, tous, x, y);
  }
  if (s < 0) return 0;
  const de = D.de;
  let n = 0;
  C[n++] = s;
  for (let i = s; de[i] > 0; C[n++] = i) {
    let v = 0;
    while (de[i + voisin[v]] !== de[i] - (v < 4 ? PAS : DIAGONALE) || (F[i + pasX[v]] | F[i + pasY[v]]) !== 0) v++;
    i += voisin[v];
  }
  // tendu : de chaque sommet, la cellule la plus loin du chemin qu'une ligne droite ouverte atteint ; ses pas coûtent ce que coûte le chemin, il est aussi court
  let m = 0;
  S[m++] = s % L; S[m++] = (s - s % L) / L;
  for (let k = 0; k < n - 1 || m < 4;) {
    let q = n - 1;
    if (m < COORDONNEES - 2) while (q > k + 1 && !droite(F, L, C[k], C[q], W.ligne)) q--;
    S[m++] = C[q] % L; S[m++] = (C[q] - C[q] % L) / L; k = q;
  }
  for (let k = m; k < COORDONNEES; k++) S[k] = -1;
  return m;
}

/** Les cellules du passage `S` (à plat, −1 au-delà), dans l'ordre, dans `sortie` à partir de `base`. Rend leur nombre, CELLULES_MAX au plus ; 0 sans passage. */
export function cellulesDuPassage(S, L, sortie, base) {
  if (S[0] < 0) return 0;
  let n = 1, a = S[1] * L + S[0];
  sortie[base] = a;
  for (let k = 2; k < COORDONNEES && S[k] >= 0; k += 2) { const b = S[k + 1] * L + S[k]; n += tirer(L, a, b, sortie, base + n, CELLULES_MAX - n); a = b; }
  return n;
}

/** Ce que `org` voit des `n` cellules d'un passage : UNE_AUTRE, une autre y est ; DU_CORPS, l'une au moins est à lui et ne se rétracte pas (`tous` : 1, une cellule déliée aussi). */
export const UNE_AUTRE = 1, DU_CORPS = 2;
export function etatDuPassage(monde, org, cellules, base, n, tous) {
  const proprio = monde.proprio, tDelie = monde.tDelie, rendue = quiSeRetracte(monde), revele = org.revele, id = org.id;
  let v = 0;
  for (let k = 0; k < n; k++) { const c = cellules[base + k], p = proprio[c]; v |= ((p !== 0) & (p !== id) & revele[c]) | ((p === id) & (tous | (tDelie[c] < 0)) & (rendue[c] === 0)) << 1; }
  return v;
}

const BLOC = 64;
/** Les facteurs de longueur des arêtes (distances.js, calculer) quand hors des `n` cellules d'un passage une case coûte HORS_PASSAGE fois plus ; le grain du sol y reste. */
export function facteursHorsPassage(monde, cellules, base, n) {
  const { sur, facteur } = monde.travail.passage, N = monde.N;
  for (let k = 0; k < n; k++) sur[cellules[base + k]] = 1;
  autour(sur, cellules[base + n - 1], monde.L, monde.H, 1);
  // (par blocs courts : le calcul est rare et reste interprété, une fonction appelée des centaines de fois par calcul est optimisée dès le premier ; intention.js, attraitBloc)
  for (let a = 0; a < N; a += BLOC) facteursBloc(facteur, monde.facteurLongueur, sur, monde.voisin, a, a + BLOC < N ? a + BLOC : N);
  for (let k = 0; k < n; k++) sur[cellules[base + k]] = 0;
  autour(sur, cellules[base + n - 1], monde.L, monde.H, 0);
  return facteur;
}
// sur ← v aux cases à ARRIVEE au plus de la cellule c
function autour(sur, c, L, H, v) {
  const x = c % L, y = (c - x) / L;
  for (let w = y - ARRIVEE; w <= y + ARRIVEE; w++) for (let u = x - ARRIVEE; u <= x + ARRIVEE; u++) if (u >= 0 && u < L && w >= 0 && w < H && (u - x) * (u - x) + (w - y) * (w - y) <= ARRIVEE * ARRIVEE) sur[w * L + u] = v;
}
// l'arête 4·i + k va de i à i + voisin[2·k] ; elle est sur le passage si ses deux bouts y sont
function facteursBloc(facteur, grain, sur, voisin, a, b) {
  for (let i = a; i < b; i++) for (let k = 0; k < 4; k++) { const e = 4 * i + k, f = grain[e]; facteur[e] = (sur[i] & sur[i + voisin[2 * k]]) === 1 ? f : HORS_PASSAGE * f; }
}
