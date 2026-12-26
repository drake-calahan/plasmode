// Les ajouts du J1 à la caméra (cahier du J1, § 6.6 et § 6.2 ; B1) : les paliers de zoom × 1, × 1,5 et × 2, le palier × 1
// étant l'échelle où la boîte remplit le disque (diamètre du disque en px / (2 × rayon de la boîte)), le palier le plus
// proche en échelle logarithmique, les marges de 58 px, et la cible gardée au-dessus de la feuille du bas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerCamera, redimensionner, zoomer, deplacer, versMonde, versEcran, animer,
  PALIERS, MARGE_VUE, poserBoite, echellePalier, palierProche, allerAuPalier, changerPalier, ajusterPalier, dansMarges, garderAuDessus,
} from '../src/interface/camera.js';

const proche = (a, b, tolerance = 1e-9, quoi = 'écart') => assert.ok(Math.abs(a - b) <= tolerance, `${quoi} : ${a} au lieu de ${b}`);
const BOITE = { cx: 52, cy: 52, rayon: 50 };   // la boîte d'Éveil (§ 4.1)
function eveil(largeurEcran, hauteurEcran, marges) {
  const c = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(c, largeurEcran, hauteurEcran, marges);
  return poserBoite(c, BOITE);
}
const finir = c => { for (let i = 0; i < 100 && c.cible; i++) animer(c, 0.1); return c; };

test('caméra J1 : trois paliers, des marges de 58 px', () => {
  assert.deepEqual(PALIERS, [1, 1.5, 2]);
  assert.ok(Object.isFrozen(PALIERS));
  assert.equal(MARGE_VUE, 58);
});

test('caméra J1 : le palier × 1 remplit le disque (7,07 px à 823 × 707, 7,2 px à 1 280 × 720, 3,69 px en portrait)', () => {
  const c = eveil(823, 707);
  proche(echellePalier(c, 0), 7.07, 1e-12);
  proche(echellePalier(c, 1), 7.07 * 1.5, 1e-12);
  proche(echellePalier(c, 2), 14.14, 1e-12);
  proche(echellePalier(eveil(1280, 720), 0), 7.2, 1e-12);
  // en portrait, le disque prend toute la largeur : le bandeau au-dessus, les boutons et la feuille au-dessous
  const p = eveil(369, 905, { haut: 80, bas: 456 });
  proche(echellePalier(p, 0), 3.69, 1e-12);
  // poserBoite cadre la boîte au palier × 1 : son centre au centre de la zone utile, son bord au bord du disque
  assert.equal(c.palier, 0);
  assert.equal(c.echelle, echellePalier(c, 0));
  assert.deepEqual([c.cx, c.cy], [52, 52]);
  const haut = versEcran(c, 52, 2), bas = versEcran(c, 52, 102);
  proche(haut.y, 0, 1e-9); proche(bas.y, 707, 1e-9);
  // à × 2, la cellule fait plus de 8 px en paysage, moins en portrait (la loupe de sélection s'y ouvre encore, § 6.3)
  assert.ok(echellePalier(c, 1) >= 8 && echellePalier(p, 2) < 8);
});

test('caméra J1 : + et − passent d\'un palier à l\'autre, bornés à × 1 et × 2, en gardant le point visé', () => {
  const c = eveil(823, 707);
  changerPalier(c, -1);
  assert.equal(c.palier, 0, 'déjà au plus loin');
  changerPalier(c, 1, 600, 300);
  assert.equal(c.palier, 1);
  proche(c.cible.echelle, echellePalier(c, 1), 1e-12);
  // le point du monde sous (600, 300) y reste à la fin de la visée
  const vise = versMonde({ ...c, cible: null, echelle: echellePalier(c, 0), cx: 52, cy: 52 }, 600, 300);
  finir(c);
  const apres = versEcran(c, vise.x, vise.y);
  proche(apres.x, 600, 1e-6); proche(apres.y, 300, 1e-6);
  assert.equal(c.echelle, echellePalier(c, 1));
  changerPalier(c, 1); finir(c);
  assert.equal(c.palier, 2); assert.equal(c.echelle, echellePalier(c, 2));
  changerPalier(c, 1); finir(c);
  assert.equal(c.palier, 2, 'déjà au plus près'); assert.equal(c.echelle, echellePalier(c, 2));
  // sans point, le zoom se fait autour du centre de la zone utile
  deplacer(c, -100, 40);
  const centre = { x: c.cx, y: c.cy };
  changerPalier(c, -1); finir(c);
  assert.equal(c.palier, 1);
  proche(c.cx, centre.x, 1e-9); proche(c.cy, centre.y, 1e-9);
  // revenir à × 1 recadre la boîte entière dans le disque
  changerPalier(c, -1); finir(c);
  assert.equal(c.palier, 0); assert.deepEqual([c.cx, c.cy, c.echelle], [52, 52, echellePalier(c, 0)]);
  // un pas illisible ne change rien
  for (const pas of [NaN, 0, 'x', undefined]) { changerPalier(c, pas); assert.equal(c.palier, 0); assert.equal(c.cible, null); }
});

