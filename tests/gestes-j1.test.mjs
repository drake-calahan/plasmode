// La touche Maj du J1 (cahier du J1, § 6.5 et § 7.6, B6) : ShiftLeft et ShiftRight donnent l'action « lent », émise à
// l'appui (phase 'bas', le début) et au relâchement (phase 'haut', la fin). La table du socle (TOUCHES) reste telle que
// tests/gestes.test.mjs la fixe ; la page du J1 passe TOUCHES_J1 à creerGestes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerGestes, TOUCHES, TOUCHES_J1 } from '../src/interface/gestes.js';

function banc() {
  const emis = [];
  const g = creerGestes({ touches: TOUCHES_J1, emettre: geste => emis.push(geste) });
  return {
    g, touche: (phase, code, repete = false) => g.touche({ phase, code, t: 0, repete }), releve: () => emis.splice(0),
  };
}
const lent = phase => ({ type: 'action', nom: 'lent', phase });

test('gestes J1 : la table du J1 est celle du socle, plus Maj (« lent ») des deux côtés', () => {
  assert.ok(Object.isFrozen(TOUCHES_J1));
  assert.equal(TOUCHES_J1.ShiftLeft, 'lent');
  assert.equal(TOUCHES_J1.ShiftRight, 'lent');
  for (const [code, nom] of Object.entries(TOUCHES)) assert.equal(TOUCHES_J1[code], nom, code);
  assert.deepEqual(Object.keys(TOUCHES_J1).sort(), [...Object.keys(TOUCHES), 'ShiftLeft', 'ShiftRight'].sort());
  assert.equal(TOUCHES.ShiftLeft, undefined, 'la table du socle ne change pas');
});

test('gestes J1 : Maj émet « lent » au début et à la fin de l\'appui, une seule fois malgré la répétition', () => {
  const b = banc();
  assert.equal(b.touche('bas', 'ShiftLeft'), true);
  b.touche('bas', 'ShiftLeft', true); b.touche('bas', 'ShiftLeft', true);
  assert.deepEqual(b.releve(), [lent('bas')]);
  b.touche('haut', 'ShiftLeft');
  assert.deepEqual(b.releve(), [lent('haut')]);
  // un relâchement sans appui n'émet rien
  b.touche('haut', 'ShiftRight');
  assert.deepEqual(b.releve(), []);
  // les deux Maj sont deux touches : chacune a son début et sa fin (l'appelant compte les Maj tenues)
  b.touche('bas', 'ShiftLeft'); b.touche('bas', 'ShiftRight'); b.touche('haut', 'ShiftLeft'); b.touche('haut', 'ShiftRight');
  assert.deepEqual(b.releve(), [lent('bas'), lent('bas'), lent('haut'), lent('haut')]);
});

test('gestes J1 : une perte de focus relâche Maj (la fin est émise), et Maj ne touche ni à la vue ni aux autres touches', () => {
  const b = banc();
  b.touche('bas', 'ShiftRight'); b.releve();
  b.g.annuler(0);
  assert.deepEqual(b.releve(), [lent('haut')]);
  b.touche('bas', 'ShiftLeft'); b.touche('bas', 'ArrowLeft');
  assert.deepEqual(b.g.deplacement(), { x: 1, y: 0 });
  b.touche('bas', 'Space');
  assert.deepEqual(b.releve(), [lent('bas'), { type: 'action', nom: 'pause', phase: 'bas' }]);
  assert.equal(b.g.etat(), 'repos');
});
