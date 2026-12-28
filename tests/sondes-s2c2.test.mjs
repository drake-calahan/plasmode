// Tâche S1-2c2 (décisions 164 h, 166, 168 c et d, 169 b et c) : les fumées des outils dont docs/v2/s1/lot-s1-2c2.md cite les chiffres. Celle du mode
// `contact` d'ordre-164.mjs (168 c) vit avec l'outil, tests/sondes-164.test.mjs ; celle de merci-contact-v1.mjs, tests/victoires-v1.test.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/mutations-s2c2.mjs porte un ordre armé (A), ce qu\'un ordre remplace (H), les mineurs de la contre-épreuve (N, Y), l\'écran (E), les raccourcis (R), les mots (T), la Morsure qui ne prendra rien (M) et les gardes de 169 c (W) et ce que les captures ont montré (V), trouve chaque motif une fois (--verifier) et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-s2c2.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('A', 10), ...suite('H', 5), 'N1', 'Y1', 'Y9', 'Y16', 'Y20', 'Y21', 'Y24', ...suite('E', 12), ...suite('R', 5), ...suite('T', 6), ...suite('M', 13), 'W2', 'W3', ...suite('V', 26)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2c2.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('fumée : merci-contact-v1.mjs, son journal porte les ordres d\'une partie, chacun à son tic : ceux de tests/donnees/s1-2c2-merci-g1.json (166 f)', async () => {
  const { mesurerMerci } = await import('../tools/sondes/merci-contact-v1.mjs'), journal = [];
  mesurerMerci(1, { joueur: 'ecran', duree: 1100, journal });
  const garde = JSON.parse(readFileSync(new URL('./donnees/s1-2c2-merci-g1.json', import.meta.url), 'utf8'));
  assert.deepEqual([garde.lieu, garde.graine], ['contact', 1]); assert.ok(journal.length >= 4, `${journal.length} ordres`);
  assert.deepEqual(JSON.parse(JSON.stringify(journal)), garde.journal.filter(o => o.tic <= journal[journal.length - 1].tic), 'les mêmes ordres, aux mêmes tics');
});
