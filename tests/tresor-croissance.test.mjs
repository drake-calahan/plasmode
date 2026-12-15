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
  // Refondu après la contre-épreuve du lot corps (défaut 5), selon la décision 53 (pavage centré de blocDe, c8c7827) :
  // l'essai d'avant jouait la seule graine 1 (« casEveil(1, { pousser: true, tics: 1200 }) ; poussées ≥ 1 ») ; sous le
  // pavage centré, comme sous le pavage parti de x = 0, la partie de la graine 1 n'a jamais de jeton libre quand elle
  // demande sa Poussée (17 refus « aucun jeton », 2 « trésor vide ») ; sous le demi-pavage de 0277494, 2 Poussées. Le
  // critère qu'il porte (décisions 37 et 46 : l'outil rend partTresor = poussee / construit, au plus 40 S par Poussée) ne
  // nomme aucune graine : il se rejoue sur les graines 1 à 3, dans chacune, et il faut au moins une Poussée en tout.
  // Décision 65 (§ 0.11) : les graines sont celles de la décision 37, 1 à 10 ; l'ancien « for (const graine of [1, 2, 3])
  // … poussées, graines 1 à 3 ≥ 1 » devient « graines 1 à 10, dans chacune, au moins une Poussée en tout » ; seuils gardés
  // (au plus 40 S par Poussée, du S si et seulement si une Poussée part, partTresor = poussee / construit à 1e-12).
  const { casEveil } = await outil();
  let poussees = 0;
  for (const graine of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const r = casEveil(graine, { pousser: true, tics: 1200 });
    poussees += r.poussees;
    assert.ok(r.poussee >= 0 && r.poussee <= 40 * r.poussees + 1e-9, `graine ${graine} : au plus 40 S par Poussée`);
    assert.equal(r.poussee > 0, r.poussees > 0, `graine ${graine} : du S passe si et seulement si une Poussée part`);
    assert.ok(Math.abs(r.partTresor - r.poussee / r.construit) <= 1e-12, `graine ${graine} : partTresor ${r.partTresor}`);
  }
  assert.ok(poussees >= 1, `poussées, graines 1 à 10 : ${poussees}`);
});
