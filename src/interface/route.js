// PLASMODE v2 — l'aperçu d'une Route avant le clic (sprint S1, docs/v2/s1/SPEC.md § 2.8 ; décision 158 c du cahier du J3 : « le chemin
// entier montré avant le clic, et chaque jalon hors de portée dit en son lieu avec sa cause » ; tâche S1-2a1). Une fonction pure de la
// dernière trame (la vue du lecteur) et des jalons posés jusqu'ici : ni dessin, ni geste (tâche S1-2c), ni lecture du monde.
//
// Elle refait la règle de la logique (src/logique/route.js) sur ce que la trame porte, au bit près pour les refus et le chemin, un
// essai les compare sur 300 Routes (tests/route-s1.test.mjs) :
// - un pas coûte 5, une diagonale 7, un mur ferme ses coins ; les cellules des autres se traversent, comme dans l'attrait ;
// - le chemin d'une étape va de proche en proche vers la voisine d'indice le plus petit sur un plus court chemin ;
// - la portée : moins de 60 cellules de chemin, depuis le corps pour le premier jalon, depuis le jalon précédent pour les autres ;
// - le corps : les cellules du joueur reliées à l'un de ses cœurs (décision 155 f : un morceau délié ne compte pas).
// Deux différences avec la commande. Après un jalon refusé, l'aperçu juge les suivants depuis le dernier accepté, pour tout dire
// en une fois ; la commande s'arrête au premier refusé, `refus` ici. Et la logique met à jour les morceaux déliés une fois par
// seconde : dans la seconde qui suit une rupture, l'aperçu les voit avant elle.
import { JOUEUR, PROPRIO_MUR, RAISONS, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES } from './lecteur-trame.js';

/** Le nombre de jalons d'une Route, et la portée d'un Appel en cellules (parametres.js, porteeIntention). */
export const JALONS_MIN = 2, JALONS_MAX = 4, PORTEE_JALON = 60;
/** Les causes d'un jalon refusé : dans un mur, hors de la maille (ou pas une cellule), trop loin du précédent ; trop de jalons. */
export const CAUSES_JALON = Object.freeze({ mur: 'mur', maille: 'maille', portee: 'portee', nombre: 'nombre' });

const PAS = 5, DIAGONALE = 7, LOIN = 0x3fffffff;
// (l'ordre des huit pas ne compte pas : le choix d'une voisine se fait par son indice)
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];

/** La distance de chaque cellule à la cellule c, en cinquièmes de cellule, murs contournés ; LOIN sans chemin (Dial, huit seaux). */
function distancesA(vue, c) {
  const { W, H, N, proprio } = vue, dist = new Int32Array(N).fill(LOIN), seaux = [[], [], [], [], [], [], [], []];
  dist[c] = 0; seaux[0].push(c);
  for (let d = 0, attente = 1; attente > 0; d++) {
    const seau = seaux[d & 7]; seaux[d & 7] = []; attente -= seau.length;
    for (const i of seau) {
      if (dist[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      const x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const j = pasOuvert(proprio, W, H, x, y, v), nd = d + (v < 4 ? PAS : DIAGONALE);
        if (j < 0 || nd >= dist[j]) continue;
        dist[j] = nd; seaux[nd & 7].push(j); attente++;
      }
    }
  }
  return dist;
}
// la voisine de (x, y) par le pas v, ou −1 (hors de la maille, mur, coin fermé par un mur)
function pasOuvert(proprio, W, H, x, y, v) {
  const nx = x + VX[v], ny = y + VY[v];
  if (nx < 0 || ny < 0 || nx >= W || ny >= H || proprio[ny * W + nx] === PROPRIO_MUR) return -1;
  if (v >= 4 && (proprio[y * W + nx] === PROPRIO_MUR || proprio[ny * W + x] === PROPRIO_MUR)) return -1;
  return ny * W + nx;
}
/** Les cellules du plus court chemin de `a` à la cible du champ `dist`, les deux bouts compris. */
function cheminDe(vue, dist, a) {
  const { W, H, proprio } = vue, sortie = [a];
  for (let i = a; dist[i] > 0;) {
    const x = i % W, y = (i - x) / W;
    let suivant = -1;
    for (let v = 0; v < 8; v++) {
      const j = pasOuvert(proprio, W, H, x, y, v);
      if (j >= 0 && dist[j] + (v < 4 ? PAS : DIAGONALE) === dist[i] && (suivant < 0 || j < suivant)) suivant = j;
    }
    sortie.push(suivant); i = suivant;
  }
  return sortie;
}
/** Les cellules du joueur reliées à l'un de ses cœurs (coeur.js, composerCorps : un coin tenu par un autre ou un mur est fermé). */
export function corpsRelie(vue) {
  const { W, H, N, proprio, coeurs } = vue, vu = new Uint8Array(N), file = [];
  for (let r = 0; r < CO_LIGNES; r++) {
    const x = coeurs[r * CO_LARGEUR + CO_X], c = coeurs[r * CO_LARGEUR + CO_Y] * W + x;
    if (x >= 0 && proprio[c] === JOUEUR && vu[c] === 0) { vu[c] = 1; file.push(c); }
  }
  for (let q = 0; q < file.length; q++) {
    const i = file[q], x = i % W, y = (i - x) / W;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v], j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || vu[j] !== 0 || proprio[j] !== JOUEUR) continue;
      if (v >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)) continue;
      vu[j] = 1; file.push(j);
    }
  }
  return file;
}

