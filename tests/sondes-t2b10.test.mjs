// Lot T2b-10 (décisions 217 b, 218, 221 b, 224 et 227, docs/v2/s1/lot-t2b-10.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurerPlan } from '../tools/sondes/plans-contact.mjs';
import { REACTION } from '../tools/sondes/suivre-ecran.mjs';
import { mesurer, resumer } from '../tools/sondes/verite-218.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/proposer-221.mjs (217-1) relève la coupe que l\'écran propose, la joue dans une jumelle, tout de suite et deux secondes après, et lit dix secondes si son cœur mange', () => {
  const r = noeud(['tools/sondes/proposer-221.mjs', '--plans', 'assaut', '--graines', '589', '--fin', '1530']); assert.equal(r.status, 0, r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)); assert.equal(l.length, 1); assert.deepEqual([l[0].plan, l[0].graine], ['assaut', 589]); assert.ok(l[0].vues > 0 && l[0].dispo >= 2);
  assert.deepEqual(l[0].l.map(x => x.slice(0, 2)), [[1505, 0], [1525, 1]]); for (const x of l[0].l) assert.ok(/^0{10}$/.test(x[2]) && /^0{10}$/.test(x[3]), 'dix secondes sans manger, par la règle et par le corps');
});

test('fumée : tools/sondes/plans-contact.mjs (217-3) joue le lecteur, qui trace la coupe proposée deux secondes après l\'avoir vue, et le joueur naïf, qui coupe sans la lire', () => {
  const l = mesurerPlan('assaut', 589, { fin: 1570, suit: true }), p = l.propositions.find(q => q.id === 'lame'); assert.deepEqual([p.tic, p.suivi - p.tic, p.fait, l.coupes], [1535, REACTION, 'fait', 1]);
  const n = mesurerPlan('assaut', 529, { fin: 1200, naif: { coupes: 1, repit: 0 } }); assert.deepEqual([n.naives, n.permises, n.coupes], [[1190], 1, 1]);
  assert.deepEqual(mesurerPlan('assaut', 529, { fin: 1200, naif: { coupes: 0, repit: 0 } }).naives, [], 'aucune coupe permise, aucune coupe');
});

test('fumée : tools/sondes/verite-218.mjs (217-1) demande à l\'aperçu ce que devient son cœur, joue le même trait dans une jumelle, et lit trois secondes s\'il mange', () => {
  const r = mesurer('assaut', 529, { fin: 1310, essais: 2 }); assert.deepEqual(r.l.map(x => x[0]), [1200, 1200, 1300, 1300]); for (const x of r.l) assert.ok(x[1] === 2 && x[3] === '111' && x[4] === 1, JSON.stringify(x));
  assert.deepEqual(resumer([{ l: [[1, 1, 4, '000', -1], [1, 1, 4, '0-', -1], [1, 1, 4, '001', -1], [1, 2, 4, '111', 1], [1, 2, 4, '110', 1], [1, 2, 4, '111', 0], [1, 3, 4, '111', -1]] }]), { resume: true, parties: 1, plus: 3, plusVrai: 2, encore: 3, encoreVrai: 2, cheminJuste: 2, autres: { 3: 1 } });
});
