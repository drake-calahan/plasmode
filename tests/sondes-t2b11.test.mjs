// Lot T2b-11 (docs/v2/s1/lot-t2b-11.md) : la fumée de ses sondes, et ses relevés relus.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { attentes } from '../tools/sondes/attentes-t2b11.mjs';
import { phrases, ordresRoutes, ATTENDENT } from '../tools/sondes/fin-t2b11.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' });
const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/attentes-t2b11.mjs — la partie du huitième joueur neuf : une attente d\'un seul tenant, de 4:24 à la fin, et le flocon riche tenu dès 9:00 ; le relevé dit la même ; usage refusé', () => {
  const r = attentes('neuf', 45), lu = releve('t2b11-attentes')[0]; assert.deepEqual([r.gagne, r.fin, r.attentes, r.tot[0]], [true, 6290, [[264, 366, 'rien']], 5400]);
  assert.deepEqual({ ...lu, sans: undefined }, { ...r, sans: undefined }); assert.equal(noeud(['tools/sondes/attentes-t2b11.mjs', 'detour']).status, 2);
});

test('fumée : tools/sondes/fin-t2b11.mjs — sa partie : ses deux coupes et sa Route finie, chaque phrase vraie dans le monde ; deux Routes tirées au sort partent par les deux côtés ; usage refusé', () => {
  const r = phrases('neuf', 45); assert.deepEqual(r.coupes.map(c => [c.genre, c.t, c.faux]), [['contourne', 3599, []], ['detache', 5399, []]]); assert.equal(r.coupes[1].sansLui, false, 'sans sa Poussée, la part ne tient pas à 9:15'); assert.deepEqual(r.tues, []);
  assert.deepEqual(r.routes, [{ t: 1829, manque: 3, flocon: 3, autre: true, dit: 3 }, { t: 1829, manque: 0, autre: false, dit: null }]); assert.deepEqual(r, releve('t2b11-phrases')[0]);
  for (const g of [1, 2, 3]) { const J = ordresRoutes(g).filter(o => o.commande.ordre === 'route').map(o => o.commande.jalons[0][0]).sort((a, b) => a - b); assert.ok(J.length === 2 && J[0] < 45 && J[1] > 70, `${J}`); }
  assert.equal(noeud(['tools/sondes/fin-t2b11.mjs', 'rien', '1-1']).status, 2);
});

test('le relevé des phrases : aucune fausse, chez ceux qui agissent et chez ceux qui attendent (213 a) ; une Poussée nommée sur une part qu\'un Appel aurait recousue au même tic ; une Route finie par un autre bras le dit toujours, et son nombre tombe entre le plus court et le flocon', () => {
  const R = releve('t2b11-phrases'); assert.deepEqual([...new Set(R.map(r => r.joueur))], ['neuf', 'detour', 'detour-relie', 'detour-recoud', 'detour-routes', 'detour-regarde']);
  for (const attend of [false, true]) {
    const L = R.filter(r => ATTENDENT.includes(r.joueur) === attend), C = L.flatMap(r => r.coupes); assert.ok(C.length >= 20); assert.equal(L.flatMap(r => r.tues).length, 0);
    assert.deepEqual(C.flatMap(c => c.faux), attend ? [] : ['sans ce geste, recousue aussi']);
  }
  const T = R.flatMap(r => r.routes); assert.ok(T.filter(r => r.autre).length >= 25); assert.ok(T.filter(r => r.autre).every(r => r.manque <= r.dit && r.dit <= r.flocon), JSON.stringify(T)); assert.ok(T.filter(r => !r.autre).every(r => r.dit === null));
});

test('le relevé des attentes : la fin proposée, vingt secondes tenues après la dernière coupe, ne change l\'issue d\'aucune partie', () => {
  const R = releve('t2b11-attentes'), robots = R.filter(r => r.joueur !== 'neuf'); assert.equal(robots.length, 40); const V = 4;   // TENUES[4] : 20 s
  assert.ok(R.every(r => (r.tot[V] > 0) === r.gagne)); const rendues = robots.filter(r => r.gagne).reduce((a, r, _, L) => a + (r.fin - r.tot[V]) / 10 / L.length, 0); assert.ok(rendues > 55 && rendues < 70, `${rendues}`);
});

test('fumée : tools/sondes/mutations-t2b11.mjs porte l\'épingle en route (A), Échap (E), la Lentille (L), la Route (R) et la carte de fin du Détour (D) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b11.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('A', 18), ...suite('E', 4), ...suite('L', 5), ...suite('R', 12), ...suite('D', 19)]); assert.equal(noeud(['tools/sondes/mutations-t2b11.mjs', racine]).status, 2);
  const R = releve('t2b11-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
