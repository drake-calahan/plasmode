// PLASMODE v2 — la caméra : quelle partie de la maille l'écran montre, et de quelle taille.
// Le monde se compte en cellules (flottants, origine en haut à gauche de la maille, y vers le bas), l'écran en pixels CSS.
// (cx, cy) est le point du monde montré au centre de la zone utile (l'écran moins les marges que prend l'interface) ;
// une cellule y mesure `echelle` pixels, entre `echelleMin` (toute la maille dans la zone utile) et `echelleMax` (48 à la
// création ; c'est ce champ qui fait la borne, on peut le changer : la vue et la cible s'y plient dès l'image suivante,
// redimensionner remet echelleMin en deçà ; une valeur qui n'est pas un nombre fini positif compte pour 48).
// La caméra est un objet simple (des nombres, `marges`, `cible` ou null) : aucune fonction ne modifie `marges` ni
// `cible` en place, elles les remplacent, donc une copie superficielle suffit.
// Une entrée illisible (NaN, infini, texte) est ignorée ou remplacée par sa valeur par défaut (une dimension : 0, un point
// de zoom : le centre de la zone utile) : la caméra reste toujours faite de nombres finis.
import { echelleEcran } from './echelle.js';

const ECHELLE_MAX = 48;      // pixels par cellule, au plus près : la valeur de départ de camera.echelleMax
const CADRAGE = 0.96;        // une boîte cadrée occupe 96 % de la zone utile : 4 % de marge, la moitié de chaque côté
const TEMPS_VISEE = 0.12;    // secondes : constante de temps de l'approche amortie
const ARRET_VISEE = 0.5;     // pixels : la visée s'arrête net quand plus rien à l'écran n'est à un demi-pixel de sa place finale
const MESURE_MAX = 1e5;      // pixels : une dimension d'écran ou de marge au-delà est absurde (et ruinerait la précision)
const DENSITE_MAX = 64;      // pixels physiques par pixel CSS : au-delà (ou en deçà de 1/64), absurde

const borner = (v, min, max) => Math.min(max, Math.max(min, v));
// la borne haute en vigueur : echelleMax s'il est lisible (nombre fini positif), sinon la valeur de départ
const maxi = c => typeof c.echelleMax === 'number' && c.echelleMax > 0 && c.echelleMax <= MESURE_MAX ? c.echelleMax : ECHELLE_MAX;
const mesure = v => Number.isFinite(v) && v > 0 ? Math.min(v, MESURE_MAX) : 0;
// le centre de la zone utile (des marges qui se croisent le mettent à mi-chemin entre elles)
const centreX = c => c.marges.gauche + (c.largeurEcran - c.marges.gauche - c.marges.droite) / 2;
const centreY = c => c.marges.haut + (c.hauteurEcran - c.marges.haut - c.marges.bas) / 2;

// L'échelle qui fait tenir `largeur × hauteur` cellules dans la zone utile, marge du cadrage comprise. La zone compte au
// moins un pixel de côté : l'échelle reste finie et positive même quand les marges mangent tout l'écran.
function echellePour(c, largeur, hauteur) {
  const zoneX = Math.max(1, c.largeurEcran - c.marges.gauche - c.marges.droite);
  const zoneY = Math.max(1, c.hauteurEcran - c.marges.haut - c.marges.bas);
  return CADRAGE * Math.min(zoneX / largeur, zoneY / hauteur);
}

/**
 * Crée la caméra d'une maille de `largeur × hauteur` cellules. Le premier `redimensionner` lui fait montrer toute la maille.
 * `j2` : la caméra suit les paliers du J2 (PALIERS_PORTRAIT sur un écran plus haut que large, § 5.7 du jalon 2).
 */
export function creerCamera({ largeur, hauteur, j2 = false } = {}) {
  if (!Number.isInteger(largeur) || !Number.isInteger(hauteur) || largeur < 1 || hauteur < 1)
    throw new RangeError('caméra : la maille a des dimensions entières, d\'au moins une cellule');
  const camera = { largeur, hauteur, cx: largeur / 2, cy: hauteur / 2, echelle: 0, echelleMin: 0, echelleMax: ECHELLE_MAX,
    largeurEcran: 0, hauteurEcran: 0, marges: null, cible: null, avantFeuille: null, ecarts: null, j2: j2 === true };   // ecarts : les gouttes que le cœur d'Azur écarte (260 a, 4 ; ecarts.js)
  return redimensionner(camera, 0, 0);
}

