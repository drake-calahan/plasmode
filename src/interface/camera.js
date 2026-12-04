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

/** Crée la caméra d'une maille de `largeur × hauteur` cellules. Le premier `redimensionner` lui fait montrer toute la maille. */
export function creerCamera({ largeur, hauteur } = {}) {
  if (!Number.isInteger(largeur) || !Number.isInteger(hauteur) || largeur < 1 || hauteur < 1)
    throw new RangeError('caméra : la maille a des dimensions entières, d\'au moins une cellule');
  const camera = { largeur, hauteur, cx: largeur / 2, cy: hauteur / 2, echelle: 0, echelleMin: 0, echelleMax: ECHELLE_MAX,
    largeurEcran: 0, hauteurEcran: 0, marges: null, cible: null };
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

/** Le point du monde (en cellules) sous un point de l'écran. */
export function versMonde(c, xEcran, yEcran) {
  return { x: c.cx + (xEcran - centreX(c)) / c.echelle, y: c.cy + (yEcran - centreY(c)) / c.echelle };
}

/** Le point de l'écran où se trouve un point du monde. */
export function versEcran(c, x, y) {
  return { x: centreX(c) + (x - c.cx) * c.echelle, y: centreY(c) + (y - c.cy) * c.echelle };
}

/** L'indice `y · largeur + x` de la cellule sous un point de l'écran, ou −1 hors de la maille. */
export function cellule(c, xEcran, yEcran) {
  const p = versMonde(c, xEcran, yEcran);
  if (!(p.x >= 0 && p.x < c.largeur && p.y >= 0 && p.y < c.hauteur)) return -1;   // NaN compris
  return Math.floor(p.y) * c.largeur + Math.floor(p.x);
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
