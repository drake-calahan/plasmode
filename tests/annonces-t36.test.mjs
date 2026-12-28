// PLASMODE v2 — lot T3-6, ce qu'un joueur neuf a lu de faux à l'écran de Carmin (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : [Piller] annonçait 16,5 P par pouls et en donnait 13, à la minute qui décide ;
// la Menace promettait des raids qui ne venaient pas, et taisait les coupes qui venaient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneColonie } from '../src/logique/scenes.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import * as R from '../src/logique/retenue.js';

// ce qu'il prend au pouls qui suit l'ordre, et ce que la fiche en disait au tic de l'ordre
function presser({ graine, avant, apres, delta, tenu = 300, cran = null }) {
  const { monde, org, colonie } = sceneColonie({ graine, K: 2, cran: avant, delta });
  if (cran !== null) { soumettre(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: cran }); }
  for (let t = 0; t < tenu; t++) avancer(monde);
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran: apres }); avancer(monde); assert.equal(org.retenue[colonie - 1], apres);
  const dit = R.apercuRetenue(monde, org, colonie - 1, apres).parPouls; let pris = 0;
  for (let t = 0; t < 60; t++) { const n = R.populationColonie(monde, colonie), a = monde.apporte[1]; avancer(monde); pris += n + monde.apporte[1] - a - R.populationColonie(monde, colonie); }
  return { dit, pris, demande: org.retenueSuivi[(colonie - 1) * R.SUIVI_LARGEUR + R.SU_DEMANDE_DER] };
}
test('[Piller] après [Cueillir] ou [Récolter] : la fiche annonce ce que le pouls qui suit prend, à 10 % près (scène colonie, 5 à 13 cellules dessus, Calme, Franc et Fort)', () => {
  const hors = [];
  for (const cran of [1, 2, 4]) for (const avant of [0, 1]) for (const delta of [5, 7, 9, 11, 13]) {
    const { dit, pris } = presser({ graine: delta, avant, apres: 2, delta, cran }); assert.ok(pris > 4, `${delta} cellules : la colonie donne plus que [Récolter]`);
    if (Math.abs(dit / pris - 1) > 0.1) hors.push(`${cran}/${avant}/${delta} : ${dit.toFixed(1)} dit, ${pris.toFixed(1)} pris`);
  }
  assert.deepEqual(hors, []);
});