/**
 * Donne les dimensions de l'écran et les marges `{ haut, bas, gauche, droite }` que prend l'interface (absentes : 0).
 * Le point regardé reste au centre de la zone utile ; l'échelle et la cible suivent les nouvelles bornes.
 */
export function redimensionner(c, largeurEcran, hauteurEcran, marges) {
  const m = marges ?? {};
  c.largeurEcran = mesure(largeurEcran); c.hauteurEcran = mesure(hauteurEcran);
  c.marges = { haut: mesure(m.haut), bas: mesure(m.bas), gauche: mesure(m.gauche), droite: mesure(m.droite) };
  c.echelleMin = Math.min(maxi(c), echellePour(c, c.largeur, c.hauteur));
  c.echelle = borner(c.echelle, c.echelleMin, maxi(c));
  if (c.cible) c.cible = { ...c.cible, echelle: borner(c.cible.echelle, c.echelleMin, maxi(c)) };
  return c;
}

/**
 * Fait tenir la boîte du monde `{ x0, y0, x1, y1 }` dans la zone utile, avec 4 % de marge. Un coin absent vient de la
 * maille (sans boîte : toute la maille, à l'échelle `echelleMin`) ; une boîte illisible (qui n'est pas un objet, ou dont
 * un coin n'est pas un nombre fini) ne change rien.
 */
export function cadrer(c, boite) {
  if (boite !== undefined && boite !== null && (typeof boite !== 'object' || Array.isArray(boite))) return c;
  const b = boite ?? {};
  const x0 = b.x0 ?? 0, y0 = b.y0 ?? 0, x1 = b.x1 ?? c.largeur, y1 = b.y1 ?? c.hauteur;
  if (![x0, y0, x1, y1].every(Number.isFinite)) return c;
  c.echelle = borner(echellePour(c, Math.abs(x1 - x0), Math.abs(y1 - y0)), c.echelleMin, maxi(c));
  c.cx = borner((x0 + x1) / 2, 0, c.largeur); c.cy = borner((y0 + y1) / 2, 0, c.hauteur);
  c.cible = null;
  return c;
}

/**
 * Multiplie l'échelle par `facteur` (bornée) en gardant sous le point de l'écran (xEcran, yEcran) le point du monde qui
 * y était (sans point : le centre de la zone utile). Le centre de la zone utile reste dans la maille.
 */
export function zoomer(c, facteur, xEcran, yEcran) {
  if (!(Number.isFinite(facteur) && facteur > 0)) return c;
  const x = Number.isFinite(xEcran) ? xEcran : centreX(c), y = Number.isFinite(yEcran) ? yEcran : centreY(c);
  const echelle = borner(c.echelle * facteur, c.echelleMin, maxi(c));
  // seul le zoom réellement appliqué déplace le centre : à la borne, k vaut 0 et rien ne glisse
  const k = 1 / c.echelle - 1 / echelle;
  c.cx = borner(c.cx + (x - centreX(c)) * k, 0, c.largeur);
  c.cy = borner(c.cy + (y - centreY(c)) * k, 0, c.hauteur);
  c.echelle = echelle; c.cible = null;
  return c;
}

/** Fait glisser le monde de (dxEcran, dyEcran) pixels, comme sous un doigt. Le centre de la zone utile reste dans la maille. */
export function deplacer(c, dxEcran, dyEcran) {
  if (!Number.isFinite(dxEcran) || !Number.isFinite(dyEcran)) return c;
  c.cx = borner(c.cx - dxEcran / c.echelle, 0, c.largeur);
  c.cy = borner(c.cy - dyEcran / c.echelle, 0, c.hauteur);
  c.cible = null;
  return c;
}

// Les ondes de la peau (docs/v2/peau.md) : l'affichage courbe la maille, un point affiché q montre le point logique
// versLogique(q). Quand la page les donne (`c.ondes = { versLogique(x, y), versAffiche(x, y) }`, en cellules, chacune
// rendant [x, y]), versMonde et versEcran passent par elles, pour que la surcouche, la sélection et les gestes tombent
// sur la cellule que la peau montre ; sans elles (Node, essais), la projection reste linéaire. Le reste de la caméra
// (zoom, cadrage, visée) ne regarde que la projection linéaire ; cellule suit versMonde.
/** Le point du monde (en cellules) sous un point de l'écran. */
export function versMonde(c, xEcran, yEcran) {
  const x = c.cx + (xEcran - centreX(c)) / c.echelle, y = c.cy + (yEcran - centreY(c)) / c.echelle;
  if (!c.ondes) return { x, y };
  const l = c.ondes.versLogique(x, y);
  return { x: l[0], y: l[1] };
}

