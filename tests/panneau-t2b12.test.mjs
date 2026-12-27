// Lot T2b-12, point 4 (docs/v2/s1/lot-t2b-12.md), vu sur la vraie page : après une Poussée, « Trésor plein : dépense-le » restait à côté de « Trésor baisse à 9 / 15 S ». L'alerte lisait le compte du dernier
// pouls (champ 49), la ligne du Trésor la trame. Deux lignes du même panneau ne se contredisent jamais : l'alerte lit ce que la ligne écrit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { BP_PLEIN } from '../src/logique/trame-format.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';

const E = await import('../tools/sondes/panneau-t2b12.mjs');
function economie(tresor, pouls, sens = 0) {
  const d = disposition(823, 707, { j2: true, u1: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const vue = vueDe(descriptionEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], tic: 300 })); vue.budget[BP_PLEIN] = pouls;
  return modeleHud({ vue, etat: { jalons: [] }, camera, disposition: d, notions: ['poussee', 'deplacerCoeur'], gain: { tresor: sens, texte: '', ton: 'etat' } }).bandeau.economie;
}

test('T2b-12, 4 : « Trésor plein : dépense-le » ne se dit qu\'à côté d\'un Trésor écrit plein, à la trame même ; et toujours depuis deux pouls', () => {
  const nu = t => t.replaceAll('\u00a0', ' ');
  for (const [tresor, pouls, sens, dit, ligne] of [[15, 3, 0, true, 'Trésor 15 / 15 S'], [14.6, 2, 0, true, 'Trésor 15 / 15 S'], [15, 1, 0, false, 'Trésor 15 / 15 S'], [14.4, 3, 2, false, 'Trésor baisse à 14 / 15 S'], [9, 5, 2, false, 'Trésor baisse à 9 / 15 S'], [4, 5, 0, false, 'Trésor 4 / 15 S']]) {
    const e = economie(tresor, pouls, sens); assert.equal(nu(e.tresor), ligne); assert.equal(e.plein !== null, dit, `${ligne}, plein depuis ${pouls} pouls : ${e.plein}`);
  }
});

test('T2b-12, 4 : une partie du Détour, un joueur qui suit l\'alerte et donne sa Poussée : à aucune trame elle ne contredit la ligne du Trésor', () => {
  const r = E.mesurer('detour+pousse', 1, null, 2000); assert.ok(r.poussees >= 1 && r.plein > 100, `témoin : ${JSON.stringify(r)}`); assert.equal(r.pleinSous, 0, `« Trésor plein » à côté d'un Trésor écrit moins plein : ${r.pleinSous} trames`);
});