test('caméra J1 : enchaîner les paliers pendant la visée part du palier visé, pas de l\'échelle du moment', () => {
  const c = eveil(823, 707);
  changerPalier(c, 1, 411, 353); animer(c, 0.01); changerPalier(c, 1, 411, 353);
  assert.equal(c.palier, 2);
  proche(c.cible.echelle, echellePalier(c, 2), 1e-12);
  finir(c);
  assert.equal(c.echelle, echellePalier(c, 2));
});

test('caméra J1 : le palier le plus proche se lit en échelle logarithmique', () => {
  const c = eveil(823, 707), p = [0, 1, 2].map(n => echellePalier(c, n));
  assert.equal(palierProche(c, p[0]), 0);
  assert.equal(palierProche(c, p[2] * 3), 2);
  assert.equal(palierProche(c, p[0] / 3), 0);
  // la frontière entre × 1 et × 1,5 est leur moyenne géométrique, × 1,22, pas leur moyenne, × 1,25
  const g01 = Math.sqrt(p[0] * p[1]), g12 = Math.sqrt(p[1] * p[2]);
  assert.equal(palierProche(c, g01 * 0.999), 0);
  assert.equal(palierProche(c, g01 * 1.001), 1);
  assert.equal(palierProche(c, p[0] * 1.24), 1, '× 1,24 : plus près de × 1,5 en échelle logarithmique');
  assert.equal(palierProche(c, g12 * 0.999), 1);
  assert.equal(palierProche(c, g12 * 1.001), 2);
  assert.equal(palierProche(c), 0, 'sans échelle : celle de la caméra');
  // un pincement laisse une échelle libre ; allerAuPalier(palierProche) l'y ramène
  zoomer(c, 1.6, 400, 300);
  const n = palierProche(c);
  assert.equal(n, 1);
  allerAuPalier(c, n, 400, 300); finir(c);
  assert.equal(c.echelle, p[1]);
});

test('caméra J1 : un nouvel écran garde le palier, à sa nouvelle échelle', () => {
  const c = eveil(823, 707);
  changerPalier(c, 1); finir(c);
  redimensionner(c, 1280, 720);
  ajusterPalier(c);
  assert.equal(c.palier, 1); assert.equal(c.echelle, echellePalier(c, 1)); proche(c.echelle, 10.8, 1e-12);
  assert.equal(c.cible, null);
  // un très grand écran : le palier × 2 dépasse 48 px par cellule, la borne s'y plie
  redimensionner(c, 5120, 2880); ajusterPalier(c);
  changerPalier(c, 1); finir(c);
  assert.equal(c.palier, 2); proche(c.echelle, 57.6, 1e-9);
});

test('caméra J1 : les marges de 58 px, le long des quatre bords de l\'écran', () => {
  const c = eveil(823, 707);
  for (const [x, y, dedans] of [[0, 300, true], [57.9, 300, true], [58, 300, false], [411, 353, false], [765, 300, false], [765.1, 300, true],
    [823, 300, true], [400, 57, true], [400, 58, false], [400, 649, false], [400, 649.5, true], [-5, 300, true], [900, 300, true], [NaN, 300, false]])
    assert.equal(dansMarges(c, x, y), dedans, `(${x}, ${y})`);
  // à 823 × 707, les marges des côtés sont exactement la place hors du disque, à × 1
  const gauche = versEcran(c, 2, 52), droite = versEcran(c, 102, 52);
  proche(gauche.x, 58, 1e-9); proche(droite.x, 765, 1e-9);
});

test('caméra J1 : une sélection garde sa cible au-dessus de la feuille du bas', () => {
  const c = eveil(823, 707);
  // une cible déjà au-dessus : rien ne bouge
  garderAuDessus(c, 52, 30, 200);
  assert.equal(c.cible, null);
  // une cible que la feuille couvrirait : la vue monte, la cible finit au-dessus de la feuille, avec 24 px de jeu
  garderAuDessus(c, 52, 95, 200); finir(c);
  const p = versEcran(c, 52, 95);
  assert.ok(p.y <= 707 - 200 - 24 + 1e-6, `cible à ${p.y} px`);
  proche(p.y, 707 - 200 - 24, 1e-6);
  assert.equal(c.echelle, echellePalier(c, 0), 'le palier ne change pas');
});
