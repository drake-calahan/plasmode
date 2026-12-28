// PLASMODE v2 — la sélection (cahier du J1, § 6.3) : ce qu'un toucher désigne, sur la trame seule.
// Toutes les positions sont en cellules du monde (flottants : la cellule (x, y) occupe [x, x + 1[ × [y, y + 1[, son centre
// est en (x + 0,5, y + 0,5)) ; `echelle` est la taille d'une cellule à l'écran en pixels, `aimant` le rayon de l'aimant
// du pointeur en pixels (14 au doigt, 3 à la souris, § 6.1).
//
// La priorité dans l'aimant : épingle > cœur > structure dont l'empreinte (champ 4) ou la cellule de la puce (champ 15) est
// à 1,5 cellule au plus du toucher (le champ 4 ne porte qu'un rang par cellule : une structure couverte par une autre n'y
// garde parfois aucune cellule, mais sa puce est dessinée) ; entre épingles, la plus proche ; entre structures, l'ordre de la Sélection, celui du champ 15. Une épingle est
// dans l'aimant quand le toucher est à aimant + RAYON_EPINGLE px au plus de son centre (le glyphe que dessine la lentille) ;
// un cœur, à aimant px au plus de son disque (0,6 cellule, 1 cellule gonflé : trésor S au plafond S, § 7.6 B3). La
// distance d'un toucher à une cellule est celle qui le sépare du carré de la cellule.
//
// (Décision 157 a) La peau courbe l'affichage (camera.js, `ondes`) : ce qui est dessiné autour d'un point (épingle, cœur, cercle
// d'un flocon, épingle d'une rivale, colonie, site) se mesure à l'écran, du doigt au point où il est dessiné ; ce qui couvre des
// cellules (le corps, une rivale, une empreinte) reste dans la maille, que la peau courbe avec elles. `vise`, le dernier
// paramètre, est le point de camera.js (pointVise) ; sans lui, ou sans ondes, les deux mesures sont la même. Forme d'avant :
// tout dans la maille ; à la souris, un clic au centre de la tête d'une épingle la ratait une fois sur quatre.
import {
  JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR, VIDE, EP_NUMERO, EP_X, EP_Y, EP_TYPE, TYPES_EPINGLE, OR_JALON, OR_NB_JALONS, OR_X1, OR_LARGEUR, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_TRESOR, CO_PLAFOND, CO_LARGEUR, CO_LIGNES,
  ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe, tenuDe, RE_CRAN, RE_LARGEUR,
} from './lecteur-trame.js';
import { gisementDe, tacheDe, epinglesRivales, placeEpingleRivale, structuresAutres, siteDe, corpsTient, bordARecoudre, seTranche } from './vue-ecran.js';
import { SG_LIGNES, ETATS_SITE } from './lecteur-trame.js';
import { rangEcart } from './ecarts.js';

/** Le rayon du glyphe d'une épingle, en pixels : l'aimant s'y ajoute. */
export const RAYON_EPINGLE = 8;
/** (Décision 154 d) L'épingle dessinée : une goutte, sa pointe sur la cible ; TETE_EPINGLE px au-dessus, le centre de sa tête, de
 * RAYON_TETE px ; SOMMET_EPINGLE, son sommet. Un toucher sur la tête la choisit aussi, après celles dont la cible est sous le doigt. */
export const TETE_EPINGLE = 13, RAYON_TETE = 7, SOMMET_EPINGLE = TETE_EPINGLE + RAYON_TETE;
/** (S1-2c1) Le jalon d'une Route : la même goutte, plus grande, à l'échelle de l'écran, car son rang s'y lit en 14 px : le centre de sa tête
 * TETE_JALON px au-dessus de sa cellule, son rayon, son sommet. */
export const TETE_JALON = 21, RAYON_JALON = 11, SOMMET_JALON = TETE_JALON + RAYON_JALON;
/**
 * (S1-2c1, décision 157 a) Les gouttes que la toile dessine pour l'épingle du rang r, écrites dans `t` ({ n, route, xy }, tetesNeuves) : la
 * sienne ; pour une Route (champ 50), celle de chaque jalon qui reste, le courant d'abord. `xy` : leurs cellules, deux par deux.
 */
export function tetesDe(vue, r, t) {
  const b = r * EP_LARGEUR, q = r * OR_LARGEUR, E = vue.epingles, O = vue.ordres;
  t.n = 1; t.route = false; t.xy[0] = E[b + EP_X]; t.xy[1] = E[b + EP_Y];
  if (E[b + EP_TYPE] !== TYPES_EPINGLE.route || O === undefined || !(O[q + OR_NB_JALONS] > 0)) return t;
  t.route = true; t.n = 0;
  for (let k = Math.max(1, O[q + OR_JALON]); k <= O[q + OR_NB_JALONS]; k++) { t.xy[2 * t.n] = O[q + OR_X1 + 2 * k - 2]; t.xy[2 * t.n + 1] = O[q + OR_X1 + 2 * k - 1]; t.n++; }
  return t;
}
export const tetesNeuves = () => ({ n: 0, route: false, xy: new Int32Array(8) });
/** Le rayon du disque du cœur, en cellules, et celui du cœur gonflé. */
export const RAYON_COEUR = 0.6, RAYON_COEUR_GONFLE = 1;
/** Une structure est candidate quand une cellule de son empreinte, ou celle de sa puce, est à 1,5 cellule au plus du toucher. */
export const PORTEE_STRUCTURE = 1.5;
/** (T3-6, décision 265 d) Le doigt est sur le disque d'une colonie, à cette marge près (px). */
export const MARGE_COLONIE = 4;
/** (Lot I3) Le rayon du glyphe d'un site ou d'un organe, en cellules, autour du centre de sa place (champ 41) : l'aimant s'y
 * ajoute, comme au disque d'un gisement à colonie. */
export const RAYON_SITE = 1;
/** La loupe de sélection s'ouvre sur deux candidats au moins quand une cellule fait moins de 8 px. */
export const ECHELLE_LOUPE = 8;
/** La rangée de puces nomme 4 candidats au plus. */
export const PUCES = 4;
/**
 * Les types de structures qu'Éveil met en scène (cahier du J1, § 1.5 et § 5.7) : Tronc (et Artère, sa classe), Delta (et
 * Éventail), Fragment, Avancée, Étoile — rangs 0, 1, 6, 7 et 9 dans TYPES. Les autres détecteurs tournent et la trame les
 * porte, mais l'écran ne les montre pas : ni contour, ni puce, ni feuille, ni candidat.
 */
