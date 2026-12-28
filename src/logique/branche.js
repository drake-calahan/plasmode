// PLASMODE v2 — la branche morte d'une cellule touchée (lot T2b-1b, point 5 ; décisions 190 et 191 c du cahier du J3) : le bras du corps qui la porte et ne mène à
// rien, pour `rendre { org, x, y }` (rendre.js). Une branche morte n'est pas une structure : la branche aval d'une structure visible ne l'était que 6 fois sur 92
// (docs/v2/s1/lot-t2b-1b.md). Ce module dit la géométrie, sans rien changer à l'état :
// - ce qui sert : une cellule sur un flocon révélé où il reste à manger, un cœur, la cellule du corps la plus proche de la cible d'une épingle (le jalon courant
//   d'une Route ; en chemin, murs contournés : distances.js), le bout du bras qui sert un Appel (décision 199 b : son `tete`, qui n'est pas toujours la plus proche),
//   celles du passage d'un Relier et de ses deux bouts, la cellule d'où une Poussée en cours continue ;
// - de la cellule touchée, on remonte vers le cœur, pas à pas. À chaque pas, le corps se coupe là (la cellule et ses huit voisines : la coupe) : ce qui n'est plus
//   relié à un cœur est l'aval. Tant que ni l'aval ni la coupe ne portent rien qui sert, l'aval est la branche morte, avec les cellules de la coupe qui ne
//   touchent plus à rien de relié ; au premier qui sert, on s'arrête. Une boucle ne se détache pas ;
// - moins de BRANCHE_MIN cellules : un moignon, pas une branche.
// (T2b-20, décision 257) et le bras vivant (brancheVive), quand la cellule touchée n'est sur aucun bras mort : de l'endroit touché, tout ce qui est aussi loin du cœur ou
// plus loin, d'un seul tenant. Chaque cellule qui reste garde son chemin vers le cœur : l'ôter ne délie rien.
// L'écran refait la même recherche sur la trame (src/interface/branche.js) ; un essai compare les deux, cellule par cellule (tests/branche-t2b1b.test.mjs).
// Au moment de l'ordre et de son aperçu seulement, jamais à chaque tic ; ses tableaux de travail sont pris une fois.
import { gisementRevele } from './sol.js';
import { LOIN } from './distances.js';
import { poussee } from './poussee.js';

/** La plus petite branche qui se rentre, en cellules. */
export const BRANCHE_MIN = 5;
/** (T3-2) Jusqu'à combien de pas de ton cœur une cellule touchée n'a pas de côté : au-delà, le corps se sépare autour de lui. */
export const RAYON_COEUR = 2;
/** (257) Les bords d'une même coupe se rejoignent à tant de pas plus près du cœur au plus : un petit trou n'est pas une boucle. */
export const TROU_BRAS = 4;
/** (257) Au bout d'un bras, l'endroit touché recule jusqu'à tenir BRANCHE_MIN cellules, sans en prendre plus que tant : au-delà, il était sur un moignon, et ce qui viendrait est le bras qui le porte. */
export const BOUT_MAX = 2 * BRANCHE_MIN;

/** Les tableaux de travail (jamais l'état) ; `cellules`, `n` : la dernière branche trouvée ; `pas` : la distance de chaque cellule au cœur, en pas. */
export function installerBranche(monde) {
  const N = monde.N;
  monde.travail.branche = { pas: new Int32Array(N), file: new Int32Array(N), utile: new Uint8Array(N), boule: new Uint8Array(N), vu: new Uint8Array(N), cellules: new Int32Array(N), n: 0 };
}

// le pas d de la cellule i est-il ouvert au corps ? (une diagonale est fermée par un mur ou par un autre organisme, comme dans rendre.js)
function ouvert(monde, id, i, d) {
  const { proprio, mur } = monde, a = i + monde.pasX[d], b = i + monde.pasY[d];
  return mur[a] === 0 && mur[b] === 0 && (proprio[a] === 0 || proprio[a] === id) && (proprio[b] === 0 || proprio[b] === id);
}
// le corps vu des cœurs, hors de la boule : `pas`, la distance en pas (−1 : pas reliée), si `pas` est donné ; `vu` toujours
function parcourir(monde, org, W, pas) {
  const { proprio, voisin } = monde, id = org.id, { file, vu, boule } = W, H = org.etat.coeurs;
  let n = 0;
  for (let h = 0; h < H.length; h++) { const c = H[h].cellule; if (c >= 0 && proprio[c] === id && boule[c] === 0 && vu[c] === 0) { vu[c] = 1; if (pas !== null) pas[c] = 0; file[n++] = c; } }
  for (let q = 0; q < n; q++) {
    const i = file[q];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== id || vu[j] !== 0 || boule[j] !== 0 || !ouvert(monde, id, i, d)) continue;
      vu[j] = 1; if (pas !== null) pas[j] = pas[i] + 1; file[n++] = j;
    }
  }
}
/** (T3-2) Les pas de chaque cellule du corps de `org` au cœur, dans monde.travail.branche.pas (−1 : pas reliée) : l'ordre dans lequel un bras se rend (rendre.js). */
export function pasDuCoeur(monde, org) {
  const W = monde.travail.branche; W.pas.fill(-1); W.boule.fill(0); W.vu.fill(0);
  parcourir(monde, org, W, W.pas); return W.pas;
}
/**
 * (T3-2) De quel côté de ton cœur est la cellule c du corps de `org` ? Dans monde.travail.branche.vu, 1 aux cellules reliées à c sans passer à RAYON_COEUR pas d'un cœur ; null si c est
 * elle-même si près, ou déliée. `pas` est celui de pasDuCoeur, refait ici. L'écran refait la même recherche (src/interface/branche.js).
 */