/**
 * (Décision 157 a) Le point du monde sous un point de l'écran, avec de quoi mesurer là où c'est dessiné : `{ x, y }`, celui de
 * versMonde ; `ax, ay`, le point affiché (en cellules, avant que la courbure ne soit défaite) ; `versAffiche(x, y)`, qui
 * courbe un point du monde (null sans ondes) ; `echelle`, celle de la carte. La distance à l'écran du doigt à un glyphe posé en
 * (px, py) est celle de (ax, ay) à versAffiche(px, py) : dans la maille, la courbure l'étire ou la serre (selection.js, `vise`). (260 a, 4) `ecarts` : les gouttes dessinées à côté de leur cellule.
 */
export function pointVise(c, xEcran, yEcran) {
  const ax = c.cx + (xEcran - centreX(c)) / c.echelle, ay = c.cy + (yEcran - centreY(c)) / c.echelle;
  const ecran = echelleEcran(c.largeurEcran, c.hauteurEcran);
  if (!c.ondes) return { x: ax, y: ay, ax, ay, versAffiche: null, echelle: c.echelle, ecran, ecarts: c.ecarts ?? null };
  const l = c.ondes.versLogique(ax, ay);
  return { x: l[0], y: l[1], ax, ay, versAffiche: c.ondes.versAffiche, echelle: c.echelle, ecran, ecarts: c.ecarts ?? null };
}

/** Le point de l'écran où se trouve un point du monde. */
export function versEcran(c, x, y) {
  if (c.ondes) { const a = c.ondes.versAffiche(x, y); x = a[0]; y = a[1]; }
  return { x: centreX(c) + (x - c.cx) * c.echelle, y: centreY(c) + (y - c.cy) * c.echelle };
}

/**
 * Un point de l'écran gardé d'une image à l'autre. Une classe, et non un objet écrit : `{ x: 0.5, y: 0.5 }` écrit au chargement d'un module donne sa forme à tous les `{ x, y }`, le `depart`
 * des lieux compris ; V8 met alors leurs entiers en boîte, la cellule du cœur aussi (16 octets par lecture, et une désoptimisation au tic 2 800 : tests/perf-j2, tests/tic).
 */
export class PointEcran { constructor() { this.x = 0.5; this.y = 0.5; } }

/**
 * versEcran sans objet neuf : le point (k·x, k·y) du monde, à l'écran, écrit dans `p` (`{ x, y }`) et rendu (un redessin
 * n'alloue rien ; k = ½ laisse passer des coordonnées doublées en entiers, qu'un appel ne met pas en boîte).
 */
export function versEcranDans(c, x, y, p, k = 1) {
  x *= k; y *= k;
  if (c.ondes) { const a = c.ondes.versAffiche(x, y); x = a[0]; y = a[1]; }
  p.x = centreX(c) + (x - c.cx) * c.echelle; p.y = centreY(c) + (y - c.cy) * c.echelle;
  return p;
}

/** L'indice `y · largeur + x` de la cellule sous un point de l'écran, ou −1 hors de la maille. */
export function cellule(c, xEcran, yEcran) {
  // (sans objet neuf : la carte de lecture la demande à chaque trame, troisième contrôle du lot C, arbitrage 2)
  let x = c.cx + (xEcran - centreX(c)) / c.echelle, y = c.cy + (yEcran - centreY(c)) / c.echelle;
  if (c.ondes) { const l = c.ondes.versLogique(x, y); x = l[0]; y = l[1]; }
  if (!(x >= 0 && x < c.largeur && y >= 0 && y < c.hauteur)) return -1;   // NaN compris
  return Math.floor(y) * c.largeur + Math.floor(x);
}

/** Une longueur de l'écran (pixels) en cellules. */
export function rayonMonde(c, pixels) {
  return pixels / c.echelle;
}

/**
 * Fixe la cible `{ cx, cy, echelle }` que `animer` rejoindra en douceur (bornée comme la vue). Ce qui n'est pas précisé
 * vient de la cible en cours, sinon de la vue du moment. Une caméra peut servir de cible.
 */
