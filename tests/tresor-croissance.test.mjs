// Cahier du jalon 2, § 0.8, décision 37 et § 0.9, décision 46 : l'outil tools/tresor-croissance.mjs rend, pour une
// partie, la matière construite, le S tiré du trésor par les Poussées (le seul chemin du trésor vers le corps), le S
// brûlé par les expressions, la part de la croissance payée par le trésor (Poussée / construit) et la part des tics au
// plafond du trésor (plafondCoeur, décision 46 comprise). Essai sans temps, sur des parties courtes d'Éveil.
import test from 'node:test';
import assert from 'node:assert/strict';

const outil = () => import('../tools/tresor-croissance.mjs');

test('tresor-croissance : Éveil sans Poussée, la part du trésor est nulle ; champs rendus', async () => {
  const { casEveil } = await outil();
  const r = casEveil(1, { tics: 600 });
  for (const k of ['construit', 'poussee', 'expression', 'depense', 'tropPlein', 'partTresor', 'plafond']) assert.ok(Number.isFinite(r[k]) && r[k] >= 0, `${k} : ${r[k]}`);
  assert.ok(r.construit > 0);
  assert.equal(r.poussee, 0); assert.equal(r.poussees, 0); assert.equal(r.partTresor, 0);
  assert.ok(r.plafond <= 1);
});

test('tresor-croissance : Éveil avec la Poussée ouverte et demandée à chaque fin de pouls, partTresor = poussee / construit', async () => {
  const { casEveil } = await outil();
  const r = casEveil(1, { pousser: true, tics: 1200 });
  assert.ok(r.poussees >= 1, `poussées : ${r.poussees}`);
  assert.ok(r.poussee > 0 && r.poussee <= 40 * r.poussees + 1e-9, 'au plus 40 S par Poussée');
  assert.ok(Math.abs(r.partTresor - r.poussee / r.construit) <= 1e-12);
});