export const STRUCTURES_EN_SCENE = Object.freeze([0, 1, 6, 7, 9]);
/**
 * (J2, J2-58) Les types que l'écran du J2 nomme par une puce : ceux d'Éveil, plus Boucle (et Anneau), Pont, Charnière,
 * Fourche et Isthme (rangs 2, 3, 4, 8 et 11). La Veine en déclin (rang 12) n'a pas de puce. (Décision 190 h) L'Empreinte (rang 10)
 * n'en a plus : aucune feuille ne dit ce qu'elle est, et le joueur neuf qui touchait sa puce a vu s'ouvrir celle du Tronc.
 */
export const STRUCTURES_PUCE_J2 = Object.freeze([...STRUCTURES_EN_SCENE, 2, 3, 4, 8, 11]);
/** Le type codé (champ 15 : t + 16·c) est-il mis en scène ? */
export const enScene = type => STRUCTURES_EN_SCENE.includes(type & 15);
/**
 * La ligne du champ 15 d'une structure mise en scène : son identité est le couple (t, numéro), car la logique numérote les
 * structures par type (le Tronc 1 et le Pont 1 sont deux structures). Sans t, la première ligne mise en scène de ce
 * numéro. −1 si elle n'est pas dans la trame.
 */
export function ligneStructure(vue, numero, t) {
  const S = vue.structures;
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR;
    if (S[b + ST_NUMERO] === VIDE || S[b + ST_NUMERO] !== numero || !enScene(S[b + ST_TYPE])) continue;
    if (t === undefined || t === null || (S[b + ST_TYPE] & 15) === t) return r;
  }
  return -1;
}

const fini = Number.isFinite;
// la distance du point (x, y) au carré de la cellule (i, j)
function distanceCellule(x, y, i, j) {
  const dx = x < i ? i - x : x > i + 1 ? x - i - 1 : 0, dy = y < j ? j - y : y > j + 1 ? y - j - 1 : 0;
  return Math.sqrt(dx * dx + dy * dy);
}
// (157 a) l'écart du doigt au point (px, py) du monde là où il est dessiné, en cellules : écrit dans ECART (x, y), sa longueur rendue
const ECART = new Float64Array(2), TETES = tetesNeuves();
function ecartDessin(x, y, px, py, vise) {
  if (vise !== null && vise.versAffiche !== null) { const q = vise.versAffiche(px, py); ECART[0] = vise.ax - q[0]; ECART[1] = vise.ay - q[1]; }
  else { ECART[0] = x - px; ECART[1] = y - py; }
  return Math.hypot(ECART[0], ECART[1]);
}
// (260 a, 4) le même, à la goutte de la cellule (x, y) : le cœur d'Azur l'a peut-être écartée (ecarter-gouttes.js), et le doigt la trouve là où elle est dessinée
function ecartGoutte(x, y, px, py, vise) {
  ecartDessin(x, y, px + 0.5, py + 0.5, vise); const k = vise === null ? -1 : rangEcart(vise.ecarts, px, py);
  if (k >= 0) { ECART[0] -= vise.ecarts.dx[k] / vise.echelle; ECART[1] -= vise.ecarts.dy[k] / vise.echelle; }
  return Math.hypot(ECART[0], ECART[1]);
}
/** (S1-2c1) Le point `vise` (pointVise) est-il sur la goutte que la toile dessine pour un Appel à la cellule (x, y), à `echelle` px par cellule ?
 * (T2b-1b) `jalon` : celle d'un jalon, plus grande, à l'échelle de l'écran. */
export function surGoutte(vise, x, y, echelle, jalon = false) {
  ecartGoutte(vise.x, vise.y, x, y, vise);
  const e = jalon && vise.ecran > 0 ? vise.ecran : 1;
  return Math.hypot(ECART[0] * echelle, ECART[1] * echelle + (jalon ? TETE_JALON * e : TETE_EPINGLE)) <= (jalon ? RAYON_JALON * e : RAYON_TETE);
}
/** (T2b-11) La distance du doigt `vise` à la goutte d'une épingle que la trame ne montre pas encore, à la cellule (x, y), en px ; Infinity si le doigt ne l'a pas : les mêmes places que pour
 * une épingle posée (choisir, plus bas), sa pointe à l'aimant `aimant` près, ou sa tête. */
export function presDeGoutte(vise, x, y, echelle, aimant, jalon = false) {
  const d = ecartGoutte(vise.x, vise.y, x, y, vise) * echelle;
  return surGoutte(vise, x, y, echelle, jalon) ? 0 : d <= aimant + RAYON_EPINGLE ? d : Infinity;
}
const celluleSous = (vue, x, y) => (fini(x) && fini(y) && x >= 0 && y >= 0 && x < vue.W && y < vue.H) ? Math.floor(y) * vue.W + Math.floor(x) : -1;

/** Le rayon du cœur de rang `rang` dans coeurs[] (champ 11), en cellules : 0,6, 1 gonflé, 0 pour une ligne vide. */
export function rayonCoeur(vue, rang) {
  const b = rang * CO_LARGEUR, C = vue.coeurs;
  if (!(rang >= 0 && rang < CO_LIGNES) || C[b + CO_X] < 0) return 0;
  return C[b + CO_PLAFOND] > 0 && C[b + CO_TRESOR] >= C[b + CO_PLAFOND] ? RAYON_COEUR_GONFLE : RAYON_COEUR;
}

/**
 * Ce que désigne un toucher au point (x, y) du monde : `{ candidats, cellule, proprio, gisement, tache }`.
 * - candidats : dans l'ordre de la priorité, `{ genre: 'epingle', rang, numero, x, y, distance }` (distance au centre, en
 *   px), `{ genre: 'coeur', rang, x, y, distance }` (rang dans coeurs[]), `{ genre: 'structure', rang, numero, type, x, y,
 *   distance, puce }` (rang au champ 15, x et y de la puce, distance à l'empreinte ou à la cellule de la puce, en cellules ; `puce`, du doigt à la cellule de la puce seule, en px) ;
 * - `portee` (J2 seulement) : la portée des structures en cellules, PORTEE_STRUCTURE par défaut ;
 * - `vise` (décision 157 a) : le point de pointVise ; une épingle porte `bord`, la distance du doigt à sa goutte dessinée, en px
 *   (0 dedans), et `tete`, celle du doigt à sa tête seule ; dans la loupe, qui grossit l'image, la tête est à l'échelle de la loupe ;
 * - cellule : l'indice de la cellule sous le toucher (−1 hors de la maille), proprio son propriétaire (−1 hors de la
 *   maille), gisement et tache les rangs des lignes des champs 7 et 8 qui la couvrent (−1 sinon).
 */
