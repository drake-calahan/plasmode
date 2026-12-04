import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, cadrer, zoomer, deplacer, versMonde, versEcran, cellule, rayonMonde, viser, animer, projection } from '../src/interface/camera.js';
import { creerAlea } from '../src/logique/alea.js';

const proche = (a, b, tolerance = 1e-9, quoi = 'écart') => assert.ok(Math.abs(a - b) <= tolerance, `${quoi} : ${a} au lieu de ${b}`);
const borner = (v, min, max) => Math.min(max, Math.max(min, v));
// une caméra posée sur un écran
function camera(largeur, hauteur, largeurEcran, hauteurEcran, marges) {
  const c = creerCamera({ largeur, hauteur }); redimensionner(c, largeurEcran, hauteurEcran, marges); return c;
}
const telephone = () => camera(130, 130, 823, 707, { bas: 280 });   // la feuille du bas est ouverte : zone utile de 823 × 427
const bureau = () => camera(215, 90, 1920, 1080);
// l'état est fait de nombres finis, l'échelle est dans ses bornes, le centre et la cible sont dans la maille
function saine(c) {
  const nombres = [c.cx, c.cy, c.echelle, c.echelleMin, c.echelleMax, c.largeurEcran, c.hauteurEcran, ...Object.values(c.marges), ...Object.values(c.cible ?? {})];
  for (const v of nombres) assert.ok(Number.isFinite(v), `valeur non finie dans ${JSON.stringify(c)}`);
  assert.ok(c.echelleMin > 0 && c.echelleMin <= c.echelleMax, `bornes de l'échelle : ${c.echelleMin} à ${c.echelleMax}`);
  for (const v of c.cible ? [c, c.cible] : [c]) {
    assert.ok(v.echelle >= c.echelleMin && v.echelle <= c.echelleMax, `échelle ${v.echelle} hors de ${c.echelleMin} à ${c.echelleMax}`);
    assert.ok(v.cx >= 0 && v.cx <= c.largeur && v.cy >= 0 && v.cy <= c.hauteur, `centre (${v.cx}, ${v.cy}) hors de la maille`);
  }
}

test('caméra : la maille a des dimensions entières d\'au moins une cellule', () => {
  for (const dimensions of [{ largeur: 0, hauteur: 5 }, { largeur: 5, hauteur: -1 }, { largeur: 2.5, hauteur: 5 }, { largeur: NaN, hauteur: 5 }, { largeur: 5 }, { largeur: '5', hauteur: 5 }, { largeur: Infinity, hauteur: 5 }])
    assert.throws(() => creerCamera(dimensions), RangeError, JSON.stringify(dimensions));
  const c = creerCamera({ largeur: 1, hauteur: 1 }); saine(c);
  assert.deepEqual([c.largeur, c.hauteur, c.cx, c.cy, c.cible], [1, 1, 0.5, 0.5, null]);
});

test('caméra : versEcran et versMonde sont inverses l\'une de l\'autre', () => {
  const alea = creerAlea(1);
  for (const c of [telephone(), bureau(), camera(24, 16, 300, 200, { haut: 20, bas: 3, gauche: 7, droite: 31 })]) {
    for (let n = 0; n < 300; n++) {
      zoomer(c, 0.5 + 2 * alea.suivant(), alea.suivant() * c.largeurEcran, alea.suivant() * c.hauteurEcran);
      deplacer(c, 200 * alea.suivant() - 100, 200 * alea.suivant() - 100);
      const x = alea.suivant() * c.largeurEcran, y = alea.suivant() * c.hauteurEcran, m = versMonde(c, x, y), e = versEcran(c, m.x, m.y);
      proche(e.x, x); proche(e.y, y);
      const mx = alea.suivant() * c.largeur, my = alea.suivant() * c.hauteur, p = versEcran(c, mx, my), r = versMonde(c, p.x, p.y);
      proche(r.x, mx); proche(r.y, my);
    }
  }
});

test('caméra : (cx, cy) est le point du monde montré au centre de la zone utile ; une cellule y fait `echelle` pixels', () => {
  const c = camera(130, 130, 823, 707, { haut: 40, bas: 280, gauche: 10, droite: 30 });   // zone utile : x de 10 à 793, y de 40 à 427
  zoomer(c, 2, 500, 300); deplacer(c, 33, -8);
  const centre = versEcran(c, c.cx, c.cy);
  assert.deepEqual(centre, { x: (10 + 793) / 2, y: (40 + 427) / 2 });
  assert.deepEqual(versMonde(c, centre.x, centre.y), { x: c.cx, y: c.cy });
  // l'origine du monde est en haut à gauche, y vers le bas : une cellule de plus vers la droite ou vers le bas, `echelle` pixels de plus
  const a = versEcran(c, 12, 30), b = versEcran(c, 13, 31);
  proche(b.x - a.x, c.echelle); proche(b.y - a.y, c.echelle);
});

test('caméra : cadrage d\'une maille de 130 × 130 dans 823 × 707 avec une feuille du bas de 280 px', () => {
  const c = telephone();
  zoomer(c, 5, 30, 600); deplacer(c, -300, 120);                 // on regarde ailleurs, de près
  cadrer(c);
  proche(c.echelle, 0.96 * 427 / 130);                           // c'est la hauteur utile (707 − 280 = 427) qui contraint
  assert.equal(c.echelle, c.echelleMin, 'cadrer toute la maille, c\'est se mettre à l\'échelle minimale');
  assert.deepEqual([c.cx, c.cy], [65, 65]);
  const hg = versEcran(c, 0, 0), bd = versEcran(c, 130, 130);
  assert.ok(hg.x >= 0 && hg.y >= 0 && bd.x <= 823 && bd.y <= 427, 'toute la maille est visible au-dessus de la feuille');
  proche(hg.y, 0.02 * 427); proche(bd.y, 0.98 * 427);            // 4 % de marge, partagés entre le haut et le bas
  proche((hg.x + bd.x) / 2, 823 / 2); proche(bd.x - hg.x, bd.y - hg.y);   // centrée, et carrée à l'écran
  saine(c);
});

