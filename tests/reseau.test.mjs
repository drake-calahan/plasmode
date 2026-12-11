import test from 'node:test';
import assert from 'node:assert/strict';
import { creerScenario, NEUF_GRAINS } from '../src/v2/scenario.js';

test('le corps logique porté dans src/v2 rejoue exactement le prototype « morphologie »', () => {
  // empreintes tirées du prototype lui-même (prototype/morphologie/exp-determinisme.mjs, non modifié : partie de référence,
  // graine 7, joueur scripté, une coupe à t = 300 s, la famine à t = 480 s), aux mêmes secondes que son tableau
  const reference = [
    [1, 13, 'f5514194'], [10, 23, '2f5229cb'], [60, 65, 'c7a06ead'], [120, 118, '1ef57379'], [180, 195, '0b8a98c7'],
    [240, 297, 'cdc03828'], [299, 403, '38561768'], [300, 403, '1dcfbef5'], [301, 403, '5bbcd994'], [360, 530, '0acad549'],
    [420, 651, 'e265331f'], [479, 779, '2cf87318'], [480, 781, '8bfb84aa'], [481, 784, '321fa273'], [540, 717, '3005f6c9'],
    [600, 497, '91f20503'],
  ];
  const sc = creerScenario(); sc.scripte = true; const M = sc.monde;
  const vu = [];
  for (let k = 1; k <= 6000; k++) {
    sc.tic();
    if (k === 3000) M.couper(48, 36, 52, 40, 1.6);                                      // une coupe en cours de partie
    if (k === 4800) { sc.scripte = false; M.pref.fill(0); M.food.fill(0); }            // famine
    if (k % 10 === 0 && reference.some(r => r[0] === k / 10)) vu.push([k / 10, M.n, M.empreinte().toString(16).padStart(8, '0')]);
  }
  assert.deepEqual(vu, reference);
});

test('le scénario des neuf grains : boîte ronde, grains pleins et odorants, corps semé au centre', () => {
  const sc = creerScenario(), M = sc.monde, { W } = NEUF_GRAINS;
  assert.equal(M.n, 13);
  assert.equal(M.coeur, 45 * W + 60);
  assert.equal(sc.grains.length, 9);
  for (let g = 0; g < 9; g++) assert.equal(sc.reste(g), 1);
  assert.equal(sc.touche(0), true);
  assert.equal(sc.touche(1), false);
  assert.equal(M.wall[0], 1);
  assert.equal(M.wall[45 * W + 60], 0);
  assert.ok(M.odeur[30 * W + 38 + 4] > 0 && M.odeur[30 * W + 38 + 4] < 1);           // l'odeur du grain [38, 30] porte au-delà de son bord
  // sans cible ni joueur scripté, aucune intention
  assert.equal(M.pref.every(v => v === 0), true);
});

test('une cible posée à la main attire la croissance, même visée hors de la boîte', () => {
  const sc = creerScenario(), M = sc.monde, { W } = NEUF_GRAINS;
  sc.viser(200, 45);                         // loin à droite, hors de la boîte : ramenée sur le bord
  assert.deepEqual(sc.visee, [101, 45]);
  assert.equal(M.wall[sc.visee[1] * W + sc.visee[0]], 0);
  for (let k = 0; k < 900; k++) sc.tic();
  let droite = 0, gauche = 0;
  for (let a = 0; a < M.n; a++) { const x = M.list[a] % W; if (x > 66) droite++; else if (x < 54) gauche++; }
  assert.ok(droite > 3 * (gauche + 1), `le corps devrait pousser vers la cible (droite ${droite}, gauche ${gauche})`);
});

test('couper tue les cellules visées et rien d’autre', () => {
  const sc = creerScenario(); sc.scripte = true; const M = sc.monde;
  for (let k = 0; k < 600; k++) sc.tic();
  const i0 = M.list[0], x0 = i0 % 120, y0 = (i0 / 120) | 0;
  const avant = M.n, tues = sc.couper(x0, y0, 1.5);
  assert.ok(tues > 0);
  assert.equal(M.n, avant - tues);
  assert.equal(M.alive[i0], 0);
});
