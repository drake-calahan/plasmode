// Lot T2b-17 (décisions 240 c, 244 et 245 c, docs/v2/s1/lot-t2b-17.md) : les fumées de ses sondes, et ses bornes relues dans ses relevés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurer as doigt } from '../tools/sondes/doigt-236.mjs';
import { mesurer as loupe, resumer } from '../tools/sondes/loupe-240.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
const COMPTES = { D: 12, F: 2, V: 7, P: 3, R: 2, A: 6, B: 9, M: 6, C: 7, U: 7 };

test('fumée : tools/sondes/mutations-t2b17.mjs porte la loupe (D), le revenu et la vue (F), un choix fait à l\'arrêt (V), la parade tracée (P), Relier refusé (R), l\'appui long (A), le bas du téléphone (B), le panneau sur le disque (M), son cœur sous un bouton (C), la bulle et les quatre coins (U) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b17.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b17.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b17-mutations'); assert.deepEqual(R.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(R.map(m => m.id)), new Set(ids));
});

test('fumée : tools/sondes/loupe-240.mjs touche la carte à 390 de large, à 8 pixels près, et dit en combien de touchers la bonne feuille s\'ouvre', () => {
  const r = resumer([loupe('assaut', 501, { fin: 20, pas: 10, ecarts: [0, 8], tailles: [[390, 844]] })]); assert.ok(r['coeur 390 0'].n >= 1 && r['tete 390 8'].n >= 2, JSON.stringify(r));
  for (const [k, q] of Object.entries(r)) { assert.equal(q.coups.reduce((a, b) => a + b, 0), q.n, k); assert.equal(q.coups[1], q.n, `${k} : au premier toucher`); }
});

test('fumée : tools/sondes/doigt-236.mjs joue aussi la parade tracée à travers les ciseaux (paradeTrait), dans les deux sens', () => {
  const r = doigt('assaut', 501, { fin: 1500, pas: 300, tailles: [[823, 707]] }).compte; for (const e of [0, 8]) { assert.deepEqual(r[`paradeTrait 823 ${e}`], [2, 2]); assert.deepEqual(r[`parade 823 ${e}`], [1, 1]); }
});

const L = releve('t2b17-loupe'), D = releve('t2b17-doigt'), part = (r, lieu, k) => { const q = L.find(x => x.regle === r && x.lieu === lieu && x.touche === k); return q.coups[1] / q.n; }, geste = (r, lieu, k) => { const q = D.find(x => x.regle === r && x.lieu === lieu && x.geste === k); return [q.pareils, q.joues]; };
test('la borne de 240 (c), à Premier contact, à 8 pixels près : la Poussée et la reprise d\'une épingle au premier geste, au moins 80 % à 390 et à 823 ; avant, 20 à 60 % ; la coupe et la parade restent à 100 %', () => {
  for (const l of [390, 823]) {
    for (const g of ['poussee', 'lever']) { const [a, b] = geste('apres', 'contact', `${g} ${l} 8`), [c, d] = geste('avant', 'contact', `${g} ${l} 8`); assert.ok(a / b >= 0.8, `${g} ${l} : ${a} sur ${b}`); assert.ok(c / d < 0.62, `avant, ${g} ${l} : ${c} sur ${d}`); }
    for (const g of ['tete', 'pointe', 'coeur']) { assert.ok(part('apres', 'contact', `${g} ${l} 8`) >= 0.9, `${g} ${l}`); assert.ok(part('avant', 'contact', `${g} ${l} 8`) < 0.65); }
  }
  for (const l of [1400, 823, 390]) for (const g of ['coupe', 'parade']) for (const e of [0, 8]) { const [a, b] = geste('apres', 'contact', `${g} ${l} ${e}`); assert.equal(a, b, `${g} ${l} ${e}`); }
});

test('la borne de 240 (c) : la feuille d\'une autre épingle, au premier toucher ou au second, ne s\'ouvre pas plus souvent qu\'avant', () => {
  for (const l of [1400, 823, 390]) for (const g of ['tete', 'pointe', 'coeur']) { const q = r => L.find(x => x.regle === r && x.lieu === 'contact' && x.touche === `${g} ${l} 8`).meprises; assert.ok(q('apres') <= q('avant'), `${g} ${l} : ${q('apres')}, avant ${q('avant')}`); }
});
