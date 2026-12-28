// Décision 228 (a) du J3 (cahier, § 0.110), lot T2b-4 : « Bras coupé » est vrai, ou n'est pas là. Le mot de la carte se compare au livre du monde, à chaque image de vraies parties, chez qui agit
// et chez qui attend. Trancher, graine 2, et vivres, graine 4 : une diagonale y compte 7/5 pour la règle, un pas pour l'œil, et le mot y mentait sur 92 images avant de compter les cases aussi (arret.js, brasRompu).
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesurerSignes, resumerSignes } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204 } from '../tools/sondes/carte-204.mjs';

test('228 a : dans de vraies parties, chez qui agit et chez qui attend, le mot ne ment jamais, et il se dit presque chaque fois qu\'un bras est coupé', async () => {
  // (refondu, décision 278 a, lot T2b-28 : les parties changent, aucun bras n'est coupé à vivres 4 ni à attendre3 5 aux tics d'avant. Forme d'avant : vivres 4 jusqu'à 1 000, attendre3 5 jusqu'à 1 700)
  const M = await chargerEcran204(), L = [['assaut', 1, 1800], ['trancher', 2, 3200], ['vivres', 3, 2000], ['attendre3', 5, 2600]].map(([plan, graine, fin]) => mesurerSignes(M, plan, graine, { tailles: [[1400, 966]], fin })), { coupes: C } = resumerSignes(L).tailles['1400x966'];
  assert.deepEqual([C.faux, C.decale, C.deux, C.sur], [0, 0, 0, 0], JSON.stringify(C)); assert.ok(C.parPlan.assaut.dits >= 20 && C.parPlan.trancher.dits >= 20 && C.parPlan.attendre3.dits >= 20, JSON.stringify(C)); assert.ok(C.dits >= 0.9 * C.la, JSON.stringify(C));
});
