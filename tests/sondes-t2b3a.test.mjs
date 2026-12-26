// Lot T2b-3a (décision 194 a, b, c du J3, docs/v2/s1/lot-t2b-3a.md) : la fumée de ses mutations. Ses autres sondes sont essayées par tests/comptes-194.test.mjs (gain-194.mjs, le livre du
// monde) et tests/gain-194.test.mjs (juger-194.mjs, le texte de l'écran contre ce livre).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('fumée : tools/sondes/mutations-t2b3a.mjs (décisions 194 a, b, c, 198 b à e et 199 a) porte le champ 55 (A), l\'état du corps (B), le Trésor (C), la cause (D), le flocon (E), qui et où (F), la durée et la hausse (G), la feuille (H), ce que 198 en ôte et y ajoute (R), la ligne au pouls où le chiffre tombe (T), le panneau (I) et chaque phrase (P), trouve chaque motif une fois, refuse le dépôt lui-même, et son relevé ne porte aucune survivante', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b3a.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  const ids = [...suite('A', 28), ...suite('B', 18), ...suite('C', 8), ...suite('D', 20), ...suite('E', 14), ...suite('F', 21), ...suite('G', 9), ...suite('H', 16), ...suite('R', 20), ...suite('T', 32), ...suite('I', 17), ...suite('P', 129)];
  assert.deepEqual(l.map(m => m.id), ids); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b3a.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b3a-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});