test('caméra : cadrage d\'une maille de 215 × 90 dans 1920 × 1080', () => {
  const c = bureau();
  zoomer(c, 3, 1500, 200); deplacer(c, 400, 0);
  cadrer(c);
  proche(c.echelle, 0.96 * 1920 / 215);                          // c'est la largeur qui contraint
  assert.equal(c.echelle, c.echelleMin);
  const hg = versEcran(c, 0, 0), bd = versEcran(c, 215, 90);
  proche(hg.x, 0.02 * 1920); proche(bd.x, 0.98 * 1920);
  proche((hg.y + bd.y) / 2, 540); proche(bd.y - hg.y, 90 * c.echelle);
  assert.ok(hg.y > 0 && bd.y < 1080);
  // avec un bandeau de 48 px en haut, la maille se centre dans ce qui reste
  redimensionner(c, 1920, 1080, { haut: 48 }); cadrer(c);
  proche((versEcran(c, 0, 0).y + versEcran(c, 215, 90).y) / 2, 48 + (1080 - 48) / 2);
  saine(c);
});

test('caméra : cadrer fait tenir une boîte du monde dans la zone utile avec 4 % de marge', () => {
  const c = telephone();
  cadrer(c, { x0: 20, y0: 50, x1: 60, y1: 60 });                 // 40 × 10 cellules : la largeur contraint
  proche(c.echelle, 0.96 * 823 / 40);
  assert.deepEqual([c.cx, c.cy], [40, 55]);
  const a = versEcran(c, 20, 50), b = versEcran(c, 60, 60);
  proche(a.x, 0.02 * 823); proche(b.x, 0.98 * 823); proche((a.y + b.y) / 2, 427 / 2);
  const d = telephone(); cadrer(d, { x0: 60, y0: 60, x1: 20, y1: 50 });
  assert.deepEqual(d, c, 'les coins peuvent être donnés dans l\'autre ordre');
  cadrer(c, { x0: 10, y0: 10, x1: 20, y1: 110 });                // 10 × 100 cellules : la hauteur utile contraint
  proche(c.echelle, 0.96 * 427 / 100);
  // une boîte sans étendue se regarde au plus près ; une boîte plus grande que la maille, à l'échelle minimale, centre ramené dans la maille
  cadrer(c, { x0: 30, y0: 40, x1: 30, y1: 40 });
  assert.deepEqual([c.echelle, c.cx, c.cy], [48, 30, 40]);
  cadrer(c, { x0: -500, y0: -500, x1: 100, y1: 100 });
  assert.deepEqual([c.echelle, c.cx, c.cy], [c.echelleMin, 0, 0]);
  // une boîte partielle se complète par la maille ; une boîte illisible ne change rien
  cadrer(c, { x0: 100, x1: 110 }); assert.deepEqual([c.cx, c.cy], [105, 65]); proche(c.echelle, 0.96 * 427 / 130);
  const avant = structuredClone(c);
  cadrer(c, { x0: NaN, y0: 0, x1: 10, y1: 10 }); cadrer(c, { x0: 0, y0: 0, x1: Infinity, y1: 10 }); cadrer(c, { x0: 0, y0: '3', x1: 10, y1: 10 });
  assert.deepEqual(c, avant);
});

test('caméra : une boîte qui n\'est pas un objet est illisible : cadrer n\'en fait rien', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 20, y1: 20 }); viser(c, { cx: 90 }); animer(c, 0.05);
  const avant = structuredClone(c);
  for (const boite of ['texte', '', 5, 0, NaN, true, false, [], [10, 10, 20, 20], () => {}, Symbol('boîte'), 10n]) cadrer(c, boite);
  assert.deepEqual(c, avant, 'ni la vue ni la visée n\'ont changé');
  // sans boîte (absente ou null), toute la maille ; un objet sans coin aussi, puisqu'un coin absent vient de la maille
  for (const rien of [undefined, null, {}]) {
    cadrer(c, { x0: 10, y0: 10, x1: 20, y1: 20 }); cadrer(c, rien);
    assert.deepEqual([c.cx, c.cy, c.echelle], [65, 65, c.echelleMin], String(rien));
  }
});

test('caméra : le point du monde sous le curseur ne bouge pas pendant un zoom', () => {
  const alea = creerAlea(7);
  for (const c of [telephone(), bureau()]) {
    let tenus = 0;
    for (let n = 0; n < 1000; n++) {
      const x = alea.suivant() * c.largeurEcran, y = alea.suivant() * c.hauteurEcran, facteur = 0.75 + 0.6 * alea.suivant();
      const avant = versMonde(c, x, y), echelle = c.echelle;
      zoomer(c, facteur, x, y);
      proche(c.echelle, borner(echelle * facteur, c.echelleMin, c.echelleMax));
      // tant que le centre ne bute pas contre le bord de la maille, le point n'a pas bougé (chaque axe pour lui-même)
      const apres = versMonde(c, x, y);
      if (c.cx > 0 && c.cx < c.largeur) { proche(apres.x, avant.x); tenus++; }
      if (c.cy > 0 && c.cy < c.hauteur) { proche(apres.y, avant.y); tenus++; }
      saine(c);
    }
    assert.ok(tenus > 1000, `le centre a trop souvent buté (${tenus})`);
  }
  // sans position de curseur (boutons, clavier), le zoom se fait autour du centre de la zone utile
  const c = telephone(); deplacer(c, 40, -30); zoomer(c, 2, 100, 50);
  const { cx, cy } = c;
  zoomer(c, 1.5); assert.deepEqual([c.cx, c.cy], [cx, cy]);
  zoomer(c, 0.8, NaN, undefined); assert.deepEqual([c.cx, c.cy], [cx, cy]);
});

test('caméra : l\'échelle reste entre echelleMin (toute la maille dans la zone utile) et echelleMax (48)', () => {
  const c = telephone();
  assert.equal(c.echelleMax, 48);
  proche(c.echelleMin, 0.96 * 427 / 130);
  for (let n = 0; n < 40; n++) { zoomer(c, 1.5, 100, 100); saine(c); }
  assert.equal(c.echelle, 48);
  for (let n = 0; n < 60; n++) { zoomer(c, 1 / 1.5, 700, 600); saine(c); }
  assert.equal(c.echelle, c.echelleMin);
  zoomer(c, 1e300, 5, 5); assert.equal(c.echelle, 48);
  zoomer(c, 1e-300, 5, 5); assert.equal(c.echelle, c.echelleMin);
  // un facteur nul, négatif ou illisible n'est pas un zoom
  const avant = structuredClone(c);
  for (const facteur of [0, -2, NaN, Infinity, -Infinity, undefined, null, '2']) zoomer(c, facteur, 10, 10);
  assert.deepEqual(c, avant);
});

