// PLASMODE v2 — le bilan des essais de La lampe de la passe de conception de l'acte I (essais/outils/bilan-lampe3.mjs ;
// branche essais/lampe-3 seulement, jamais fusionnée ; cahier du J3, § 0.8, décision 2). Le bilan lit les lignes « @@ »
// des journaux des tâches (une ligne par partie) et rend les seuils de la décision 2 et les garde-fous de la décision 89
// du J2 : J2-38 (graines 1 à 10 gagnées avant 6 000), ruée (perd ou gagne au moins 10 % plus tard que le Scripté sur 16
// graines sur 20), (a) (Curiosité 0, même mesure, 18 sur 20), (b) (F6 tenu pendant la première lampe dans au moins 50 %
// des parties du Scripté), J2-15 (sans parade au moins le double d'avec, avec au plus 20 %).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireArroba, verdict } from '../essais/outils/bilan-lampe3.mjs';

const serie = (v, f) => Array.from({ length: 20 }, (_, k) => ({ v, g: k + 1, ...f(k + 1) }));
function base({ fTenu = 10, sans = 0.12, avec = 0.05 } = {}) {
  return [
    ...serie('complet', g => ({ tg: 4600, c: 'objectif', ft: g <= fTenu ? 30 : 0, j: avec })),
    // ruée : 16 défaites, 4 victoires à 4 700 (moins de 10 % plus tard)
    ...serie('ruee', g => (g <= 16 ? { tg: null, c: 'plusDeCoeur' } : { tg: 4700, c: 'objectif' })),
    // Curiosité 0 : 17 défaites, une victoire à 5 060 (10 % plus tard, compte), deux à 4 600
    ...serie('force0', g => (g <= 17 ? { tg: null, c: 'finDatee' } : g === 18 ? { tg: 5060, c: 'objectif' } : { tg: 4600, c: 'objectif' })),
    ...serie('sansParade', () => ({ tg: 4900, c: 'objectif', j: sans })),
    ...serie('prive', g => ({ tg: g <= 3 ? 4800 : null, c: g <= 3 ? 'objectif' : 'finDatee' })),
  ];
}

test('bilan-lampe3 : les seuils de la décision 2 et les garde-fous tenus sur 20 graines', () => {
  const v = verdict(base());
  assert.equal(v.j238.g1_10, 10);
  assert.deepEqual([v.ruee.tenues, v.ruee.passe], [16, true]);
  assert.deepEqual([v.a.tenues, v.a.passe], [18, true]);
  assert.deepEqual([v.b.tenues, v.b.passe], [10, true]);
  assert.equal(v.j215.passe, true);
  assert.equal(v.prive.victoires, 3);
  assert.equal(v.passe, true);
});

test('bilan-lampe3 : (b) à 9 sur 20 et J2-15 sous le double manquent ; une victoire à 5 059 n\'est pas 10 % plus tard', () => {
  const L = base({ fTenu: 9, sans: 0.09 });
  L.find(l => l.v === 'force0' && l.g === 18).tg = 5059;
  const v = verdict(L);
  assert.deepEqual([v.b.tenues, v.b.passe], [9, false]);
  assert.equal(v.j215.passe, false);
  assert.deepEqual([v.a.tenues, v.a.passe], [17, false]);
  assert.equal(v.passe, false);
  assert.deepEqual(v.manques.sort(), ['a', 'b', 'j215'].sort());
});

test('bilan-lampe3 : les lignes « @@ » d\'un journal de GitHub Actions (horodatées) sont lues, les autres ignorées', () => {
  const t = '2026-12-11T10:00:00.1Z @@ lampe3 {"v":"complet","g":1,"tg":4600}\n2026-12-11T10:00:00.2Z code 0\n@@ lampe3 {"v":"ruee","g":1,"tg":null}\n';
  assert.deepEqual(lireArroba(t), [{ v: 'complet', g: 1, tg: 4600 }, { v: 'ruee', g: 1, tg: null }]);
});
