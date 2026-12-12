// J3-08 Battement, Arythmie et test du § 4 (cahier du J3, partie 1 § 2.7 ; modèle formel § 4 ; lot C3), et la décision
// 88 (c) du cahier du J3 (Trésor gonflé : la brûlure de 2 % suit le pouls de l'organisme).
//
// Décision 88 (c) : « la brûlure de 2 % suit le pouls de l'organisme (P.periodePouls : 30 tics sous Tachycarde, 120 sous
// Bradycarde), et non le tic ≡ 59 mod 60 ; essai d'abord (Tachycarde + Trésor gonflé brûle deux fois en 60 tics), au lot
// C3 (battement) ». Lecture : la brûlure tombe aux tics ≡ periodePouls − 1 (mod periodePouls), comme la faim des cœurs
// (coeur.js, « à la fin de chaque pouls (tic ≡ periodePouls − 1) »). L'essai d'E1b (tests/alleles-acte2.test.mjs, « à
// chaque pouls (tics ≡ 59 mod 60) ») reste vrai : sa scène bat à 60 tics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { L_RYTHME } from '../src/logique/evolution/genome.js';
import { exprimerGenome } from '../src/logique/evolution/alleles.js';

// un tic joué étape par étape (comme avancer), avec une sonde autour de l'étape des cœurs (forme de alleles-acte2)
function ticSonde(monde, avant, apres) {
  const tic = monde.tic;
  for (const e of monde.etapes) {
    if (!(e.periode === 1 || tic % e.periode === e.phase)) continue;
    if (e.nom === 'coeurs') avant();
    e.fonction(monde);
    if (e.nom === 'coeurs') apres();
  }
  monde.tic = tic + 1;
}

// Le disque nourri de 60 cellules, Trésor gonflé (greffe 2), rythme `rythme` (0 Fidèle, 1 Tachycarde, 2 Bradycarde) ;
// joue `tics` tics et rend les tics où l'étape des cœurs a brûlé 2 % du trésor du cœur de départ (trésor tenu à 10 S
// avant l'étape : la brûlure se voit à chaque pouls).
function brulures(rythme, tics) {
  const s = sceneDisqueNourri({ cellules: 60 }), org = s.org, m = s.monde, H = org.etat.coeurs[0];
  org.greffes[0] = 2; org.genome[L_RYTHME] = rythme; exprimerGenome(org);
  const vus = [];
  for (let t = 0; t < tics; t++) {
    let av = 0;
    ticSonde(m, () => { H.tresor[0] = 10; av = H.tresor[0]; }, () => {
      const d = av - H.tresor[0];
      if (d === 0) return;
      assert.ok(Math.abs(d - 0.02 * av) <= 1e-12, `tic ${m.tic} : ${d} brûlé, attendu 2 % de ${av}`);
      vus.push(m.tic);
    });
  }
  return { tics: vus, periode: org.P.periodePouls };
}

test('décision 88 (c) : Trésor gonflé sous Tachycarde brûle deux fois en 60 tics (tics 29 et 59) ; sous Bradycarde une fois en 120 tics (tic 119) ; Fidèle une fois en 60 (tic 59)', () => {
  const tachy = brulures(1, 60), brady = brulures(2, 120), fidele = brulures(0, 60);
  assert.equal(tachy.periode, 30, 'Tachycarde : periodePouls 30');
  assert.equal(brady.periode, 120, 'Bradycarde : periodePouls 120');
  assert.deepEqual(tachy.tics, [29, 59], 'Tachycarde : deux brûlures en 60 tics');
  assert.deepEqual(brady.tics, [119], 'Bradycarde : une brûlure en 120 tics');
  assert.deepEqual(fidele.tics, [59], 'Fidèle : une brûlure en 60 tics');
});