test('caméra : echelleMax est la borne que suivent zoomer, cadrer, viser, animer et redimensionner', () => {
  const c = telephone();
  c.echelleMax = 10;                                             // une vue qui ne s'approche pas à plus de 10 px par cellule
  for (let n = 0; n < 50; n++) zoomer(c, 1.5, 400, 300);
  assert.equal(c.echelle, 10, 'zoomer'); saine(c);
  cadrer(c, { x0: 30, y0: 30, x1: 31, y1: 31 }); assert.equal(c.echelle, 10, 'cadrer');
  cadrer(c); viser(c, { cx: 30, echelle: 1000 }); assert.equal(c.cible.echelle, 10, 'viser');
  while (c.cible) animer(c, 1 / 60);
  assert.equal(c.echelle, 10, 'animer'); saine(c);
  // un écran assez grand pour montrer toute la maille à plus de 10 px par cellule : echelleMin s'arrête à echelleMax
  redimensionner(c, 4000, 4000); assert.deepEqual([c.echelleMin, c.echelle, c.echelleMax], [10, 10, 10]); saine(c);
  // et plus près que 48, si on le veut
  const d = telephone(); d.echelleMax = 64;
  zoomer(d, 1e9, 400, 300); assert.equal(d.echelle, 64); saine(d);
});

test('caméra : à la borne, zoomer encore ne fait rien glisser ; un facteur qui dépasse la borne garde le point sous le curseur', () => {
  const c = telephone();
  cadrer(c, { x0: 60, y0: 62, x1: 70, y1: 71 }); zoomer(c, 100, 411.5, 213.5);
  assert.equal(c.echelle, 48);
  const auPlusPres = structuredClone(c);
  for (const [x, y] of [[0, 0], [823, 427], [137.3, 401.9], [-50, 900], [411.5, 213.5]]) { zoomer(c, 1.7, x, y); zoomer(c, 1e9, x, y); assert.deepEqual(c, auPlusPres); }
  cadrer(c); deplacer(c, 17.3, -9.1);
  const auPlusLoin = structuredClone(c);
  for (const [x, y] of [[0, 0], [823, 427], [137.3, 401.9], [-50, 900]]) { zoomer(c, 0.6, x, y); zoomer(c, 1e-9, x, y); assert.deepEqual(c, auPlusLoin); }
  // de 30 à 48 px par cellule avec un facteur 4 : l'échelle s'arrête à 48 et le point visé n'a pas glissé pour autant
  cadrer(c, { x0: 60, y0: 60, x1: 70, y1: 70 }); zoomer(c, 30 / c.echelle, 411.5, 213.5); proche(c.echelle, 30);
  const avant = versMonde(c, 650, 120);
  zoomer(c, 4, 650, 120);
  assert.equal(c.echelle, 48);
  const apres = versMonde(c, 650, 120); proche(apres.x, avant.x); proche(apres.y, avant.y);
  // de même vers le bas : de 4 px par cellule à l'échelle minimale
  zoomer(c, 4 / c.echelle, 411.5, 213.5);
  const loin = versMonde(c, 500, 250);
  zoomer(c, 0.1, 500, 250);
  assert.equal(c.echelle, c.echelleMin);
  const plusLoin = versMonde(c, 500, 250); proche(plusLoin.x, loin.x); proche(plusLoin.y, loin.y);
});

test('caméra : déplacer fait suivre le doigt au monde, et le centre de la zone utile reste dans la maille', () => {
  const c = telephone(); zoomer(c, 4, 411.5, 213.5);
  const avant = versMonde(c, 300, 200);
  deplacer(c, 37, -21);
  const apres = versMonde(c, 337, 179);                          // le point qui était sous le doigt l'a suivi
  proche(apres.x, avant.x); proche(apres.y, avant.y);
  deplacer(c, 1e6, 0); assert.equal(c.cx, 0);
  deplacer(c, -1e7, 0); assert.equal(c.cx, 130);
  deplacer(c, 0, 1e6); assert.equal(c.cy, 0);
  deplacer(c, 0, -1e7); assert.equal(c.cy, 130);
  deplacer(c, 1e308, 1e308); assert.deepEqual([c.cx, c.cy], [0, 0]);
  saine(c);
  const fige = structuredClone(c);
  deplacer(c, NaN, 5); deplacer(c, 5, Infinity); deplacer(c, undefined, 5); deplacer(c, 5); deplacer(c, '5', 5);
  assert.deepEqual(c, fige, 'un déplacement illisible ne déplace rien');
});

test('caméra : cellule rend l\'indice y · largeur + x de la cellule sous le point, −1 hors de la maille', () => {
  const c = camera(24, 16, 480, 320);                            // 19,2 px par cellule, maille centrée
  for (const [x, y] of [[0, 0], [23, 0], [0, 15], [23, 15], [7, 9], [12, 8]]) {
    const p = versEcran(c, x + 0.5, y + 0.5);
    assert.equal(cellule(c, p.x, p.y), y * 24 + x);
    assert.equal(cellule(c, p.x - 0.49 * c.echelle, p.y + 0.49 * c.echelle), y * 24 + x, 'toute la surface de la cellule');
  }
  const hg = versEcran(c, 0, 0), bd = versEcran(c, 24, 16);
  assert.equal(cellule(c, hg.x + 0.01, hg.y + 0.01), 0);
  assert.equal(cellule(c, bd.x - 0.01, bd.y - 0.01), 16 * 24 - 1);
  for (const [x, y] of [[hg.x - 0.01, hg.y + 5], [hg.x + 5, hg.y - 0.01], [bd.x + 0.01, bd.y - 5], [bd.x - 5, bd.y + 0.01], [-1e9, 0], [0, 1e9], [NaN, 5], [5, NaN], [Infinity, 5]])
    assert.equal(cellule(c, x, y), -1, `(${x}, ${y})`);
  // toujours vrai après un zoom et un déplacement
  zoomer(c, 2.3, 100, 250); deplacer(c, -60, 45);
  const p = versEcran(c, 17.25, 3.75); assert.equal(cellule(c, p.x, p.y), 3 * 24 + 17);
});

test('caméra : rayonMonde convertit des pixels en cellules', () => {
  const c = telephone();
  proche(rayonMonde(c, 14), 14 / c.echelle);
  zoomer(c, 3, 400, 200);
  proche(rayonMonde(c, 14), 14 / c.echelle);
  assert.equal(rayonMonde(c, 0), 0);
  assert.equal(rayonMonde(c, c.echelle), 1);
});

