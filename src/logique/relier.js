// PLASMODE v2 — Relier deux bras (sprint S1 ; décision 158 d du cahier du J3 ; lot S1-2, tâche S1-2a2) : une épingle de type 7
// (intention.js, TYPE_RELIER), { n, x, y, type, t0, x2, y2, chemin, tenu } : `chemin`, les cellules du passage entre deux cellules du corps,
// les deux bouts compris, (x, y) et (x2, y2). La première cellule libre depuis chaque bout attire (les têtes) ; elle seule. Un jeton, jusqu'à
// [Lever] (décision 164 f ; avant, jusqu'à la jonction) : `tenu` vaut 0 tant que le passage se pousse, 1 dès la jonction. Tenu, il ne s'use plus,
// ses cellules descendent moins vite (tenir.js), et une cellule qui meurt attire de nouveau. Ce module dit la géométrie, sans rien changer à l'état :
// - le passage : le plus court chemin libre (chanfrein 5-7 en pas nominaux ; ni mur, ni cellule d'un organisme ; un pas en diagonale est
//   fermé par un coin de mur ou d'un autre organisme, comme les pas du corps ; à chaque pas, la voisine d'indice le plus petit). Sans le
//   bruit de longueur de la maille : c'est ainsi le chemin même que l'écran montre avant le geste (src/interface/relier.js) ;
// - un bout : la cellule choisie et les cellules du corps à RAYON_BOUT cellules d'elle au plus, dans le corps ; au cœur d'un amas, jusqu'à
//   son bord et une cellule de plus. Le corps occupe les cellules, et un clic n'a pas à tomber sur la seule qui touche le vide. À longueur
//   égale, le passage part de la cellule la plus proche de celle qui est choisie ;
// - les refus (CAUSES_RELIER, trame-format.js), dans cet ordre : `bras`, pas deux cellules du corps, ou deux bouts qui se touchent ;
//   `detache`, deux parts détachées du cœur : rien n'y pousse ; `mur`, aucun passage ; `pres`, le chemin par le corps ne dépasse pas
//   DETOUR_MIN fois le passage (164 f : il n'est pas plus long que lui ; 2 fois avant) ; `loin`, plus de RELIER_MAX cellules libres.
import { PAS, DIAGONALE, LOIN } from './distances.js';
import { enPlaie } from './coupe.js';
import { CAUSES_RELIER } from './trame-format.js';
import { ORGANISMES_MAX } from './monde.js';

/** Le plus long passage, en cellules libres (158 d, mesuré : docs/v2/s1/lot-s1-2a2.md) ; le détour, en part du passage ; le rayon d'un bout. */
export const RELIER_MAX = 20, DETOUR_MIN = 1, RAYON_BOUT = 3;

/** Les tableaux de travail (jamais l'état). */
export function installerRelier(monde) {
  const T = monde.travail, N = monde.N;
  T.passeRelier = new Uint8Array(N);
  T.boutsRelier = [new Int32Array(N), new Int32Array(N)];   // les cellules des deux bouts, et la distance de chacune à la cellule choisie
  T.rangsRelier = [new Int32Array(N), new Int32Array(N)];
  T.tetesRelier = new Int32Array(2);
  T.posesRelier = new Int32Array(ORGANISMES_MAX + 1);   // les Relier posés de chaque organisme (intention.js, poserTetes et compterRelier)
  T.zeroRelier = new Float64Array(1);   // la distance d'une tête à elle-même (intention.js, poserTetes)
  // (le jeu n'en change jamais ; tools/sondes/relier-s1.mjs y mesure d'autres valeurs)
  T.reglesRelier = { max: RELIER_MAX, detour: DETOUR_MIN };
}

