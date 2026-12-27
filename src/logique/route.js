// PLASMODE v2 — la Route (sprint S1, docs/v2/s1/SPEC.md § 2.8 ; décision 158 c du cahier du J3 ; lot S1-2, tâche S1-2a1) : un
// Appel à 2 à 4 jalons, donnés d'un geste. Une épingle de type 4 (intention.js, TYPE_ROUTE), { n, x, y, type, t0, jalon, jalons } :
// (x, y) est son jalon courant, `jalon` le rang de celui-ci (1 à nb), `jalons` la liste à plat [x0, y0, x1, y1, …, xnb, ynb], où
// (x0, y0) est l'origine, la cellule du corps la plus proche du premier jalon à la pose.
//
// Ce module dit la géométrie, sans rien changer à l'état :
// - le chemin d'une étape, d'un jalon au suivant : le plus court en pas nominaux (chanfrein 5-7, murs contournés ; à chaque pas, la
//   voisine d'indice le plus petit parmi celles qui sont sur un plus court chemin). Sans le bruit de longueur de la maille : c'est
//   ainsi le chemin même que l'écran montre avant le clic (src/interface/route.js), qui ne lit que la trame ;
// - la portée d'un jalon : moins de `porteeIntention` cellules de ce chemin (la borne d'un Appel : attrait > 0), depuis le corps pour
//   le premier, depuis le jalon précédent pour les autres ;
// - le couloir du jalon courant : les cellules à RAYON_ROUTE au plus du chemin de l'origine jusqu'à lui. Le champ de distance du
//   jalon se mesure dans ce couloir : hors de lui, la Route n'attire rien. C'est la règle de la décision 158 (c), « le bras suit
//   la Route par le jalon courant seul, sans qu'aucun autre bord ne parte » : sans le couloir, un jalon atteint ferait partir le
//   bord du corps le plus proche du suivant, qui peut être un autre bras. Il garde les étapes passées : un bras qui a reculé
//   repousse le long de la Route.
import { PAS, DIAGONALE, LOIN } from './distances.js';

/** Le nombre de jalons d'une Route. */
export const JALONS_MIN = 2, JALONS_MAX = 4;
/** La demi-largeur du couloir d'une Route, en cellules de part et d'autre de son chemin (Choix, mesuré : docs/v2/s1/lot-s1-2a1.md). */
export const RAYON_ROUTE = 6;

/** Les tableaux de travail (jamais l'état) : les cellules du chemin et la carte de ce qui est hors du couloir. */
export function installerRoute(monde) {
  const T = monde.travail;
  T.cheminRoute = new Int32Array(monde.N); T.horsRoute = new Uint8Array(monde.N);
  // (les facteurs de longueur, ou null : bruitLongueur, un nombre à virgule, lu ici une fois ; le lire à chaque passage d'un jalon, dans
  // une fonction encore interprétée, le mettrait en boîte)
  T.facteurRoute = monde.bruitLongueur > 0 ? monde.facteurLongueur : null;
  T.rayonRoute = RAYON_ROUTE;   // (le jeu n'en change jamais ; tools/sondes/route-s1.mjs --couloir y mesure d'autres valeurs)
}

/** Le nombre de jalons de l'épingle Route t. */
export function nbJalons(t) { return t.jalons.length / 2 - 1; }

/** La distance du calcul en cours (entière, pas nominaux) à la cellule i laisse-t-elle un attrait ? (la borne d'un Appel) */
function sousPortee(d, portee) { return d < LOIN && portee - d / PAS > 0; }

/**
 * Ajoute à `chemin` (à partir du rang n) les cellules du plus court chemin de la cellule `a` à la cellule `b`, en marquant chacune
 * à 0 dans `marque` ; une cellule déjà marquée n'est pas reprise. @returns le nombre de cellules de `chemin`.
 */
