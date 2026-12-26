// Lot T2b-1d (docs/v2/s1/lot-t2b-1d.md) : la fumée de ses sondes, et ses relevés relus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LIEUX, couterImage, resumer, survoler } from '../tools/sondes/survol-211.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' });
const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/survol-211.mjs (critère 211-1) — dans les quatre lieux, graine 1, deux instants : le trait paraît si et seulement si le clic pose un Appel, le même ; l\'image pendant que la souris court, et la carte qui ne se refait pas pour elle ; usage refusé', () => {
  const L = LIEUX.flatMap(l => survoler(l, 1, { instants: [63, 304], par: 6 })), R = resumer(L);
  assert.deepEqual(Object.keys(R), [...LIEUX, 'tout', 'faits', 'faux']); assert.deepEqual([R.tout.points, R.tout.justes, R.faux], [48, 48, {}], JSON.stringify(L.filter(p => p.faux !== null))); assert.ok(R.tout.traits >= 10 && R.tout.traits < 48 && R.tout.attend === 24, JSON.stringify(R.tout));
  const i = couterImage({ images: 120, tours: 1, tic: 100 }); assert.ok(i.traits > 0.2 && i.avec > 0 && i.sans > 0, JSON.stringify(i)); assert.deepEqual(i.refaites[0], i.refaites[1], 'le trait ne refait pas la carte'); assert.ok(i.refaites[0] < 0.4, JSON.stringify(i));
  assert.equal(noeud(['tools/sondes/survol-211.mjs', 'rien']).status, 2); assert.equal(noeud(['tools/sondes/survol-211.mjs', 'points', '1-1', '--lieux', 'rien']).status, 2);
});

test('le relevé du rapport : 2 000 points, quatre lieux, cinq graines, tous justes ; un trait plein a toujours posé son Appel, « Trop loin » jamais', () => {
  const P = releve('t2b1d-points'), R = resumer(P); assert.deepEqual([R.tout.points, R.tout.justes, R.faux], [2000, 2000, {}]); assert.deepEqual([R.tout.traits, R.tout.poses, R.tout.limite, R.tout.loin], [1087, 1081, [15, 6], [0, 40]]);
  assert.equal(new Set(P.map(p => `${p.lieu} ${p.graine}`)).size, 20); assert.ok(P.every(p => !p.parait || p.limite || p.pose === 'oui')); assert.ok(P.every(p => p.mot !== 'Trop loin' || p.pose !== 'oui'));
});

test('fumée : tools/sondes/mutations-t2b1d.mjs porte le trait au survol (S), la carte de lecture (C), les mots de la carte (M) et ses toiles (T) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b1d.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('S', 23), ...suite('C', 6), ...suite('M', 6), ...suite('T', 26)]);
  assert.equal(noeud(['tools/sondes/mutations-t2b1d.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b1d-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
