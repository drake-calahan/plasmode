// Lot T2b-12 (docs/v2/s1/lot-t2b-12.md) : la fumée de ses sondes, et ses relevés relus.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { comparer } from '../tools/sondes/attentes-t2b12.mjs';
import { mesurer } from '../tools/sondes/feuille-t2b12.mjs';
import { mesurer as panneau } from '../tools/sondes/panneau-t2b12.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' });
const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const rang = (L, p) => { const t = [...L].sort((a, b) => a - b); return t[Math.min(t.length - 1, Math.floor(p * t.length))]; }, AGISSENT = ['detour', 'detour-relie', 'detour-recoud', 'detour-routes'];

test('fumée : tools/sondes/attentes-t2b12.mjs — la partie du huitième joueur neuf finit à 5 600, plus à 6 290, mêmes ordres ; le relevé dit la même ; usage refusé', () => {
  const r = comparer('neuf', 45); assert.deepEqual([r.memes, r.avant.gagne, r.avant.fin, r.apres.gagne, r.apres.fin], [true, true, 6290, true, 5600]); assert.deepEqual(r, releve('t2b12-attentes')[0]);
  assert.equal(noeud(['tools/sondes/attentes-t2b12.mjs', 'detour']).status, 2);
});

test('le jugement de 226 (a), graines 3001 à 3200, chez ceux qui agissent et chez celui qui attend (213 a) : aucune issue ne change, aucune cause, aucun ordre, aucune fin plus tardive', () => {
  const R = releve('t2b12-attentes').slice(1); assert.equal(R.length, 1000);
  for (const j of [...AGISSENT, 'detour-regarde']) assert.deepEqual(R.filter(r => r.joueur === j).map(r => r.graine), Array.from({ length: 200 }, (_, k) => 3001 + k), j);
  assert.deepEqual(R.filter(r => r.avant.gagne !== r.apres.gagne || r.avant.cause !== r.apres.cause || !r.memes || r.apres.fin > r.avant.fin), []);
  for (const j of AGISSENT.slice(0, 3)) { const L = R.filter(r => r.joueur === j), d = k => rang(L.map(r => r[k].derniere), 0.5); assert.ok(d('avant') >= 90 && d('apres') <= 30, `${j} : la dernière attente, ${d('avant')} s avant, ${d('apres')} s après`); }
});

test('fumée : tools/sondes/feuille-t2b12.mjs — une graine, la même qu\'au relevé ; usage refusé', () => {
  const L = mesurer(1, 1, { glisse: true }).filter(r => !r.rate), R = releve('t2b12-trait').filter(r => r.palier === 1); assert.ok(L.length > 0);
  // (lot T2b-17, décision 240 c : à 390, le Relier de cette graine, manqué au relevé, est donné du premier coup ; rien ne couvre son trait)
  const neuf = r => (r.taille === 390 && r.quoi === 'relier' ? [0] : []);
  for (const r of R) assert.deepEqual(L.filter(l => l.taille === r.taille && l.quoi === r.quoi).sort((a, b) => a.tic - b.tic).map(l => Math.round(100 * (l.couvert + l.panneau + l.hors))), [...neuf(r), ...r.apres.filter((_, k) => r.graines[k] === 1)], `${r.taille} ${r.quoi}`);
  assert.equal(noeud(['tools/sondes/feuille-t2b12.mjs']).status, 2);
});

test('la borne de 226 (b), quarante graines, chaque sorte d\'ordre, chaque taille, à × 1 et à × 2, panneaux compris : le trait annoncé est couvert à 0 % en médiane et à 10 % au plus au 95e centile ; les traits trop grands se comptent à part ; aucune feuille ne garde de vide, la vue revient toujours', () => {
  const R = releve('t2b12-trait'); assert.equal(R.length, 48); let grands = 0;
  for (const r of R) {
    const P = r.apres.filter((_, k) => !r.grands[k]), n = `× ${r.palier}, ${r.taille}, ${r.quoi}`; grands += r.grands.filter(g => g === 1).length;
    assert.ok(P.length >= 15 && rang(P, 0.5) === 0 && rang(P, 0.95) <= 10, `${n} : ${rang(P, 0.5)} et ${rang(P, 0.95)}`); assert.deepEqual([r.epinglesApres, r.videApres, r.retours], [0, 0, 0], n);
  }
  assert.ok(grands <= 30, `${grands} traits trop grands`); assert.ok(R.some(r => r.palier === 1 && rang(r.avant, 0.95) === 100), 'avant, des traits entiers sous un panneau');
  for (const t of [1400, 823, 390]) { const L = R.filter(r => r.palier === 1 && r.taille === t).flatMap(r => r.feuilleAvant); assert.deepEqual([rang(L, 0.5), rang(L, 0.95)], [0, 0], `la borne de l'ordre, la feuille seule, à × 1, toutes sortes confondues, était déjà tenue avant : ${t}`); }
});

