// Lot T2b-6 (décision 209, docs/v2/s1/lot-t2b-6.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const COMPTES = { T: 6 };
test('fumée : tools/sondes/mutations-t2b6.mjs porte [Tenir] muet (T) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b6.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b6.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b6-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});