test('caméra : animer donne le même résultat en 1 pas de 0,1 s qu\'en 10 pas de 0,01 s', () => {
  const a = telephone(), b = telephone();
  for (const c of [a, b]) { cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 }); viser(c, { cx: 100, cy: 90, echelle: 40 }); }
  const depart = structuredClone(a);
  assert.equal(animer(a, 0.1), true);
  for (let n = 0; n < 10; n++) assert.equal(animer(b, 0.01), true);
  proche(a.cx, b.cx); proche(a.cy, b.cy); proche(a.echelle, b.echelle);
  assert.ok(a.cible && b.cible, 'la visée est encore en cours');
  assert.ok(a.cx > depart.cx && a.cx < 100 && a.cy > depart.cy && a.cy < 90 && a.echelle > depart.echelle && a.echelle < 40);
  // de même en découpant le temps n'importe comment
  const c = telephone(), alea = creerAlea(3); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 }); viser(c, { cx: 100, cy: 90, echelle: 40 });
  let reste = 0.1; while (reste > 0) { const pas = Math.min(reste, 0.03 * alea.suivant()); animer(c, pas); reste -= pas; }
  proche(c.cx, a.cx); proche(c.cy, a.cy); proche(c.echelle, a.echelle);
});

test('caméra : la visée approche sa cible avec une constante de temps de 0,12 s', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  const { cx, cy, echelle } = c;                                 // (25, 25)
  viser(c, { cx: 100, cy: 90, echelle: 40 });
  assert.deepEqual([c.cx, c.cy, c.echelle], [cx, cy, echelle], 'viser ne bouge rien : c\'est animer qui avance');
  animer(c, 0.12);
  proche(c.cx, 100 - 75 * Math.exp(-1)); proche(c.cy, 90 - 65 * Math.exp(-1));   // il reste 1/e de l'écart
  proche(c.echelle, 40 * (echelle / 40) ** Math.exp(-1));        // l'échelle approche en proportion
  // le temps ne compte que s'il avance
  const fige = structuredClone(c);
  for (const secondes of [0, -1, NaN, undefined, null, -Infinity]) assert.equal(animer(c, secondes), false);
  assert.deepEqual(c, fige);
  // un temps énorme mène droit à la cible
  assert.equal(animer(c, Infinity), true);
  assert.deepEqual([c.cx, c.cy, c.echelle, c.cible], [100, 90, 40, null]);
  viser(c, { cx: 3, cy: 4, echelle: 10 }); animer(c, 1e300);
  assert.deepEqual([c.cx, c.cy, c.echelle, c.cible], [3, 4, 10, null]);
});

test('caméra : la visée s\'arrête net quand l\'écart passe sous un demi-pixel', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  const e = c.echelle, x = c.cx;
  viser(c, { cx: x + 0.6 / e });                                 // 0,6 pixel : pas encore
  assert.equal(animer(c, 1e-6), true); assert.ok(c.cible); assert.ok(c.cx > x && c.cx < x + 0.6 / e);
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { cx: x + 0.4 / e });                                 // 0,4 pixel : on y est
  assert.equal(animer(c, 1e-6), true);
  assert.deepEqual([c.cx, c.cible], [x + 0.4 / e, null]);
  assert.equal(animer(c, 0.016), false, 'au repos, animer ne fait plus rien');
  // l'échelle compte aussi : l'écart se mesure là où il est le plus grand, au coin de l'écran le plus loin du centre de
  // la zone utile (ici à 411,5 px de lui en largeur et 493,5 px en hauteur, soit 642,6 px)
  const coin = Math.hypot(411.5, 493.5);
  viser(c, { echelle: e * (1 + 0.6 / 493.5) }); animer(c, 1e-6); assert.ok(c.cible);
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { echelle: e * (1 + 0.4 / 493.5) }); animer(c, 1e-6); assert.ok(c.cible, 'le bord du bas bouge de 0,4 px, mais le coin de 0,52 px');
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { echelle: e * (1 + 0.6 / coin) }); animer(c, 1e-6); assert.ok(c.cible);
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { echelle: e * (1 + 0.4 / coin) }); animer(c, 1e-6); assert.equal(c.cible, null); assert.equal(c.echelle, e * (1 + 0.4 / coin));
  // une approche complète : l'écart ne fait que diminuer, puis la caméra est exactement sur sa cible
  viser(c, { cx: 100, cy: 100, echelle: 30 });
  let images = 0, ecart = Infinity;
  while (animer(c, 1 / 60)) {
    images++; assert.ok(images < 600, 'la visée ne finit pas');
    const reste = Math.hypot(c.cx - 100, c.cy - 100) * 30 + Math.abs(30 / c.echelle - 1) * 493.5;
    assert.ok(reste < ecart, 'l\'écart ne diminue pas'); ecart = reste; saine(c);
  }
  assert.deepEqual([c.cx, c.cy, c.echelle, c.cible], [100, 100, 30, null]);
  assert.ok(images > 30 && images < 100, `${images} images à 60 par seconde`);
});

test('caméra : l\'écart de la visée est une distance à l\'écran : en diagonale, il compte pour sa vraie longueur', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  const e = c.echelle, { cx, cy } = c;
  viser(c, { cx: cx + 0.45 / e, cy: cy + 0.45 / e });            // 0,45 px sur chaque axe : 0,64 px en diagonale, pas encore
  animer(c, 1e-6); assert.ok(c.cible, 'la vue sauterait de 0,64 px');
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { cx: cx + 0.35 / e, cy: cy - 0.35 / e });            // 0,35 px sur chaque axe : 0,49 px, on y est
  animer(c, 1e-6); assert.deepEqual([c.cx, c.cy, c.cible], [cx + 0.35 / e, cy - 0.35 / e, null]);
  // visées tirées au sort (marges comprises) : à l'image où la visée s'arrête, aucun point de l'écran ne saute de plus
  // d'un demi-pixel entre la place où l'amorti l'aurait mis et sa place finale. Le saut est affine dans la position du
  // point : il est le plus grand à un coin de l'écran.
  const alea = creerAlea(42);
  let arrets = 0;
  for (let n = 0; n < 3000; n++) {
    const L = 20 + alea.entier(300), H = 20 + alea.entier(300), W = 300 + alea.entier(1700), Hh = 300 + alea.entier(1100);
    const v = camera(L, H, W, Hh, { haut: alea.entier(80), bas: alea.entier(300), gauche: alea.entier(50), droite: alea.entier(50) });
    zoomer(v, Math.exp(3 * alea.suivant()), alea.suivant() * W, alea.suivant() * Hh);
    viser(v, { cx: alea.suivant() * L, cy: alea.suivant() * H, echelle: v.echelleMin * Math.exp(3 * alea.suivant()) });
    const but = v.cible, pas = 1 / (20 + alea.entier(130)), k = Math.exp(-pas / 0.12);
    for (let image = 0; v.cible; image++) {
      assert.ok(image < 10000, 'la visée ne finit pas');
      const avant = { ...v };
      animer(v, pas);
      if (v.cible) continue;
      const amortie = { ...avant, cx: but.cx + (avant.cx - but.cx) * k, cy: but.cy + (avant.cy - but.cy) * k, echelle: avant.echelle * (but.echelle / avant.echelle) ** (1 - k) };
      for (const [x, y] of [[0, 0], [W, 0], [0, Hh], [W, Hh]]) {
        const m = versMonde(amortie, x, y), p = versEcran(v, m.x, m.y);
        assert.ok(Math.hypot(p.x - x, p.y - y) < 0.5 + 1e-9, `visée ${n} : le coin (${x}, ${y}) saute de ${Math.hypot(p.x - x, p.y - y)} px`);
      }
      arrets++;
    }
  }
  assert.equal(arrets, 3000);
});

