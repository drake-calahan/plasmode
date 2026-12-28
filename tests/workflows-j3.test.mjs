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

// Ajoutés après la contre-épreuve de K1-1 (docs/v2/j3/contre-k1.md, défauts D1, D7 et D8).

test('workflows : verification.yml clone tout l\'historique (fetch-depth: 0), que J3-111 lit par git log (D1 de contre-k1.md)', () => {
  const w = lire('verification.yml');
  // le run 48762577538 (Vérification de j3 à 95264b3) comptait 7 échecs : le clone à un seul commit fait échouer
  // « J3-111 : l'historique se lit par git log » (git log b63cc08..8b74c57 : fatal: ambiguous argument)
  assert.match(w, /- uses: actions\/checkout@v4\n\s+with:\n\s+fetch-depth: 0\n/);
});

test('workflows : batteries-j3.yml ne masque aucun échec (pipefail sur chaque étape, matrice lue avant d\'être écrite) (D7 de contre-k1.md)', () => {
  const w = lire('batteries-j3.yml');
  // « arene --agreger … | sed » sous bash -e sans pipefail rendait 0 même quand l'agrégation échouait (journal de la
  // tâche 149895035061 : « shell: /usr/bin/bash -e {0} ») ; `shell: bash` donne « bash --noprofile --norc -eo pipefail »
  assert.match(w, /\ndefaults:\n {2}run:\n {4}shell: bash\n/);
  // une substitution $(…) en argument d'echo masque son échec, même sous pipefail : la matrice est lue dans une variable
  const plan = w.slice(w.indexOf('\n  plan:'), w.indexOf('\n  tranche:'));
  assert.doesNotMatch(plan, /echo "[^"]*\$\(node/);
  assert.match(plan, /m=\$\(node tools\/verif-j3\.mjs --matrice batteries\/plan\.json\)/);
});

test('workflows : la tâche plan vérifie que la branche de batteries n\'ajoute à j3 que batteries/plan.json, avant la matrice (D8 de contre-k1.md ; P5 § 7.2)', () => {
  const w = lire('batteries-j3.yml');
  const plan = w.slice(w.indexOf('\n  plan:'), w.indexOf('\n  tranche:'));
  const k = plan.indexOf('node tools/verif-j3.mjs --branche origin/j3');
  assert.ok(k > 0, 'étape --branche origin/j3 absente de la tâche plan');
  assert.ok(k < plan.indexOf('node tools/verif-j3.mjs --matrice batteries/plan.json'));
  assert.match(plan, /fetch-depth: 0/, 'la branche j3 doit être lue (origin/j3)');
});

// Ajouté à la réunion de T2a : la suite passait 55 minutes sur une seule machine.

test('workflows : verification.yml joue la suite en parties égales, une par machine, toutes jouées même si l\'une échoue ; le code et les pages se vérifient avant les essais', () => {
  const w = lire('verification.yml');
  const parties = /\n\s+partie: \[([^\]]+)\]\n/.exec(w)[1].split(',').map(Number);
  const total = Number(/node --test --test-shard=\$\{\{ matrix\.partie \}\}\/(\d+) "tests\/\*\*\/\*\.test\.mjs"/.exec(w)[1]);
  // une partie oubliée laisserait des essais sans personne pour les jouer
  assert.deepEqual(parties, Array.from({ length: total }, (_, k) => k + 1));
  assert.match(w, /fail-fast: false/);
  assert.doesNotMatch(w, /run: npm test/, 'aucune machine ne joue toute la suite');
  for (const c of ['npm run verifier', 'npm run construire']) assert.ok(w.indexOf(c) > 0 && w.indexOf(c) < w.indexOf('--test-shard'), `${c} avant les essais`);
  // l'aperçu ne part que si toutes les parties sont vertes
  assert.match(w.slice(w.indexOf('\n  apercu:')), /needs: verifier/);
});