export function selectionner(vue, x, y, echelle, aimant, portee = PORTEE_STRUCTURE, vise = null) {
  const candidats = [], cellule = celluleSous(vue, x, y);
  const resultat = { candidats, cellule, proprio: cellule < 0 ? -1 : vue.proprio[cellule], gisement: gisementDe(vue, cellule), tache: tacheDe(vue, cellule) };
  if (!fini(x) || !fini(y) || !(echelle > 0)) return resultat;
  const a = fini(aimant) && aimant > 0 ? aimant : 0;
  // les épingles, la plus proche d'abord
  const epingles = [], grossi = vise !== null && vise.echelle > 0 ? echelle / vise.echelle : 1, jalon = vise !== null && vise.ecran > 0 ? vise.ecran : 1;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, numero = vue.epingles[b + EP_NUMERO];
    if (numero === VIDE) continue;
    const ex = vue.epingles[b + EP_X], ey = vue.epingles[b + EP_Y], d = ecartGoutte(x, y, ex, ey, vise) * echelle;
    // (S1-2c1) la tête la plus proche : celle de l'épingle, ou d'un jalon de sa Route (à l'échelle de l'écran, comme trace-ordres.js)
    const T = tetesDe(vue, r, TETES), haut = T.route ? TETE_JALON * jalon : TETE_EPINGLE, rayon = T.route ? RAYON_JALON * jalon : RAYON_TETE;
    let tete = Infinity;
    for (let k = 0; k < T.n; k++) {
      ecartGoutte(x, y, T.xy[2 * k], T.xy[2 * k + 1], vise);
      tete = Math.min(tete, Math.max(0, Math.hypot(ECART[0] * echelle, ECART[1] * echelle + haut * grossi) - rayon * grossi));
    }
    if (d <= a + RAYON_EPINGLE || tete === 0) epingles.push({ genre: 'epingle', rang: r, numero, x: ex, y: ey, distance: d, tete, bord: Math.min(tete, Math.max(0, d - RAYON_EPINGLE)) });
  }
  epingles.sort((p, q) => p.distance - q.distance || p.numero - q.numero);
  candidats.push(...epingles);
  // les cœurs, le plus proche d'abord
  const coeurs = [];
  for (let r = 0; r < CO_LIGNES; r++) {
    const rayon = rayonCoeur(vue, r);
    if (rayon === 0) continue;
    const cx = vue.coeurs[r * CO_LARGEUR + CO_X], cy = vue.coeurs[r * CO_LARGEUR + CO_Y], d = ecartDessin(x, y, cx + 0.5, cy + 0.5, vise) * echelle;
    if (d <= a + rayon * echelle) coeurs.push({ genre: 'coeur', rang: r, x: cx, y: cy, distance: d });
  }
  coeurs.sort((p, q) => p.distance - q.distance || p.rang - q.rang);
  candidats.push(...coeurs);
  // les structures dont une cellule de l'empreinte (champ 4) est à portée, dans l'ordre du champ 15
  const P = fini(portee) && portee > 0 ? portee : PORTEE_STRUCTURE, distances = new Float64Array(ST_LIGNES).fill(Infinity);
  const i0 = Math.max(0, Math.floor(x - P) - 1), i1 = Math.min(vue.W - 1, Math.floor(x + P) + 1);
  const j0 = Math.max(0, Math.floor(y - P) - 1), j1 = Math.min(vue.H - 1, Math.floor(y + P) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const rang = vue.structure[j * vue.W + i];
    if (rang === 0) continue;
    const d = distanceCellule(x, y, i, j);
    if (d <= P && d < distances[rang - 1]) distances[rang - 1] = d;
  }
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR, numero = vue.structures[b + ST_NUMERO], type = vue.structures[b + ST_TYPE];
    if (numero === VIDE || !enScene(type)) continue;
    // la cellule de la puce compte avec l'empreinte : une structure dont toutes les cellules sont données à une autre au
    // champ 4 (qui ne porte qu'un rang par cellule) n'y a plus rien, mais sa puce est dessinée et se touche
    const dp = distanceCellule(x, y, vue.structures[b + ST_X], vue.structures[b + ST_Y]);
    if (dp <= P && dp < distances[r]) distances[r] = dp;
    if (distances[r] === Infinity) continue;
    candidats.push({ genre: 'structure', rang: r, numero, t: type & 15, type, x: vue.structures[b + ST_X], y: vue.structures[b + ST_Y], distance: distances[r], puce: dp * echelle });
  }
  return resultat;
}

// ---------------------------------------------------------------- (J2, cahier du jalon 2, § 6.1) les cibles neuves

const intentions = { n: 0, lignes: [] }, autres = { n: 0, lignes: [] }, ligneSite = {}, placeRivale = new Float64Array(2);
/**
 * La sélection du J2 : celle du J1 (selectionner), dont la priorité dans l'aimant s'étend aux cibles neuves, dans cet
 * ordre : épingle (la tienne, puis celle d'une rivale, champ 24) > cœur > structure (la tienne, dans l'ordre de la
 * Sélection, puis celle d'une autre souche, champ 32, par sa puce) > cellule d'une rivale (la plus proche du doigt, à
 * `aimant` px au plus de son carré). La portée des structures est de 1,5 cellule, ou de `aimant` px quand c'est plus (en
 * portrait au palier × 1, 1,5 cellule ne fait que 5,5 px : Divergence au rapport du lot I). Candidats neufs : `{ genre: 'epingleRivale', rang, org, x,
 * y, distance }` (rang au champ 24, distance au centre en px), `{ genre: 'structureAutre', rang, org, numero, t, x, y, nx,
 * ny, distance }` (x, y la puce, (nx, ny) la normale unitaire au squelette, distance en cellules), `{ genre: 'rivale', org,
 * x, y, distance }` (la cellule, distance en cellules). La Branche (§ 6.1) n'est pas une cible de l'acte I (Divergence
 * au rapport du lot I). (Lot I4c, 141 c) `echelleCarte` : l'échelle de la carte (celle de la caméra ; dans la loupe,
 * `echelle` est grossie, la carte non), qui place l'épingle avec proposition hors de sa case (placeEpingleRivale).
 */