export function coteDuCoeur(monde, org, c) {
  const pas = pasDuCoeur(monde, org), { vu, file } = monde.travail.branche, { proprio, voisin } = monde, id = org.id;
  if (!(pas[c] > RAYON_COEUR)) return null;
  vu.fill(0); vu[c] = 1; file[0] = c;
  for (let q = 0, n = 1; q < n; q++) for (let d = 0; d < 8; d++) {
    const i = file[q], j = i + voisin[d];
    if (proprio[j] === id && vu[j] === 0 && pas[j] > RAYON_COEUR && ouvert(monde, id, i, d)) { vu[j] = 1; file[n++] = j; }
  }
  return vu;
}
// la cellule du corps relié la plus proche de la cellule c en chemin, à égalité le plus petit indice, sert ; aucune, si nul chemin n'y mène
const source = new Int32Array(1);
function noterPres(monde, org, W, c) {
  const { distances } = monde.travail, liste = org.liste, { utile, pas } = W;
  source[0] = c; distances.calculer(monde.mur, source, 1);
  const { dist } = distances;
  let m = -1, dm = LOIN;
  for (let a = 0; a < org.n; a++) { const i = liste[a], d = dist[i]; if (pas[i] >= 0 && (d < dm || (d === dm && i < m))) { dm = d; m = i; } }
  if (m >= 0) utile[m] = 1;
}
// (un cœur se garde tout seul : le parcours part de chacun)
function noterUtiles(monde, org, W) {
  const { gisement, proprio, L } = monde, { utile, pas } = W, G = monde.etat.gisements, liste = org.liste, E = org.etat;
  for (let a = 0; a < org.n; a++) { const i = liste[a], g = gisement[i]; if (g !== 0 && G[g].reste > 0 && gisementRevele(monde, g, org)) utile[i] = 1; }
  const p = poussee(monde, org.id);
  for (const t of E.intentions) {
    // (la Poussée de cette épingle : la prochaine cellule de son chemin, ou celle qui vient de naître, que sa ligne ne compte qu'au pas suivant)
    if (p !== null && p.epingle === t.n && p.faites < p.n) noterPres(monde, org, W, p.chemin[p.faites]);
    noterPres(monde, org, W, t.y * L + t.x);
    // (la troisième réunion, § 0.87) le bras qui sert un Appel le garde tant qu'un autre n'en est pas deux fois plus près ; au plus près seul, il « ne menait à rien »
    if (t.passage !== undefined && t.tete >= 0 && proprio[t.tete] === org.id && pas[t.tete] >= 0) utile[t.tete] = 1;
    if (t.chemin === undefined) continue;
    noterPres(monde, org, W, t.y2 * L + t.x2);
    for (const i of t.chemin) if (proprio[i] === org.id) utile[i] = 1;
  }
}

// la cellule i du corps touche-t-elle encore une cellule reliée hors de la coupe ? (non : elle part avec l'aval)
function tient(monde, id, vu, i) {
  for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (vu[j] === 1 && monde.proprio[j] === id && ouvert(monde, id, i, d)) return true; }
  return false;
}