test('caméra : animer rend vrai si la vue a bougé (il faut redessiner), et seulement alors', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  const fige = structuredClone(c);
  viser(c, { cx: c.cx, cy: c.cy, echelle: c.echelle });          // la cible est la vue du moment
  assert.equal(animer(c, 0.016), false, 'rien n\'a bougé : rien à redessiner');
  assert.deepEqual(c, fige, 'la visée, déjà au but, est finie sans rien changer');
  // une visée en cours bouge la vue à chaque image, jusqu'à celle qui la pose sur sa cible
  viser(c, { cx: 60, echelle: 20 });
  let avant = { ...c }, images = 0;
  while (animer(c, 1 / 60)) {
    assert.ok(c.cx !== avant.cx || c.cy !== avant.cy || c.echelle !== avant.echelle, `image ${images} : vrai sans que la vue bouge`);
    avant = { ...c }; images++;
  }
  assert.deepEqual([c.cx, c.echelle, c.cible], [60, 20, null]);
  assert.ok(images > 10, `${images} images`);
});

test('caméra : viser borne sa cible et garde ce qui n\'est pas précisé', () => {
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { cx: -20, cy: 500, echelle: 1000 });
  assert.deepEqual(c.cible, { cx: 0, cy: 130, echelle: 48 });
  viser(c, { echelle: 0.001 });                                  // la cible en cours garde son centre
  assert.deepEqual(c.cible, { cx: 0, cy: 130, echelle: c.echelleMin });
  viser(c, { cx: 50 });
  assert.deepEqual(c.cible, { cx: 50, cy: 130, echelle: c.echelleMin });
  cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });                 // plus de cible : ce qui manque vient de la vue du moment
  viser(c, { cy: 70 });
  assert.deepEqual(c.cible, { cx: 25, cy: 70, echelle: c.echelle });
  viser(c, { cx: NaN, cy: Infinity, echelle: 'x' });             // des valeurs illisibles ne précisent rien
  assert.deepEqual(c.cible, { cx: 25, cy: 70, echelle: c.echelle });
  for (const rien of [undefined, null, {}]) { cadrer(c); viser(c, rien); assert.deepEqual(c.cible, { cx: 65, cy: 65, echelle: c.echelle }); }
  // une caméra se vise elle-même : on peut cadrer une copie, puis y aller en douceur
  const but = cadrer({ ...c }, { x0: 80, y0: 80, x1: 100, y1: 90 });
  viser(c, but);
  assert.deepEqual(c.cible, { cx: 90, cy: 85, echelle: but.echelle });
  assert.deepEqual([c.cx, c.cy], [65, 65]);
});

test('caméra : un geste direct annule la visée', () => {
  for (const geste of [c => deplacer(c, 10, 0), c => deplacer(c, 0, 0), c => zoomer(c, 1.1, 50, 50), c => zoomer(c, 1, 50, 50), c => cadrer(c)]) {
    const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
    viser(c, { cx: 100, cy: 90, echelle: 40 }); animer(c, 0.05);
    assert.ok(c.cible);
    geste(c);
    assert.equal(c.cible, null);
    const fige = structuredClone(c);
    assert.equal(animer(c, 1), false); assert.deepEqual(c, fige, 'la caméra reste là où le geste l\'a laissée');
  }
  // la visée interrompue : le geste part de là où la caméra en était, pas de la cible
  const c = telephone(); cadrer(c, { x0: 10, y0: 10, x1: 40, y1: 40 });
  viser(c, { cx: 100 }); animer(c, 0.05);
  const enRoute = c.cx; assert.ok(enRoute > 25 && enRoute < 100);
  deplacer(c, -c.echelle, 0);                                    // le monde glisse d'une cellule vers la gauche
  proche(c.cx, enRoute + 1);
  // un geste illisible n'en est pas un : la visée continue
  viser(c, { cx: 100 }); zoomer(c, NaN, 5, 5); deplacer(c, NaN, 0); cadrer(c, { x0: NaN });
  assert.deepEqual(c.cible, { cx: 100, cy: c.cy, echelle: c.echelle });
});

test('caméra : redimensionner garde le point regardé au centre de la zone utile et rétablit les bornes', () => {
  const c = camera(130, 130, 823, 707);                          // feuille fermée
  assert.deepEqual([c.cx, c.cy], [65, 65]);
  proche(c.echelle, 0.96 * 707 / 130, 1e-12, 'à la création, la vue montre toute la maille');
  zoomer(c, 3, 200, 300);
  const { cx, cy, echelle } = c;
  redimensionner(c, 823, 707, { bas: 280 });                     // la feuille s'ouvre
  assert.deepEqual([c.cx, c.cy, c.echelle], [cx, cy, echelle]);
  assert.deepEqual(versEcran(c, cx, cy), { x: 411.5, y: 213.5 });
  proche(c.echelleMin, 0.96 * 427 / 130);
  assert.deepEqual(c.marges, { haut: 0, bas: 280, gauche: 0, droite: 0 });
  // l'écran grandit : l'échelle minimale monte et emmène l'échelle avec elle ; il rétrécit : l'échelle ne bouge pas
  cadrer(c); redimensionner(c, 1646, 1414);
  proche(c.echelleMin, 0.96 * 1414 / 130); assert.equal(c.echelle, c.echelleMin);
  const grande = c.echelle; redimensionner(c, 823, 707);
  assert.equal(c.echelle, grande); proche(c.echelleMin, 0.96 * 707 / 130);
  // la cible d'une visée en cours suit les nouvelles bornes, sans être annulée
  viser(c, { cx: 10, echelle: 0 }); assert.equal(c.cible.echelle, c.echelleMin);
  redimensionner(c, 1646, 1414);
  assert.deepEqual(c.cible, { cx: 10, cy: c.cy, echelle: c.echelleMin });
  // une maille minuscule sur un grand écran : l'échelle minimale ne dépasse pas l'échelle maximale
  const petite = camera(3, 3, 1920, 1080);
  assert.deepEqual([petite.echelleMin, petite.echelle, petite.echelleMax], [48, 48, 48]);
  zoomer(petite, 3, 5, 5); zoomer(petite, 0.2, 900, 5); assert.equal(petite.echelle, 48); saine(petite);
});

