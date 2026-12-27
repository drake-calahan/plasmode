// Lot T2b-2 (docs/v2/s1/lot-t2b-2.md), décision 253 : la fumée de ses sondes, et le relevé de J2-38 sur le nouveau lieu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurerCompte } from '../tools/sondes/verite-sucre-203.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' }), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);

test('fumée : tools/sondes/mutations-t2b2.mjs porte les phrases (P), le suivi des flocons (S), la barre (B), le Scripté (J) et le lieu (L), trouve chaque motif une fois (--verifier) et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-t2b2.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)); assert.deepEqual(l.map(m => m.id), [...rangs('P', 9), ...rangs('S', 13), ...rangs('B', 2), ...rangs('J', 9), ...rangs('L', 3)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b2.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('253 (d) : sur une partie entière au lieu livré, chaque compte de flocons que dit l\'Objectif est celui du monde, à trois secondes près', () => {
  const r = mesurerCompte('trancher', 1); assert.ok(r.justes > 3000, `${r.justes} phrases`); assert.deepEqual([r.faux, r.exemples], [0, []]);
  assert.ok(Object.keys(r.dits).some(d => /Il ne lui reste qu'un flocon\./.test(d)) && Object.keys(r.dits).some(d => /mange sur N flocons\./.test(d)) && Object.keys(r.dits).some(d => /[Uu]n seul flocon (le nourrit|nourrit son cœur)\./.test(d)), JSON.stringify(r.dits));
});

test('J2-38 sur le lieu de 253 (a) : le relevé livré tient, dix graines sur dix avant 6 000', () => {
  const L = readFileSync(new URL('../docs/v2/s1/releves/t2b2-j2-38.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual(L.map(l => l.graine).sort((a, b) => a - b), Array.from({ length: 10 }, (_, k) => k + 1)); assert.ok(L.every(l => l.critere === 'J2-38' && l.lieu === 'contact' && l.gagne && l.ticGagne < 6000));
});
