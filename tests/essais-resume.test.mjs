// PLASMODE v2 — le résumé d'une tâche des essais (essais/outils/resume.cjs ; posé sur j3 au lot K1 du J3 avec
// essais.yml, repris de la branche essais/batteries-j2 du J2, décision 90 g ; décision 49 du § 0.8 du cahier du J3).
// Correction après la contre-épreuve (docs/v2/j2/contre-batteries.md de j2, défaut 5) : une tranche de la fourche (J2-35)
// écrit des lignes « base » et des lignes « decision » ; le temps d'une ligne base englobe déjà ses branches, donc le
// résumé ne compte que les lignes base, comme agregerFourche.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RESUME = fileURLToPath(new URL('../essais/outils/resume.cjs', import.meta.url));
const resume = lignes => JSON.parse(spawnSync(process.execPath, [RESUME, 'essai'], { input: lignes.map(l => JSON.stringify(l)).join('\n') + '\n', encoding: 'utf8' }).stdout);

test('resume.cjs : une tranche de la fourche compte ses lignes base seules (temps, parties, victoires, graines)', () => {
  const r = resume([
    { critere: 'J2-35', type: 'base', lieu: 'contact', graine: 1, issue: { etat: 'gagne' }, temps: 90 },
    { critere: 'J2-35', type: 'decision', lieu: 'contact', graine: 1, decision: 1, temps: 40 },
    { critere: 'J2-35', type: 'decision', lieu: 'contact', graine: 1, decision: 2, temps: 30 },
    { critere: 'J2-35', type: 'base', lieu: 'contact', graine: 2, issue: { etat: 'perdu' }, temps: 10 },
  ]);
  assert.deepEqual([r.parties, r.victoires, r.temps, r.graines], [2, 1, 100, [1, 2]]);
});

test('resume.cjs : une tranche de l\'arène (lignes sans type) garde son résumé', () => {
  const r = resume([{ critere: 'J2-38', graine: 3, gagne: true, temps: 2.5 }, { critere: 'J2-38', graine: 4, gagne: false, temps: 1.5 }]);
  assert.deepEqual([r.parties, r.victoires, r.temps, r.graines], [2, 1, 4, [3, 4]]);
});
