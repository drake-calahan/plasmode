// Le critère des 900 s de Métabolisme (cahier du jalon 2, § 0.9, décision 47 ; J2-27) : gain d'au moins 15 % de cellules
// ou de matière à 900 s, allèle contre sauvage, sur 20 graines appariées. Le gain d'une grandeur est la moyenne des
// différences appariées (allèle − sauvage, graine par graine) sur la moyenne du sauvage ; le plus petit et le plus grand
// écart relatif d'une graine sont publiés à côté. Une graine sans sa paire est écartée et comptée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { critereMetabolisme, GAIN_METABOLISME } from '../tools/alleles.mjs';

const partie = (graine, cellules, matiere) => ({ graine, t900: { cellules, matiere, nourriture: 0 } });

test('alleles : critère des 900 s de Métabolisme, gain apparié sur la moyenne du sauvage, 15 % de cellules ou de matière', () => {
  assert.equal(GAIN_METABOLISME, 0.15);
  const sauvage = [], allele = [];
  for (let g = 1; g <= 20; g++) { sauvage.push(partie(g, 100, 50)); allele.push(partie(g, g <= 10 ? 120 : 110, 50)); }
  const r = critereMetabolisme(sauvage, allele);
  assert.equal(r.graines, 20);
  assert.ok(Math.abs(r.cellules.gain - 0.15) < 1e-12, 'cellules : (10 × 20 + 10 × 10)/20 = 15, sur 100');
  assert.ok(Math.abs(r.cellules.min - 0.10) < 1e-12 && Math.abs(r.cellules.max - 0.20) < 1e-12, 'écarts relatifs d\'une graine : 0,10 à 0,20');
  assert.equal(r.matiere.gain, 0);
  assert.equal(r.atteint, true, '15 % de cellules suffisent');
  // juste sous le seuil sur les deux grandeurs
  allele[0].t900.cellules = 119;
  const s = critereMetabolisme(sauvage, allele);
  assert.ok(s.cellules.gain < 0.15); assert.equal(s.atteint, false);
  // la matière seule suffit
  for (const a of allele) a.t900.matiere = 60;
  assert.equal(critereMetabolisme(sauvage, allele).atteint, true);
});

test('alleles : critère de Métabolisme, appariement par graine (ordre indifférent), graines sans paire écartées et comptées', () => {
  const sauvage = [partie(1, 100, 10), partie(2, 200, 20), partie(3, 300, 30)];
  const allele = [partie(3, 300, 30), partie(1, 200, 10), partie(4, 999, 99)];
  const r = critereMetabolisme(sauvage, allele);
  assert.equal(r.graines, 2, 'graines 1 et 3');
  assert.deepEqual(r.sansPaire, [2, 4]);
  // différences : 100 et 0, moyenne 50 ; moyenne du sauvage apparié (100 + 300)/2 = 200 → 0,25
  assert.ok(Math.abs(r.cellules.gain - 0.25) < 1e-12);
  assert.equal(r.cellules.min, 0); assert.equal(r.cellules.max, 1);
  assert.equal(r.atteint, false, 'moins de 20 graines appariées : pas de verdict atteint');
  assert.equal(r.verdict, 'graines insuffisantes');
});