test('caméra : la projection envoie le monde dans l\'espace de la carte graphique, y vers le haut, l\'origine sur un pixel physique', () => {
  const c = camera(130, 130, 823, 707, { haut: 40, bas: 280 });
  zoomer(c, 2.5, 300, 100); deplacer(c, -40.3, 25.7);
  // l'écran en pixels CSS d'après la projection : clip = monde × s + t, y vers le haut dans l'espace de la carte graphique
  const ecran = (p, x, y) => ({ x: (x * p.sx + p.tx + 1) / 2 * 823, y: (1 - (y * p.sy + p.ty)) / 2 * 707 });
  for (const densite of [1, 2, 2.625, 3.5]) {
    const p = projection(c, densite);
    assert.deepEqual(Object.keys(p).sort(), ['sx', 'sy', 'tx', 'ty']);
    proche(p.sx, 2 * c.echelle / 823, 1e-12); proche(p.sy, -2 * c.echelle / 707, 1e-12);   // une cellule fait `echelle` pixels CSS
    // la toile compte Math.round(823 × densite) × Math.round(707 × densite) pixels physiques (2 160 × 1 856 à la densité
    // 2,625) : l'origine du monde y tombe sur un pixel entier...
    const parCssX = Math.round(823 * densite) / 823, parCssY = Math.round(707 * densite) / 707;   // pixels de la toile par pixel CSS
    const origine = ecran(p, 0, 0);
    proche(origine.x * parCssX, Math.round(origine.x * parCssX), 1e-6); proche(origine.y * parCssY, Math.round(origine.y * parCssY), 1e-6);
    // ... et chaque point du monde est à moins d'un demi-pixel de la toile de là où versEcran le place
    for (const [x, y] of [[0, 0], [130, 130], [64.2, 17.9], [-3, 140]]) {
      const e = versEcran(c, x, y), q = ecran(p, x, y);
      assert.ok(Math.abs(q.x - e.x) * parCssX <= 0.5 + 1e-9 && Math.abs(q.y - e.y) * parCssY <= 0.5 + 1e-9, `densité ${densite}, (${x}, ${y})`);
    }
  }
  // quand la vue glisse, l'image glisse d'un nombre entier de pixels de la toile sans changer d'échelle : la peau ne scintille pas
  const avant = projection(c, 2.625);
  deplacer(c, 0.37, -0.81);
  const apres = projection(c, 2.625), pas = (ecran(apres, 0, 0).x - ecran(avant, 0, 0).x) * Math.round(823 * 2.625) / 823;
  assert.deepEqual([apres.sx, apres.sy], [avant.sx, avant.sy]);
  proche(pas, Math.round(pas), 1e-6);
  // une densité absente, illisible ou absurde compte pour 1
  for (const densite of [undefined, 0, -2, NaN, Infinity, '2', 1e6, 1e-6, 5e-324]) assert.deepEqual(projection(c, densite), projection(c, 1), String(densite));
  for (const densite of [0.25, 10]) assert.notDeepEqual(projection(c, densite), projection(c, 1), `densité ${densite} prise en compte`);
});

test('caméra : la toile compte un nombre entier de pixels physiques, Math.round(largeurEcran × densité) : l\'origine du monde tombe sur l\'un d\'eux', () => {
  // 823 px CSS à la densité 2,625 font une toile de 2 160 pixels (pas 2 160,375) ; 707 px CSS en font 1 856 (pas 1 855,875)
  const alea = creerAlea(5);
  for (const densite of [1, 1.25, 2, 2.625, 2.75, 3, 3.5, 0.6]) {
    const toileX = Math.round(823 * densite), toileY = Math.round(707 * densite);
    const pixel = (p, x, y) => ({ x: (x * p.sx + p.tx + 1) / 2 * toileX, y: (1 - (y * p.sy + p.ty)) / 2 * toileY });   // en pixels de la toile
    const vues = [c => { zoomer(c, 2.5, 300, 100); deplacer(c, -40.3, 25.7); },
      c => { cadrer(c, { x0: 125, y0: 125, x1: 130, y1: 130 }); zoomer(c, 100, 411, 213); },   // au plus près, au bout de la maille : l'origine est à 15 000 pixels
      ...Array.from({ length: 50 }, () => { const f = Math.exp(3 * alea.suivant()), x = 823 * alea.suivant(), y = 427 * alea.suivant(), dx = 2000 * alea.suivant() - 1000, dy = 2000 * alea.suivant() - 1000; return c => { zoomer(c, f, x, y); deplacer(c, dx, dy); }; })];
    for (const vue of vues) {
      const c = telephone(); vue(c);
      const p = projection(c, densite), o = pixel(p, 0, 0);
      proche(o.x, Math.round(o.x), 1e-6, `densité ${densite} : origine en x`); proche(o.y, Math.round(o.y), 1e-6, `densité ${densite} : origine en y`);
      proche(p.sx, 2 * c.echelle / 823, 1e-12); proche(p.sy, -2 * c.echelle / 707, 1e-12);   // une cellule fait toujours `echelle` pixels CSS
      // chaque point du monde reste à moins d'un demi-pixel de la toile de là où versEcran le place
      for (const [x, y] of [[0, 0], [130, 130], [64.2, 17.9], [c.cx, c.cy]]) {
        const e = versEcran(c, x, y), q = pixel(p, x, y);
        assert.ok(Math.abs(q.x - e.x * toileX / 823) <= 0.5 + 1e-6 && Math.abs(q.y - e.y * toileY / 707) <= 0.5 + 1e-6, `densité ${densite}, (${x}, ${y})`);
      }
      // la vue glisse d'une fraction de pixel : l'image glisse d'un nombre entier de pixels de la toile, à la même échelle
      deplacer(c, 0.37, -0.81);
      const r = projection(c, densite), b = pixel(r, 0, 0);
      assert.deepEqual([r.sx, r.sy], [p.sx, p.sy]);
      proche(b.x - o.x, Math.round(b.x - o.x), 1e-6); proche(b.y - o.y, Math.round(b.y - o.y), 1e-6);
    }
  }
});

