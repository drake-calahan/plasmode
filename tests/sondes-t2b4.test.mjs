// Lot T2b-4 du J3 (décisions 204, 206 et 208 ; docs/v2/s1/lot-t2b-4.md) : les fumées de ses sondes. causes-208, signes-204 et carte-204 ont les leurs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { noter, resume, mesurer } from '../tools/sondes/fleche-208.mjs';
import { verites, reponses } from '../tools/sondes/verites-204.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/mutations-t2b4.mjs trouve chaque motif une fois (--verifier), sans deux mutations du même nom, et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-t2b4.mjs', racine, '--verifier', '--json']), L = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual(L.filter(m => m.motifs !== 1 || !m.compile).map(m => m.id), []); assert.equal(r.status, 0, r.stderr); assert.ok(L.length >= 240, `${L.length}`); assert.equal(new Set(L.map(m => m.id)).size, L.length);
  assert.equal(noeud(['tools/sondes/mutations-t2b4.mjs', racine]).status, 2);
});

test('fleche-208 : la flèche est juste si celui qu\'elle montre perd le premier, ou les deux à moins d\'une seconde ; elle montre le mauvais camp ; elle est pour rien ; elle manque', () => {
  // (toi, elle : dans combien de tics chacun perd sa première cellule ; ce que dit la flèche : qui perd)
  assert.deepEqual([[20, null, 'toi'], [20, 40, 'toi'], [40, 20, 'elle'], [22, 20, 'toi'], [20, 29, 'elle']].map(q => noter(...q)), Array(5).fill('juste'));
  assert.deepEqual([[20, null, 'elle'], [20, 30, 'elle'], [40, 20, 'toi']].map(q => noter(...q)), Array(3).fill('faux'));
  assert.deepEqual([noter(null, null, 'toi'), noter(20, null, null), noter(20, 25, null), noter(null, null, null)], ['rien', 'muet', 'muet', 'calme']);
  const p = { ici: { juste: 6, faux: 1, rien: 1, muet: 3, calme: 9 }, usees: { juste: 4, faux: 1, rien: 3, muet: 5, calme: 7 }, combat: 2, nees: 5, durees: [3, 9, 5] }, R = resume([p]);
  assert.deepEqual(R, { combats: 20, fleches: 8, nees: 2.5, duree: 5, ici: { juste: 75, faux: 12.5, rien: 12.5, muet: 30 }, usees: { juste: 50, faux: 12.5, rien: 37.5, muet: 50 } });
});
test('fleche-208 joue une partie : des combats, des flèches, et chaque combat a sa note dans les deux vérités', () => {
  const r = mesurer('assaut', 1), somme = o => Object.values(o).reduce((a, b) => a + b, 0); assert.ok(r.nees > 0 && r.durees.length > 0 && r.combat > 0, JSON.stringify(r)); assert.equal(somme(r.ici), somme(r.usees)); assert.ok(r.ici.juste > r.ici.faux, JSON.stringify(r.ici));
});

test('204-3, verites-204 : le monde d\'un instant, et les questions qu\'il tranche ; la même partie rend les mêmes réponses', () => {
  const v = verites('assaut', 49, 1640, 160), Q = reponses(v), q = n => Q.find(o => o.q === n); assert.deepEqual(reponses(verites('assaut', 49, 1640, 160)), Q);
  assert.equal(v.tic, 1640); assert.ok(v.contact[0] > 0 && v.combats.length === 1); assert.deepEqual(q(1).dit, 'Azur'); assert.equal(q(1).dans, v.premiere.azur);
  // la coupe annoncée : la même au 2 et au 3, à une seconde près de son arrivée
  assert.ok(v.coupe !== null && q(2).coupe === Math.ceil(v.coupe.dans / 10)); assert.deepEqual([q(3).dit, q(3).ou], ['oui', [v.coupe.x, v.coupe.y]]);
  assert.ok(Q.every((o, k) => k === 0 || o.q > Q[k - 1].q)); assert.equal(q(8).reperes.find(r => r.repere === q(8).dit).ou.join(), v.azur[0].join(), 'la lettre du cœur d\'Azur'); assert.equal(q(9).dit, null);
});
test('204-3 : deux camps qui perdent à moins d\'une seconde l\'un de l\'autre, ou un bras à un second cœur, ne sont pas une question', () => {
  const V = { graine: 2, combats: [{ ou: [50, 50], n: 4, toi: 20, azur: 25 }], bras: [{ n: 1, type: 1, x: 60, y: 60, tete: [55, 55], cause: 'coupé', depuis: 60, second: true, touche: false, gagne: 0, reste: null }], coupe: null, morceaux: [{ n: 9, relie: true, centre: [40, 40] }], restes: [], flocons: [{ x: 1, y: 1, reste: 200, vide: false }], coeurs: [], azur: [] };
  assert.deepEqual(reponses(V).map(o => o.q), [2, 3, 5, 6, 9]);
  const bras = o => reponses({ ...V, combats: [{ ...V.combats[0], azur: 40 }], bras: [{ ...V.bras[0], second: false, ...o }] }).find(o => o.q === 4)?.dit;
  assert.equal(reponses({ ...V, combats: [{ ...V.combats[0], azur: 40 }] })[0].dit, 'toi');
  assert.deepEqual([bras({}), bras({ cause: 'barré' }), bras({ cause: 'libre', touche: true }), bras({ cause: 'libre' }), bras({ cause: 'libre', gagne: 2 }), bras({ cause: 'arrivé' }), bras({ depuis: 59 })], ['a', 'b', 'b', 'c', 'd', undefined, undefined]);
});