test('fumée : tools/sondes/panneau-t2b12.mjs — une partie, la même qu\'au relevé ; après, « Trésor plein » et « Cœur repu » ne démentent plus la ligne du Trésor, une cause passée ne reste plus, dans aucune partie (226)', () => {
  const R = releve('t2b12-panneau'), avant = R.filter(r => r.moment === 'avant'), apres = R.filter(r => r.moment === 'apres'); assert.deepEqual([avant.length, apres.length], [40, 40]);
  assert.ok(avant.filter(r => r.pleinSous > 0).length >= 20); assert.deepEqual(apres.filter(r => r.pleinSous + r.repuSous + r.delieSans > 0 || Object.keys(r.causes).length > 0), []);
  const { moment, ...dit } = apres.find(r => r.joueur === 'eveil' && r.graine === 1); assert.equal(moment, 'apres'); assert.deepEqual(JSON.parse(JSON.stringify(panneau('eveil', 1))), dit);
  assert.equal(noeud(['tools/sondes/panneau-t2b12.mjs', 'eveil']).status, 2);
});

test('le relevé du Trésor (228 e) : chaque ligne vraie au livre du monde, chez ceux qui agissent et chez ceux qui attendent (213 a) ; « rien n\'y arrive » s\'écrivait plus d\'une fois sur cinq pouls', () => {
  const R = releve('t2b12-tresor'), A = R.filter(r => r.moment === 'apres'), B = R.filter(r => r.moment === 'avant'), s = (L, k) => L.reduce((a, r) => a + r[k], 0);
  for (const attend of [true, false]) { const L = A.filter(r => (r.joueur === 'attendre') === attend); assert.ok(L.length >= 10); assert.ok(s(L, 'tresors') >= 100 && s(L, 'corps') >= 100); assert.deepEqual([s(L, 'tresorsJustes'), s(L, 'etatsJustes')], [s(L, 'tresors'), s(L, 'etats')]); }
  assert.ok(s(B, 'rienArrive') / s(B, 'pouls') > 0.2);
});

test('fumée : tools/sondes/mutations-t2b12.mjs porte la fin du Détour (W), le carnet et la carte de fin (C), la hauteur d\'une feuille (H), le glissement (G), ce que l\'écran annonce (A), la vue (V), la bulle (B), la page (P), l\'alerte et les causes (T), où va le gain (U) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b12.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  const vive = id => id !== 'T4' && id !== 'T5' && id !== 'H7';   // (décision 254 b 1, T2b-20) l'aperçu prend la place de la feuille, plus rien à passer dessous : H7 n'a plus de règle à muter ; forme d'avant : les quatorze H. (décision 249 c, 5, T2b-19) « Cœur repu » n'est plus au panneau : ces deux-là n'ont plus de code à muter ; forme d'avant : les quatorze T. Le relevé du lot garde les siennes
  assert.deepEqual(l.map(m => m.id), [...suite('W', 13), ...suite('C', 11), ...suite('H', 14).filter(vive), ...suite('G', 11), ...suite('A', 10), ...suite('V', 12), ...suite('B', 4), ...suite('P', 5), ...suite('T', 14).filter(vive), ...suite('U', 12)]); assert.equal(noeud(['tools/sondes/mutations-t2b12.mjs', racine]).status, 2);
  const R = releve('t2b12-mutations'); assert.deepEqual(R.map(m => m.id).filter(vive), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
