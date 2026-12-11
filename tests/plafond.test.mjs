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

// Décision 6 du cahier du jalon 3 (§ 0.8, adoptée ; proposition au § 0.3) : un seul plafond du trésor à l'acte I, la ligne
// de l'acte I de la table PLAFONDS, qui vaut [15, 0, 0] (15 S, la valeur que P.plafondActeI portait depuis la chronique
// recalée, décisions 32 et 42 a du jalon 2) ; le paramètre plafondActeI est retiré. (Ce fichier tient aussi l'essai du
// plafond d'itérations du solveur, ci-dessus : le cahier y place la preuve par mutation de la décision 6.)
// Mutations qui doivent faire échouer cet essai : la valeur (PLAFONDS[1] = [60, 0, 0]) ; la lecture (plafondCoeur qui lit
// un autre plafond à l'acte I, une constante, ou encore org.P.plafondActeI).
import { PLAFONDS, plafondCoeur } from '../src/logique/coeur.js';
import { parametres } from '../src/logique/parametres.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { readFileSync } from 'node:fs';

test('décision 6 du J3 : le plafond du trésor à l\'acte I est PLAFONDS[1] = [15, 0, 0], lu par plafondCoeur ; le paramètre plafondActeI n\'existe plus', () => {
  assert.deepEqual(PLAFONDS[1], [15, 0, 0], 'la valeur de la table à l\'acte I');
  assert.equal('plafondActeI' in parametres(), false, 'plus de paramètre plafondActeI');
  assert.throws(() => parametres({ plafondActeI: 15 }), RangeError, 'plafondActeI est un paramètre inconnu');
  // la lecture : sur la scène du disque nourri à l'acte I et sur chaque lieu de l'acte I, le plafond de coeurs[0] est la table
  const mondes = [sceneDisqueNourri({ graine: 1, acte: 1 }).monde];
  for (const nom of ['eveil', 'detour', 'contact', 'lampe']) {
    mondes.push(chargerLieu(JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), { graine: 1 }));
  }
  for (const monde of mondes) {
    assert.equal(monde.etat.acte, 1);
    for (let id = 1; id < monde.organismes.length; id++) {
      const org = monde.organismes[id];
      for (let k = 0; k < 3; k++) assert.equal(plafondCoeur(monde, org, k), PLAFONDS[1][k], `organisme ${id}, nutriment ${k}`);
      assert.equal(plafondCoeur(monde, org, 3), 0);
    }
  }
  // la lecture suit la table, et non une constante : la ligne changée le temps de l'essai, le plafond lu change avec elle
  const { monde, org } = sceneDisqueNourri({ graine: 1, acte: 1 }), garde = PLAFONDS[1][0];
  try {
    PLAFONDS[1][0] = 60;
    assert.equal(plafondCoeur(monde, org, 0), 60, 'plafondCoeur lit PLAFONDS[1]');
  } finally { PLAFONDS[1][0] = garde; }
  // hors d'un lieu (acte 0), toujours pas de plafond ; à l'acte II, la ligne de l'acte II
  assert.equal(plafondCoeur(sceneDisqueNourri({ graine: 1, acte: 0 }).monde, sceneDisqueNourri({ graine: 1, acte: 0 }).org, 0), Infinity);
  const a2 = sceneDisqueNourri({ graine: 1, acte: 2 });
  assert.equal(plafondCoeur(a2.monde, a2.org, 0), PLAFONDS[2][0]);
});