export function selectionnerJ2(vue, x, y, echelle, aimant, echelleCarte = echelle, vise = null) {
  const a = fini(aimant) && aimant > 0 ? aimant : 0, portee = echelle > 0 ? Math.max(PORTEE_STRUCTURE, a / echelle) : PORTEE_STRUCTURE;
  const resultat = selectionner(vue, x, y, echelle, aimant, portee, vise);
  if (!fini(x) || !fini(y) || !(echelle > 0)) return resultat;
  const C = resultat.candidats;
  // les épingles des rivales, après les tiennes
  epinglesRivales(vue, intentions);
  const rivales = [];
  for (let r = 0; r < intentions.n; r++) {
    // (lot I4c, 141 c) là où l'écran la dessine : l'épingle avec proposition hors de la case de contact
    const l = intentions.lignes[r], q = placeEpingleRivale(vue, l, echelleCarte, placeRivale), d = ecartDessin(x, y, q[0], q[1], vise) * echelle;
    if (d <= a + RAYON_EPINGLE) { const c = { genre: 'epingleRivale', rang: r, org: l.org, x: l.x, y: l.y, distance: d }; if (seTranche(l.genre, l.cible)) Object.defineProperty(c, 'parer', { value: true }); rivales.push(c); }
  }
  rivales.sort((p, q) => p.distance - q.distance || p.rang - q.rang);
  let k = 0;
  while (k < C.length && C[k].genre === 'epingle') k++;
  C.splice(k, 0, ...rivales);
  // (J3, lot I1, partie 5 § 3.4) les gisements à colonie (champ 38, RE_CRAN ≥ 0), le plus proche d'abord, au rang de la
  // structure, avant elle : le doigt à `aimant` px au plus de leur disque (rayon du champ 7, une demi-cellule au moins)
  const R38 = vue.retenue, G = vue.gisements, colonies = [];
  if (R38) for (let r = 0; r < GI_LIGNES; r++) {
    const numero = G[r * GI_LARGEUR + GI_NUMERO];
    if (numero < 0 || !(R38[r * RE_LARGEUR + RE_CRAN] >= 0)) continue;
    const gx = G[r * GI_LARGEUR + GI_X], gy = G[r * GI_LARGEUR + GI_Y], d = ecartDessin(x, y, gx + 0.5, gy + 0.5, vise) * echelle;
    const rayon = Math.max(0.5, rayonDe(G[r * GI_LARGEUR + GI_TENU_RAYON]));
    if (d <= a + rayon * echelle) colonies.push({ genre: 'gisement', rang: r, numero, x: gx, y: gy, distance: d, rayon });
  }
  colonies.sort((p, q) => p.distance - q.distance || p.numero - q.numero);
  k = 0;
  while (k < C.length && C[k].genre !== 'structure') k++;
  C.splice(k, 0, ...colonies);
  // (T3-6, décision 265 d) la colonie que tu tiens, sous le doigt même : avant l'épingle d'une rivale, sauf la coupe à parer. Forme d'avant : l'épingle de Carmin, à six cellules, prenait le toucher posé sur ta colonie
  const g = C.findIndex(c => c.genre === 'gisement'), e = C.findIndex(c => c.genre === 'epingleRivale');
  if (e >= 0 && g > e && C[g].distance < C[e].distance && C[g].distance <= C[g].rayon * echelle + MARGE_COLONIE && tenuDe(G[C[g].rang * GI_LARGEUR + GI_TENU_RAYON]) === 1 && !C.some(c => c.genre === 'epingleRivale' && c.parer)) C.splice(e, 0, ...C.splice(g, 1));
  // (J3, lot I3, partie 5 § 3.4 : épingle > cœur > organe ou germe > structure) les sites du champ 41, le plus proche
  // d'abord, après les épingles et les cœurs, avant les gisements à colonie et les structures : le doigt à `aimant` px au
  // plus du disque de RAYON_SITE autour de sa place. Genre 'site' (germe ou mûr) ou 'organe' (voué) ; numero : sa ligne au
  // champ 41 (l'indice `site` des commandes vouer, fermer et ouvrir).
  const sites = [];
  if (vue.sitesOrgane) for (let r = 0; r < SG_LIGNES; r++) {
    const l = siteDe(vue, r, ligneSite);
    if (l === null) continue;
    const d = ecartDessin(x, y, l.x + 0.5, l.y + 0.5, vise) * echelle;
    if (d <= a + RAYON_SITE * echelle) sites.push({ genre: l.etat <= ETATS_SITE.mur ? 'site' : 'organe', rang: r, numero: r, piste: l.piste, x: l.x, y: l.y, distance: d, rayon: RAYON_SITE });
  }
  sites.sort((p, q) => p.distance - q.distance || p.numero - q.numero);
  k = 0;
  while (k < C.length && (C[k].genre === 'epingle' || C[k].genre === 'epingleRivale' || C[k].genre === 'coeur')) k++;
  C.splice(k, 0, ...sites);
  // les structures des autres souches, dans l'ordre du champ 32
  structuresAutres(vue, autres);
  for (let r = 0; r < autres.n; r++) {
    const l = autres.lignes[r], d = distanceCellule(x, y, l.x, l.y);
    if (d > portee) continue;
    const n = Math.hypot(l.nx, l.ny) || 1;
    C.push({ genre: 'structureAutre', rang: r, org: l.org, numero: l.numero, t: l.t, x: l.x, y: l.y, nx: l.nx / n, ny: l.ny / n, distance: d });
  }
  // la cellule d'une rivale la plus proche du doigt, dans l'aimant (à égalité, le plus petit indice)
  const porteeRivale = a / echelle, R = Math.ceil(porteeRivale) + 1, W = vue.W;
  let meilleure = -1, dMin = Infinity;
  for (let j = Math.max(0, Math.floor(y) - R); j <= Math.min(vue.H - 1, Math.floor(y) + R); j++)
    for (let i = Math.max(0, Math.floor(x) - R); i <= Math.min(W - 1, Math.floor(x) + R); i++) {
      const p = vue.proprio[j * W + i];
      if (p < 2 || p > 4) continue;
      const d = distanceCellule(x, y, i, j);
      if (d <= porteeRivale && d < dMin) { dMin = d; meilleure = j * W + i; }
    }
  // (sprint S1, 153 e) la cellule d'une rivale sous le doigt même passe avant tes structures : toucher son cœur au milieu de
  // ton corps la choisit, elle
  if (meilleure >= 0 && dMin === 0) {
    k = 0;
    while (k < C.length && C[k].genre !== 'structure') k++;
    const x0 = meilleure % W; C.splice(k, 0, { genre: 'rivale', org: vue.proprio[meilleure], x: x0, y: (meilleure - x0) / W, distance: 0 });
  } else if (meilleure >= 0) C.push({ genre: 'rivale', org: vue.proprio[meilleure], x: meilleure % W, y: (meilleure - (meilleure % W)) / W, distance: dMin });
  return resultat;
}