/**
 * L'aperçu de la Route par `jalons` ([[x, y], …], dans l'ordre du tracé), sur la vue `vue` du lecteur de trame :
 * - `jalons` : pour chacun, `rang` (de 1), `x`, `y`, `refus` (0 accepté, ou le code de RAISONS : 33 hors de portée, 34) et `cause`
 *   (CAUSES_JALON, null s'il est accepté) ;
 * - `etapes` : une par jalon qui a un chemin, accepté ou trop loin : `rang` ; `depuis`, le rang du jalon d'où elle part (0 : le corps) ;
 *   `accepte` ; `longueur`, en cellules ; `cellules`, leurs indices, les deux bouts compris ;
 * - `chemin` : les cellules des étapes acceptées, bout à bout, chaque jalon une fois ;
 * - `refus` : le refus que la commande publierait, `{ rang, code, cause }` (rang 0 : trop de jalons), ou null ;
 * - `complete` : la Route peut partir (2 à 4 jalons, aucun refusé). Un seul jalon n'est pas un refus : la Route se trace encore.
 * Tout ce qui est rendu est neuf, la vue n'est pas touchée. Un calcul de distance sur la maille par jalon.
 */
export function apercuRoute(vue, jalons) {
  const { W, H, proprio } = vue, sortie = { refus: null, complete: false, jalons: [], etapes: [], chemin: [] };
  let depart = -1, depuis = 0;
  for (let k = 0; k < jalons.length && k < JALONS_MAX; k++) {
    const x = jalons[k][0], y = jalons[k][1], rang = k + 1;
    let cause = null;
    if (!(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < W && y < H)) cause = CAUSES_JALON.maille;
    else if (proprio[y * W + x] === PROPRIO_MUR) cause = CAUSES_JALON.mur;
    else {
      const c = y * W + x, dist = distancesA(vue, c);
      let a = depart;
      if (a < 0) for (const i of corpsRelie(vue)) if (a < 0 || dist[i] < dist[a] || (dist[i] === dist[a] && i < a)) a = i;
      if (a < 0 || !(dist[a] < PORTEE_JALON * PAS)) cause = CAUSES_JALON.portee;
      if (a >= 0 && dist[a] < LOIN) {
        const cellules = cheminDe(vue, dist, a);
        sortie.etapes.push({ rang, depuis, accepte: cause === null, longueur: dist[a] / PAS, cellules });
        if (cause === null) for (let q = depart < 0 ? 0 : 1; q < cellules.length; q++) sortie.chemin.push(cellules[q]);
      }
      if (cause === null) { depart = c; depuis = rang; }
    }
    const refus = cause === null ? 0 : cause === CAUSES_JALON.portee ? RAISONS.jalonHorsDePortee : RAISONS.ordreInvalide;
    sortie.jalons.push({ rang, x, y, refus, cause });
    if (cause !== null && sortie.refus === null) sortie.refus = { rang, code: refus, cause };
  }
  if (jalons.length > JALONS_MAX) sortie.refus = { rang: 0, code: RAISONS.ordreInvalide, cause: CAUSES_JALON.nombre };
  sortie.complete = sortie.refus === null && jalons.length >= JALONS_MIN;
  return sortie;
}