export function viser(c, but) {
  const b = but ?? {}, depart = c.cible ?? c;
  const lire = (v, defaut) => Number.isFinite(v) ? v : defaut;
  c.cible = { cx: borner(lire(b.cx, depart.cx), 0, c.largeur), cy: borner(lire(b.cy, depart.cy), 0, c.hauteur),
    echelle: borner(lire(b.echelle, depart.echelle), c.echelleMin, maxi(c)) };
  return c;
}

// Le plus grand déplacement (sa longueur à l'écran, en pixels) d'un point de l'écran entre la vue du moment et la cible.
// Ce déplacement est affine dans la position du point, sa longueur est donc la plus grande à un coin de l'écran ; et
// comme chaque axe ne dépend que de sa coordonnée, ce coin réunit le plus grand déplacement de chaque axe.
function ecart(c, cible) {
  const r = cible.echelle / c.echelle - 1, xc = centreX(c), yc = centreY(c);
  const ax = (c.cx - cible.cx) * cible.echelle, ay = (c.cy - cible.cy) * cible.echelle;
  return Math.hypot(Math.max(Math.abs(ax - xc * r), Math.abs(ax + (c.largeurEcran - xc) * r)),
    Math.max(Math.abs(ay - yc * r), Math.abs(ay + (c.hauteurEcran - yc) * r)));
}

/**
 * Rapproche la vue de sa cible pendant `secondes` : l'écart restant est multiplié par e^(−secondes / 0,12), quelle que
 * soit la cadence (l'échelle approche en proportion). Arrêt net quand plus aucun point de l'écran n'est à un demi-pixel
 * de sa place finale. Rend vrai si la vue a bougé (il faut redessiner) ; la visée dure tant que `cible` n'est pas null.
 */
export function animer(c, secondes) {
  let cible = c.cible;
  if (!cible || typeof secondes !== 'number' || !(secondes > 0)) return false;
  // une borne changée pendant la visée : la cible s'y plie, sinon la vue (bornée) ne la rejoindrait jamais
  const fin = borner(cible.echelle, c.echelleMin, maxi(c));
  if (fin !== cible.echelle) cible = c.cible = { ...cible, echelle: fin };
  const { cx, cy, echelle } = c;
  const k = Math.exp(-secondes / TEMPS_VISEE);   // la part de l'écart qui reste
  c.cx = cible.cx + (cx - cible.cx) * k;
  c.cy = cible.cy + (cy - cible.cy) * k;
  c.echelle = borner(echelle * Math.pow(cible.echelle / echelle, 1 - k), c.echelleMin, maxi(c));
  if (ecart(c, cible) < ARRET_VISEE) { c.cx = cible.cx; c.cy = cible.cy; c.echelle = cible.echelle; c.cible = null; }
  return c.cx !== cx || c.cy !== cy || c.echelle !== echelle;
}

/**
 * Pour le rendu : `{ sx, sy, tx, ty }` tels que clip = monde × s + t (y vers le haut sur la carte graphique). La toile
 * couvre l'écran et compte un nombre entier de pixels physiques : Math.round(largeurEcran × pixelsParPixelCss) de large
 * et Math.round(hauteurEcran × pixelsParPixelCss) de haut (densité de 1 par défaut). Le rendu doit la dimensionner
 * ainsi. L'origine du monde tombe sur un pixel entier de cette toile : quand la vue glisse, l'image glisse d'un nombre
 * entier de pixels et la peau ne scintille pas. L'écart avec `versEcran` reste sous un demi-pixel de la toile.
 */
export function projection(c, pixelsParPixelCss) {
  const d = typeof pixelsParPixelCss === 'number' && pixelsParPixelCss >= 1 / DENSITE_MAX && pixelsParPixelCss <= DENSITE_MAX ? pixelsParPixelCss : 1;
  const largeur = Math.max(1, c.largeurEcran), hauteur = Math.max(1, c.hauteurEcran);                  // l'écran, en pixels CSS
  const toileX = Math.max(1, Math.round(largeur * d)), toileY = Math.max(1, Math.round(hauteur * d));   // la toile, en pixels physiques
  // l'origine du monde, en pixels de la toile (chaque axe a son rapport : la toile arrondit chacune de ses dimensions)
  const ox = Math.round((centreX(c) - c.cx * c.echelle) * toileX / largeur), oy = Math.round((centreY(c) - c.cy * c.echelle) * toileY / hauteur);
  return { sx: 2 * c.echelle / largeur, sy: -2 * c.echelle / hauteur, tx: 2 * ox / toileX - 1, ty: 1 - 2 * oy / toileY };
}