// Les distances (monde.travail.distances.de) aux n cellules `sources` par les cellules où `passe` n'est pas nul (Dial, huit seaux, comme
// distances.js) ; les coins se jugent sur les murs et les autres organismes, non sur `passe` : une cellule du corps ne ferme pas les siens
function champ(monde, id, passe, sources, n) {
  const calc = monde.travail.distances, { de, seaux, taille } = calc, { voisin, pasX, pasY, mur, proprio } = monde;
  de.fill(LOIN); taille.fill(0);
  let attente = 0;
  for (let a = 0; a < n; a++) { const i = sources[a]; if (passe[i] === 0 || de[i] === 0) continue; de[i] = 0; seaux[0][taille[0]++] = i; attente++; }
  for (let t = 0; attente > 0; t++) {
    const s = t & 7, seau = seaux[s], m = taille[s];
    taille[s] = 0; attente -= m;
    for (let a = 0; a < m; a++) {
      const i = seau[a]; if (de[i] !== t) continue;
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d], nd = t + (d < 4 ? PAS : DIAGONALE);
        if (passe[j] === 0 || nd >= de[j] || ferme(mur, proprio, id, i + pasX[d]) || ferme(mur, proprio, id, i + pasY[d])) continue;
        de[j] = nd; const q = nd & 7; seaux[q][taille[q]++] = j; attente++;
      }
    }
  }
  return de;
}
// la cellule c ferme-t-elle le coin d'un pas de l'organisme `id` ?
function ferme(mur, proprio, id, c) { return mur[c] !== 0 || (proprio[c] !== 0 && proprio[c] !== id); }
/** Le pas de la cellule i à sa voisine j est-il ouvert à l'organisme `id` ? (ses coins ; j elle-même n'est pas jugée) */
function pasOuvert(monde, id, i, j) {
  const L = monde.L, x = j % L, u = i % L;
  return !ferme(monde.mur, monde.proprio, id, i - u + x) && !ferme(monde.mur, monde.proprio, id, j - x + u);
}

/** `passe` ← les cellules de `org`. */
function passerCorps(monde, org) {
  const passe = monde.travail.passeRelier;
  passe.fill(0);
  for (let a = 0; a < org.n; a++) passe[org.liste[a]] = 1;
  return passe;
}
/** Le bout k (0 ou 1) de la cellule c (voir l'en-tête), dans boutsRelier et rangsRelier. @returns { n, rayon } : ses cellules, son rayon. */
function boutDe(monde, org, c, k) {
  const T = monde.travail, liste = T.boutsRelier[k], rangs = T.rangsRelier[k], { voisin, mur, proprio } = monde, id = org.id;
  T.cibles[0] = c;
  const de = champ(monde, id, passerCorps(monde, org), T.cibles, 1);
  let bord = LOIN, n = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    if (de[i] >= bord) continue;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (mur[j] === 0 && proprio[j] === 0 && pasOuvert(monde, id, i, j)) { bord = de[i]; break; } }
  }
  const rayon = Math.max(RAYON_BOUT * PAS, bord < LOIN ? bord + PAS : 0);
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (de[i] <= rayon) { liste[n] = i; rangs[n] = de[i]; n++; } }
  return { n, rayon };
}
/**
 * (Décision 249 b) La part que le passage `chemin` recoud, celle d'un de ses bouts qui ne tient à aucun cœur de `org` : `passeRelier` vaut 2 sur ses cellules, 1 sur le reste du corps, et ce
 * tableau est rendu ; null si ses deux bouts tiennent à un cœur. Lue sur le corps de ce tic, et non sur tDelie, relevé une fois par seconde : l'écran la lit de même (src/interface/recoudre.js).
 */
export function partRecousue(monde, org, chemin) {
  const T = monde.travail, coeurs = org.etat.coeurs;
  for (let k = 0; k < 2; k++) {
    T.cibles[0] = chemin[k === 0 ? 0 : chemin.length - 1];
    const passe = passerCorps(monde, org), de = champ(monde, org.id, passe, T.cibles, 1);
    let tenu = 0;
    for (let q = 0; q < coeurs.length; q++) if (de[coeurs[q].cellule] < LOIN) tenu = 1;
    if (tenu === 1) continue;
    for (let a = 0; a < org.n; a++) if (de[org.liste[a]] < LOIN) passe[org.liste[a]] = 2;
    return passe;
  }
  return null;
}
// parmi les n cellules du bout k, la plus proche selon `de` ; à égalité, la plus proche de la cellule choisie, puis le plus petit indice
function meilleur(monde, de, k, n) {
  const liste = monde.travail.boutsRelier[k], rangs = monde.travail.rangsRelier[k];
  let m = -1, r = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (de[i] < LOIN && (m < 0 || de[i] < de[m] || (de[i] === de[m] && (rangs[a] < r || (rangs[a] === r && i < m))))) { m = i; r = rangs[a]; }
  }
  return m;
}

// le plus court chemin de la cellule i à celle d'où partent les distances `de`, par les cellules où `passe` n'est pas nul (à égalité, le plus petit indice)
function descendre(monde, id, passe, de, i) {
  const voisin = monde.voisin, chemin = [i];
  while (de[i] > 0) {
    let s = -1;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (passe[j] !== 0 && de[j] + (d < 4 ? PAS : DIAGONALE) === de[i] && (s < 0 || j < s) && pasOuvert(monde, id, i, j)) s = j; }
    chemin.push(s); i = s;
  }
  return chemin;
}

