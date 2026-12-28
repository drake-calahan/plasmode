// Lot T3-3 (docs/v2/s1/lot-t3-3.md) : la fumée de ses sondes, et ses relevés relus : la borne de la seconde ligne de [Rétracter] (juste à 2 S près, 90 fois sur 100, un pouls après la fin de la fonte), et ce que
// dit la carte de fin du Dédale, contre la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resumerDit } from '../tools/sondes/rendre-t32.mjs';
import { resumer } from '../tools/sondes/fin-t33.mjs';
import { resumer as resumerCalme } from '../tools/sondes/calme-t33.mjs';
import { resumer as resumerSecond } from '../tools/sondes/apercu-second-t33.mjs';
import { cequiManque, cequiTue } from '../src/interface/compte-dedale.js';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), LIEUX = ['detour', 'contact', 'lampe', 'dedale', 'carmin'];

test('« Ensuite : 7 S de moins par pouls, ce bras mangeait. », sur 200 parties de cinq lieux, graines 3781 à 3820 : juste à 2 S près au moins 90 fois sur 100 (104 sur 109) ; un bras qui ne mange pas, 30 sur 32 ; le signe, 138 sur 141', () => {
  const L = releve('t33-dit'); assert.deepEqual(L.map(l => `${l.lieu} ${l.graine}`), LIEUX.flatMap(lieu => Array.from({ length: 40 }, (_, k) => `${lieu} ${3781 + k}`)));
  const r = resumerDit(L), m = r['mange dit'], a = r['autre dit']; assert.deepEqual([m.n, m.justes, m.signe, a.n, a.justes, a.signe], [109, 104, 107, 32, 30, 31]); assert.ok(m.justes >= 0.9 * m.n && a.justes >= 0.9 * a.n);
  // la ligne muette : ce qu'elle tait vaut moins de 2 S, 42 fois sur 50
  assert.deepEqual([r['mange tu'].n, r['mange tu'].justes, r['autre tu'].n, r['autre tu'].justes, r.sansFin], [13, 12, 37, 30, 1]);
});

