// Lot T2b-23 (décisions 260 d, 262 et 274 du cahier du J3 ; docs/v2/s1/lot-t2b-23.md) : la table des mutations se lit encore, et les relevés du lot disent ce que dit son rapport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' }), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/t2b-23-${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/mutations-t2b23.mjs porte la règle (R), le compte à rebours (D), les deux voies (V), la plaie (L), la carte de fin (C, F), l\'horloge retenue (H) et la garde de 274 (G) ; chaque motif une fois ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b23.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id).sort(); assert.deepEqual(ids, [...rangs('R', 8), ...rangs('D', 7), ...rangs('V', 15), ...rangs('L', 17), ...rangs('C', 14), ...rangs('F', 11), ...rangs('H', 30), ...rangs('G', 13)].sort());
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile))); assert.equal(noeud(['tools/sondes/mutations-t2b23.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const M = releve('mutations'); assert.deepEqual(M.filter(m => m.table === 't2b23').map(m => m.id).sort(), ids); assert.ok(M.every(m => m.prise && !m.invalide), JSON.stringify(M.filter(m => !m.prise || m.invalide)));
});

test('260 (d) et 262 : sur 1 800 parties, aucune des deux règles ne change une victoire en défaite ; la seconde ne change que des parties perdues à 0:00', () => {
  const P = releve('parties').filter(o => o.avant !== undefined), de = nom => P.filter(o => o.regle === nom);
  assert.deepEqual([de('260 d').length, de('262').length], [46, 27]); assert.deepEqual(P.filter(o => o.avant.etat === 'gagne' && o.apres.etat !== 'gagne'), []);
  assert.equal(de('260 d').filter(o => o.avant.etat !== 'gagne' && o.apres.etat === 'gagne').length, 5); assert.ok(de('262').every(o => o.avant.etat === 'perdu' && o.avant.tic === 5999 && o.apres.etat === 'gagne'), JSON.stringify(de('262')[0]));
});

test('265 : rejouées sur l\'état réuni avec v2, le panneau compris, aucune des deux règles ne perd une victoire ; la phrase d\'avant en perdait quatre, et trois avant la réunion', () => {
  const P = releve('parties-reunie'), de = nom => P.filter(o => o.regle === nom && o.avant !== undefined), total = nom => P.find(o => o.regle === nom && o.gagnees !== undefined), perdues = L => L.filter(o => o.avant.etat === 'gagne' && o.apres.etat !== 'gagne').map(o => `${o.plan} ${o.graine}`);
  for (const nom of ['260 d', '262']) { const t = total(nom); assert.equal(t.parties, 1800); assert.equal(de(nom).length, t.changees); assert.deepEqual(perdues(de(nom)), [], nom); assert.ok(t.total[1] > t.total[0]); }
  assert.ok(de('262').every(o => o.avant.etat === 'perdu' && o.avant.tic === 5999 && o.apres.etat === 'gagne')); const G = total('262').gagnees; for (const p of ['vivres', 'trancher', 'assaut', 'trancherSuit', 'assautSuit']) assert.ok(G[p][1] <= 60, p); for (const p of ['attendre', 'attendre3']) assert.ok(G[p][1] <= 10, p);
  assert.deepEqual(perdues(de('phrase, réunie')), [506, 567, 575, 591].map(g => `ordresEtat ${g}`)); assert.deepEqual(perdues(de('phrase, 925de001')), [506, 567, 591].map(g => `ordresEtat ${g}`));
});

test('274 : un joueur qui ne choisit jamais voit chacune des 702 mercis durer ses dix-huit secondes entières ; avant, 27 finissaient plus tôt', () => {
  const M = releve('mercis').filter(o => o.plan !== undefined), P = releve('parties-reunie').filter(o => o.regle === '260 d sans 274' && o.avant !== undefined); assert.equal(M.length, 702); assert.deepEqual(M.filter(o => o.apres !== 180), []);
  assert.equal(M.filter(o => o.avant !== null && o.avant < 180).length, 27); assert.equal(M.filter(o => o.avant === null).length, 11, 'la tranche que la panne du siège avait coupée');
  assert.deepEqual(P.map(o => [o.plan, o.graine, o.avant.etat, o.apres.etat]), [['complet5SansPrise', 552, 'gagne', 'perdu']]);
});