function ajouterEtape(monde, a, b, max, chemin, marque, n) {
  const calc = monde.travail.distances, cible = monde.travail.cibles, { mur, voisin, L } = monde;
  cible[0] = b;
  calc.calculer(mur, cible, 1, max);
  const de = calc.de;
  let i = a;
  if (de[i] >= LOIN) return n;
  if (marque[i] !== 0) { marque[i] = 0; chemin[n++] = i; }
  while (de[i] > 0) {
    let suivant = -1;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d], w = d < 4 ? PAS : DIAGONALE;
      if (mur[j] !== 0 || de[j] + w !== de[i]) continue;
      // (un pas en diagonale est fermé si l'une de ses deux cellules de coin est un mur, comme dans distances.js)
      if (d >= 4 && (mur[i - (i % L) + (j % L)] !== 0 || mur[j - (j % L) + (i % L)] !== 0)) continue;
      if (suivant < 0 || j < suivant) suivant = j;
    }
    if (suivant < 0) break;
    i = suivant;
    if (marque[i] !== 0) { marque[i] = 0; chemin[n++] = i; }
  }
  return n;
}

/**
 * Le champ de distance du jalon courant de la Route `t`, dans son couloir : dans `monde.travail.distances.dist` (LOIN hors du
 * couloir et au-delà de 2 × portée). `bornes` : la portée et son double, en unités de chanfrein (intention.js, noterBornes). N'alloue
 * rien une fois compilé ; ne change que les tableaux de travail. `droit` (décision 199 b ; passage.js, facteursHorsPassage), là où un ordre va droit : dans le
 * couloir, une case hors du chemin montré coûte plus.
 */
export function champDeRoute(monde, t, bornes, droit = null) {
  const T = monde.travail, calc = T.distances, hors = T.horsRoute, chemin = T.cheminRoute, c = T.cibles, J = t.jalons, L = monde.L, N = monde.N;
  hors.fill(1);
  let n = 0;
  for (let k = 1; k <= t.jalon; k++) n = ajouterEtape(monde, J[2 * k - 1] * L + J[2 * k - 2], J[2 * k + 1] * L + J[2 * k], bornes[0], chemin, hors, n);
  calc.calculer(monde.mur, chemin, n, T.rayonRoute * PAS);
  const de = calc.de;
  for (let i = 0; i < N; i++) hors[i] = de[i] < LOIN ? 0 : 1;
  c[0] = t.y * L + t.x;
  calc.calculer(hors, c, 1, bornes[1], droit !== null ? droit(monde, chemin, 0, n) : T.facteurRoute);
}

/** La liste `v` d'une commande a-t-elle la forme d'une Route : 2 à 4 points [x, y] ? (monde.js, pointsSimples, l'a déjà rendue simple) */
export function formeDeRoute(v) {
  return Array.isArray(v) && v.length >= JALONS_MIN && v.length <= JALONS_MAX && v.every(p => Array.isArray(p) && p.length === 2);
}

/**
 * Juge les jalons d'une Route de `org` ([[x, y], …], de la forme de formeDeRoute), dans leur ordre ; `relie` (1 : toutes ses
 * cellules comptent ; 0 : celles qui sont reliées à un cœur seulement, décision 155 f du J3). Rend { rang, raison, jalons } : le
 * premier jalon refusé et sa raison (« ordre invalide » hors de la maille ou dans un mur, « jalon hors de portée » sinon), ou rang
 * 0, raison null et la liste à plat, l'origine en tête.
 */
export function jugerRoute(monde, org, points, relie) {
  const { L, H, mur, tDelie } = monde, calc = monde.travail.distances, c = monde.travail.cibles, portee = org.P.porteeIntention, jalons = [-1, -1];
  for (let k = 0; k < points.length; k++) {
    const x = points[k][0], y = points[k][1], refus = raison => ({ rang: k + 1, raison, jalons: null });
    if (!(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < L && y < H) || mur[y * L + x] !== 0) return refus('ordre invalide');
    c[0] = y * L + x;
    calc.calculer(mur, c, 1, Math.ceil(portee * PAS));
    const de = calc.de;
    let o = -1;
    if (k > 0) o = jalons[2 * k + 1] * L + jalons[2 * k];
    else for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if ((relie !== 0 || tDelie[i] < 0) && (o < 0 || de[i] < de[o] || (de[i] === de[o] && i < o))) o = i; }
    if (o < 0 || !sousPortee(de[o], portee)) return refus('jalon hors de portée');
    if (k === 0) { jalons[0] = o % L; jalons[1] = (o - (o % L)) / L; }
    jalons.push(x | 0, y | 0);
  }
  return { rang: 0, raison: null, jalons };
}