/**
 * Le passage entre les bouts des cellules a et b du corps de `org` : { cause, n, chemin } ; `cause` 0, ou `bras` (les bouts se touchent),
 * `mur` (aucun passage), `pres` (seulement avec `detour` > 0 : le corps relie déjà ses deux bouts en `detour` fois le passage au plus),
 * `loin` ; n, ses cellules libres ; chemin, les bouts compris (null sans passage).
 */
function tracer(monde, org, a, b, detour) {
  const T = monde.travail, id = org.id, { mur, proprio, N } = monde, C = CAUSES_RELIER;
  const B = boutDe(monde, org, b, 1), A = boutDe(monde, org, a, 0);
  if (T.distances.de[b] <= A.rayon + B.rayon) return { cause: C.bras, n: 0, chemin: null };
  const passe = T.passeRelier;
  for (let i = 0; i < N; i++) passe[i] = mur[i] === 0 && proprio[i] === 0 ? 1 : 0;
  for (let k = 0; k < A.n; k++) passe[T.boutsRelier[0][k]] = 1;
  for (let k = 0; k < B.n; k++) passe[T.boutsRelier[1][k]] = 1;
  // du bout b vers a, puis de la cellule d'arrivée vers b : chaque bout prend la cellule la plus proche de celle qui est choisie
  const depart = meilleur(monde, champ(monde, id, passe, T.boutsRelier[1], B.n), 0, A.n);
  if (depart < 0) return { cause: C.mur, n: 0, chemin: null };
  T.cibles[0] = depart;
  const de = champ(monde, id, passe, T.cibles, 1), fin = meilleur(monde, de, 1, B.n), long = de[fin], chemin = descendre(monde, id, passe, de, fin).reverse();
  const n = chemin.length - 2;
  if (detour > 0) { T.cibles[0] = depart; if (champ(monde, id, passerCorps(monde, org), T.cibles, 1)[fin] <= detour * long) return { cause: C.pres, n, chemin }; }
  return { cause: n > T.reglesRelier.max ? C.loin : 0, n, chemin };
}

/**
 * Juge un Relier de `org` entre (xa, ya) et (xb, yb) : { cause, n, chemin }, `cause` 0 s'il peut se poser (CAUSES_RELIER sinon). Ne change
 * que les tableaux de travail.
 */
export function jugerRelier(monde, org, xa, ya, xb, yb) {
  const { L, H, proprio, tDelie } = monde, au = (x, y) => (Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < L && y < H && proprio[y * L + x] === org.id ? y * L + x : -1);
  const a = au(xa, ya), b = au(xb, yb), v = a < 0 || b < 0 ? null : tracer(monde, org, a, b, monde.travail.reglesRelier.detour);
  if (v === null || v.cause === CAUSES_RELIER.bras) return { cause: CAUSES_RELIER.bras, n: 0, chemin: null };
  return tDelie[a] >= 0 && tDelie[b] >= 0 ? { cause: CAUSES_RELIER.detache, n: 0, chemin: null } : v;
}

/** Les têtes de l'épingle t : la première cellule libre de son chemin depuis chaque bout, dans tetes (−1 : aucune, ou un autre y est). */
export function noterTetes(monde, id, t, tetes) {
  const c = t.chemin, n = c.length, proprio = monde.proprio;
  let a = 0, b = n - 1;
  while (a < n && proprio[c[a]] === id) a++;
  while (b >= 0 && proprio[c[b]] === id) b--;
  tetes[0] = a < n && proprio[c[a]] === 0 ? c[a] : -1;
  tetes[1] = b >= 0 && proprio[c[b]] === 0 ? c[b] : -1;
}
/**
 * (T2b-1b, décision 191 c) Une plaie fraîche (coupe.js) ferme-t-elle les deux têtes de l'épingle t ? Rien ne peut alors y naître : l'usure attend (intention.js,
 * user). La plaie d'une coupe dure 360 tics et l'usure 300 : posé sur la croix du scalpel, un Relier tombait avant qu'elle se referme (docs/v2/s1/lot-t2b-1b.md).
 */
