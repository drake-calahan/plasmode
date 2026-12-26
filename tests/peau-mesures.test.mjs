// Les outils de mesure de la peau (cahier du J2, § 7.8, tâche 1) essayés sur des données fabriquées, sous Node :
// fourchettes sur 5 tirages et critères proches de leur seuil (§ 2.3 H) ; C7 à 1,5, 2 et 3 s (J2-76) ; C6 sur les 5 plus
// gros troncs, avec le repli du plus long tronçon d'au moins deux fois la largeur (J2-75) ; corrélation de Pearson
// (J2-61 a) ; densité d'agents par cellule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fourchette, presDuSeuil, fourchettes, jugerFront, rapportChapelet, pearson, densiteParCellule } from '../tools/banc/peau-mesures.mjs';

test('fourchette : le pire et le meilleur de n tirages, et la proximité du seuil (10 %)', () => {
  assert.deepEqual(fourchette([0.3, 0.1, 0.2, 0.5, 0.4]), { min: 0.1, max: 0.5, n: 5 });
  assert.deepEqual(fourchette([]), { min: null, max: null, n: 0 });
  // seuil haut (« au moins ») : à moins de 10 % au-dessus du seuil, ou sous lui
  assert.equal(presDuSeuil({ min: 1.7, max: 1.9 }, 1.5, '>='), false);
  assert.equal(presDuSeuil({ min: 1.6, max: 1.9 }, 1.5, '>='), true);
  assert.equal(presDuSeuil({ min: 1.2, max: 1.4 }, 1.5, '>='), true);
  // seuil bas (« au plus »)
  assert.equal(presDuSeuil({ min: 0.2, max: 0.3 }, 0.37, '<='), false);
  assert.equal(presDuSeuil({ min: 0.3, max: 0.34 }, 0.37, '<='), true);
  // fourchettes de plusieurs tirages : une valeur par critère et par tirage
  const f = fourchettes([{ C1: 0.33, C5: 1.6 }, { C1: 0.35, C5: 1.7 }, { C1: 0.31, C5: 1.55 }]);
  assert.deepEqual(f.C1, { min: 0.31, max: 0.35, n: 3 });
  assert.deepEqual(f.C5, { min: 1.55, max: 1.7, n: 3 });
});

test('C7 : allumée en 1 s, puis gardée à 0,8 de la luminance de 1 s à 1,5, 2 et 3 s, sur au moins 3 poussées', () => {
  const serie = (r1, l1, l15, l2, l3) => [
    { age: 0.5, rapport: r1 * 0.9, lum: l1 * 0.9 }, { age: 1, rapport: r1, lum: l1 },
    { age: 1.5, rapport: r1 * l15 / l1, lum: l15 }, { age: 2, rapport: r1 * l2 / l1, lum: l2 }, { age: 3, rapport: r1 * l3 / l1, lum: l3 }];
  const bonne = serie(0.95, 0.5, 0.48, 0.45, 0.41), pale = serie(0.95, 0.5, 0.36, 0.24, 0.18), lente = serie(0.7, 0.5, 0.5, 0.5, 0.5);
  const j = jugerFront([bonne, bonne, bonne]);
  assert.equal(j.poussees, 3); assert.equal(j.allumees, 3); assert.equal(j.tenu, true);
  assert.ok(Math.abs(j.gardeMin - 0.82) < 1e-9, j.gardeMin);
  assert.deepEqual(j.garde.map(g => +g[1].toFixed(3)), [0.9, 0.9, 0.9]);          // l(2 s)/l(1 s) de chaque poussée
  const k = jugerFront([bonne, pale, bonne]);
  assert.equal(k.tenu, false); assert.ok(k.gardeMin < 0.8);
  assert.equal(jugerFront([bonne, lente, bonne]).tenu, false);                      // pas allumée à 80 % en 1 s
  assert.equal(jugerFront([bonne, bonne]).tenu, false);                             // moins de 3 poussées
});

test('C6 : max/min de la luminance lissée hors carrefours ; repli sur le plus long tronçon d\'au moins deux fois la largeur', () => {
  // un tronc de 20 cellules, 10 échantillons par cellule, luminance 0,5 avec une bosse à 0,9 entre 8 et 9 cellules
  const pos = [], prof = [];
  for (let q = 0; q < 200; q++) { pos.push(q / 10); prof.push(pos[q] >= 8 && pos[q] < 9 ? 0.9 : 0.5); }
  const r = rapportChapelet({ prof, pos, carrefours: [], largeur: 1, fenetreMin: 2, cellules: 21 });
  assert.equal(r.repli, false);
  // fenêtre de 2 cellules (au moins 2) : la bosse d'une cellule ne pèse que la moitié de la fenêtre au plus
  assert.ok(Math.abs(r.rapport - 0.7 / 0.5) < 0.03, r.rapport);
  // carrefours tous les 3 cellules : aucune fenêtre de 2 cellules n'y tient (demi-fenêtre + 0,5 de part et d'autre) ;
  // le repli lisse le plus long tronçon sur la largeur (1 cellule), s'il fait au moins deux fois la largeur
  const cf = [0, 3, 6, 9, 12, 15, 18];
  const s = rapportChapelet({ prof, pos, carrefours: cf, largeur: 1, fenetreMin: 2, cellules: 21 });
  assert.equal(s.repli, true);
  assert.ok(s.rapport !== null && s.px >= 3, JSON.stringify(s));
  // sans bosse, le repli rend 1
  const plat = prof.map(() => 0.5), p = rapportChapelet({ prof: plat, pos, carrefours: cf, largeur: 1, fenetreMin: 2, cellules: 21 });
  assert.equal(p.repli, true); assert.ok(Math.abs(p.rapport - 1) < 1e-9);
  // un tronc large (3 cellules) entre des carrefours rapprochés : aucun tronçon de 6 cellules, non mesuré
  const n = rapportChapelet({ prof, pos, carrefours: cf, largeur: 3, fenetreMin: 2, cellules: 21 });
  assert.equal(n.rapport, null); assert.equal(n.repli, true);
  // les abords des grains (valeurs nulles) coupent les tronçons comme les carrefours
  const trous = prof.map((v, q) => (q % 25 < 3 ? null : v)), t = rapportChapelet({ prof: trous, pos, carrefours: [], largeur: 1, fenetreMin: 2, cellules: 21 });
  assert.equal(t.repli, false); assert.ok(t.rapport > 1.2);
});

test('Pearson et densité d\'agents par cellule', () => {
  assert.ok(Math.abs(pearson([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12);
  assert.ok(Math.abs(pearson([1, 2, 3, 4], [8, 6, 4, 2]) + 1) < 1e-12);
  assert.equal(pearson([1, 1, 1], [1, 2, 3]), null);
  // trois agents dans la cellule (1, 0), un dans (0, 1), un mort (état < −0,5) ignoré, un hors de la maille ignoré
  const A = new Float32Array([12, 4, 0, 0, 13, 5, 0, 0, 9, 1, 0, 0, 4, 12, 0, 0, 12, 4, 0, 0, -50, 3, 0, 0]);
  const B = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0]);
  const d = densiteParCellule(A, B, 6, { W: 2, H: 2, cell: 8, versLogique: (x, y) => [x, y] });
  assert.deepEqual(Array.from(d), [0, 3, 1, 0]);
});
