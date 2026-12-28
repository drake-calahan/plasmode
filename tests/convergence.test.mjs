// Le solveur est convergé à sa tolérance de production : divisée par 10, le cordon (expérience 1a du prototype) se
// résorbe au même instant et à la même largeur, à 5 % près. Le tableau complet (livraison au cœur, famine, plusieurs
// graines) : node tools/convergence.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parametres } from '../src/logique/parametres.js';
import { cordon } from '../tools/convergence.mjs';

test('convergence : à la tolérance divisée par 10, le cordon garde son instant de résorption et sa largeur (5 %)', () => {
  const tol = parametres({}, 1).tolerance, a = cordon(7, { tolerance: tol }), b = cordon(7, { tolerance: tol / 10 });
  assert.ok(Number.isFinite(a.une) && Number.isFinite(b.une), `une seule veine : ${a.une} s, ${b.une} s`);
  assert.ok(Math.abs(a.une - b.une) <= 0.05 * b.une, `une seule veine dès ${a.une} s contre ${b.une} s`);
  assert.ok(Math.abs(a.largeur60 - b.largeur60) <= 0.05 * b.largeur60, `largeur à 60 s ${a.largeur60} contre ${b.largeur60}`);
});