// ---------------------------------------------------------------- les ajouts du J1 (cahier du J1, § 6.6 et § 6.2)
// Les paliers de zoom : × 1 est l'échelle où la boîte remplit le disque (diamètre du disque en px / (2 × rayon de la boîte)),
// le disque étant le plus grand carré de la zone utile ; × 1,5 et × 2 en sont des multiples fixes. La caméra garde le
// palier visé dans `palier` (0, 1 ou 2) et la boîte dans `boite` ({ cx, cy, rayon }, en cellules), posés par poserBoite.
// Les marges de 58 px longent les quatre bords de l'écran : un glisser qui y part est une vue (le contrôle y rend surCorps
// faux). À 823 × 707, celles des côtés sont exactement la place hors du disque.

/** Les paliers de zoom, en multiples de l'échelle où la boîte remplit le disque. */
export const PALIERS = Object.freeze([1, 1.5, 2]);
/** (J2, § 5.7) Les paliers du portrait : dès × 3, une cellule fait au moins 8 px dans toute boîte de 132 cellules ou moins. */
export const PALIERS_PORTRAIT = Object.freeze([1, 3, 4]);
/** L'écran de la caméra est-il plus haut que large ? */
export const estPortrait = c => c.hauteurEcran > c.largeurEcran;
/** Les paliers de la caméra : ceux du portrait pour une caméra du J2 sur un écran en portrait, PALIERS sinon. */
export const paliersDe = c => (c.j2 === true && estPortrait(c) ? PALIERS_PORTRAIT : PALIERS);
/** La largeur des marges de la vue, en pixels CSS, le long de chaque bord de l'écran. */
export const MARGE_VUE = 58;
const JEU_FEUILLE = 24;   // px : l'espace gardé entre une cible sélectionnée et le haut de la feuille du bas

// La boîte de la caméra : celle que poserBoite a donnée, sinon le disque qui couvre la maille.
const boiteDe = c => c.boite ?? { cx: c.largeur / 2, cy: c.hauteur / 2, rayon: Math.max(c.largeur, c.hauteur) / 2 };
const palierDe = c => Number.isInteger(c.palier) && c.palier >= 0 && c.palier < paliersDe(c).length ? c.palier : 0;
// la borne haute suit le palier × 2 sur un très grand écran (au-delà de 48 px par cellule)
function bornerHaut(c) { c.echelleMax = Math.max(ECHELLE_MAX, echellePalier(c, paliersDe(c).length - 1)); }

/**
 * Pose la boîte `{ cx, cy, rayon }` (en cellules ; à Éveil, (52, 52) et 50) qui fixe le palier × 1, et montre la boîte
 * entière à ce palier, centrée dans la zone utile. Une boîte illisible ne change rien.
 */
export function poserBoite(c, boite) {
  const b = boite ?? {};
  if (![b.cx, b.cy, b.rayon].every(Number.isFinite) || !(b.rayon > 0)) return c;
  c.boite = { cx: b.cx, cy: b.cy, rayon: b.rayon };
  c.palier = 0;
  bornerHaut(c);
  c.cx = borner(b.cx, 0, c.largeur); c.cy = borner(b.cy, 0, c.hauteur);
  c.echelle = borner(echellePalier(c, 0), c.echelleMin, maxi(c));
  c.cible = null;
  return c;
}

/** L'échelle du palier n (0 : × 1, 1 : × 1,5, 2 : × 2), en pixels par cellule, pour l'écran et les marges du moment. */
export function echellePalier(c, n) {
  const P = paliersDe(c), i = Number.isInteger(n) ? Math.min(P.length - 1, Math.max(0, n)) : 0;
  const zoneX = Math.max(1, c.largeurEcran - c.marges.gauche - c.marges.droite);
  const zoneY = Math.max(1, c.hauteurEcran - c.marges.haut - c.marges.bas);
  return P[i] * Math.min(zoneX, zoneY) / (2 * boiteDe(c).rayon);
}

/** Le palier le plus proche d'une échelle (celle de la caméra par défaut), en échelle logarithmique ; à égalité, le plus loin. */
export function palierProche(c, echelle = c.echelle) {
  if (!(Number.isFinite(echelle) && echelle > 0)) return palierDe(c);
  let meilleur = 0, ecartMin = Infinity;
  for (let n = 0; n < paliersDe(c).length; n++) {
    const e = Math.abs(Math.log(echelle / echellePalier(c, n)));
    if (e < ecartMin) { ecartMin = e; meilleur = n; }
  }
  return meilleur;
}

