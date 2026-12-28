// PLASMODE v2 — sectionSegment (structures/extraction.js) sur un segment construit à la main (point 5 de la correction 4
// du lot A) : la voie du segment vide (lien direct, aucune cellule) et celle d'un segment dont aucune cellule n'a de
// section prennent la section des cellules des nœuds ; sans section aux nœuds, Tlo. Deux mutants de la contre-épreuve
// passaient toute la suite : largeur d'un segment vide à 2 (au lieu de 1), et Tlo à la place de la section des nœuds
// quand aucune cellule du segment n'a de section.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionSegment } from '../src/logique/structures/extraction.js';

const L = 10;
/** Un X minimal : deux proto-nœuds (cellules 11 et 14, sans site), trois cellules de segment (12, 13, 15) ; X5 par cellule :
 * [conductance de veine, débit, volume, largeur, conductance du tissu]. */
function X0() {
  const X5 = new Float64Array(5 * 20);
  const poser = (q, v) => X5.set(v, 5 * q);
  poser(11, [4, 1, 0.5, 3, 0.2]); poser(14, [2, 3, 0.7, 5, 0.1]);
  poser(12, [0, 0, 0.3, 2, 0]); poser(13, [0, 0, 0.4, 2, 0]);   // sans aucune section (ni veine, ni tissu)
  poser(15, [6, 2, 0.9, 4, 0]);
  return {
    L, Tlo: 0.125, X5,
    pnCell: Int32Array.from([11, 14, -1]), pnSite: Int32Array.from([-1, -1, -1]), nSite: Int32Array.from([-1, -1]),
    segCells: Int32Array.from([12, 13, 15]), gX: new Float64Array(1), gY: new Float64Array(1),
    sD: new Float64Array(4).fill(-1), sDs: new Float64Array(4).fill(-1), sQ: new Float64Array(4).fill(-1),
    sLarg: new Float64Array(4).fill(-1), sVol: new Float64Array(4).fill(-1), sLen: Float64Array.from([1, 1, 1, 1]),
  };
}

test('sectionSegment : segment vide (lien direct) : section et débit moyens des cellules des nœuds, largeur 1, volume 0', () => {
  const X = X0();
  sectionSegment(X, 0, 0, 0, 1, 0, 1, 0, 0);
  assert.equal(X.sD[0], 3, 'section : moyenne des conductances de veine des deux nœuds (4 et 2)');
  assert.equal(X.sDs[0], 3); assert.equal(X.sQ[0], 2, 'débit : moyenne (1 et 3)');
  assert.equal(X.sLarg[0], 1, 'largeur d\'un segment vide : 1');
  assert.equal(X.sVol[0], 0); assert.equal(X.sLen[0], 1);
});

test('sectionSegment : segment vide dont un seul nœud a une section : la sienne ; aucun : Tlo, débit 0', () => {
  const X = X0();
  X.X5[5 * 14] = 0;
  sectionSegment(X, 0, 0, 0, 1, 0, 1, 0, 0);
  assert.equal(X.sD[0], 4); assert.equal(X.sQ[0], 1); assert.equal(X.sLarg[0], 1);
  X.X5[5 * 11] = 0;
  sectionSegment(X, 0, 1, 0, 1, 0, 1, 0, 0);
  assert.equal(X.sD[1], 0.125, 'Tlo'); assert.equal(X.sQ[1], 0); assert.equal(X.sLarg[1], 1);
  const Y = X0(); Y.pnCell[1] = -1;   // un bout sur un site : pas de cellule-nœud de ce côté
  sectionSegment(Y, 0, 0, 0, 1, 0, 1, 0, 0);
  assert.equal(Y.sD[0], 4);
});

test('sectionSegment : segment dont aucune cellule n\'a de section : conductance harmonique repliée sur les nœuds (pas Tlo), moyennes des cellules', () => {
  const X = X0();
  sectionSegment(X, 0, 0, 0, 1, 0, 1, 0, 2);   // cellules 12 et 13
  assert.equal(X.sDs[0], 3, 'conductance : celle des nœuds (moyenne de 4 et 2), pas Tlo');
  assert.equal(X.sD[0], 0, 'section moyenne des cellules du segment');
  assert.equal(X.sLarg[0], 2); assert.ok(Math.abs(X.sVol[0] - 0.7) < 1e-15);
  // avec une cellule à section (15) : harmonique sur les cellules qui en ont
  sectionSegment(X, 0, 1, 0, 1, 0, 1, 1, 3);   // cellules 13 et 15
  assert.equal(X.sDs[1], 6); assert.equal(X.sD[1], 3); assert.equal(X.sQ[1], 1); assert.equal(X.sLarg[1], 3);
});
