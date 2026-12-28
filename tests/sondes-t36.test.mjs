// Lot T3-6 (docs/v2/s1/lot-t3-6.md) : la fumée de sa sonde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { placeDe } from '../tools/sondes/carmin-t36.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url));
const lire = (...a) => { const r = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/carmin-t36.mjs', ...a], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n').map(l => JSON.parse(l)); };

test('fumée : tools/sondes/carmin-t36.mjs — chaque coupe annoncée et son issue, ce que l\'écran a répondu, ce qu\'elle a coûté (graine 3818, Carmin à mi-chemin)', () => {
  const [r] = lire('3818-3818', '--places', 'mi'), C = r.coupes, par = s => C.filter(c => c.sort === s);
  // (réuni avec T2b-2 : le doigt simulé ouvre une épingle du premier coup, le bruit de ses touchers suivants n'est plus le même, et la partie non plus ; au doigt exact, les ordres des deux codes sont les mêmes.
  // Formes d'avant : dix coupes, 6, 1 et 3 ; la première partie en emportait plus de cent cases)
  assert.deepEqual([r.gagne, C.length, par('lame').length, par('seule').length, par('coupe').length], [0, 14, 7, 3, 4]);
  // (celles qui partent : l'Appel est pris au même moment, il n'y en a plus, ou rien ne prend la cellule)
  assert.deepEqual(par('coupe').map(c => [c.libres, c.touches.at(-1)[1], c.refus]), [[1, -1, 0], [0, 2, 0], [0, 2, 0], [1, 0, 1]]); assert.ok(par('coupe').at(-1).perdues > 100, 'la dernière le coupe en deux');
  // (et sans qu'aucune coupe ne tombe, C1 sort trois fois du corps que l'Objectif compte, puis pour de bon, par la dernière coupe ; un second cœur naît dans la part coupée)
  assert.deepEqual([r.enDeux.map(q => q[0]), r.enDeux.map(q => q[2] > 0), r.enDeux.at(-1)[3], r.seconds.length], [[7, 7, 7, 7], [true, true, true, false], 'coupe', 1]);
  assert.ok(C.every(c => c.issue >= c.t && c.issue <= c.t + 61)); assert.ok(r.fil.length === 18 && r.fil.every(f => f.length === 6 && f[0] <= f[1]));
});
test('fumée : la même partie, `+parfaite` ne laisse partir aucune coupe et se gagne ; `+seul` n\'a pas de Carmin ; une place inconnue se refuse', () => {
  const [p, s] = lire('3818-3818', '--places', 'mi+parfaite,mi+seul'); assert.ok(p.coupes.length > 10 && p.coupes.every(c => c.sort !== 'coupe' && c.sort !== 'muette') && p.gagne === 1);
  assert.ok(s.coupes.length === 0 && s.fil.every(f => f[2] === 0 && f[5] === 0));
  assert.equal(spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/carmin-t36.mjs', '1-1', '--places', 'ailleurs'], { cwd: racine }).status, 2);
});

test('fumée : le joueur qui regarde l\'écran (joueur-258.mjs, décision 258 d) agit là où la carte le dit ; devant l\'écran d\'avant, aucun de ses gestes ne part ; et chaque coupe dit ce qu\'elle séparerait', () => {
  const J = 'sud-phrase-relais-t78-d30-l66-pare-coud-fuit-juste-s90-relie-va-tranche', [r, a] = lire('4803-4803', '--places', 'mi+ecarts+garde', '--jeux', `${J},${J}-aveugle`, '--duree', '2400');
  assert.ok(r.regard.appels.length + r.regard.lames.length > 0, JSON.stringify(r.regard)); assert.ok(r.regard.lames.every(l => l[2] >= 5)); assert.deepEqual(a.regard, { appels: [], lames: [], relies: [], laissees: [] });
  assert.ok(r.coupes.length > 0 && r.coupes.every(c => ['colonie', 'flocon', 'pont', 'rien'].includes(c.vise[0]) && c.vise[1] >= 0), JSON.stringify(r.coupes));
  assert.equal(placeDe('mi+ecarts+garde').garde, 1); assert.equal(placeDe('mi+ailleurs'), null);
});

test('tools/sondes/gestes-t36.mjs : le journal rejoué en entier rend la partie jouée, au dixième de P, gagnée ou perdue, et aucun ordre n\'y tombe (256 (b) 3)', () => {
  // (4827 : des épingles posées par [Remplacer] naissent un pouls après leur ordre ; sept ordres suivants tombaient, et la partie gagnée à 93 P se rejouait perdue à 57,7. 4836 : perdue à l'examen faute de stock, elle se lisait à 0 P)
  const r = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/gestes-t36.mjs', '4827,4836', '--places', 'unmi+garde+prix0', '--temoin'], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(r.status, 0, r.stderr);
  const L = r.stdout.trim().split('\n').map(l => JSON.parse(l)); assert.deepEqual(L.map(x => x.graine), [4827, 4836]);
  for (const x of L) assert.deepEqual([x.rejoue, x.rejoueGagne, x.tombes], [x.stock, x.gagne, 0], JSON.stringify(x)); assert.ok(L[0].gagne === 1 && L[0].stock > 90 && L[1].gagne === 0 && L[1].stock > 40, JSON.stringify(L));
  // (et reprise à 3:00 sans rien ôter, chaque ordre retrouve son épingle par sa place et sa naissance : la même partie encore)
  for (const x of L) assert.deepEqual(x.blanc, [x.stock, x.gagne, 0], JSON.stringify(x));
});
