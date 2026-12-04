// Une résolution inachevée ne doit pas faire diverger le transport : partie de référence pendant 600 s avec le
// gradient conjugué plafonné à 4 puis à 8 itérations, comparée à la partie non plafonnée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

function jouer(surcharges, surveiller) {
  const { monde, org } = sceneReference({ surcharges }), j = creerJoueurPrototype(monde, org), depart = matiere(monde, 0);
  const cellules = [];
  for (let t = 0; t < 6000; t++) {
    j.tic(); avancer(monde);
    if (surveiller) {
      const phi = monde.phi[0];
      for (let a = 0; a < org.n; a++) {
        const v = phi[org.liste[a]];
        if (!(v >= 0)) assert.fail(`tic ${t} : phi = ${v} (ni NaN ni négatif attendu)`);
      }
      const ecart = Math.abs(matiere(monde, 0) - depart) / depart;
      if (!(ecart <= 1e-12)) assert.fail(`tic ${t} : écart relatif de matière ${ecart}`);
    }
    cellules.push(org.n);
  }
  return cellules;
}

test('plafond d\'itérations (4 puis 8) : ni NaN ni phi négatif, matière exacte à 1e-12, au plus deux fois les cellules de la partie non plafonnée', () => {
  const libre = jouer({}, true);
  for (const plafond of [4, 8]) {
    const n = jouer({ iterationsMax: plafond }, true);
    for (let t = 0; t < n.length; t++) {
      if (n[t] > 2 * libre[t]) assert.fail(`plafond ${plafond}, tic ${t} : ${n[t]} cellules contre ${libre[t]} sans plafond`);
    }
  }
});