/** La branche morte de la cellule c du corps de `org`, dans monde.travail.branche.cellules (dans l'ordre de la liste du corps) ; rend son nombre de cellules, 0 sans elle. */
export function brancheMorte(monde, org, c) {
  const W = monde.travail.branche, { pas, utile, boule, vu, cellules } = W, { proprio, voisin } = monde, id = org.id, liste = org.liste, H = org.etat.coeurs;
  W.n = 0;
  if (!(c >= 0 && c < monde.N) || proprio[c] !== id) return 0;
  pas.fill(-1); utile.fill(0); boule.fill(0); vu.fill(0);
  parcourir(monde, org, W, pas); noterUtiles(monde, org, W);
  for (let p = c; pas[p] > 0;) {
    boule.fill(0); vu.fill(0); boule[p] = 1;
    for (let d = 0; d < 8; d++) { const j = p + voisin[d]; if (proprio[j] === id && ouvert(monde, id, p, d)) boule[j] = 1; }
    let coeur = false; for (let h = 0; h < H.length; h++) if (H[h].cellule >= 0 && boule[H[h].cellule] === 1) coeur = true;
    if (coeur) break;
    parcourir(monde, org, W, null);
    if (vu[c] === 0 && (boule[c] === 0 || !tient(monde, id, vu, c))) {
      let n = 0, sert = false;
      for (let a = 0; a < org.n; a++) { const i = liste[a]; if (pas[i] < 0 || vu[i] === 1) continue; if (utile[i] === 1) sert = true; if (boule[i] === 0 || !tient(monde, id, vu, i)) n++; }
      if (sert) break;
      if (n > W.n) { W.n = 0; for (let a = 0; a < org.n; a++) { const i = liste[a]; if (pas[i] >= 0 && vu[i] === 0 && (boule[i] === 0 || !tient(monde, id, vu, i))) cellules[W.n++] = i; } }
    }
    let s = -1; for (let d = 0; d < 8; d++) { const j = p + voisin[d]; if (proprio[j] === id && pas[j] === pas[p] - 1 && ouvert(monde, id, p, d) && (s < 0 || j < s)) s = j; }
    p = s;
  }
  if (W.n < BRANCHE_MIN) W.n = 0;
  return W.n;
}

// (257) les cellules de `org` reliées à s sans passer à moins de p pas du cœur, dans `vu` ; leur nombre
function auDela(monde, org, W, s, p) {
  const { pas, file, vu } = W, { proprio, voisin } = monde, id = org.id; let n = 1;
  vu.fill(0); vu[s] = 1; file[0] = s;
  for (let q = 0; q < n; q++) for (let d = 0; d < 8; d++) {
    const i = file[q], j = i + voisin[d];
    if (proprio[j] === id && vu[j] === 0 && pas[j] >= p && ouvert(monde, id, i, d)) { vu[j] = 1; file[n++] = j; }
  }
  return n;
}
// (257) la partie marquée dans `vu` ne tient-elle au corps que par l'endroit de s, à p pas du cœur ? Tous ses bords, à p pas, se rejoignent sans passer par elle, à TROU_BRAS pas plus près du cœur au plus
// (sinon : une boucle, ou un bras entre deux cœurs)
function unSeulEndroit(monde, org, W, s, p) {
  const { pas, vu, boule, file } = W, { proprio, voisin } = monde, id = org.id, liste = org.liste; let n = 1;
  boule.fill(0); boule[s] = 1; file[0] = s;
  for (let q = 0; q < n; q++) for (let d = 0; d < 8; d++) {
    const i = file[q], j = i + voisin[d];
    if (proprio[j] === id && boule[j] === 0 && pas[j] >= p - TROU_BRAS && pas[j] >= 0 && pas[j] <= p && ouvert(monde, id, i, d)) { boule[j] = 1; file[n++] = j; }
  }
  for (let a = 0; a < org.n; a++) { const j = liste[a]; if (vu[j] === 1 && pas[j] === p && boule[j] === 0) return false; }
  return true;
}
/**
 * (Décision 257) La branche vivante de la cellule c du corps de `org`, dans monde.travail.branche.cellules (dans l'ordre de la liste du corps) ; rend son nombre de cellules, 0 sans elle :
 * contre le cœur, un moignon, une boucle. `monde.travail.branche.pas` est refait.
 */
export function brancheVive(monde, org, c) {
  const W = monde.travail.branche, { pas, vu, cellules } = W, { voisin, proprio } = monde, id = org.id, liste = org.liste;
  if (!(c >= 0 && c < monde.N) || proprio[c] !== id) { W.n = 0; return 0; }
  pasDuCoeur(monde, org); W.n = 0;
  for (let s = c; pas[s] > RAYON_COEUR;) {
    const p = pas[s], n = auDela(monde, org, W, s, p);
    if (n >= BRANCHE_MIN) {
      if ((s !== c && n > BOUT_MAX) || !unSeulEndroit(monde, org, W, s, p)) return 0;
      for (let a = 0; a < org.n; a++) { const i = liste[a]; if (vu[i] === 1) cellules[W.n++] = i; }
      return W.n;
    }
    let m = -1; for (let d = 0; d < 8; d++) { const j = s + voisin[d]; if (proprio[j] === id && pas[j] === p - 1 && ouvert(monde, id, s, d) && (m < 0 || j < m)) m = j; }
    s = m;
  }
  return 0;
}
