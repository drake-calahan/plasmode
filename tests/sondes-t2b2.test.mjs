// Lot T2b-2 (décision 207-2, docs/v2/s1/lot-t2b-2.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as D from '../tools/sondes/duree-207.mjs';
import { aManger } from '../src/interface/textes/acte1.js';

const { lirePhrase, relever, resumer, groupes = () => assert.fail('duree-207.mjs, groupes : pas encore') } = D;
const COMPTES = { E: 12, S: 7, P: 10 };
test('fumée : tools/sondes/mutations-t2b2.mjs porte l\'estimation (E), les états (S) et les phrases (P) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b2.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b2.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b2-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});

test('fumée : tools/sondes/duree-207.mjs lit la phrase telle que l\'écran l\'écrit, et la juge à ce qui arrive', () => {
  for (const etat of [0, 1]) for (const [sec, faim] of [[50, true], [50, false], [240, false]]) assert.deepEqual(lirePhrase(aManger(6, sec, etat, faim)), [etat, sec]);
  assert.equal(lirePhrase('Son cœur est pressé : 6 s de suite (2/6)'), null);
  const p = relever('vivres', 1, { duree: 300 }); assert.deepEqual([p.plan, p.graine, p.s.length > 3, p.s[0].length], ['vivres', 1, true, 3]); assert.ok(p.s.every(([, e, sec]) => e === 0 && sec >= 10));
  // sur des parties fabriquées : il se vide à 300 s, on avait dit quatre minutes à 60 s ; « trop tard » à 500 s, il se vide à 560 : démenti ; dans la troisième, il ne se vide pas
  const r = resumer([{ plan: 'x', fin: 310, vide: [300], sauts: [], s: [[60, 0, 240]] }, { plan: 'x', fin: 570, vide: [560], sauts: [], s: [[500, 2, 300], [510, 2, 300]] }, { plan: 'x', fin: 599.9, vide: [], sauts: [], s: [[400, 1, 300], [500, 2, 300]] }]);
  assert.deepEqual([r.parties, r.tard, r.instants, r.attendre, r.restait], [3, [1, 2], [2, 3], [0, 1], 100]); assert.equal(r.partiesDuree, 2);
  // un saut d'ici là : la durée ne se juge pas
  assert.equal(resumer([{ plan: 'x', fin: 310, vide: [300], sauts: [200], s: [[60, 0, 240]] }]).instantsDuree, 0); assert.equal(resumer([{ plan: 'x', fin: 310, vide: [300], sauts: [300], s: [[60, 0, 240]] }]).instantsDuree, 0, 'tranchée d\'un coup');
});

// (207-2, la règle ajoutée après les graines neuves : « trop tard » y était démenti 10 fois sur 188 au total, mais 8 sur 79 chez ceux qui agissent)
test('207-2 : une phrase se juge aussi chez les joueurs qui agissent, à part de ceux qui attendent', () => {
  const l = ['attendre', 'vivres', 'attendre3', 'trancher', 'vivres'].map((plan, graine) => ({ plan, graine })), g = groupes(l);
  assert.deepEqual(g.map(([nom, q]) => [nom, q.map(p => p.graine)]), [['tous', [0, 1, 2, 3, 4]], ['agissent', [1, 3, 4]], ['attendent', [0, 2]], ['attendre', [0]], ['vivres', [1, 4]], ['attendre3', [2]], ['trancher', [3]]]);
});
