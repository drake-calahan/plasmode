import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAlea, bruit, melanger, empreinte, puissance } from '../src/logique/alea.js';

test('le générateur à graine rejoue la même suite', () => {
  const a = creerAlea(42), b = creerAlea(42);
  for (let i = 0; i < 1000; i++) assert.equal(a.suivant(), b.suivant());
  const c = creerAlea(43); let differe = false;
  for (let i = 0; i < 10; i++) if (c.suivant() !== creerAlea(42).suivant()) differe = true;
  assert.ok(differe);
});

test('valeurs de référence : toute machine doit donner exactement celles-ci', () => {
  const a = creerAlea(1);
  assert.deepEqual([a.suivant(), a.suivant(), a.suivant()], [0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  assert.equal(bruit(12345, 7), 0.3382869642227888);
  assert.equal(empreinte(new Float64Array([1.5, -2, 0.1]), new Int32Array([7, 8]), 3.25), 1877663544);
});

test('le générateur reste dans [0, 1) et se répartit', () => {
  const a = creerAlea(2026); let s = 0; const cases = new Int32Array(10);
  for (let i = 0; i < 100000; i++) { const x = a.suivant(); assert.ok(x >= 0 && x < 1); s += x; cases[Math.floor(x * 10)]++; }
  assert.ok(Math.abs(s / 100000 - 0.5) < 0.01);
  for (const n of cases) assert.ok(n > 9000 && n < 11000);
});

test("l'état du générateur se sauvegarde et se restaure", () => {
  const a = creerAlea(5); a.suivant(); a.suivant(); const e = a.etat, suite = [a.suivant(), a.suivant()];
  const b = creerAlea(0); b.etat = e;
  assert.deepEqual([b.suivant(), b.suivant()], suite);
});

test('le bruit fixe ne dépend que de la cellule et de la graine', () => {
  assert.equal(bruit(10, 3), bruit(10, 3));
  assert.notEqual(bruit(10, 3), bruit(11, 3));
  assert.notEqual(bruit(10, 3), bruit(10, 4));
  let s = 0; for (let i = 0; i < 20000; i++) { const x = bruit(i, 99); assert.ok(x >= 0 && x < 1); s += x; }
  assert.ok(Math.abs(s / 20000 - 0.5) < 0.02);
});

test('le mélange est une permutation rejouable', () => {
  const t = melanger([...Array(20).keys()], creerAlea(9)), u = melanger([...Array(20).keys()], creerAlea(9));
  assert.deepEqual(t, u);
  assert.deepEqual([...t].sort((x, y) => x - y), [...Array(20).keys()]);
});

test("l'empreinte change au moindre écart", () => {
  const a = new Float64Array([1, 2, 3]), b = new Float64Array([1, 2, 3]);
  assert.equal(empreinte(a), empreinte(b));
  b[2] = 3 + 4.440892098500626e-16;
  assert.notEqual(empreinte(a), empreinte(b));
});

test("l'empreinte prend aussi les données simples, sans dépendre de l'ordre des clés", () => {
  const a = { nom: 'cœur', n: 3, liste: [1, 2, { x: true }], vide: null, t: new Int32Array([4, 5]) };
  const b = { t: new Int32Array([4, 5]), vide: null, liste: [1, 2, { x: true }], n: 3, nom: 'cœur' };
  assert.equal(empreinte(a), empreinte(b));
  assert.notEqual(empreinte(a), empreinte({ ...a, n: 4 }));
  assert.notEqual(empreinte(a), empreinte({ ...a, nom: 'coeur' }));
  assert.notEqual(empreinte(a), empreinte({ ...a, liste: [1, 2, { x: false }] }));
  assert.notEqual(empreinte([1, [2]]), empreinte([[1], 2]), 'la forme compte, pas seulement les valeurs');
  assert.notEqual(empreinte(['ab', 'c']), empreinte(['a', 'bc']));
  assert.throws(() => empreinte(() => 1), TypeError);
});

test('les puissances permises sont exactes aux entiers et refusent le reste', () => {
  assert.equal(puissance(1.5)(4), 8);
  assert.equal(puissance(1.25)(16), 32);
  assert.equal(puissance(0.75)(16), 8);
  assert.equal(puissance(2)(3), 9);
  assert.throws(() => puissance(1.3), RangeError);
});

test('toutes les puissances multiples de 1/8 entre 0 et 3 sont permises et justes', async () => {
  const { puissanceHuitiemes, huitiemes, hache } = await import('../src/logique/alea.js');
  for (let h = 0; h <= 24; h++) {
    const f = puissance(h / 8);
    for (const u of [0, 1e-6, 0.37, 1, 2.5, 9, 400]) {
      const attendu = Math.pow(u, h / 8), v = f(u);
      assert.ok(Math.abs(v - attendu) <= 1e-13 * Math.max(1, attendu), `u=${u} exposant=${h / 8} : ${v} au lieu de ${attendu}`);
      assert.equal(puissanceHuitiemes(u, h), v);
    }
    assert.equal(huitiemes(h / 8), h);
  }
  assert.equal(puissance(3)(2), 8);
  assert.equal(puissance(0)(7), 1);
  for (const x of [-0.125, 3.125, 0.1, NaN, '1']) { assert.equal(huitiemes(x), -1); assert.throws(() => puissance(x), RangeError); }
  // le hachage est celui du bruit fixe
  assert.equal(hache(12345, 7) / 4294967296, bruit(12345, 7));
});
