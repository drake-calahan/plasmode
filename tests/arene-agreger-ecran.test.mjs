// PLASMODE v2 — l'agrégation des batteries du J3 par `tools/arene.mjs --agreger` (cahier du J3, partie 5 § 7.2 : la tâche
// `agreger` de batteries-j3.yml réunit les JSONL de toutes les tranches par cette seule commande ; J3-108 : son verdict
// égale celui du conteneur). Les lignes de l'automate à l'écran (tools/arene-ecran.mjs : J1-11 à Éveil, J2-36 aux lieux
// du J2) y gardent leur propre agrégation, avec la règle D13, au lieu du résumé générique des critères du J1 (avant ce
// lot, `--agreger` sur des lignes de J1-11 rendait { critere: 11, nom: null, passe: true } sans part ni intervalle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const agreger = lignes => {
  const d = mkdtempSync(join(tmpdir(), 'agreger-'));
  try {
    const f = join(d, 'a.jsonl');
    writeFileSync(f, lignes.map(l => JSON.stringify(l)).join('\n') + '\n');
    const r = spawnSync(process.execPath, ['tools/arene.mjs', '--agreger', f], { cwd: RACINE, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim().split('\n').map(l => JSON.parse(l));
  } finally { rmSync(d, { recursive: true, force: true }); }
};
const j111 = (graine, gagne) => ({ critere: 11, lieu: 'eveil', automate: 'ecran', forme: 'carre', graine, duree: 4800, issue: gagne ? { etat: 'gagne', tic: 1400, cause: 'objectif' } : { etat: 'perdu', tic: 4800, cause: 'finDatee' }, gagne, ticGagne: gagne ? 1400 : null, commandes: 10, gestes: 10, cellules: 140, empreinte: graine, temps: 2000 });

test('arene --agreger : les lignes de J1-11 (automate à l\'écran) rendent la part de victoires et la règle D13, comme arene-ecran --agreger', () => {
  const r = agreger([j111(1, true), j111(2, true), j111(3, false)]);
  assert.equal(r.length, 1);
  assert.equal(r[0].critere, 'J1-11');
  assert.equal(r[0].forme, 'carre');
  assert.deepEqual([r[0].parties, r[0].victoires], [3, 2]);
  assert.equal(r[0].d13.seuil, 0.5);
  assert.equal(r[0].d13.decision, 'porter a 240');
  assert.equal(r[0].passe, undefined, 'plus de « passe » générique sans intervalle');
});

test('arene --agreger : des lignes de J1-11 et du jalon 2 dans les mêmes fichiers rendent chacune leur verdict', () => {
  const j2 = { critere: 'J2-38', lieu: 'contact', automate: 'scripte', variante: 'scripte', graine: 1, gagne: true, ticGagne: 4020, issue: { etat: 'gagne', tic: 4020 }, temps: 4 };
  const r = agreger([j111(1, true), j2]);
  assert.equal(r.length, 2);
  assert.ok(r.some(x => x['J2-38']), JSON.stringify(r));
  assert.ok(r.some(x => x.critere === 'J1-11' && x.victoires === 1));
});

// Décision 62 (e) du J3 (J3-108, voie b) : l'agrégation de la tâche agreger n'écrit ni « temps » ni « heures » (ni aucune
// durée), même quand les lignes lues en portent encore (lignes d'avant la décision, relevés du J2).
const DUREES = new Set(['temps', 'tempsCalcul', 'heures']);
const durees = (x, chemin = '') => (x === null || typeof x !== 'object' ? []
  : Object.entries(x).flatMap(([k, v]) => [...(DUREES.has(k) ? [chemin + k] : []), ...durees(v, chemin + k + '.')]));

test('arene --agreger : les verdicts ne portent aucune durée (ni temps ni heures), à aucune profondeur (décision 62 e)', () => {
  const j2 = { critere: 'J2-38', lieu: 'contact', automate: 'scripte', variante: 'scripte', graine: 1, gagne: true, ticGagne: 4020, issue: { etat: 'gagne', tic: 4020 }, temps: 4 };
  const j1 = { critere: 1, lieu: 'eveil', automate: 'eveil', graine: 1, ticGagne: 1400, cellules: 120, issue: { etat: 'gagne', tic: 1400 }, passe: true, empreinte: 1, temps: 3 };
  const r = agreger([j111(1, true), j111(2, false), j2, j1]);
  assert.ok(r.some(x => x['J2-38']) && r.some(x => x.critere === 'J1-11'), JSON.stringify(r));
  assert.deepEqual(durees(r), [], JSON.stringify(r).slice(0, 400));
  // le reste du verdict est gardé
  assert.ok(r.some(x => x.critere === 'J1-11' && x.parties === 2 && x.victoires === 1 && x.d13));
});
