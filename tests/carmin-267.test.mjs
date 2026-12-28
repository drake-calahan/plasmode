// PLASMODE v2 — lot T3-6 (docs/v2/s1/lot-t3-6.md), décision 267 : la fin de « La moisson » ne tient plus à six secondes.
//   (1) le cran de départ du joueur se lit au lieu (267 c) ;
// La dernière minute (267 b) : tests/objectifs-acte2.test.mjs. Mutations : tools/sondes/mutations-t36.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), avec = plus => ({ ...lire('carmin'), ...plus });

// ---------------------------------------------------------------- (1) le cran de départ
test('267 (c) : le cran de départ du joueur sur toute colonie se lit au lieu ; sans la donnée, [Piller], comme avant ; celui de la rivale n\'en dépend pas', () => {
  const crans = d => { const m = chargerLieu(d, { graine: 1 }); return [1, 2].map(o => [...new Set(m.organismes[o].retenue)]); };
  const nu = lire('carmin'); delete nu.retenueDepart; assert.equal(nu.rivales[0].retenue, 1, 'Carmin, elle, a le sien : [Récolter]'); assert.deepEqual(crans(nu), [[2], [1]]);
  for (const v of [0, 1, 2]) assert.deepEqual(crans(avec({ retenueDepart: v })), [[v], [1]]);
  for (const v of [3, -1, true, '1', null]) assert.throws(() => verifierLieu(avec({ retenueDepart: v })), /lieu : retenueDepart/, JSON.stringify(v));
  assert.throws(() => verifierLieu({ ...lire('detour'), retenueDepart: 1 }), /lieu : retenueDepart/, 'sans colonie, la donnée ne veut rien dire');
});
