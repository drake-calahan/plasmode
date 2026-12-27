// Lot T3-3 (docs/v2/s1/lot-t3-3.md) : la fumée de ses sondes, et ses relevés relus : la borne de la seconde ligne de [Rétracter] (juste à 2 S près, 90 fois sur 100, un pouls après la fin de la fonte), et ce que
// dit la carte de fin du Dédale, contre la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resumerDit } from '../tools/sondes/rendre-t32.mjs';
import { resumer } from '../tools/sondes/fin-t33.mjs';
import { cequiManque, cequiTue } from '../src/interface/compte-dedale.js';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), LIEUX = ['detour', 'contact', 'lampe', 'dedale', 'carmin'];

test('« Ensuite : 7 S de moins par pouls, ce bras mangeait. », sur 200 parties de cinq lieux, graines 3781 à 3820 : juste à 2 S près au moins 90 fois sur 100 (104 sur 109) ; un bras qui ne mange pas, 30 sur 32 ; le signe, 138 sur 141', () => {
  const L = releve('t33-dit'); assert.deepEqual(L.map(l => `${l.lieu} ${l.graine}`), LIEUX.flatMap(lieu => Array.from({ length: 40 }, (_, k) => `${lieu} ${3781 + k}`)));
  const r = resumerDit(L), m = r['mange dit'], a = r['autre dit']; assert.deepEqual([m.n, m.justes, m.signe, a.n, a.justes, a.signe], [109, 104, 107, 32, 30, 31]); assert.ok(m.justes >= 0.9 * m.n && a.justes >= 0.9 * a.n);
  // la ligne muette : ce qu'elle tait vaut moins de 2 S, 42 fois sur 50
  assert.deepEqual([r['mange tu'].n, r['mange tu'].justes, r['autre tu'].n, r['autre tu'].justes, r.sansFin], [13, 12, 37, 30, 1]);
});
