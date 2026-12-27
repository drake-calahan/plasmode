// Lot T3-2 (docs/v2/s1/lot-t3-2.md) : la fumée de ses sondes, et ses relevés relus : la borne de la décision 242 (b), écrite avant toute mesure : sur 200 parties, aucune rupture causée par l'ordre, et le
// sucre rendu à 10 % près de l'aperçu, 95 fois sur 100.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resumer, resumerTermes } from '../tools/sondes/rendre-t32.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), LIEUX = ['detour', 'contact', 'lampe', 'dedale', 'carmin'];

test('fumée : tools/sondes/rendre-t32.mjs — le résumé compte à part ce que la fonte de l\'ordre a rompu et ce qu\'une rivale a rompu ; usage refusé', () => {
  const l = (o = {}) => ({ lieu: 'detour', genre: 'structure', n: 9, S: 10, promis: 8, rendu18: 8.2, reste60: 8, ruptures: [], sol: 0, fini: 160, ...o });
  const r = resumer([l(), l({ ruptures: [[90, 4, 0]], rendu18: 1, sol: 9 }), l({ ruptures: [[131, 10, 7]] }), l({ genre: 'mort' }), l({ genre: null })]);
  assert.deepEqual([r.structure.parties, r.structure.rompues, r.structure.autres, r.structure.coupees, r.structure.justes, r.mort.parties, r.tout.parties, r.rien], [3, 1, 1, 4, 2, 1, 4, 1]);
  assert.equal(noeud(['tools/sondes/rendre-t32.mjs']).status, 2); assert.equal(noeud(['tools/sondes/rendre-t32.mjs', 'detour', '3701']).status, 2);
});
test('la borne de 242 (b), sur 200 parties de cinq lieux, graines 3701 à 3740 : aucune rupture causée par l\'ordre, et le sucre rendu à 10 % près de l\'aperçu au moins 95 fois sur 100 ; avant, 139 bras rompus sur 156', () => {
  const R = releve('t32-rendre'), de = jeu => R.filter(l => l.jeu === jeu), A = de('avant'), B = de('apres');
  for (const L of [A, B]) assert.deepEqual(L.map(l => `${l.lieu} ${l.graine}`), LIEUX.flatMap(lieu => Array.from({ length: 40 }, (_, k) => `${lieu} ${3701 + k}`)));
  // les mêmes ordres, au même tic, dans les deux jeux. (`reuni` : rejoué sur la tête réunie avec T2b-10, qui change Premier contact)
  assert.deepEqual(A.map(l => [l.tic, l.genre]), B.map(l => [l.tic, l.genre]));
  const a = resumer(A), b = resumer(B); assert.deepEqual([a.structure.parties, a.structure.rompues, a.structure.justes], [156, 139, 10]);
  assert.deepEqual([b.tout.parties, b.tout.rompues], [195, 0]); assert.ok(b.tout.justes >= 0.95 * b.tout.parties, JSON.stringify(b.tout)); assert.ok(b.structure.justes >= 0.95 * b.structure.parties, JSON.stringify(b.structure));
  const U = de('reuni'), u = resumer(U); assert.deepEqual(U.map(l => `${l.lieu} ${l.graine}`), B.map(l => `${l.lieu} ${l.graine}`)); assert.equal(u.tout.rompues, 0); assert.ok(u.tout.justes >= 0.95 * u.tout.parties, JSON.stringify(u.tout));
  // le bras mort d'une cellule partait déjà par le bout (T2b-1b) : rien n'y change
  assert.deepEqual(a.mort, b.mort);
});
test('ce que rendre un bras change au pouls, sur les mêmes 200 parties : un bras qui mange fait baisser le Revenu 123 fois sur 125, et la phrase le dit ; le gain, 115 seulement ; 13 bras qui ne mangent pas le font baisser quand même, et l\'écran n\'en dit rien', () => {
  const T = releve('t32-termes'); assert.deepEqual(T.map(l => `${l.lieu} ${l.graine} ${l.tic} ${l.n}`), releve('t32-rendre').filter(l => l.jeu === 'reuni').map(l => `${l.lieu} ${l.graine} ${l.tic} ${l.n}`));
  const r = resumerTermes(T); assert.deepEqual([r.mesures, r.mangeurs, r.revenu, r.gain, r.autres, r.quandMeme], [194, 125, 123, 115, 69, 13]); assert.ok(r.revenu >= 0.95 * r.mangeurs && r.gain < 0.95 * r.mangeurs);
});
test('les autres lieux : 200 journaux des six lieux se rejouent au bit près, sauf à Carmin quand son joueur rend un bras, à partir du premier rang ; suivre l\'écran ne change rien, 140 parties sur 140', () => {
  const I = releve('t32-ident'); assert.equal(I.length, 200); for (const l of I) assert.ok(l.ecart === null || (l.lieu === 'carmin' && l.ecart[1] === 'monde.rendue'), JSON.stringify(l)); assert.equal(I.filter(l => l.ecart !== null).length, 5);
  const Q = releve('t32-suivre'); assert.equal(Q.length, 140); assert.ok(Q.every(l => l.pareille)); const gagne = j => Q.filter(l => l.joueur === j && l.etat === 'gagne').length; assert.deepEqual([gagne('contact, ordres'), gagne('contact, vivres'), gagne('contact, vivres, suit la Lame'), gagne('detour, suit l\'écran')], [36, 34, 36, 19]);
});
test('fumée : tools/sondes/mutations-t32.mjs — par le bout (B), la cellule touchée (P), l\'aperçu (F), l\'écran (E), la feuille (H) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t32.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (p, n) => Array.from({ length: n }, (_, k) => `${p}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('B', 8), ...suite('P', 10), ...suite('F', 6), ...suite('E', 8), ...suite('H', 8)]); assert.equal(noeud(['tools/sondes/mutations-t32.mjs', racine]).status, 2);
  const R = releve('t32-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
