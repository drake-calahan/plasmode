// PLASMODE v2 — les workflows du J3 (cahier du J3, lot K1 ; partie 5 § 7 ; leçon (d) du J2 ; décision 49 du § 0.8).
// Le déclenchement à la demande et le cron ne voient que la branche par défaut : les essais et les batteries partent
// d'une poussée sur une branche dédiée (essais/**, batteries/**), jamais fusionnée, qui porte son propre workflow.
// Ces branches ne lancent ni la vérification (elle a lieu sur j3), ni la publication, ni les moteurs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = f => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), 'utf8');
// le bloc `on:` d'un workflow (jusqu'à la clé de premier niveau suivante)
const declencheur = w => /\non:\n((?: {2}.*\n|\s*\n)+)/.exec(w)[1];

test('workflows : verification.yml ignore les branches essais/** et batteries/** et garde les étiquettes', () => {
  const on = declencheur(lire('verification.yml'));
  assert.match(on, /push:\n\s+branches-ignore: \['essais\/\*\*', 'batteries\/\*\*'\]\n\s+tags: \['\*\*'\]/);
  assert.match(on, /pull_request:/);
});

test('workflows : publication.yml ne part que de main (ou à la demande), moteurs.yml que d\'une étiquette, à la demande ou la nuit', () => {
  const pub = declencheur(lire('publication.yml'));
  assert.match(pub, /push:\n\s+branches: \[main\]\n\s+workflow_dispatch:/);
  assert.doesNotMatch(pub, /essais|batteries|branches-ignore/);
  const mot = declencheur(lire('moteurs.yml'));
  assert.doesNotMatch(mot, /branches/);
  assert.match(mot, /push:\n\s+tags: \['moteurs-\*'\]/);
});

test('workflows : essais.yml (repris de essais/batteries-j2) ne part que d\'une poussée sur essais/**, 20 tâches à la fois, Node 22', () => {
  const w = lire('essais.yml');
  assert.match(declencheur(w), /^ {2}push:\n {4}branches: \['essais\/\*\*'\]\n$/);
  assert.match(w, /max-parallel: 20/);
  assert.match(w, /fail-fast: false/);
  assert.match(w, /timeout-minutes: 60/);
  assert.match(w, /node-version: 22/);
  assert.match(w, /ls essais\/jobs\/\*\.sh/);
  assert.match(w, /sed "s\|\^\|@@ \$\(basename \$f\) \|"/, 'les relevés réécrits dans le journal (lignes « @@ »)');
});

test('workflows : batteries-j3.yml ne part que d\'une poussée sur batteries/** ; plan vérifié (J3-110), tranches, agrégation, sans mesure de temps', () => {
  const w = lire('batteries-j3.yml');
  assert.match(declencheur(w), /^ {2}push:\n {4}branches: \['batteries\/\*\*'\]\n$/);
  assert.doesNotMatch(w, /workflow_dispatch|schedule/);
  // la tâche plan vérifie la livraison des lieux avant de sortir la matrice
  const plan = w.slice(w.indexOf('\n  plan:'), w.indexOf('\n  tranche:'));
  assert.ok(plan.indexOf('node tools/verif-j3.mjs --batteries batteries/plan.json') > 0);
  assert.ok(plan.indexOf('node tools/verif-j3.mjs --batteries batteries/plan.json') < plan.indexOf('node tools/verif-j3.mjs --matrice batteries/plan.json'));
  assert.match(plan, /fetch-depth: 0/, 'verif-j3 lit l\'historique de j3');
  const tranche = w.slice(w.indexOf('\n  tranche:'), w.indexOf('\n  agreger:'));
  assert.match(tranche, /needs: plan/);
  assert.match(tranche, /max-parallel: 20/);
  assert.match(tranche, /fail-fast: false/);
  assert.match(tranche, /timeout-minutes: 60/);
  assert.match(tranche, /node-version: 22/);
  assert.match(tranche, /nice -n 19 node tools\/tranche-ci\.mjs --dossier out/);
  assert.match(tranche, /TRANCHE_CAS: \$\{\{ toJson\(matrix\.cas\) \}\}/);
  assert.match(tranche, /retention-days: 5/);
  const agreger = w.slice(w.indexOf('\n  agreger:'));
  assert.match(agreger, /needs: \[plan, tranche\]/);
  assert.match(agreger, /node tools\/arene\.mjs --agreger out\/\*\.jsonl \| sed 's\|\^\|@@ verdict \|'/);
  assert.match(agreger, /node-version: 22/);
  // D10 : aucune mesure de temps en CI (ni perf.mjs, ni uptime, ni time)
  assert.doesNotMatch(w, /perf\.mjs|uptime|\btime\b|cout-entrelace/);
});
