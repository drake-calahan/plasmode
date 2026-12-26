// Lot T2b-1c (docs/v2/s1/lot-t2b-1c.md) : la fumée de ses sondes, et ses relevés relus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CAS, essayer, resumer } from '../tools/sondes/droit-199.mjs';
import { comparer, couterImage, resumerPoints, LIEUX } from '../tools/sondes/apercu-205.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' });
const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/droit-199.mjs (critères 199-2 et 199-3) — Premier contact, graine 1, un Appel seul au flocon 2 : le bras, son passage, ses cellules loin ; `droit` ôté, la règle d\'avant ; le résumé ; usage refusé', () => {
  const [a] = essayer('seul', 1, 1, [], { duree: 900 }), [b] = essayer('seul', 1, 1, ['droit'], { duree: 900 });
  assert.deepEqual([a.flocon, a.graine, a.passage, b.passage], [CAS.seul.parties[1].ordres[0][1], 1, b.passage, a.passage]);
  assert.ok(a.contact !== null && b.contact !== null && a.ratio >= 1 - 1e-9 && b.ratio >= 1 - 1e-9, JSON.stringify([a, b]));
  assert.ok(a.loin === 0 && b.loin > 0 && a.contact < b.contact, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
  const r = resumer([a, b]); assert.deepEqual([r.ordres, r.contacts], [2, 2]); assert.ok(r.loin > 0 && r.loin < 100);
  assert.equal(noeud(['tools/sondes/droit-199.mjs', '1-1', '--cas', 'rien']).status, 2); assert.equal(noeud(['tools/sondes/droit-199.mjs', '1-1', '--sans', 'rien']).status, 2);
});

test('fumée : tools/sondes/mutations-t2b1c.mjs porte la règle (R), le passage gardé (G), la donnée, la sauvegarde et la trame (S), l\'écran (E), la rupture tue (U), la troisième réunion (P) et l\'aperçu (A) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les a toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b1c.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('R', 15), ...suite('G', 7), ...suite('S', 8), ...suite('E', 10), ...suite('U', 4), ...suite('P', 7), ...suite('A', 35)]);   // (P et A : la troisième réunion et 205 c)
  assert.equal(noeud(['tools/sondes/mutations-t2b1c.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b1c-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});

test('fumée : tools/sondes/apercu-205.mjs (critère 205-1) — dans les quatre lieux, graine 1, trois instants : l\'aperçu est le passage que la pose trace, à tous les points, et le bras qui sert part de là ; l\'image pendant qu\'on vise ; usage refusé', () => {
  const L = LIEUX.flatMap(l => comparer(l, 1, { instants: [63, 304, 707], par: 5 })), R = resumerPoints(L);
  assert.deepEqual(Object.keys(R), [...LIEUX, 'tout']); assert.deepEqual([R.tout.points, R.tout.memes, R.tout.brasLoin], [60, 60, 0], JSON.stringify(L.filter(p => p.refus !== true && (!p.memes || p.bras > 2))));
  assert.ok(R.tout.sans > 0, 'des cellules du joueur ne servent aucun Appel');
  const i = couterImage({ images: 60, tours: 1, tic: 100 }); assert.ok(i.vises > 0 && i.avec > 0 && i.sans > 0, JSON.stringify(i));
  assert.equal(noeud(['tools/sondes/apercu-205.mjs', 'rien']).status, 2); assert.equal(noeud(['tools/sondes/apercu-205.mjs', 'points', '1-1', '--lieux', 'rien']).status, 2);
});

test('les relevés t2b1c-* portent les nombres que le rapport cite : 199-2 et 199-3 sur deux fois quarante graines, les bornes sur 200, l\'écran, J2-38, le tic en mêlée', () => {
  const D = releve('t2b1c-droit'), rang = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; }, a2 = x => Math.round(x * 100) / 100;
  const droit = (regle, a, b) => { const J = D.filter(x => x.regle === regle && x.graine >= a && x.graine <= b && x.passage !== undefined && x.refus === undefined), C = J.filter(x => x.ratio !== undefined), s = c => J.reduce((n, x) => n + x[c], 0);
    return [J.length, C.length, a2(rang(C.map(x => x.ratio), 0.5)), a2(rang(C.map(x => x.ratio), 0.95)), Math.round(1000 * s('loin') / s('nees')) / 10, rang(C.map(x => x.contact), 0.5)]; };
  assert.deepEqual([droit('avant', 1, 40), droit('apres', 1, 40)], [[920, 779, 1.04, 1.27, 23.9, 75.7], [921, 835, 1.02, 1.12, 0.4, 68.1]]);
  assert.deepEqual([droit('avant', 341, 380), droit('apres', 341, 380)], [[920, 772, 1.05, 1.31, 23.9, 75.3], [921, 828, 1.02, 1.12, 0.5, 68.4]]);
  const P = releve('t2b1c-plans'), E = releve('t2b1c-ecran'), gagne = (L, f) => L.filter(f).filter(x => x.etat === 'gagne').length;
  for (const [plan, tous, joueur] of [['vivres', 151, 166], ['trancher', 116, 123], ['assaut', 138, 145], ['attendre3', 21, 16], ['attendre', 6, 2]]) {
    assert.deepEqual(['tous', 'joueur'].map(r => gagne(P, x => x.regle === r && x.plan === plan)), [tous, joueur], plan); assert.equal(P.filter(x => x.regle === 'tous' && x.plan === plan).length, 200);
  }
  assert.deepEqual(['tous', 'joueur'].map(r => [gagne(E, x => x.regle === r && x.graine <= 20), gagne(E, x => x.regle === r)]), [[19, 73], [20, 73]]);
  const J = releve('t2b1c-j2-38'); for (const lieu of ['eveil', 'detour', 'contact', 'lampe']) assert.deepEqual(J.filter(x => x.lieu === lieu && x.gagne).map(x => x.graine), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], lieu);
  assert.equal(releve('t2b1c-j2-38-joueur').filter(x => x.gagne).length, 10);
  const M = releve('t2b1c-melee'), rapport = c => Math.round(1000 * rang([1, 2, 3, 4, 5].map(g => rang(M.filter(x => x.graine === g).map(x => x.apres[c] / x.avant[c]), 0.5)), 0.5)) / 1000;
  assert.deepEqual([M.length, rapport('mediane'), rapport('moyenne')], [45, 1.026, 1.055], 'le tic en mêlée (192 a) : la médiane des médianes de chaque graine');
});