/**
 * Vise le palier n (borné de 0 à 2) en gardant sous le point de l'écran (xEcran, yEcran) le point du monde qui y est
 * (sans point : le centre de la zone utile) ; le palier × 1 recadre la boîte entière. La vue y va en douceur (animer) ;
 * pendant une visée, le calcul part de la vue visée, et deux appels rapprochés enchaînent deux paliers.
 */
export function allerAuPalier(c, n, xEcran, yEcran) {
  if (!Number.isFinite(n)) return c;
  const palier = Math.min(paliersDe(c).length - 1, Math.max(0, Math.round(n)));
  bornerHaut(c);
  const depart = c.cible ?? c, echelle = borner(echellePalier(c, palier), c.echelleMin, maxi(c));
  let cx, cy;
  if (palier === 0) { const b = boiteDe(c); cx = b.cx; cy = b.cy; }
  else {
    const x = Number.isFinite(xEcran) ? xEcran : centreX(c), y = Number.isFinite(yEcran) ? yEcran : centreY(c);
    const k = 1 / depart.echelle - 1 / echelle;   // le point visé ne bouge pas à l'écran
    cx = depart.cx + (x - centreX(c)) * k; cy = depart.cy + (y - centreY(c)) * k;
  }
  c.palier = palier;
  return viser(c, { cx, cy, echelle });
}

/** Passe au palier voisin : `pas` > 0 vers × 2, < 0 vers × 1 (un palier par appel) ; un pas nul ou illisible ne fait rien. */
export function changerPalier(c, pas, xEcran, yEcran) {
  if (typeof pas !== 'number' || !Number.isFinite(pas) || pas === 0) return c;
  return allerAuPalier(c, palierDe(c) + Math.sign(pas), xEcran, yEcran);
}

/** Après redimensionner : le palier en cours reprend aussitôt son échelle pour le nouvel écran, autour du même centre. */
export function ajusterPalier(c) {
  bornerHaut(c);
  c.palier = palierDe(c);
  c.echelle = borner(echellePalier(c, c.palier), c.echelleMin, maxi(c));
  c.cible = null;
  return c;
}

/** Le point de l'écran est-il dans les marges de la vue (à moins de `marge` px d'un bord, ou hors de l'écran) ? */
export function dansMarges(c, xEcran, yEcran, marge = MARGE_VUE) {
  if (!Number.isFinite(xEcran) || !Number.isFinite(yEcran)) return false;
  return xEcran < marge || yEcran < marge || xEcran > c.largeurEcran - marge || yEcran > c.hauteurEcran - marge;
}

/**
 * Une sélection recadre la vue pour garder sa cible (x, y), en cellules, au-dessus de la feuille du bas, haute de
 * `hauteurFeuille` px, avec 24 px de jeu : la vue monte juste assez (en douceur), sans changer de palier.
 */
export function garderAuDessus(c, x, y, hauteurFeuille) {
  if (![x, y, hauteurFeuille].every(Number.isFinite)) return c;
  const depart = c.cible ?? c;
  const ecranY = centreY(c) + (y - depart.cy) * depart.echelle, limite = c.hauteurEcran - hauteurFeuille - JEU_FEUILLE;
  if (ecranY <= limite) return c;
  if (!montee(c)) c.avantFeuille = { cx: depart.cx, cy: depart.cy, echelle: depart.echelle, palier: c.palier };
  viser(c, { cx: depart.cx, cy: depart.cy + (ecranY - limite) / depart.echelle, echelle: depart.echelle });
  const ici = c.cible ?? c; Object.assign(c.avantFeuille, { ax: ici.cx, ay: ici.cy, ae: ici.echelle });
  return c;
}
// la vue est-elle encore où la feuille l'a montée ? Un glisser, un zoom ou une autre visée l'ont reprise au joueur
function montee(c) {
  const a = c.avantFeuille ?? null, ici = c.cible ?? c;
  return a !== null && a.palier === c.palier && ici.cx === a.ax && ici.cy === a.ay && ici.echelle === a.ae;
}
/** (T2b-4, décision 199 d) La feuille refermée, la vue qu'elle avait montée (garderAuDessus) redescend où elle était, sauf si le joueur l'a bougée entre-temps. */
export function redescendre(c) {
  const a = c.avantFeuille ?? null; if (a === null) return c;
  const rendre = montee(c); c.avantFeuille = null;
  return rendre ? viser(c, { cx: a.cx, cy: a.cy, echelle: a.echelle }) : c;
}
