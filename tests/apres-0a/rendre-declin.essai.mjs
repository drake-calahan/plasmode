// Essai en attente (contre-épreuve du lot 0b, défaut 4) : la clause « rendre l'accepte » de J2-20 (c). Il dépend de la
// règle rendre (src/logique/rendre.js, lot 0a, tâche 6 ; cahier du jalon 2, § 3.10.5), encore une souche sur la branche
// j2-structures : il échoue tant qu'elle l'est. Son nom (.essai.mjs) le tient hors de `npm test` (tests/**/*.test.mjs) ;
// il passe dans la suite, renommé rendre-declin.test.mjs, à la fusion du rendre de 0a (proposition au directeur, rapport
// du lot 0b, section « Corrections après contre-épreuve »). Lancer : node --test tests/apres-0a/rendre-declin.essai.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { soumettre, avancer } from '../../src/logique/monde.js';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType } from '../aides-structures.mjs';

test('J2-20 (c) — rendre accepte une Veine en déclin visible (aucun refus, retracte publié)', () => {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05);
  for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  const r = passer(d, 3), V = parType(r, 'declin');
  assert.equal(V.length, 1, 'une Veine en déclin visible');
  d.monde.evenements.length = 0;
  soumettre(d.monde, { type: 'rendre', org: d.org.id, structure: V[0].id });
  avancer(d.monde);
  const ev = d.monde.evenements;
  assert.deepEqual(ev.filter(e => e.type === 'refus'), [], 'aucun refus');
  assert.ok(ev.some(e => e.type === 'retracte'), `retracte publié (${JSON.stringify(ev.map(e => e.type))})`);
});
