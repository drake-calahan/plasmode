// Décision 163 (f) à (k) du J3 (cahier, § 0.45 ; docs/v2/s1/lot-163b.md) : les fumées des trois outils du lot, les sondes cause-163.mjs et
// cartes-163.mjs (ajoutée après contre-163b.md) et les mutations-163b.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/cause-163.mjs rejoue une partie du quatrième joueur neuf, 200 tics (la dernière trame est celle du tic 199) : chaque relevé à sa forme, et son coût ; un usage faux est refusé', async () => {
  const { mesurer } = await import('../tools/sondes/cause-163.mjs'), [r, ...autres] = await mesurer(racine, { graines: [14], fin: 200, cout: true });
  assert.equal(autres.length, 0);
  assert.deepEqual([r.graine, r.tics, r.baisses, r.faim, r.delaiFaim, r.ruptures, r.morsures], [14, 199, [], [], null, [], []]);
  assert.deepEqual(r.lambeau, { tics: 0, moins: null, plus: null, eteintes: 0, montrees: 0 });
  assert.ok(r.seuils.avant > 0 && r.seuils.apres === null, JSON.stringify(r.seuils));
  assert.equal(r.cout.images, 100); assert.equal(r.cout.contre, undefined); assert.ok([...r.cout.trame, ...r.cout.peau].every(x => x > 0), JSON.stringify(r.cout));
  const cli = noeud(['tools/sondes/cause-163.mjs', racine, '--graines=13', '--fin=50', '--json']);
  assert.equal(cli.status, 0, cli.stderr); assert.equal(JSON.parse(cli.stdout.trim()).graine, 13);
  assert.deepEqual(Object.keys((await mesurer(racine, { graines: [14], fin: 60, cout: true, contre: racine }))[0].cout.contre), ['trame', 'peau', 'ecartTrame', 'ecartPeau']);
  assert.equal(noeud(['tools/sondes/cause-163.mjs', racine, '--graines=12']).status, 2);
  assert.equal(noeud(['tools/sondes/cause-163.mjs', racine, `--contre=${racine}`]).status, 2, '--contre sans --cout');
  assert.equal(noeud(['tools/sondes/cause-163.mjs']).status, 2);
});

test('fumée : tools/sondes/cartes-163.mjs joue une vraie partie, le plan « trancher » à la graine 257 : une victoire par la faim, et la carte dit la coupe qui l\'a donnée (contre-163b.md, D3 : 98 S, la carte se taisait) ; une partie arrêtée n\'a pas de carte ; un usage faux est refusé', async () => {
  const { modules, carteDe } = await import('../tools/sondes/cartes-163.mjs'), M = await modules(racine), r = carteDe(M, 'trancher', 257);
  // (refondu, lot T2b-10, décision 224 a : ta Lame ne coupe qu'à la portée de tes jetons, les parties changent. Forme d'avant : graine 4 ; même carte, prise parmi 201 à 320)
  // (refondu, lot T2b-9, décision 215 d : une coupe d'Azur a une porteuse et se paie, les parties changent. Forme d'avant : graine 14 ; même carte, à la première graine de 1 à 60 qui la donne)
  // (refondu, décision 199 (b) : la graine 258 avant ; les bras vont droit à l'Appel, la partie n'est plus la même. Même carte, à la première graine de 1 à 60 qui la donne)
  // (refondu à la réunion de T2b : la graine 251 avant ; avec la Poussée à chemin et le cœur qui ne marche que sur ordre, décisions 182 et 197, Azur y tient jusqu'au temps)
  // (refondu, décision 194 d : la graine 4 avant, et deux lignes ; sa coupe de 3:48 n'a pas pris les derniers S d'Azur, la carte ne dit plus d'elle « ce qui a compté », et
  // une troisième ligne dit ce que tes coupes ont tué, 172 d)
  // (refondu à la tâche S1-2c3 : la graine 13 avant ; depuis la décision 161 k la partie change, et sa carte y dit les flocons tenus)
  assert.deepEqual([r.plan, r.graine, r.voie, r.lignes.length], ['trancher', 257, 'faim', 3], JSON.stringify(r));
  assert.match(r.lignes[2], /^Tes \d+ coupes ont tué \d+ cellules d'Azur\. /);
  // (refondu, T2b-4, décision 199 d : « ta coupe de 6:18 » avant, en temps écoulé ; la carte de fin compte maintenant en temps restant, comme l'écran)
  assert.match(r.lignes[1], /^Ce qui a compté : ta coupe, quand il restait \d+:\d\d \(− \d+ S pour Azur\)\.$/);
  assert.ok(r.coupes.some(t => t <= r.baisse[0] && t >= r.baisse[0] - 10) && r.tenus.every(([n, s]) => n > 0 && s > 0), JSON.stringify(r));
  assert.equal(carteDe(M, 'vivres', 1, { fin: 40 }), null);
  // (décision 165 b) sans coupe, ni Morsure, ni flocon visé, la carte dit les flocons tenus ; avant, elle se taisait 25 fois sur 40
  // (graine 1 avant la tâche S1-2c3 : elle y dit maintenant « tu tenais un flocon qu'elle visait »)
  // (graine 3 avant la décision 186 (i) : même suite, sous la conduite de 171, 175 à 179)
  // (refondu, décision 199 (b) : le plan « vivres » à la graine 2 avant ; les bras vont droit à l'Appel, et cette partie-là se gagne autrement)
  // (refondu, lot T2b-9 : la graine 4 avant, qui dit maintenant la coupe)
  // (refondu, lot T2b-10, décision 224 a : la graine 11 avant)
  const v = carteDe(M, 'trancher', 253);
  assert.deepEqual(v.lignes, ['Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.', `Ce qui a compté : tu tenais ${v.tenus.length} flocons, et Azur ne mangeait plus sur aucun.`], JSON.stringify(v));
  for (const args of [[], [racine, '--graines=x'], [racine, '--autre']]) assert.equal(noeud(['tools/sondes/cartes-163.mjs', ...args]).status, 2, args.join(' '));
});

test('fumée : tools/sondes/mutations-163b.mjs porte les vivres à son cœur (F), l\'usure (G), le flocon de plus et la barre (H), le lambeau (I), ce qui a compté (J) et la faim du cœur (K), trouve chaque motif une fois (--verifier) et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-163b.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  // (décision 253 d : H1 et H2 ôtées, le sucre a quitté l'Objectif et la barre ne montre plus de vivres. Forme d'avant : « ...rangs('H', 11) »)
  assert.deepEqual(l.map(m => m.id), [...rangs('F', 6), ...rangs('G', 9), ...rangs('H', 11).slice(2), ...rangs('I', 10), ...rangs('J', 23), ...rangs('K', 7)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-163b.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});