test('caméra : zone utile nulle ou marges plus grandes que l\'écran : ni division par zéro, ni NaN', () => {
  const preparations = {
    'jamais redimensionnée': () => {},
    'écran nul': c => redimensionner(c, 0, 0),
    'marges plus hautes que l\'écran': c => redimensionner(c, 823, 707, { haut: 400, bas: 400 }),
    'marges plus grandes que l\'écran dans les deux sens': c => redimensionner(c, 823, 707, { haut: 800, bas: 800, gauche: 900, droite: 900 }),
    'hauteur utile exactement nulle': c => redimensionner(c, 100, 100, { haut: 50, bas: 50 }),
    'zone utile de 2 × 2, plus petite que ses marges': c => redimensionner(c, 30, 20, { haut: 9, bas: 9, gauche: 14, droite: 14 }),
    'dimensions illisibles': c => redimensionner(c, NaN, -5, { haut: NaN, bas: Infinity, gauche: -3, droite: '4' }),
    'dimensions démesurées': c => redimensionner(c, 1e308, Number.MAX_VALUE, { haut: 1e300, gauche: 1e308 }),
    'marges nulles': c => redimensionner(c, 823, 707, null),
  };
  const finis = (objet, quoi) => { for (const [cle, v] of Object.entries(objet)) assert.ok(Number.isFinite(v), `${quoi}.${cle} = ${v}`); };
  for (const [nom, preparer] of Object.entries(preparations)) {
    const c = creerCamera({ largeur: 130, hauteur: 130 }); preparer(c);
    const gestes = [() => {}, () => cadrer(c), () => cadrer(c, { x0: 3, y0: 4, x1: 30, y1: 9 }), () => cadrer(c, { x0: 5, y0: 5, x1: 5, y1: 5 }), () => zoomer(c, 2, 10, 10),
      () => zoomer(c, 0.01, 5, 5), () => zoomer(c, 1e9), () => deplacer(c, 30, -12), () => deplacer(c, -1e4, 1e4), () => viser(c, { cx: 3, cy: 4, echelle: 20 }),
      () => animer(c, 0.016), () => animer(c, 10), () => viser(c, { echelle: 0 }), () => animer(c, 0.05)];
    for (const geste of gestes) {
      geste(); saine(c);
      finis(versMonde(c, 10, 20), `${nom} : versMonde`); finis(versEcran(c, 5, 7), `${nom} : versEcran`); finis(projection(c, 2), `${nom} : projection`);
      const i = cellule(c, 10, 20); assert.ok(Number.isInteger(i) && i >= -1 && i < 130 * 130, `${nom} : cellule ${i}`);
      assert.ok(Number.isFinite(rayonMonde(c, 14)), `${nom} : rayonMonde`);
      const p = versMonde(c, 10, 20), e = versEcran(c, p.x, p.y); proche(e.x, 10, 1e-6, nom); proche(e.y, 20, 1e-6, nom);
    }
    // l'écran revient : la caméra montre de nouveau toute la maille, comme si de rien n'était
    cadrer(c); redimensionner(c, 823, 707, { bas: 280 }); cadrer(c);
    assert.deepEqual(c, cadrer(telephone()), nom);
  }
  // des marges qui se croisent : le centre de la zone utile est à mi-chemin entre elles
  const c = camera(130, 130, 100, 100, { gauche: 80, droite: 60 });
  assert.equal(versEcran(c, c.cx, c.cy).x, (80 + 40) / 2);
});

test('caméra : une maille plus petite que l\'écran dans un sens et plus grande dans l\'autre', () => {
  const c = bureau();
  zoomer(c, 1.2, 960, 540);                                      // 2 212 px de large pour 1 920, 926 px de haut pour 1 080
  const hg = versEcran(c, 0, 0), bd = versEcran(c, 215, 90);
  assert.ok(bd.x - hg.x > 1920 && bd.y - hg.y < 1080);
  // au-dessus et au-dessous de la maille, le vide : aucune cellule ; sur les côtés, la maille déborde de l'écran
  assert.equal(cellule(c, 960, hg.y - 1), -1); assert.equal(cellule(c, 960, bd.y + 1), -1);
  assert.notEqual(cellule(c, 0, 540), -1); assert.notEqual(cellule(c, 1919, 540), -1);
  // chaque axe bute pour lui-même : le centre de la zone utile ne sort de la maille ni dans le sens qui déborde, ni dans l'autre
  deplacer(c, -1e5, -1e5); assert.deepEqual([c.cx, c.cy], [215, 90]);
  deplacer(c, 1e5, 1e5); assert.deepEqual([c.cx, c.cy], [0, 0]);
  deplacer(c, -100, 0); proche(c.cx, 100 / c.echelle); assert.equal(c.cy, 0);
  deplacer(c, 0, -50); proche(c.cy, 50 / c.echelle);
  // zoom autour d'un point du vide, sous la maille : le point reste sous le curseur tant que le centre n'a pas buté
  cadrer(c); zoomer(c, 1.2, 960, 540);
  const y = versEcran(c, 0, 90).y + 30, avant = versMonde(c, 700, y);
  assert.ok(avant.y > 90);
  zoomer(c, 1.1, 700, y);
  const apres = versMonde(c, 700, y); proche(apres.x, avant.x); proche(apres.y, avant.y);
  // à la borne de l'échelle, le zoom s'arrête, et le centre avec lui, avant le bord : rien ne glisse
  for (let n = 0; n < 30; n++) zoomer(c, 1.3, 700, y);
  assert.equal(c.echelle, 48); assert.ok(c.cy > 80 && c.cy < 90, `centre arrêté à ${c.cy}`);
  // en zoomant sur un point loin dans le vide, le centre voudrait sortir de la maille : il s'arrête au bord
  cadrer(c); zoomer(c, 1.2, 960, 540); deplacer(c, 0, -400);      // le bas de la maille remonte vers le milieu de l'écran
  assert.ok(versMonde(c, 700, 1000).y > 110);
  zoomer(c, 1.3, 700, 1000); assert.equal(c.cy, 90);
  for (let n = 0; n < 30; n++) zoomer(c, 1.3, 700, 1000);
  assert.equal(c.cy, 90); assert.equal(c.echelle, 48); saine(c);
  // et le cadrage de toute la maille la montre entière, centrée, dans le sens où elle est petite comme dans l'autre
  cadrer(c);
  const a = versEcran(c, 0, 0), b = versEcran(c, 215, 90);
  assert.ok(a.x >= 0 && a.y >= 0 && b.x <= 1920 && b.y <= 1080);
  proche((a.x + b.x) / 2, 960); proche((a.y + b.y) / 2, 540);
});

