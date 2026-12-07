// PLASMODE v2 — ce que l'écran calcule sur la trame (cahier du J1, § 2.2 et § 3.7) : la distance d'écran, le gisement ou
// la tache sous une cellule, l'état des jetons et le Lobe gras d'un cœur. Ces fonctions ne lisent que la vue du lecteur
// (lecteur-trame.js), jamais le monde. Elles n'allouent rien après leur premier appel sur une maille (tableaux de
// travail du module, refaits quand N change), sauf jetonsVus sans sortie, qui rend un objet neuf.
//
// Distance d'écran (§ 2.2) : chanfrein 5-7 sur les pas nominaux (5 droit, 7 en diagonale), la trame ne portant pas les
// facteurs de longueur ; les murs (255) et les cellules étrangères (2 à 4) bloquent, le sol libre et les cellules du
// joueur se traversent ; un pas en diagonale est fermé si une de ses deux cellules de coin bloque ; les sources sont les
// cellules vivantes du joueur. La distance est en cinquièmes de cellule (d/5 cellules), LOIN là où rien n'arrive. La
// maille n'a pas besoin d'un bord de murs.
import {
  VE_D, ARETE_DX, ARETE_DY, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON,
  TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_LARGEUR, EP_LIGNES, JE_LIBRES, JE_PREMIER, JE_FIN, JE_X, JE_Y, JE_TYPE, JE_LARGEUR,
  JE_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, VE_LARGEUR, JOUEUR, VIDE, OB_PROGRES, OB_CIBLE, rayonDe,
} from './lecteur-trame.js';

/** La distance d'une cellule que rien n'atteint (la même que LOIN de src/logique/distances.js). */
export const LOIN = 0x3fffffff;
/** La portée du Lobe gras, en cinquièmes : 15 (3 cellules). */
export const PORTEE_LOBE = 15;
/** Le nombre de cellules au plus d'un Lobe gras (les cellules à 15 au plus d'une cellule, par les pas 5 et 7). */
export const LOBE_MAX = 29;

const PAS = 5, DIAGONALE = 7;
// Les 8 pas : 0 E, 1 O, 2 S, 3 N (droits), puis 4 SE, 5 NO, 6 SO, 7 NE (diagonales), comme dans monde.js.
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
const COTE = 7, CENTRE = 24;   // fenêtre du Lobe : 7 × 7 cellules autour du cœur (un chemin de 15 au plus fait 3 pas)

// Tableaux de travail, refaits quand la maille change de taille.
let nTravail = -1, seaux = null, marques = null, file = null;
const tailles = new Int32Array(8), generation = new Int32Array(1);
const fenetre = new Int32Array(COTE * COTE), fenetreAvant = new Int32Array(COTE * COTE), exclue = new Uint8Array(COTE * COTE);

function preparer(N) {
  if (N === nTravail) return;
  seaux = [];
  for (let s = 0; s < 8; s++) seaux.push(new Int32Array(N));
  marques = new Int32Array(N); file = new Int32Array(N); generation[0] = 0; nTravail = N;
}

/**
 * La distance d'écran de chaque cellule aux cellules du joueur (voir l'en-tête), en cinquièmes, écrite dans `sortie`
 * (un Int32Array d'au moins N valeurs ; RangeError sinon), rendue. Algorithme de Dial : huit seaux tournants (les pas
 * coûtent moins de 8), comme dans distances.js.
 */
