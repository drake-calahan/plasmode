// Lot T2b-2 (docs/v2/s1/lot-t2b-2.md), décision 253 : la fumée de ses sondes, et le relevé de J2-38 sur le nouveau lieu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurerCompte } from '../tools/sondes/verite-sucre-203.mjs';
import { mesurerCoeur } from '../tools/sondes/coeur-azur-260.mjs';
import { mesurerLigne } from '../tools/sondes/ligne-260.mjs';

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

// Décision 260 (a) : la passe des deux joueurs neufs (lot-t2b-2.md, § 9)
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/mutations-260.mjs porte l\'ordre annulé (A), le refus (R), le toucher muet (M), le cœur d\'Azur (H), la coupe arrêtée au cœur (K) et la ligne du bas (L) ; chaque motif une fois ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-260.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id); assert.deepEqual([...ids].sort(), [...rangs('A', 11), ...rangs('R', 7), ...rangs('M', 7), ...rangs('H', 18), ...rangs('K', 3), ...rangs('L', 14)].sort());
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile))); assert.equal(noeud(['tools/sondes/mutations-260.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b2-mutations-260'); assert.deepEqual(R.filter(m => m.prise !== true || m.invalide).map(m => m.id), []); assert.deepEqual(new Set(R.map(m => m.id)), new Set(ids));
  assert.deepEqual(releve('t2b2-mutations-refondues').filter(m => m.prise !== true || m.invalide).map(m => `${m.table} ${m.id}`), []);
});

test('260 (a, 4) : sur une vraie partie, à 390 de large, le signe du cœur d\'Azur est sur son cœur à chaque image, aucune goutte ne le couvre, et le toucher sur lui ouvre sa feuille ; le relevé livré le dit de toutes, aux trois tailles', async () => {
  const [b] = await mesurerCoeur('assaut', 504, { tous: 50, tailles: [[390, 844]], duree: 1500 }); assert.ok(b.images > 200 && b.ecartees > 200 && b.touchers >= 20, JSON.stringify(b)); assert.deepEqual([b.sans, b.loin, b.ecart, b.dessus, b.rates], [0, 0, 0, 0, 0]);
  const L = releve('t2b2-coeur-260'), somme = (v, c) => L.filter(l => l.version === v).reduce((n, l) => n + l[c], 0); assert.deepEqual(['sans', 'loin', 'ecart', 'dessus', 'rates'].map(c => somme('apres', c)), [0, 0, 0, 0, 0]);
  assert.equal(somme('avant', 'images'), somme('apres', 'images')); assert.ok(somme('avant', 'loin') > somme('avant', 'images') / 2 && somme('avant', 'rates') > somme('avant', 'touchers') / 2, 'forme d\'avant : loin de lui plus d\'une image sur deux');
});

test('260 (a, 6) : sur une vraie partie, aucun nombre de la ligne du bas n\'a plus d\'une seconde de retard ; le relevé livré le dit de seize', async () => {
  const b = await mesurerLigne('assaut', 504, { duree: 1500 }); assert.ok(b.images > 1000 && b.pleines > 100, `${b.images}, ${b.pleines}`); assert.equal(b.nombre, 0, JSON.stringify(b.fautes));
  const L = releve('t2b2-ligne-260'), de = v => L.filter(l => l.version === v); assert.equal(de('apres').length, 16); assert.equal(de('apres').reduce((n, l) => n + l.nombre, 0), 0); assert.ok(de('avant').reduce((n, l) => n + l.nombre, 0) > 0);
});