/**
 * Le choix dans la loupe de sélection (§ 6.4 : « choisit sous le doigt ») : parmi les candidats du toucher (x, y), à
 * l'échelle de la loupe, celui dont la forme dessinée est la plus proche du doigt, à `aimant` px au plus : le glyphe d'une
 * épingle (RAYON_EPINGLE px), le disque du cœur, le carré d'une cellule de l'empreinte d'une structure ; à égalité, l'ordre
 * de la priorité, sauf entre deux structures : celle dont la puce est la plus proche du doigt. Avec `j2`, parmi les
 * candidats de selectionnerJ2 : le glyphe d'une épingle d'une rivale, la cellule de la puce d'une structure d'une autre
 * souche, la cellule d'une rivale. Rend `{ choisi, selection }` : choisi est null quand aucune forme n'est sous le doigt (le doigt est alors
 * sur le sol, un flocon ou une tache) ; selection est celle de selectionner au même point.
 */
export function sousLeDoigt(vue, x, y, echelle, aimant, { j2 = false, echelleCarte = echelle, vise = null } = {}) {
  const selection = j2 ? selectionnerJ2(vue, x, y, echelle, aimant, echelleCarte, vise) : selectionner(vue, x, y, echelle, aimant, PORTEE_STRUCTURE, vise), a = fini(aimant) && aimant > 0 ? aimant : 0;
  let choisi = null, dMin = Infinity, puceMin = Infinity, glyphe = null, dGlyphe = Infinity;
  for (const c of selection.candidats) {
    const d = c.genre === 'epingle' ? c.bord : c.genre === 'epingleRivale' ? Math.max(0, c.distance - RAYON_EPINGLE)
      : c.genre === 'coeur' ? Math.max(0, c.distance - rayonCoeur(vue, c.rang) * echelle)
        : c.genre === 'structureAutre' ? Math.max(0, c.distance - PORTEE_STRUCTURE) * echelle   // la puce et son voisinage dessiné
          : c.genre === 'gisement' ? Math.max(0, c.distance - c.rayon * echelle)   // (J3) le disque du gisement à colonie
          : c.genre === 'site' || c.genre === 'organe' ? Math.max(0, c.distance - c.rayon * echelle)   // (lot I3) le glyphe du site
          : c.distance * echelle;
    if (d > a) continue;
    if ((c.genre === 'epingle' || c.genre === 'epingleRivale' || c.genre === 'coeur') && d < dGlyphe) { glyphe = c; dGlyphe = d; }
    // entre deux structures à égalité, la puce la plus proche du doigt (la puce est dessinée ; la cellule d'une puce peut
    // être donnée à une autre structure au champ 4, qui serait sinon toujours choisie par l'ordre de la Sélection)
    const puce = c.genre === 'structure' ? distanceCellule(x, y, c.x, c.y) : Infinity;
    if (d < dMin || (d === dMin && choisi !== null && choisi.genre === 'structure' && c.genre === 'structure' && puce < puceMin)) { choisi = c; dMin = d; puceMin = puce; }
  }
  // (décision 220 d) la structure d'une autre souche répond à une cellule et demie de sa puce, bien plus large qu'un glyphe : une épingle ou un cœur à l'aimant,
  // plus près du doigt que cette puce, passe devant elle
  if (choisi !== null && choisi.genre === 'structureAutre' && glyphe !== null && dGlyphe <= choisi.distance * echelle) choisi = glyphe;
  return { choisi, selection };
}

/** (Décision 240 c) En px : le doigt est sur ce qu'il touche (la goutte d'une épingle, ton cœur), à tant près ; une autre cible à moins de tant de plus que la première : on hésite entre les deux. */
const DESSUS = 4, HESITE = 8;
/**
 * La loupe de sélection s'ouvre-t-elle sur cette sélection ? Deux candidats au moins, et une cellule de moins de 8 px. (Sprint
 * S1, § 3.3 points 7 et 8, 153 e) Jamais quand le premier candidat est une colonie couverte, un site ou un organe, ou la
 * cellule d'une rivale sous le doigt même : le premier toucher ouvre leur feuille (les autres candidats restent en puces).
 * (Décisions 240 c et 245 c, lot T2b-17) Elle ne s'ouvre que si les cibles proches donnent des ordres différents. Le doigt sur ton cœur ouvre sa feuille ; à côté de lui, la loupe si la puce d'une
 * structure est plus près, ou presque aussi près. Le doigt sur la goutte de ton épingle ouvre la sienne, avec les autres de la même case en puces ; la loupe si une épingle d'une autre case, celle d'une rivale ou
 * ton cœur est presque aussi près. Relevé : tools/sondes/loupe-240.mjs. Forme d'avant : la loupe à chaque toucher qui a deux candidats, deux fois sur cinq pour une épingle, à 390.
 */
