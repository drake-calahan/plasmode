// J3-06 (cahier du jalon 3, partie 1 § 2.5 ; économie, « Aperçu de la Retenue » ; lot C2) : apercuRetenue(monde, org,
// numeroGisement, cran) rend { parPouls (le P par pouls au plus), equilibre (N*, ou −1), epuisement (les pouls avant le
// lysat au rythme du dernier pouls, ou −1), dixPouls (N prévu dans 10 pouls : la valeur que le second seuil compare) }.
// L'aperçu, pris au tic où le cran est choisi (la commande retenue appliquée), est comparé à l'effet mesuré 10 pouls plus
// tard sur sceneColonie : P absorbé par pouls en moyenne sur ces 10 pouls, et N de la colonie.
// Seuils : 20 graines (1 à 20) × 3 crans ; pour chaque cran, la moyenne des écarts relatifs à 15 % au plus, et aucun
// écart au-dessus de 30 % (Choix du cahier). Le troisième seuil (l'aperçu dans la trame, champ 38, à la fin de chaque
// pouls) vient avec le champ 38 (J3-19, lot C2), dans tests/trame-j3.test.mjs.
//
// Montage : sceneColonie, delta 6, partie en Piller pendant 300 tics (5 pouls : la demande du dernier pouls est connue),
// puis la commande `retenue` au cran essayé ; l'extraction d'un tic est N d'avant + la repousse du tic (apporte[1]) − N
// d'après. retenue.js est importé par espace de noms : un nom absent fait échouer l'essai sur sa valeur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneColonie } from '../src/logique/scenes.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import * as R from '../src/logique/retenue.js';

function N(monde, g) {
  let s = 0;
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += monde.reserve[1][i];
  return s;
}

test('J3-06 : N* de la colonie (K_col 120, r 0,15) : 104,72 à 2 P par pouls, 80,00 à 4, aucun au-dessus de 4,5', () => {
  assert.equal(typeof R.equilibreColonie, 'function', 'retenue.js doit exporter equilibreColonie');
  assert.equal(Math.round(R.equilibreColonie(120, 0.15, 2) * 100) / 100, 104.72);
  assert.equal(Math.round(R.equilibreColonie(120, 0.15, 4) * 100) / 100, 80);
  assert.equal(R.equilibreColonie(120, 0.15, 4.5), 60);
  assert.equal(R.equilibreColonie(120, 0.15, 4.6), -1);
});

test('J3-06 : l\'aperçu à chaque cran, à 15 % en moyenne et 30 % au plus de l\'effet mesuré 10 pouls plus tard (graines 1 à 20)', () => {
  assert.equal(typeof R.apercuRetenue, 'function', 'retenue.js doit exporter apercuRetenue');
  for (const cran of [0, 1, 2]) {
    const ecartsP = [], ecartsN = [];
    for (let graine = 1; graine <= 20; graine++) {
      const { monde, org, colonie } = sceneColonie({ graine, K: 2, cran: 2, delta: 6 });
      for (let t = 0; t < 300; t++) avancer(monde);
      soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran }); avancer(monde);
      assert.equal(org.retenue[colonie - 1], cran);
      const a = R.apercuRetenue(monde, org, colonie - 1, cran);
      assert.ok(a !== null && a.parPouls > 0 && a.dixPouls > 0, `graine ${graine}, cran ${cran} : ${JSON.stringify(a)}`);
      // la forme : au cran 0 ou 1, l'extraction prévue est le plafond (la demande du dernier pouls le dépasse) et N* est
      // celui de ce plafond ; au cran 2, au-dessus du rendement soutenable de 4,5 P par pouls, aucun N*, un épuisement fini
      if (cran < 2) {
        assert.equal(a.parPouls, R.CRANS_POULS[cran]);
        assert.equal(a.equilibre, R.equilibreColonie(120, 0.15, a.parPouls));
        assert.equal(a.epuisement, -1);
      } else {
        assert.ok(a.parPouls > 4.5, `graine ${graine} : Piller prévoit ${a.parPouls} P par pouls`);
        assert.equal(a.equilibre, -1);
        assert.ok(a.epuisement > 10 && a.epuisement < R.EPUISEMENT_MAX, `graine ${graine} : épuisement ${a.epuisement}`);
      }
      let extrait = 0;
      for (let t = 0; t < 600; t++) {
        const n0 = N(monde, colonie), a0 = monde.apporte[1];
        avancer(monde);
        extrait += n0 + (monde.apporte[1] - a0) - N(monde, colonie);
      }
      ecartsP.push(Math.abs(extrait / 10 - a.parPouls) / a.parPouls);
      ecartsN.push(Math.abs(N(monde, colonie) - a.dixPouls) / a.dixPouls);
    }
    const moy = e => e.reduce((s, v) => s + v, 0) / e.length;
    assert.ok(moy(ecartsP) <= 0.15, `cran ${cran} : écart moyen du P par pouls ${moy(ecartsP)}`);
    assert.ok(Math.max(...ecartsP) <= 0.30, `cran ${cran} : écart du P par pouls jusqu'à ${Math.max(...ecartsP)}`);
    assert.ok(moy(ecartsN) <= 0.15, `cran ${cran} : écart moyen de N ${moy(ecartsN)}`);
    assert.ok(Math.max(...ecartsN) <= 0.30, `cran ${cran} : écart de N jusqu'à ${Math.max(...ecartsN)}`);
  }
});

test('J3-06 : pas d\'aperçu hors d\'une colonie ni hors des crans ; une fonction de l\'état (deux appels, même valeur)', () => {
  assert.equal(typeof R.apercuRetenue, 'function', 'retenue.js doit exporter apercuRetenue');
  const { monde, org, colonie } = sceneColonie({ graine: 1, K: 2, cran: 2, delta: 6 });
  for (let t = 0; t < 120; t++) avancer(monde);
  assert.equal(R.apercuRetenue(monde, org, 0, 1), null, 'le gisement de S ne repousse pas');
  assert.equal(R.apercuRetenue(monde, org, colonie - 1, 3), null);
  assert.equal(R.apercuRetenue(monde, org, 32, 1), null);
  assert.deepEqual(R.apercuRetenue(monde, org, colonie - 1, 1), R.apercuRetenue(monde, org, colonie - 1, 1));
});
