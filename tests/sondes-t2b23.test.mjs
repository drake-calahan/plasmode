// Lot T2b-23 (décisions 260 d et 262 du cahier du J3 ; docs/v2/s1/lot-t2b-23.md) : la table des mutations se lit encore, et les relevés du lot disent ce que dit son rapport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' }), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/t2b-23-${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/mutations-t2b23.mjs porte la règle (R), le compte à rebours (D), les deux voies (V), la plaie (L), la carte de fin (C, F) et l\'horloge retenue (H) ; chaque motif une fois ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b23.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id).sort(); assert.deepEqual(ids, [...rangs('R', 8), ...rangs('D', 7), ...rangs('V', 11), ...rangs('L', 15), ...rangs('C', 14), ...rangs('F', 11), ...rangs('H', 27)].sort());
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile))); assert.equal(noeud(['tools/sondes/mutations-t2b23.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const M = releve('mutations'); assert.deepEqual(M.filter(m => m.table === 't2b23').map(m => m.id).sort(), ids); assert.ok(M.every(m => m.prise && !m.invalide), JSON.stringify(M.filter(m => !m.prise || m.invalide)));
});

test('260 (d) et 262 : sur 1 800 parties, aucune des deux règles ne change une victoire en défaite ; la seconde ne change que des parties perdues à 0:00', () => {
  const P = releve('parties').filter(o => o.avant !== undefined), de = nom => P.filter(o => o.regle === nom);
  assert.deepEqual([de('260 d').length, de('262').length], [46, 27]); assert.deepEqual(P.filter(o => o.avant.etat === 'gagne' && o.apres.etat !== 'gagne'), []);
  assert.equal(de('260 d').filter(o => o.avant.etat !== 'gagne' && o.apres.etat === 'gagne').length, 5); assert.ok(de('262').every(o => o.avant.etat === 'perdu' && o.avant.tic === 5999 && o.apres.etat === 'gagne'), JSON.stringify(de('262')[0]));
});