const JEUX = [...['route', 'attendre', 'tard', 'sansRoute', 'corps', ...[1200, 1800, 2400, 3000, 4200].map(t => `route${t}`)].map(j => [j, null]), ...['puis', 'forte'].flatMap(g => ['route', 'route1200', 'route1800', 'route2400', 'route3000'].map(j => [j, g])), ...['route', 'route1200', 'route1800'].map(j => [j, 'faible'])];
test('la carte de fin du Dédale, sur 460 parties, graines 3821 à 3840 : l\'avance, l\'ordre, les secondes, l\'attente, les deux allures, l\'heure de la Garde et celle du dernier flocon sont vraies partout ; ses pas, à deux près, sauf quatre fois', () => {
  const L = releve('t33-fin'); assert.equal(L.length, 460); for (const [j, g] of JEUX) assert.deepEqual(L.filter(l => l.joueur === j && l.garde === g).map(l => l.graine), Array.from({ length: 20 }, (_, k) => 3821 + k), `${j} ${g}`);
  const R = resumer(L), faux = Object.values(R).flatMap(r => r.faux); assert.equal(faux.length, 4); assert.ok(faux.every(f => f.slice(1).join() === 'pas'), JSON.stringify(faux)); assert.ok(L.every(l => Math.abs(l.compte.total - l.vrai.pas) <= 4));
  // (le même module, relu : ce que le relevé a compté donne encore la même cause)
  for (const l of L) { if (l.etat !== 'gagne') assert.equal(cequiManque(l.compte), l.manque); if (l.cause === 'plusDeCoeur') assert.equal(cequiTue(l.compte), l.tue); }
});
test('les gestes de cette carte font gagner : une Route dès le début, 20 fois sur 20, et ton cœur jamais envoyé, ou resté sans bras, aucune ; [Garde Forte], neuf fois sur les onze parties perdues par un bras qui mange ; et 22 premiers cœurs morts sur 22, faute de flocon', () => {
  const L = releve('t33-fin'), R = resumer(L), de = (j, g, k) => L.find(l => l.joueur === j && l.garde === g && l.graine === k);
  assert.deepEqual([R.route.gagnees, R['route puis'].gagnees, R['route forte'].gagnees, R.attendre.gagnees, R.sansRoute.gagnees, R.route2400.gagnees], [20, 20, 20, 0, 0, 0]); assert.deepEqual([R.attendre.manques, R.sansRoute.manques, R.route2400.manques], [{ jamais: 20 }, { attend: 20 }, { attend: 20 }]);
  const B = L.filter(l => l.manque === 'bras' && l.joueur !== 'corps'); assert.equal(B.length, 11); assert.equal(B.filter(l => ['forte', 'puis'].some(g => de(l.joueur, g, l.graine).etat === 'gagne')).length, 9);
  const M = L.filter(l => l.cause === 'plusDeCoeur'); assert.equal(M.length, 22); assert.ok(M.every(l => l.tue === 'faim' && l.vrai.faim >= 23 && /^Ce qui a manqué : du sucre\./.test(l.lignes[1])));
});
test('fumée : tools/sondes/fin-t33.mjs — usage refusé ; une partie courte, jouée', () => {
  assert.equal(noeud(['tools/sondes/fin-t33.mjs']).status, 2); assert.equal(noeud(['tools/sondes/fin-t33.mjs', '3821-3821', '--joueurs', 'personne']).status, 2); assert.equal(noeud(['tools/sondes/fin-t33.mjs', '3821-3821', '--garde', 'moyenne']).status, 2);
  const r = noeud(['tools/sondes/fin-t33.mjs', '3821-3821', '--joueurs', 'attendre', '--duree', '300']); assert.equal(r.status, 0, r.stderr); const l = JSON.parse(r.stdout); assert.deepEqual([l.joueur, l.graine, l.compte.ordre, l.manque], ['attendre', 3821, -1, 'jamais']);
});
test('la carte de fin de Premier contact, sur 600 parties de cinq plans, graines 201 à 320 : aucune phrase fausse ; une défaite a une cause au plus et un seul geste, sans nombre', () => {
  const L = releve('t33-contact'), PLANS = ['assaut', 'attendre', 'attendre3', 'trancher', 'vivres']; assert.deepEqual(L.map(l => `${l.plan} ${l.graine}`), PLANS.flatMap(p => Array.from({ length: 120 }, (_, k) => `${p} ${201 + k}`)));
  assert.deepEqual(L.filter(l => l.fausses.length > 0), []); const P = L.filter(l => l.etat !== 'gagne'); assert.equal(P.length, 314);
  for (const l of P) { const g = l.carte.filter(t => t.startsWith('Pour gagner : ')); assert.equal(g.length, 1, l.carte.join(' | ')); assert.doesNotMatch(g[0], /\d/); assert.ok(l.carte.filter(t => t.startsWith('Ce qui a manqué : ')).length <= 1); }
});
test('[× 4] proposé quand rien n\'est neuf, sur 30 parties, graines 3841 à 3846 : la moitié du temps au dédale, de 7 à 18 fois sur 100 ailleurs', () => {
  const L = releve('t33-calme'); assert.equal(L.length, 30); const r = resumerCalme(L); assert.deepEqual(Object.fromEntries(Object.entries(r).map(([k, q]) => [k, Math.round(100 * q.part)])), { dedale: 51, contact: 7, detour: 9, lampe: 12, carmin: 18 });
});
test('« Dans 19 s, un second cœur naît dans la part coupée », sur 2 376 coupes au hasard de sept plans et lieux, graines 3848 à 3859 : né à l\'heure 947 fois sur 950, jamais oublié ; « tu bloques son second cœur » : bloqué 25 fois sur 27', () => {
  const L = releve('t33-second'); assert.equal(L.length, 2376);
  for (const q of ['vivres', 'trancher', 'assaut', 'attendre3', 'lampe', 'dedale', 'carmin']) assert.equal(new Set(L.filter(l => l.quoi === q).map(l => l.graine)).size, 12, q);   // (au Détour, la Lame est fermée)
  const { tien, rivale } = resumerSecond(L); assert.deepEqual([tien.dits, tien.nes, tien.oublis, tien.touches, rivale.dits, rivale.nes, rivale.oublis, rivale.touches, rivale.bloques], [925, 922, 0, 0, 25, 25, 0, 27, 25]);
  // promis au bout du pouls, puis tus parce que l'aperçu n'a vu naître personne : quinze fois, et quinze fois personne n'est né
  assert.equal(tien.tus + rivale.tus, 15); assert.ok(L.filter(l => l.promis > 0 && l.dit === null).every(l => l.vrai === null));
  // les trois fausses : chez toi, une rivale coupe ou mord la part pendant l'attente ; l'aperçu ne joue pas ses décisions (sans elles, la même coupe donne le cœur, les trois fois)
  assert.deepEqual(L.filter(l => l.dit !== null && !l.dit.touche && l.vrai === null).map(l => [l.quoi, l.graine, l.tic, l.org]), [['vivres', 3851, 1409, 1], ['assaut', 3851, 1409, 1], ['attendre3', 3848, 1409, 1]]);
});
test('fumée : tools/sondes/mutations-t33.mjs — la suite de [Rétracter] (S), le compte et la carte du Dédale (C, L, G), la carte de fin (E), la pause (A), le calme (V), le carnet et les noms (N), le second cœur (K) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t33.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n, de = 1) => Array.from({ length: n - de + 1 }, (_, k) => `${c}${de + k}`);
  assert.deepEqual(l.map(m => m.id), [...suite('S', 11), ...suite('C', 24), ...suite('L', 9), ...suite('G', 3), ...suite('E', 14), ...suite('A', 5), ...suite('V', 24), ...suite('N', 33), 'K1', 'K2', 'K17', ...suite('K', 16, 3)]);
  assert.equal(noeud(['tools/sondes/mutations-t33.mjs', racine]).status, 2);
  const R = releve('t33-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