export function loupeOuverte(selection, echelle) {
  const C = selection.candidats, c = C[0]; if (C.length < 2 || !(echelle < ECHELLE_LOUPE)) return false;
  if (c.genre === 'gisement' || c.genre === 'site' || c.genre === 'organe' || (c.genre === 'rivale' && c.distance === 0)) return false;
  if (c.genre === 'coeur') { const bord = c.distance - RAYON_COEUR_GONFLE * echelle; return C.some(q => q.genre === 'structure' && q.puce < (bord > DESSUS ? bord + HESITE : bord)); }
  if (c.genre !== 'epingle') return true;
  let autre = false;
  for (const q of C) {
    if (q === c || (q.genre === 'epingle' && q.x === c.x && q.y === c.y)) continue;
    if (q.genre === 'epingle' || (q.genre === 'epingleRivale' && q.distance - RAYON_EPINGLE < c.bord + HESITE) || (q.genre === 'coeur' && q.distance - RAYON_COEUR_GONFLE * echelle < c.bord + HESITE)) return true;
    autre = true;
  }
  return autre && c.bord > DESSUS;
}

/**
 * La cible d'un Appel relâché ou touché en (x, y) : `{ x, y, typeAppel }` (la cellule visée, entière), ou null sur un mur
 * ou hors de la maille. typeAppel vaut 'gisement' sur une cellule d'un gisement révélé (règle du disque, gisementDe),
 * 'etendue' ailleurs ; une cellule d'un gisement révélé dans l'aimant (à aimant px au plus) attire l'Appel : la plus
 * proche devient la cible (à égalité, le plus petit indice). (Décision 157 a) Avec un aimant, le cercle dessiné d'un flocon
 * le vise aussi (floconDessine), avant lui : le doigt est sur le flocon qu'il voit. `vise` : le point de pointVise.
 * (T2b-1b) Une cellule de ce flocon qu'une rivale occupe, vive ou grise, cède à la cellule libre du même flocon la plus proche du doigt, s'il en
 * reste une : un bras n'arrive jamais sur la cellule d'une autre.
 * (T2b-27, décision 272) Un flocon que ton corps tient n'attire plus, ni à l'aimant ni par le bord de son cercle : la règle y refuse un Appel, et le doigt visait la case où il est. Touché en partie, il attire
 * vers sa cellule libre, et non vers la tienne. Sur ses cellules mêmes, rien ne change. `tenir` : pour l'ordre Tenir, dont il est la cible, l'aimant d'avant.
 */
export function cibleAppel(vue, x, y, echelle, aimant, vise = null, tenir = false) {
  const c = cibleVoulue(vue, x, y, echelle, aimant, vise, tenir);
  if (c === null || c.typeAppel !== 'gisement') return c;
  const i = c.y * vue.W + c.x, p = vue.proprio[i];
  // à toi : sous le doigt même, ou d'une part détachée que l'Appel recoud, elle reste la cible
  if (p === PROPRIO_LIBRE || (p === JOUEUR && (tenir || i === celluleSous(vue, x, y) || bordARecoudre(vue, i) >= 0))) return c;
  return libreDuFlocon(vue, gisementDe(vue, i), x, y) ?? c;
}
// la cellule libre du flocon de ligne `ligne` (champ 7) la plus proche du point (x, y), à égalité le plus petit indice ; null sans aucune
function libreDuFlocon(vue, ligne, x, y) {
  const b = ligne * GI_LARGEUR, gx = vue.gisements[b + GI_X], gy = vue.gisements[b + GI_Y], R = Math.ceil(rayonDe(vue.gisements[b + GI_TENU_RAYON])), W = vue.W;
  let mieux = null, dMin = Infinity;
  for (let j = Math.max(0, gy - R); j <= Math.min(vue.H - 1, gy + R); j++) for (let i = Math.max(0, gx - R); i <= Math.min(W - 1, gx + R); i++) {
    if (vue.proprio[j * W + i] !== PROPRIO_LIBRE || gisementDe(vue, j * W + i) !== ligne) continue;
    const d = distanceCellule(x, y, i, j);
    if (d < dMin) { dMin = d; mieux = { x: i, y: j, typeAppel: 'gisement' }; }
  }
  return mieux;
}
function cibleVoulue(vue, x, y, echelle, aimant, vise, tenir) {
  const i = celluleSous(vue, x, y);
  if (i < 0 || vue.proprio[i] === PROPRIO_MUR) return null;
  const W = vue.W, cx = i % W, cy = (i - cx) / W;
  if (gisementDe(vue, i) >= 0) return { x: cx, y: cy, typeAppel: 'gisement' };
  const dessine = fini(aimant) && aimant > 0 ? floconDessine(vue, x, y, vise) : null;
  if (dessine !== null && (tenir || !corpsTient(vue, gisementDe(vue, dessine.y * W + dessine.x)))) return dessine;
  const portee = echelle > 0 && fini(aimant) && aimant > 0 ? aimant / echelle : 0;
  let meilleure = -1, dMin = Infinity, tenu = -1, admis = -1;   // la ligne du dernier flocon que ton corps tient, et du dernier qu'il ne tient pas
  if (portee > 0) {
    const r = Math.ceil(portee) + 1;
    for (let j = Math.max(0, cy - r); j <= Math.min(vue.H - 1, cy + r); j++) for (let k = Math.max(0, cx - r); k <= Math.min(W - 1, cx + r); k++) {
      const c = j * W + k;
      const g = vue.proprio[c] === PROPRIO_MUR ? -1 : gisementDe(vue, c);
      if (g < 0 || g === tenu) continue;
      const d = distanceCellule(x, y, k, j);
      if (d > portee || !(d < dMin || (d === dMin && c < meilleure))) continue;
      if (!tenir && g !== admis) { if (corpsTient(vue, g)) { tenu = g; continue; } admis = g; }
      dMin = d; meilleure = c;
    }
  }
  if (meilleure >= 0) return { x: meilleure % W, y: (meilleure - (meilleure % W)) / W, typeAppel: 'gisement' };
  return { x: cx, y: cy, typeAppel: 'etendue' };
}

/**
 * (Lot I3b, décision 96 g) La cible de Déplacer le cœur sous le point (x, y) : la cellule du corps (propriétaire JOUEUR)
 * sous le point, sinon la cellule du corps la plus proche à `aimant` px au plus (distance du point au carré de la cellule,
 * à égalité le plus petit indice), comme l'aimant de l'Appel (cibleAppel) ; un point sur un mur est attiré de même
 * (Choix du lot I3b : au Dédale, les couloirs du corps longent les murs). Rend l'indice de la cellule, −1 sans cellule.
 * (Lot P1, décision 122 d) `depuis` : la cellule du cœur déplacé ; donnée (≥ 0), seules comptent les cellules que le cœur
 * atteint dans son corps, comme la logique les juge (coeur.js distanceDansCorps : huit voisines au joueur, une diagonale
 * fermée par un coin de mur ou d'un autre organisme ; commandes.js refuse les autres, « cible invalide ») : une cellule
 * sous le doigt hors de cette part du corps cède à l'aimant, qui garde la plus proche des valides. Forme d'avant (sans
 * `depuis`, toujours possible) : toute cellule du joueur.
 */
