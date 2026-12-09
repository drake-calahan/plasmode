// Décision 63 du cahier du jalon 2 (§ 0.11) : les mesures de tools/percee.mjs (J2-02 a, J2-01 c et J2-01 d, grille de la
// décision 55) jouent la scène contact avec l'Appel de l'attaquante au-delà du front (option attaque de sceneContact),
// le même montage que les essais J2-01 c et J2-01 d de tests/contact.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Percee from '../tools/percee.mjs';

test('tools/percee.mjs, décision 63 : la percée (J2-02 a) fait attaquer l\'organisme 1, J2-01 c l\'organisme 2 (la veine), J2-01 d l\'organisme 1 ; Morsure de l\'attaquante seule', () => {
  const O = Percee.OPTIONS_MESURE;
  assert.ok(O, 'tools/percee.mjs exporte OPTIONS_MESURE');
  assert.deepEqual({ attaque: O.percee.attaque, morsure: O.percee.morsure }, { attaque: 1, morsure: [1, 0] }, 'J2-02 a');
  assert.deepEqual({ attaque: O.frontVeine.attaque, morsure: O.frontVeine.morsure, veine: O.frontVeine.veine, tenirVeine: O.frontVeine.tenirVeine },
    { attaque: 2, morsure: [0, 1], veine: 900, tenirVeine: true }, 'J2-01 c');
  assert.deepEqual({ attaque: O.tronc.attaque, morsure: O.tronc.morsure, veine: O.tronc.veine, tenirVeine: O.tronc.tenirVeine },
    { attaque: 1, morsure: [1, 0], veine: 400, tenirVeine: true }, 'J2-01 d');
});

test('tools/percee.mjs, décision 63 : une partie de percée (graine 1) joue l\'Appel de l\'organisme 1 en (45, 10)', () => {
  const r = Percee.mesurerPercee(1, { tics: 60 });
  assert.deepEqual(r.appel1, [45, 10], 'l\'épingle de l\'attaquante');
});
