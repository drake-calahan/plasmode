// La touche du ralenti (cahier du J1, § 6.5 et § 7.6, B6 ; refondue au lot S1-1d, docs/v2/s1/SPEC.md § 3.2 : B au lieu de Maj,
// V pour la lentille au lieu de Tab, qui passe aux épingles) : KeyB donne l'action « lent » (avant : ShiftLeft et ShiftRight),
// émise à l'appui (phase 'bas', le début) et au relâchement (phase 'haut', la fin). La table du socle (TOUCHES) reste telle que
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

// (forme d'avant : TOUCHES_J1.ShiftLeft et ShiftRight valaient 'lent', Tab gardait 'lentille:suivante', et la table n'ajoutait que
// ces deux touches à celle du socle)
// (S1-2c1, décision 161 e ; forme d'avant : sans C) la croix de visée du clavier
const NEUVES = { KeyV: 'lentille:suivante', KeyB: 'lent', KeyF: 'dabord', Delete: 'lever', Enter: 'valider', KeyC: 'croix' };
test('gestes J1 : la table du J1 est celle du socle, plus V, B, F, C, Suppr et Entrée ; Tab y passe aux épingles', () => {
  assert.ok(Object.isFrozen(TOUCHES_J1));
  assert.equal(TOUCHES_J1.ShiftLeft, undefined); assert.equal(TOUCHES_J1.ShiftRight, undefined);
  for (const [code, nom] of Object.entries(TOUCHES)) assert.equal(TOUCHES_J1[code], code === 'Tab' ? 'epingle:suivante' : nom, code);
  for (const [code, nom] of Object.entries(NEUVES)) assert.equal(TOUCHES_J1[code], nom, code);
  assert.deepEqual(Object.keys(TOUCHES_J1).sort(), [...Object.keys(TOUCHES), ...Object.keys(NEUVES)].sort());
  assert.equal(TOUCHES.ShiftLeft, undefined, 'la table du socle ne change pas');
});

test('gestes J1 : B émet « lent » au début et à la fin de l\'appui, une seule fois malgré la répétition', () => {
  const b = banc();
  assert.equal(b.touche('bas', 'KeyB'), true);
  b.touche('bas', 'KeyB', true); b.touche('bas', 'KeyB', true);
  assert.deepEqual(b.releve(), [lent('bas')]);
  b.touche('haut', 'KeyB');
  assert.deepEqual(b.releve(), [lent('haut')]);
  // un relâchement sans appui n'émet rien
  b.touche('haut', 'KeyB');
  assert.deepEqual(b.releve(), []);
  // (forme d'avant : les deux Maj étaient deux touches, chacune avec son début et sa fin) deux appuis : deux débuts, deux fins
  b.touche('bas', 'KeyB'); b.touche('haut', 'KeyB'); b.touche('bas', 'KeyB'); b.touche('haut', 'KeyB');
  assert.deepEqual(b.releve(), [lent('bas'), lent('haut'), lent('bas'), lent('haut')]);
});

test('gestes J1 : une perte de focus relâche B (la fin est émise), et B ne touche ni à la vue ni aux autres touches', () => {
  const b = banc();
  b.touche('bas', 'KeyB'); b.releve();
  b.g.annuler(0);
  assert.deepEqual(b.releve(), [lent('haut')]);
  b.touche('bas', 'KeyB'); b.touche('bas', 'ArrowLeft');
  assert.deepEqual(b.g.deplacement(), { x: 1, y: 0 });
  b.touche('bas', 'Space');
  assert.deepEqual(b.releve(), [lent('bas'), { type: 'action', nom: 'pause', phase: 'bas' }]);
  assert.equal(b.g.etat(), 'repos');
});