export function plaieDevant(monde, id, t) {
  const T = monde.travail.tetesRelier, cicatrice = monde.cicatrice;
  noterTetes(monde, id, t, T);
  return T[0] >= 0 && T[1] >= 0 && enPlaie(cicatrice[T[0]], monde.tic) === 1 && enPlaie(cicatrice[T[1]], monde.tic) === 1;
}
/** Les cellules du passage de l'épingle t (les bouts non compris) qui sont au corps `id`. */
export function pousseesDe(monde, id, t) {
  const c = t.chemin, proprio = monde.proprio;
  let n = 0;
  for (let k = 1; k < c.length - 1; k++) n += proprio[c[k]] === id ? 1 : 0;
  return n;
}
/** Les états d'un chemin : il se pousse ; la jonction est faite ; il est à refaire. */
export const OUVERT = 0, JOINT = 1, COUPE = 2;
/**
 * L'état du chemin de l'épingle t de `org` : à refaire si un autre tient l'une de ses cellules ou ferme un de ses pas, ou si l'un de ses bouts est
 * mort. Tenu (164 f), un bout mort est une cellule à repousser comme les autres, tant que son bras est là (presDe).
 */
export function etatDuChemin(monde, org, t) {
  const c = t.chemin, n = c.length, proprio = monde.proprio, id = org.id;
  let siennes = 0;
  for (let k = 0; k < n; k++) {
    const p = proprio[c[k]];
    if ((p !== 0 && p !== id) || (k > 0 && !pasOuvert(monde, id, c[k - 1], c[k]))) return COUPE;
    siennes += p === id ? 1 : 0;
  }
  if (siennes === n) return JOINT;
  for (let k = 0; k < n; k += n - 1) if (proprio[c[k]] !== id && (t.tenu === 0 || presDe(monde, org, c[k], c) < 0)) return COUPE;
  return OUVERT;
}
/**
 * Refait le passage de l'épingle t de `org`, depuis ce qui est déjà poussé de chaque côté : { cause, n, chemin, joint }. Un bout mort se
 * reprend à la cellule du corps la plus proche de lui, à RAYON_BOUT au plus à vol d'oiseau, hors du chemin ; sans elle, `bras`. Deux pousses qui
 * se touchent déjà par le corps : `joint` (deux bouts vivants), le passage est ouvert, et c'est ce chemin du corps (164 f), à RELIER_MAX cellules
 * au plus lui aussi. Ni détour, ni refus de près : l'ordre est donné.
 */
export function refaireChemin(monde, org, t) {
  const c = t.chemin, n = c.length, proprio = monde.proprio, id = org.id;
  let a = 0, b = n - 1;
  if (proprio[c[0]] === id) while (a + 1 < n && proprio[c[a + 1]] === id && pasOuvert(monde, id, c[a], c[a + 1])) a++;
  if (proprio[c[n - 1]] === id) while (b > 0 && proprio[c[b - 1]] === id && pasOuvert(monde, id, c[b], c[b - 1])) b--;
  const A = proprio[c[0]] === id ? c[a] : presDe(monde, org, c[0], c), B = proprio[c[n - 1]] === id ? c[b] : presDe(monde, org, c[n - 1], c);
  if (A < 0 || B < 0) return { cause: CAUSES_RELIER.bras, n: 0, chemin: null, joint: false };
  const v = tracer(monde, org, A, B, 0);
  if (v.cause !== CAUSES_RELIER.bras || proprio[c[0]] !== id || proprio[c[n - 1]] !== id) return { ...v, joint: false };
  const chemin = parLeCorps(monde, org, c, a, b), long = chemin.length - 2;
  return { cause: long > monde.travail.reglesRelier.max ? CAUSES_RELIER.loin : 0, n: long, chemin, joint: true };
}
// le chemin `c` dont les cellules de a à b sont remplacées par le plus court chemin du corps entre elles, sans repasser deux fois par une cellule
function parLeCorps(monde, org, c, a, b) {
  const T = monde.travail, passe = passerCorps(monde, org), chemin = [];
  T.cibles[0] = c[b];
  const milieu = descendre(monde, org.id, passe, champ(monde, org.id, passe, T.cibles, 1), c[a]);
  for (const i of [...c.slice(0, a), ...milieu, ...c.slice(b + 1)]) { const k = chemin.indexOf(i); if (k >= 0) chemin.length = k; chemin.push(i); }
  return chemin;
}
// la cellule de `org` la plus proche de c à vol d'oiseau, à RAYON_BOUT au plus, hors de `chemin` (à égalité, le plus petit indice) ; −1 : aucune
function presDe(monde, org, c, chemin) {
  const L = monde.L, x0 = c % L, y0 = (c - x0) / L;
  let m = -1, r = RAYON_BOUT * RAYON_BOUT + 1;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], dx = i % L - x0, dy = (i - (i % L)) / L - y0, d = dx * dx + dy * dy;
    if ((d < r || (d === r && i < m)) && !chemin.includes(i)) { m = i; r = d; }
  }
  return m;
}