test('caméra : l\'état est simple et se copie ; chaque fonction qui le modifie le rend', () => {
  const c = telephone(); zoomer(c, 2, 100, 100); viser(c, { cx: 10, cy: 20, echelle: 30 });
  assert.deepEqual(JSON.parse(JSON.stringify(c)), c, 'rien que des nombres finis, des objets simples et null');
  const copie = structuredClone(c), superficielle = { ...c };
  animer(c, 0.05); redimensionner(c, 400, 300, { haut: 10 }); viser(c, { cx: 99 }); deplacer(c, 50, 50);
  assert.deepEqual(superficielle, copie, 'marges et cible sont remplacées, jamais modifiées en place : une copie superficielle suffit');
  animer(copie, 0.05); assert.notDeepEqual(copie, superficielle);
  assert.equal(redimensionner(c, 640, 480), c); assert.equal(cadrer(c), c); assert.equal(zoomer(c, 2, 0, 0), c);
  assert.equal(deplacer(c, 1, 1), c); assert.equal(viser(c, { cx: 1 }), c);
});

test('caméra : essai aléatoire (2 000 suites de gestes, valeurs folles comprises) : l\'état reste sain', () => {
  const alea = creerAlea(2026);
  const folles = [NaN, Infinity, -Infinity, 0, -0, -1, 1e308, -1e308, 1e-320, undefined, null, 'x', '12'];
  const folle = () => folles[alea.entier(folles.length)];
  const nombre = max => alea.suivant() < 0.15 ? folle() : (1.5 * alea.suivant() - 0.25) * max;
  for (let suite = 0; suite < 2000; suite++) {
    const L = 1 + alea.entier(300), H = 1 + alea.entier(300), c = creerCamera({ largeur: L, hauteur: H });
    for (let n = 0; n < 30; n++) {
      switch (alea.entier(7)) {
        case 0: redimensionner(c, nombre(2000), nombre(2000), alea.suivant() < 0.2 ? undefined : { haut: nombre(600), bas: nombre(600), gauche: nombre(600), droite: nombre(600) }); break;
        case 1: cadrer(c, alea.suivant() < 0.3 ? undefined : { x0: nombre(L), y0: nombre(H), x1: nombre(L), y1: nombre(H) }); break;
        case 2: zoomer(c, alea.suivant() < 0.2 ? folle() : 0.2 + 3 * alea.suivant(), nombre(2000), nombre(2000)); break;
        case 3: deplacer(c, nombre(3000), nombre(3000)); break;
        case 4: viser(c, { cx: nombre(L), cy: nombre(H), echelle: nombre(60) }); break;
        case 5: animer(c, alea.suivant() < 0.2 ? folle() : 0.3 * alea.suivant()); break;
        default: {
          const x = 2000 * alea.suivant(), y = 2000 * alea.suivant(), m = versMonde(c, x, y), e = versEcran(c, m.x, m.y);
          assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y));
          proche(e.x, x, 1e-6); proche(e.y, y, 1e-6);
          const i = cellule(c, x, y);
          assert.ok(Number.isInteger(i) && i >= -1 && i < L * H);
          if (i >= 0) assert.ok(Math.floor(m.x) === i % L && Math.floor(m.y) === Math.floor(i / L));
          assert.ok(rayonMonde(c, 14) > 0 && Number.isFinite(rayonMonde(c, 14)));
          for (const v of Object.values(projection(c, nombre(4)))) assert.ok(Number.isFinite(v));
        }
      }
      saine(c);
    }
  }
});

test('caméra : echelleMax abaissé pendant une visée : la visée finit, dans la nouvelle borne', () => {
  for (const nouvelle of [10, 29.9]) {
    const c = camera(120, 120, 800, 600);
    viser(c, { cx: 60, cy: 60, echelle: 40 });
    for (let n = 0; n < 10; n++) animer(c, 1 / 60);
    c.echelleMax = nouvelle;
    let n = 0;
    while (c.cible && n < 2000) { animer(c, 1 / 60); n++; }
    assert.equal(c.cible, null, `la visée ne finit pas (echelleMax ${nouvelle})`);
    assert.ok(c.echelle <= nouvelle, `échelle ${c.echelle} au-delà de ${nouvelle}`);
    saine(c);
  }
});

test('caméra : echelleMax illisible (NaN, infini, 0, négatif, texte) : la borne de départ compte, tout reste fini', () => {
  for (const v of [NaN, Infinity, 0, -5, '20', null]) {
    const c = camera(120, 120, 800, 600);
    c.echelleMax = v; redimensionner(c, 800, 600);
    for (let n = 0; n < 2000; n++) zoomer(c, 1.22, 400, 300);
    assert.ok(Number.isFinite(c.echelle) && c.echelle > 0 && c.echelle <= 48, `${String(v)} : échelle ${c.echelle}`);
    assert.ok(Number.isFinite(c.echelleMin) && c.echelleMin > 0 && c.echelleMin <= c.echelle, `${String(v)} : echelleMin ${c.echelleMin}`);
    assert.ok(Number.isFinite(c.cx) && Number.isFinite(c.cy), `${String(v)} : centre`);
    for (const x of Object.values(projection(c, 2))) assert.ok(Number.isFinite(x), `${String(v)} : projection`);
    viser(c, { echelle: 1e9 });
    let n = 0;
    while (c.cible && n < 600) { animer(c, 1 / 60); n++; }
    assert.equal(c.cible, null, `${String(v)} : la visée ne finit pas`);
    assert.ok(Number.isFinite(c.echelle) && c.echelle <= 48, `${String(v)} : échelle après visée ${c.echelle}`);
  }
});