export function celluleCorpsAimantee(vue, x, y, echelle, aimant, depuis = -1) {
  if (!fini(x) || !fini(y)) return -1;
  const g = depuis >= 0 ? atteintesDuCoeur(vue, depuis) : 0, valide = c => vue.proprio[c] === JOUEUR && (g === 0 || atteinte.marques[c] === g);
  const i = celluleSous(vue, x, y);
  if (i >= 0 && valide(i)) return i;
  const portee = echelle > 0 && fini(aimant) && aimant > 0 ? aimant / echelle : 0;
  if (portee <= 0) return -1;
  const W = vue.W, cx = Math.floor(x), cy = Math.floor(y), r = Math.ceil(portee) + 1;
  let meilleure = -1, dMin = Infinity;
  for (let j = Math.max(0, cy - r); j <= Math.min(vue.H - 1, cy + r); j++) for (let k = Math.max(0, cx - r); k <= Math.min(W - 1, cx + r); k++) {
    const c = j * W + k;
    if (!valide(c)) continue;
    const d = distanceCellule(x, y, k, j);
    if (d <= portee && (d < dMin || (d === dMin && c < meilleure))) { dMin = d; meilleure = c; }
  }
  return meilleure;
}

// (122 d) Les cellules du corps que le cœur en `depuis` atteint : parcours en largeur sur les huit voisines au joueur, une
// diagonale fermée si l'un de ses deux coins est un mur ou un autre organisme (proprio > JOUEUR ; vue-ecran.js
// distancesCorps, coeur.js ouverte). Marque les cellules atteintes de la génération rendue (tableaux repris d'un appel à
// l'autre) ; aucune si `depuis` n'est pas au joueur.
const atteinte = { marques: new Int32Array(0), file: new Int32Array(0), g: 0 };
/** (163 e) `i => vrai` pour les cellules du corps que le cœur en `depuis` atteint, jusqu'à la demande suivante. */
export function corpsAtteint(vue, depuis) { const g = atteintesDuCoeur(vue, depuis); return i => atteinte.marques[i] === g; }
/** (S1-2c3) Marque 1 dans `marques` les cellules de ton corps que ce cœur atteint, et 2 celles du sol qu'un passage y relie (décision 231 a) ; rend combien ne l'étaient pas. Rien d'alloué :
 * lue pendant une visée. */
export function marquerAtteint(vue, depuis, marques) {
  const g = atteintesDuCoeur(vue, depuis), M = atteinte.marques, s = solDuCoeur(vue, depuis), S = parSol.marques; let n = 0;
  for (let i = 0; i < vue.N; i++) if (S[i] === s && marques[i] !== 1) { if (marques[i] === 0) n++; marques[i] = M[i] === g ? 1 : 2; }
  return n;
}
// (Décision 231 a, lot T3-1) Le sol où l'on peut envoyer le cœur en `depuis` : tout sol sans mur qu'un passage relie à lui, d'après ce que l'écran montre, son corps compris ; la règle est celle de
// coeur.js (butDuCoeur) : un mur ferme, coins compris, une autre que tu vois aussi ; cachée, elle ne ferme rien, l'écran ne la montre pas. Marque de la génération rendue.
const parSol = { marques: new Int32Array(0), file: new Int32Array(0), g: 0 };
const solClos = (vue, i) => { const p = vue.proprio[i]; return p > JOUEUR && (p === PROPRIO_MUR || vue.revele[i] === 1); };
function solDuCoeur(vue, depuis) {
  const { N, W, H } = vue;
  if (parSol.marques.length !== N) { parSol.marques = new Int32Array(N); parSol.file = new Int32Array(N); parSol.g = 0; }
  if (parSol.g >= 0x3fffffff) { parSol.marques.fill(0); parSol.g = 0; }
  const g = ++parSol.g, M = parSol.marques, F = parSol.file;
  if (!(Number.isInteger(depuis) && depuis >= 0 && depuis < N) || vue.proprio[depuis] !== JOUEUR) return g;
  let debut = 0, fin = 0;
  M[depuis] = g; F[fin++] = depuis;
  while (debut < fin) {
    const i = F[debut++], ix = i % W, iy = (i - ix) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = ix + dx, ny = iy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (M[j] === g || solClos(vue, j) || (dx !== 0 && dy !== 0 && (solClos(vue, iy * W + nx) || solClos(vue, ny * W + ix)))) continue;
      M[j] = g; F[fin++] = j;
    }
  }
  return g;
}
// un mur entre le point (x, y) et le centre de la cellule c ?
function murEntre(vue, x, y, c) {
  const cx = c % vue.W, dx = cx + 0.5 - x, dy = (c - cx) / vue.W + 0.5 - y, n = Math.ceil(4 * Math.hypot(dx, dy));
  for (let k = 1; k < n; k++) if (vue.proprio[Math.floor(y + dy * k / n) * vue.W + Math.floor(x + dx * k / n)] === PROPRIO_MUR) return true;
  return false;
}
/** (Décision 230 h) Un toucher à côté des cellules éclairées prend la plus proche, à ce nombre de px au plus. */
export const AIMANT_COEUR = 24;
/**
 * (Décisions 230 a et h, 231 a, lot T3-1) La cellule où le point (x, y) envoie le cœur en `depuis` : celle de ton corps, à `aimant` px près (celluleCorpsAimantee : un bras dessiné est plus large que
 * sa cellule), sauf derrière un mur du sol qu'il touche ; sinon ce sol, si un passage y mène ; sinon la cellule éclairée la plus proche, à AIMANT_COEUR px au plus ; −1 sans elle. La croix du
 * clavier (aimant 0) vise sa cellule. Forme d'avant : ton corps seul, et « Trop loin » partout ailleurs.
 */
