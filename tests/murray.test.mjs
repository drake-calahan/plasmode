// PLASMODE v2 — J2-22, Murray (cahier du jalon 2, § 7.3, tâche 7) : l'exposant α d'une jonction (r0^α = r1^α + r2^α,
// r = D^(1/4), r0 la plus grosse branche, dichotomie entre 1 et 6) et le choix des jonctions sur le graphe du squelette
// (degré 3, hors gisement, trois branches de D ≥ 72, pas de boucle sur elle-même).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alphaMurray, jonctionsMurray, MURRAY } from '../tools/murray.mjs';

test('Murray : constantes du cahier (D ≥ 72, α entre 1 et 6)', () => {
  assert.equal(MURRAY.dMin, 72);
  assert.equal(MURRAY.alphaMin, 1);
  assert.equal(MURRAY.alphaMax, 6);
});

test('Murray : α par dichotomie, r = D^(1/4), r0 la plus grosse branche, dans tout ordre', () => {
  // r1 = r2 = 1, r0 = 2^(1/3) : α = 3 ; D = r^4
  const D0 = Math.pow(2, 4 / 3);
  for (const [a, b, c] of [[D0, 1, 1], [1, D0, 1], [1, 1, D0]]) assert.ok(Math.abs(alphaMurray(a, b, c) - 3) < 1e-9, `${a} ${b} ${c}`);
  // r0^α = r1^α + r2^α avec r1 = 1, r2 = 0,5, α = 2 : r0 = √1,25
  const r0 = Math.sqrt(1.25);
  assert.ok(Math.abs(alphaMurray(r0 ** 4, 1, 0.5 ** 4) - 2) < 1e-9);
  // sans changement de signe sur [1, 6] : null (exclue). r0 = r1 + r2 + 1 : α < 1 ; r0 = r1 = r2 : α = log 2 / 0 (aucun)
  assert.equal(alphaMurray(3 ** 4, 1, 1), null);
  assert.equal(alphaMurray(1, 1, 1), null);
});

test('Murray : jonctions de degré 3 hors gisement, trois branches de D ≥ 72, boucles sur soi exclues', () => {
  // nœuds : 0 jonction valide ; 1 jonction avec une branche fine ; 2 gisement de degré 3 ; 3 jonction de degré 4 ; 5 jonction
  // de degré 3 dont un segment revient sur elle-même ; 4 et 6 à 19 : bouts, chacun d'un seul segment
  const D0 = 72 * Math.pow(2, 4 / 3);
  const seg = [
    [0, 4, D0], [0, 6, 72], [0, 7, 72],          // nœud 0 : α = 3
    [1, 8, 500], [1, 9, 400], [1, 10, 71.9],     // nœud 1 : une branche sous 72
    [2, 11, 500], [2, 12, 400], [2, 13, 300],    // nœud 2 : gisement
    [3, 14, 500], [3, 15, 400], [3, 16, 300], [3, 17, 200],
    [5, 5, 500], [5, 18, 400],                   // nœud 5 : boucle sur soi (degré 3)
  ];
  const nN = 20, nS = seg.length;
  const X = { nN, nS, nDeg: new Int32Array(nN), nSite: new Int32Array(nN).fill(-1), sA: new Int32Array(nS), sB: new Int32Array(nS), sD: new Float64Array(nS) };
  seg.forEach(([a, b, d], k) => { X.sA[k] = a; X.sB[k] = b; X.sD[k] = d; X.nDeg[a]++; X.nDeg[b]++; });
  X.nSite[2] = 3;
  const r = jonctionsMurray(X);
  assert.equal(r.jonctions, 1, 'une seule jonction retenue');
  assert.equal(r.alphas.length, 1);
  assert.ok(Math.abs(r.alphas[0] - 3) < 1e-9);
  assert.equal(r.exclues, 0);
});
