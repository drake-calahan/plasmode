// J3-38 Matière exacte et déterminisme des actes des rivales (cahier du J3, partie 2 § 4 ; § 17 du modèle, « Test »).
// (a) Matière exacte, à la tolérance de J3-10 (écart relatif ≤ 1e-12 à chaque tic, pour chaque k), pendant un Troc, un
// Troc proposé accepté, un Tribut, une fusion, un raid entier, 600 tics de Phage avec morts, et 600 tics de sucre du
// Lichen ; graines 1 à 10. Le critère suit chaque lot (R4, R6, R7, R8), et R9 les rejoue tous.
// Lot R4 : le cas « 600 tics de Phage avec morts » (scenePhage, avec et sans Sphincter fermé). Les autres cas viennent avec
// leurs lots ; le sucre du Lichen a son essai au lot R3 (tests/lichen.test.mjs, J3-21 (2), une graine, 300 tics) et sera
// rejoué ici par R9.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere } from '../src/logique/monde.js';
import { scenePhage } from '../src/logique/scenes.js';

test('J3-38 (a, Phage) : 600 tics de Phage avec morts, matière exacte à 1e-12 en relatif à chaque tic et pour chaque k (graines 1 à 10, avec et sans Sphincter)', () => {
  for (let g = 1; g <= 10; g++) for (const sphincter of [false, true]) {
    const { monde } = scenePhage({ graine: g, sphincter });
    const depart = [matiere(monde, 0), matiere(monde, 1)];
    let pire = 0, morts = 0;
    for (let t = 0; t < 600; t++) {
      avancer(monde);
      for (let k = 0; k < 2; k++) pire = Math.max(pire, Math.abs(matiere(monde, k) - depart[k]) / depart[k]);
      for (const e of monde.evenements) if (e.type === 'mortPhage') morts += e.cellules;
      monde.evenements.length = 0;
    }
    assert.ok(morts >= 3, `graine ${g}, Sphincter ${sphincter} : des morts du Phage (${morts})`);
    assert.ok(pire <= 1e-12, `graine ${g}, Sphincter ${sphincter} : écart relatif de matière ${pire}`);
    // (ajout après contre-r4.md, m3 : avec 1e7 S par case de gisement, la matière de S au départ valait 30 000 086,4 et
    // l'écart relatif de 1e-12 laissait passer 3e-5 S, et une fuite de 1e-9 S par tic ; l'écart se rapporte à une
    // matière à l'échelle de la scène)
    for (let k = 0; k < 2; k++) assert.ok(depart[k] <= 1000, `graine ${g}, Sphincter ${sphincter}, k ${k} : matière de départ ${depart[k]} (au plus 1 000, sinon l'écart relatif est dilué)`);
  }
});