export function celluleDuCoeur(vue, x, y, echelle, aimant, depuis) {
  const i = celluleCorpsAimantee(vue, x, y, echelle, aimant, depuis), s = solDuCoeur(vue, depuis), S = parSol.marques, c = celluleSous(vue, x, y);
  if (c >= 0 && S[c] === s && (i < 0 || (i !== c && murEntre(vue, x, y, i)))) return c;
  if (i >= 0 || !(aimant > 0) || !(echelle > 0) || !fini(x) || !fini(y)) return i;
  const W = vue.W, portee = AIMANT_COEUR / echelle, cx = Math.floor(x), cy = Math.floor(y), r = Math.ceil(portee) + 1;
  let meilleure = -1, dMin = Infinity;
  for (let j = Math.max(0, cy - r); j <= Math.min(vue.H - 1, cy + r); j++) for (let k = Math.max(0, cx - r); k <= Math.min(W - 1, cx + r); k++) {
    if (S[j * W + k] !== s) continue;
    const d = distanceCellule(x, y, k, j);
    if (d <= portee && d < dMin) { dMin = d; meilleure = j * W + k; }
  }
  return meilleure;
}
function atteintesDuCoeur(vue, depuis) {
  const N = vue.N, W = vue.W, H = vue.H, pr = vue.proprio;
  if (atteinte.marques.length !== N) { atteinte.marques = new Int32Array(N); atteinte.file = new Int32Array(N); atteinte.g = 0; }
  if (atteinte.g >= 0x3fffffff) { atteinte.marques.fill(0); atteinte.g = 0; }
  const g = ++atteinte.g, M = atteinte.marques, F = atteinte.file;
  if (!(Number.isInteger(depuis) && depuis < N) || pr[depuis] !== JOUEUR) return g;
  let debut = 0, fin = 0;
  M[depuis] = g; F[fin++] = depuis;
  while (debut < fin) {
    const i = F[debut++], ix = i % W, iy = (i - ix) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = ix + dx, ny = iy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (M[j] === g || pr[j] !== JOUEUR) continue;
      if (dx !== 0 && dy !== 0 && (pr[iy * W + nx] > JOUEUR || pr[ny * W + ix] > JOUEUR)) continue;
      M[j] = g; F[fin++] = j;
    }
  }
  return g;
}

/**
 * Le flocon révélé dessiné sous le point (x, y) : la lentille dessine un flocon de rayon r comme un cercle de rayon r + ½
 * autour du centre de sa cellule, plus large que le disque des cellules de la règle (gisementDe : centre de la cellule à r
 * au plus). Rend `{ x, y, typeAppel: 'gisement' }`, la cellule du disque la plus proche du point (à égalité, le plus petit
 * indice), pour le premier flocon dont le cercle dessiné contient le point (le plus petit numéro) ; null sinon. Sert au
 * toucher sur son propre corps, où l'aimant n'attire pas : le doigt n'y vise que ce qui est dessiné.
 */
export function floconDessine(vue, x, y, vise = null) {
  if (!fini(x) || !fini(y)) return null;
  const G = vue.gisements, W = vue.W;
  let ligne = -1, numero = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = G[b + GI_NUMERO];
    if (n < 0) continue;
    const rc = rayonDe(G[b + GI_TENU_RAYON]) + 0.5;
    if (ecartDessin(x, y, G[b + GI_X] + 0.5, G[b + GI_Y] + 0.5, vise) <= rc && (ligne < 0 || n < numero)) { ligne = r; numero = n; }
  }
  if (ligne < 0) return null;
  const b = ligne * GI_LARGEUR, gx = G[b + GI_X], gy = G[b + GI_Y], rayon = rayonDe(G[b + GI_TENU_RAYON]), R = Math.floor(rayon);
  let meilleure = -1, dMin = Infinity;
  for (let j = Math.max(0, gy - R); j <= Math.min(vue.H - 1, gy + R); j++) for (let i = Math.max(0, gx - R); i <= Math.min(W - 1, gx + R); i++) {
    if ((i - gx) ** 2 + (j - gy) ** 2 > rayon * rayon || vue.proprio[j * W + i] === PROPRIO_MUR) continue;
    const d = distanceCellule(x, y, i, j), c = j * W + i;
    if (d < dMin || (d === dMin && c < meilleure)) { dMin = d; meilleure = c; }
  }
  return meilleure < 0 ? null : { x: meilleure % W, y: (meilleure - (meilleure % W)) / W, typeAppel: 'gisement' };
}

/** Le point (x, y) est-il à `rayon` cellules au plus d'une cellule du joueur (le départ d'un glisser, § 6.1) ? */
export function surCorps(vue, x, y, rayon) {
  if (!fini(x) || !fini(y) || !(rayon >= 0)) return false;
  const i0 = Math.max(0, Math.floor(x - rayon) - 1), i1 = Math.min(vue.W - 1, Math.floor(x + rayon) + 1);
  const j0 = Math.max(0, Math.floor(y - rayon) - 1), j1 = Math.min(vue.H - 1, Math.floor(y + rayon) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++)
    if (vue.proprio[j * vue.W + i] === JOUEUR && distanceCellule(x, y, i, j) <= rayon) return true;
  return false;
}

/**
 * La feuille de genre `genre` est-elle celle d'une rivale : elle, une de ses structures, une de ses épingles ? (décision 154 f :
 * ouverte par un toucher à côté, elle offre l'Appel à cet endroit)
 */
export function feuilleDAutrui(genre) { return genre === 'rivale' || genre === 'structureAutre' || genre === 'epingleRivale'; }

/**
 * Deux candidats désignent-ils la même cible ? (même genre, même numéro ; un cœur par son rang ; une structure par son
 * numéro et son type t quand les deux le portent : la logique numérote les structures par type)
 */
export function memeCible(a, b) {
  if (!a || !b || a.genre !== b.genre) return false;
  if (a.genre === 'coeur') return a.rang === b.rang;
  // (J2) une cellule d'une rivale se nomme par sa souche ; une épingle d'une rivale par sa souche et son rang au champ 24 ;
  // une structure d'une autre souche par sa souche et son numéro
  if (a.genre === 'rivale') return a.org === b.org;
  if (a.genre === 'epingleRivale') return a.org === b.org && a.rang === b.rang;
  if (a.genre === 'structureAutre') return a.org === b.org && a.numero === b.numero;
  if (a.numero !== b.numero) return false;
  return a.genre !== 'structure' || a.t === undefined || b.t === undefined || a.t === b.t;
}
