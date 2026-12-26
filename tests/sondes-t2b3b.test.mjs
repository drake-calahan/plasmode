// Tâche T2b-3b (décision 194 d, e, f, docs/v2/s1/lot-t2b-3b.md) : les fumées de ses sondes. Celle de verite-194.mjs est tests/verite-194.test.mjs, la mesure de coups-194.mjs
// est rejouée par tests/coups-194.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { crediter, compter } from '../tools/sondes/coups-194.mjs';
import { relever } from '../tools/sondes/cartes-194.mjs';
import { mesurerGestes } from '../tools/sondes/gestes-194.mjs';
import { mesurerDabord } from '../tools/sondes/dabord-194.mjs';

const COMPTES = { A: 17, B: 7, C: 9, D: 23, E: 10, F: 12, G: 6, H: 4, I: 7, J: 6, K: 8, L: 13 };
test('fumée : tools/sondes/coups-194.mjs (critère 167-1) — des coupes au hasard de plus dans la mêlée : sept sans effet, aucune créditée par la règle ; sans la coupe que la carte nomme, Azur n\'est pas à ta merci', () => {
  // (refaites à la réunion de T2b, décisions 182 d, 191 a et 195 e, qui changent les parties, ces trois fumées ; forme d'avant, graine 251 : [11, 9, 0, 0, []], et { tic: 2460, coup: 2340, pris: 268, avec: 2401, sans: null })
  const r = crediter('trancher', 252); assert.deepEqual([r.coupes, r.sansEffet, r.crediteesJeu, r.utilesTues, r.ecarts], [8, 7, 0, 0, []]);
  assert.deepEqual(compter('trancher', 252), { plan: 'trancher', graine: 252, etat: 'gagne', tic: 3240, nommee: 'dernier', coup: 3120, pris: 354, avec: 3181, sans: null });
});
test('fumée : tools/sondes/cartes-194.mjs — la carte d\'une partie, et ce que le monde en dit : son cœur, ce qu\'il mange, ses faims', () => {
  // (forme d'avant : graine 251, tic 2 399, [[2341, 6]], 24 repas, « Tes 2 coupes ont tué 13 cellules d'Azur. »)
  const r = relever('trancher', 252, { fin: 3180 }); assert.deepEqual([r.etat, r.tic, r.faims, r.repas, r.fin.coeurs, r.fin.mange], ['enCours', 3179, [[3121, 6]], 56, 1, 0]); assert.match(r.carte[0], /^Tes 3 coupes ont tué 23 cellules d'Azur\./);
});
test('fumée : tools/sondes/gestes-194.mjs (194 e) — une partie perdue au temps, le trait que la carte conseille tombe dans le monde du dernier tic : à ta merci 6 s plus tard', () => {
  // (forme d'avant : graine 233, [[5], [961], true, 5, null])
  const r = mesurerGestes('attendre3', 255); assert.deepEqual([r.mange, r.depuis, r.lame.merci, r.appel.flocon, r.suite], [[5], [771], true, 5, null]); assert.ok(r.lame.tics >= 60 && r.lame.tics <= 72, `${r.lame.tics} tics`);
  assert.equal(mesurerGestes('trancher', 252), null, 'une partie gagnée : rien à conseiller');
});
test('fumée : tools/sondes/dabord-194.mjs (194 f) — [D\'abord] sur l\'une des trois épingles : les deux autres ne servent presque plus de pointes au second pouls, sans lui elles en servent', () => {
  const L = mesurerDabord('vivres', 1, { fin: 700 }); assert.deepEqual(L.map(l => [l.tic, l.cible]), [[300, 1], [300, 2], [300, 3], [600, 1], [600, 2], [600, 3]]);
  for (const a of L.flatMap(l => l.autres)) { assert.ok(a.sans >= 50, JSON.stringify(a)); assert.ok(a.avec <= 5, JSON.stringify(a)); }
});
test('fumée : tools/sondes/mutations-t2b3b.mjs porte la mesure (A), la carte (B, C), le temps écoulé (D, E), les gestes (F), les six gardes (G), [Confirmer] (H), la Menace (I), « en sauve 3 » (J) [D\'abord] (K) et la carte de 195 (L) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b3b.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b3b.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b3b-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});