export function distancesCorps(vue, sortie) {
  const W = vue.W, H = vue.H, N = vue.N, proprio = vue.proprio;
  if (!(sortie instanceof Int32Array) || sortie.length < N) throw new RangeError(`distancesCorps : la sortie est un Int32Array d'au moins ${N} valeurs`);
  preparer(N);
  tailles.fill(0);
  let attente = 0;
  const premier = seaux[0];
  for (let i = 0; i < N; i++) {
    if (proprio[i] === JOUEUR) { sortie[i] = 0; premier[tailles[0]++] = i; attente++; } else sortie[i] = LOIN;
  }
  for (let d = 0; attente > 0; d++) {
    const s = d & 7, seau = seaux[s], n = tailles[s];
    tailles[s] = 0; attente -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a];
      if (sortie[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      const y = (i / W) | 0, x = i - y * W;
      for (let v = 0; v < 8; v++) {
        const nx = x + VX[v], ny = y + VY[v];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const j = ny * W + nx;
        if (proprio[j] > JOUEUR) continue;   // mur ou cellule étrangère
        if (v >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)) continue;   // coin bloquant
        const nd = d + (v < 4 ? PAS : DIAGONALE);
        if (nd >= sortie[j]) continue;
        sortie[j] = nd;
        const t = nd & 7;
        seaux[t][tailles[t]++] = j; attente++;
      }
    }
  }
  return sortie;
}

/**
 * Le gisement révélé sous la cellule i, par la règle du disque : (x − gx)² + (y − gy)² ≤ rayon². Rend le rang de sa
 * ligne dans le champ 7 (vue.gisements, de 0 à 31), ou -1 si la cellule n'est dans aucun disque (ou si i n'est pas une
 * cellule de la maille). Dans plusieurs disques : celui du plus petit numéro.
 */
export function gisementDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return -1;
  const g = vue.gisements, y = (i / vue.W) | 0, x = i - y * vue.W;
  let rang = -1, numero = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = g[b + GI_NUMERO];
    if (n < 0) continue;   // ligne vide
    const dx = x - g[b + GI_X], dy = y - g[b + GI_Y], rayon = rayonDe(g[b + GI_TENU_RAYON]);
    if (dx * dx + dy * dy <= rayon * rayon && (rang < 0 || n < numero)) { rang = r; numero = n; }
  }
  return rang;
}

/** La tache floue sous la cellule i (champ 8, disque de centre (cx, cy) et de rayon r + 6) : le rang de sa ligne, ou -1
 * (mêmes règles que gisementDe). */
export function tacheDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return -1;
  const t = vue.taches, y = (i / vue.W) | 0, x = i - y * vue.W;
  let rang = -1, numero = 0;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, n = t[b + TA_NUMERO];
    if (n < 0) continue;
    const dx = x - t[b + TA_CX], dy = y - t[b + TA_CY], rayon = t[b + TA_RAYON];
    if (dx * dx + dy * dy <= rayon * rayon && (rang < 0 || n < numero)) { rang = r; numero = n; }
  }
  return rang;
}

// Pour chaque objet de sortie de jetonsVus : 7 tableaux d'attentes (de 0 à 6 cibles) faits des mêmes 6 objets.
const RESERVES = new WeakMap();
function reserveDe(sortie) {
  let r = RESERVES.get(sortie);
  if (r === undefined) {
    const objets = [];
    for (let j = 0; j < JE_LIGNES; j++) objets.push({ x: 0, y: 0, type: 0 });
    r = [];
    for (let n = 0; n <= JE_LIGNES; n++) r.push(objets.slice(0, n));
    RESERVES.set(sortie, r);
  }
  return r;
}

/**
 * L'état des jetons (champs 9 et 10) : `{ libres, pris, verrouilles, prochainLibre, attentes }`. pris : les épingles
 * posées ; verrouilles : les jetons dont la fin du verrou est ≥ 0 ; prochainLibre : la plus proche de ces fins (un tic),
 * -1 sans verrou ; attentes : `[{ x, y, type }]`, les cibles en attente (x ≥ 0), type codé comme au champ 9
 * (TYPES_EPINGLE). Avec `sortie`, cet objet est rempli et rendu, et ses tableaux d'attentes sont réutilisés d'un appel à
 * l'autre (rien n'est alloué) ; sans, un objet neuf est rendu.
 */
