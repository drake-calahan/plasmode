import test from 'node:test';
import assert from 'node:assert/strict';
import { creerScenario, NEUF_GRAINS } from '../src/v2/scenario.js';
import { empreinte } from '../src/logique/alea.js';

const etat = M => empreinte(M.alive, M.m, M.phi, M.D, M.Q, M.G, M.food, M.slime);

test('le corps logique porté dans src/v2 rejoue exactement le prototype de base', () => {
  // valeurs tirées du prototype d'origine (reseau.mjs et essai2.mjs non modifiés, mêmes réglages, joueur scripté)
  const reference = [
    { tic: 600, n: 160, nees: 160, mortes: 0, cible: 6, empreinte: 253280735 },
    { tic: 1500, n: 399, nees: 399, mortes: 0, cible: 7, empreinte: 1701354174 },
    { tic: 3000, n: 1305, nees: 1305, mortes: 0, cible: -1, empreinte: 2527684244 },
    { tic: 4500, n: 4305, nees: 4687, mortes: 382, cible: -1, empreinte: 1488396545 },
    { tic: 5000, n: 2298, nees: 4737, mortes: 2439, cible: -1, empreinte: 3900014265 },
  ];
  const sc = creerScenario(); sc.scripte = true; const M = sc.monde;
  for (const r of reference) {
    while (M.tick < r.tic) sc.tic();
    assert.deepEqual({ tic: M.tick, n: M.n, nees: M.born, mortes: M.dead, cible: sc.cible, empreinte: etat(M) }, r);
  }
});

test('le scénario des neuf grains : boîte ronde, grains pleins, goutte au centre', () => {
  const sc = creerScenario(), M = sc.monde, { W } = NEUF_GRAINS;
  assert.equal(M.n, 13);
  assert.equal(sc.grains.length, 9);
  for (let g = 0; g < 9; g++) assert.equal(sc.reste(g), 1);
  assert.equal(sc.touche(0), true);
  assert.equal(sc.touche(1), false);
  assert.equal(M.wall[0], 1);
  assert.equal(M.wall[45 * W + 60], 0);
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
  const avant = M.n, tues = sc.couper(60, 45, 2.5);
  assert.ok(tues > 0);
  assert.equal(M.n, avant - tues);
  assert.equal(M.alive[45 * 120 + 60], 0);
});