export function jetonsVus(vue, sortie) {
  const J = vue.jetons, E = vue.epingles;
  let pris = 0, verrouilles = 0, prochain = -1, n = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE) pris++;
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR, fin = J[b + JE_FIN];
    if (fin >= 0) { verrouilles++; if (prochain < 0 || fin < prochain) prochain = fin; }
    if (J[b + JE_X] >= 0) n++;
  }
  const attentes = sortie === undefined ? [] : reserveDe(sortie)[n];
  for (let j = 0, a = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR;
    if (J[b + JE_X] < 0) continue;
    if (sortie === undefined) attentes.push({ x: J[b + JE_X], y: J[b + JE_Y], type: J[b + JE_TYPE] });
    else { const o = attentes[a]; o.x = J[b + JE_X]; o.y = J[b + JE_Y]; o.type = J[b + JE_TYPE]; }
    a++;
  }
  const s = sortie === undefined ? { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes } : sortie;
  s.libres = J[JE_LIBRES]; s.pris = pris; s.verrouilles = verrouilles; s.prochainLibre = prochain; s.attentes = attentes;
  return s;
}

// La cellule du cœur c (sa ligne au champ 11), si elle est une cellule du joueur de la maille ; -1 sinon (ligne vide :
// x = -1).
function celluleCoeur(vue, c) {
  const x = vue.coeurs[c * CO_LARGEUR + CO_X], y = vue.coeurs[c * CO_LARGEUR + CO_Y];
  if (!((x | 0) === x && (y | 0) === y && x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return -1;
  const i = y * vue.W + x;
  return vue.proprio[i] === JOUEUR ? i : -1;
}

// Marque le corps de la cellule h : sa composante connexe par les arêtes du champ 5 (D > 0) entre cellules du joueur.
// Rend la marque posée (marques[i] === elle : i est du corps).
function marquerCorps(vue, h) {
  if (generation[0] >= 0x3fffffff) { marques.fill(0); generation[0] = 0; }
  const g = ++generation[0], W = vue.W, H = vue.H, P = vue.proprio, V = vue.veines;
  marques[h] = g; file[0] = h;
  for (let debut = 0, fin = 1; debut < fin;) {
    const i = file[debut++], y = (i / W) | 0, x = i - y * W;
    for (let k = 0; k < 4; k++) {
      // l'arête « avant » k de i, puis celle de la voisine d'en face qui arrive sur i
      let nx = x + ARETE_DX[k], ny = y + ARETE_DY[k];
      if (nx >= 0 && nx < W && ny < H && V[i * VE_LARGEUR + VE_D + k] > 0) {
        const j = ny * W + nx;
        if (P[j] === JOUEUR && marques[j] !== g) { marques[j] = g; file[fin++] = j; }
      }
      nx = x - ARETE_DX[k]; ny = y - ARETE_DY[k];
      if (nx >= 0 && nx < W && ny >= 0) {
        const j = ny * W + nx;
        if (V[j * VE_LARGEUR + VE_D + k] > 0 && P[j] === JOUEUR && marques[j] !== g) { marques[j] = g; file[fin++] = j; }
      }
    }
  }
  return g;
}

// Les distances au plus PORTEE_LOBE depuis la cellule h, sur la fenêtre 7 × 7 centrée sur h (F[(dy + 3)·7 + dx + 3],
// LOIN au-delà ou hors de la maille) : pas nominaux, murs et cellules étrangères bloquants, règle du coin. Relaxation
// jusqu'à ce que rien ne change (trois tours au plus suffisent : un chemin de 15 fait au plus 3 pas).
function distancesLocales(vue, h, F) {
  const W = vue.W, H = vue.H, P = vue.proprio, hy = (h / W) | 0, hx = h - hy * W;
  F.fill(LOIN); F[CENTRE] = 0;
  for (let change = 1; change !== 0;) {
    change = 0;
    for (let k = 0; k < COTE * COTE; k++) {
      const d = F[k];
      if (d > PORTEE_LOBE - PAS) continue;
      const ly = ((k / COTE) | 0) - 3, lx = k - (ly + 3) * COTE - 3, x = hx + lx, y = hy + ly;
      for (let v = 0; v < 8; v++) {
        const mx = lx + VX[v], my = ly + VY[v], nx = x + VX[v], ny = y + VY[v];
        if (mx < -3 || mx > 3 || my < -3 || my > 3 || nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        if (P[ny * W + nx] > JOUEUR) continue;
        if (v >= 4 && (P[y * W + nx] > JOUEUR || P[ny * W + x] > JOUEUR)) continue;
        const nd = d + (v < 4 ? PAS : DIAGONALE), m = (my + 3) * COTE + mx + 3;
        if (nd <= PORTEE_LOBE && nd < F[m]) { F[m] = nd; change = 1; }
      }
    }
  }
}

/**
 * Le Lobe gras du cœur c (son rang dans coeurs[], de 0 à 3 ; RangeError sinon), calculé sur la trame (§ 3.7, définition
 * de la tâche 1 du § 7.3) : les cellules du joueur du même corps que le cœur (composante connexe des arêtes D > 0 du
 * champ 5) à distance ≤ 15 de sa cellule sur les pas nominaux (murs et cellules étrangères bloquants, règle du coin, sol
 * libre traversable), hors celles qui sont aussi à cette portée d'un cœur placé avant lui dans coeurs[] et du même corps
 * (une cellule à portée de deux cœurs va au premier). Écrit les indices de ses cellules, croissants, dans `sortie` (un
 * Int32Array d'au moins LOBE_MAX valeurs ; RangeError sinon) et rend leur nombre (0 pour une ligne de cœur vide ou un
 * cœur hors des cellules du joueur).
 */
export function lobeDe(vue, c, sortie) {
  if (!((c | 0) === c && c >= 0 && c < CO_LIGNES)) throw new RangeError(`lobeDe : cœur ${c} (son rang dans coeurs[], de 0 à ${CO_LIGNES - 1})`);
  if (!(sortie instanceof Int32Array) || sortie.length < LOBE_MAX) throw new RangeError(`lobeDe : la sortie est un Int32Array d'au moins ${LOBE_MAX} valeurs`);
  const h = celluleCoeur(vue, c);
  if (h < 0) return 0;
  preparer(vue.N);
  const g = marquerCorps(vue, h), W = vue.W, hy = (h / W) | 0, hx = h - hy * W;
  distancesLocales(vue, h, fenetre);
  exclue.fill(0);
  for (let c2 = 0; c2 < c; c2++) {
    const h2 = celluleCoeur(vue, c2);
    if (h2 < 0 || marques[h2] !== g) continue;   // pas de cœur, ou un autre corps : rien en commun
    const y2 = (h2 / W) | 0, x2 = h2 - y2 * W;
    if (x2 - hx > 6 || hx - x2 > 6 || y2 - hy > 6 || hy - y2 > 6) continue;
    distancesLocales(vue, h2, fenetreAvant);
    for (let k = 0; k < COTE * COTE; k++) {
      if (fenetre[k] > PORTEE_LOBE) continue;
      const ly = ((k / COTE) | 0) - 3, ox = hx + k - (ly + 3) * COTE - 3 - x2, oy = hy + ly - y2;
      if (ox >= -3 && ox <= 3 && oy >= -3 && oy <= 3 && fenetreAvant[(oy + 3) * COTE + ox + 3] <= PORTEE_LOBE) exclue[k] = 1;
    }
  }
  let n = 0;
  for (let k = 0; k < COTE * COTE; k++) {   // ligne après ligne : les indices sortent croissants
    if (fenetre[k] > PORTEE_LOBE || exclue[k] !== 0) continue;
    const ly = ((k / COTE) | 0) - 3, i = (hy + ly) * W + hx + k - (ly + 3) * COTE - 3;
    if (vue.proprio[i] === JOUEUR && marques[i] === g) sortie[n++] = i;
  }
  return n;
}

/**
 * Les flocons tenus de la carte de fin : `{ tenus, cible }`, le progrès et la cible de l'objectif (champ 14). Le progrès
 * est compté par la règle du lieu hors des flocons exclus (F0 à Éveil) ; les gisements tenus du champ 7, eux, comptent F0
 * et donnaient « 4 flocons tenus » pour un objectif de 3 (contrôle final du lot C).
 */
export function floconsFin(vue) {
  return { tenus: vue.objectif[OB_PROGRES], cible: vue.objectif[OB_CIBLE] };
}
