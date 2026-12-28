// Lot T3-6 (docs/v2/s1/lot-t3-6.md) : la fumée de sa sonde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { placeDe } from '../tools/sondes/carmin-t36.mjs';
import * as T34 from '../tools/sondes/carmin-t34.mjs';
import { journal } from '../src/jeu/partie.js';
import { comparer } from '../tools/sondes/garde-azur-264.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url));
const lire = (...a) => { const r = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/carmin-t36.mjs', ...a], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n').map(l => JSON.parse(l)); };

test('fumée : tools/sondes/carmin-t36.mjs — chaque coupe annoncée et son issue, ce que l\'écran a répondu, ce qu\'elle a coûté (graine 3818, Carmin à mi-chemin)', () => {
  const [r] = lire('3818-3818', '--places', 'mi'), C = r.coupes, par = s => C.filter(c => c.sort === s);
  // (réuni avec T2b-2 : le doigt simulé ouvre une épingle du premier coup, le bruit de ses touchers suivants n'est plus le même, et la partie non plus ; au doigt exact, les ordres des deux codes sont les mêmes.
  // Formes d'avant : dix coupes, 6, 1 et 3 ; la première partie en emportait plus de cent cases)
  // (réuni avec T2b-27, décision 272 : un doigt à côté d'un flocon tenu vise la case touchée, la partie change encore, aucune règle n'a bougé. Formes d'avant : [0, 14, 7, 3, 4], [[1, -1, 0], [0, 2, 0], [0, 2, 0], [1, 0, 1]],
  // la quatrième coupe de plus de cent cases, C1 sorti quatre fois et un second cœur)
  assert.deepEqual([r.gagne, C.length, par('lame').length, par('seule').length, par('coupe').length], [0, 10, 5, 1, 4]);
  // (celles qui partent : l'Appel est pris au même moment, il n'y en a plus, ou rien ne prend la cellule)
  assert.deepEqual(par('coupe').map(c => [c.libres, c.touches.at(-1)[1], c.refus]), [[1, 0, 1], [2, 0, 1], [1, 0, 1], [0, 2, 0]]); assert.deepEqual(par('coupe').map(c => c.perdues > 100), [false, true, true, false], 'la deuxième le coupe en deux');
  // (et sans qu'aucune coupe ne tombe, C1 sort quatre fois du corps que l'Objectif compte, puis pour de bon, par la deuxième coupe ; deux seconds cœurs naissent dans les parts coupées)
  assert.deepEqual([r.enDeux.map(q => q[0]), r.enDeux.map(q => q[2] > 0), r.enDeux.at(-1)[3], r.seconds.length], [[7, 7, 7, 7, 7], [true, true, true, true, false], 'coupe', 2]);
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
  // (4910 : une épingle posée par [Remplacer] naît un pouls après son ordre ; sept ordres suivants tombaient, et la partie gagnée à 105 P se rejouait perdue à 25,6. 4836 : perdue à l'examen faute de stock, elle se lisait à 0 P.
  // Réuni avec T2b-20, décision 257 : le bras touché ouvre sa fiche du premier coup, le bruit des touchers suivants du doigt simulé n'est plus le même ; au doigt exact, la partie 4827 garde ses 89 ordres des deux côtés. Forme d'avant :
  // 4827, gagnée à 93 P sur la place écrite en nombres, perdue à 57,6 depuis. Décision 267 : ces deux parties sont celles du lieu jugé en 264, 90 P à 0:00 ; forme d'avant : `livre`, où elles se gagnent toutes les deux dès 1:00)
  const r = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/gestes-t36.mjs', '4910,4836', '--places', 'juge264', '--temoin'], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(r.status, 0, r.stderr);
  const L = r.stdout.trim().split('\n').map(l => JSON.parse(l)); assert.deepEqual(L.map(x => x.graine), [4910, 4836]);
  for (const x of L) assert.deepEqual([x.rejoue, x.rejoueGagne, x.tombes], [x.stock, x.gagne, 0], JSON.stringify(x)); assert.ok(L[0].gagne === 1 && L[0].stock > 90 && L[1].gagne === 0 && L[1].stock > 40, JSON.stringify(L));
  // (et reprise à 3:00 sans rien ôter, chaque ordre retrouve son épingle par sa place et sa naissance : la même partie encore)
  for (const x of L) assert.deepEqual(x.blanc, [x.stock, x.gagne, 0], JSON.stringify(x));
});

test('263 (b), mesure : `+approche` — une coupe utile vue hors de portée du trait, elle envoie un Appel vers elle, jamais celui qu\'elle garde pour couper ; sans ce mot, la partie ne change pas (graine 4863)', () => {
  // (4863 : sans s'approcher, elle reste deux minutes à deux cases du joueur, voit ses ponts, et n'annonce sa première coupe qu'à 6:00)
  const N = 'sud-phrase-relais-t78-d30-l66-pare-coud-fuit-juste-s90-relie-va-tranche', [a, s] = lire('4863-4863', '--places', 'unmi+garde+prix0+approche,unmi+garde+prix0', '--jeux', N, '--duree', '3000');
  assert.deepEqual([s.approches, s.coupes.length], [[], 0]);
  assert.ok(a.approches.length > 0, JSON.stringify(a.approches)); assert.ok(a.approches.every(q => q.length === 6 && q[4] >= 1), 'il lui reste un Appel libre'); assert.ok(a.approches.every(q => q[5] <= 2), 'l\'Appel se pose au bord du bras');
  assert.ok(a.coupes.length > 0 && a.coupes[0].t > a.approches[0][0], JSON.stringify([a.approches, a.coupes.map(c => c.t)]));
});

test('263 (d) : la place `ligne` est le lieu en ligne au bit près, son but à lui, sans rustine (graine 3818)', () => {
  const [r] = lire('3818-3818', '--places', 'ligne', '--joueurs', 'attend'), t = spawnSync(process.execPath, ['tools/sondes/carmin-t34.mjs', '3818-3818', '--regles', 'base', '--joueurs', 'attend'], { cwd: racine, encoding: 'utf8', timeout: 600000 });
  assert.equal(t.status, 0, t.stderr); const b = JSON.parse(t.stdout.trim().split('\n')[0]); assert.equal(r.empreinte, b.empreinte); assert.equal(typeof r.empreinte, 'number'); assert.deepEqual([placeDe('ligne').ligne, r.gagne, r.approches], [1, 0, []]);
});

test('263 : la place jugée, écrite en nombres, est le lieu jugé en 264, champ par champ (267 : le lieu livré n\'en change que le but, l\'heure où il se gagne et le cran de départ) ; `ligne` est celui d\'avant', () => {
  const avant = process.env.PLACES; process.env.PLACES = JSON.stringify(placeDe('unmi+garde+prix0'));
  let course; try { course = T34.lieuDe('course'); } finally { if (avant === undefined) delete process.env.PLACES; else process.env.PLACES = avant; }
  // (la sonde ouvre [Cœur] parmi les notions, le lieu parmi ses aides, comme Premier contact : le chargeur les ouvre ensemble)
  course.notions = course.notions.filter(n => n !== 'deplacerCoeur'); course.aides.push('deplacerCoeur');
  // (décision 267 ; forme d'avant : course est le lieu livré)
  const juge = T34.lieuDe('juge264'), livre = T34.lieuDe('livre'); assert.deepEqual(course, juge);
  // (décision 279 a : les cinq règles de commande, au lieu livré seulement. Forme d'avant : le lieu livré ne différait que du but, de l'heure et du cran)
  assert.deepEqual(T34.COMMANDE_279.map(c => [livre[c], juge[c]]), [['relatif', undefined], [300, undefined], [300, undefined], [1, undefined], [5, undefined]]);
  assert.deepEqual([livre.retenueDepart, livre.objectif], [1, { ...juge.objectif, quantite: 75, ouvre: 4800 }]);
  const { retenueDepart, ...reste } = livre; for (const c of T34.COMMANDE_279) delete reste[c]; assert.deepEqual({ ...reste, objectif: juge.objectif }, juge); assert.deepEqual(livre, JSON.parse(readFileSync(new URL('../src/logique/lieux/carmin.json', import.meta.url), 'utf8')));
  assert.equal(T34.lieuDe('base').objectif.quantite, 100);
  // (et « course » avec cette place, le chemin des sondes des gestes et des signes, est le même lieu)
  try { for (const n of ['livre', 'juge264']) { process.env.PLACES = JSON.stringify(placeDe(n)); assert.deepEqual(T34.lieuDe('course'), T34.lieuDe(n), n); assert.equal(placeDe(n).but, T34.lieuDe(n).objectif.quantite, n); } } finally { if (avant === undefined) delete process.env.PLACES; else process.env.PLACES = avant; }
});

test('264 : sur le lieu jugé, le joueur simulé joue la partie jugée 4901, ordre pour ordre (il écarte son cœur, que le lieu ouvre parmi ses aides)', () => {
  const jugee = JSON.parse(readFileSync(new URL('../docs/v2/s1/releves/t36-partie-4901.json', import.meta.url), 'utf8')); let P0 = null;
  // (décision 267 ; forme d'avant : sur le lieu livré, qui était encore le lieu jugé)
  const r = T34.jouer('ecran', 'juge264', 4901, { jeu: 'sud-phrase-relais-t78-d30-l66-pare-coud-fuit-juste-s90-relie-va-tranche', voirChaque: P => { P0 = P; } });
  // (le relevé range à part l'organisme, toujours 1, et la pioche garde sa forme)
  const ordres = journal(P0).map(o => { const { org, ...c } = o.commande ?? o; return [o.tic, c]; });
  assert.equal(ordres.length, jugee.ordres.length); assert.ok(ordres.some(o => o[1].type === 'deplacerCoeur')); assert.deepEqual(ordres.map(o => [o[0], o[1].type]), jugee.ordres.map(o => [o[0], o[1].type]));
  assert.deepEqual([r.stock, r.n], [jugee.stock, jugee.colonies]);
});

test('fumée : tools/sondes/garde-azur-264.mjs (264 d) — à Premier contact, la donnée à 0 rend le lieu sans elle au bit près ; à 1, la partie change', () => {
  const r = comparer('scripte', 901, 900); assert.equal(r.temoin, true); assert.equal(r.pareil, false); assert.ok(r.ecart <= 900);
});

test('fumée : tools/sondes/fin-t36.mjs — sur le lieu jugé en 264, la même partie, [Piller] pressé six secondes avant 0:00 ou pas du tout ; sa dernière ligne est l\'examen lui-même ; au lieu livré, elle finit à la première seconde où les deux conditions sont vraies (graine 4801)', () => {
  const J = 'relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche', jouer = (lieu, jeux) => { const q = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/fin-t36.mjs', '4801-4801', '--lieu', lieu, '--jeux', jeux], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(q.status, 0, q.stderr); return q.stdout.trim().split('\n').map(l => JSON.parse(l)); };
  // (décision 267 ; forme d'avant : le lieu livré, sans `--lieu`)
  const [avec, sans] = jouer('juge264', `sud-e6-${J},sud-${J}`); assert.deepEqual([avec.gagne, sans.gagne], [1, 0]); assert.ok(avec.stock > 90 && sans.stock > 70 && sans.stock < 80, `${avec.stock} ${sans.stock}`);
  for (const x of [avec, sans]) { assert.deepEqual(x.fil.at(-1), [540, Math.floor(x.stock), Math.floor(Math.min(...x.n))]); assert.ok(x.fil.every(f => f.length === 3 && f[1] >= 40 && f[2] >= 40)); }
  assert.deepEqual(avec.fil.filter(f => f[0] <= 534), sans.fil.filter(f => f[0] <= 534), 'jusqu\'à 0:06, la même partie'); assert.ok(avec.coupes.length > 0);
  const [x] = jouer('livre', `sud-f60h75b65k-${J}`), oui = f => f[0] >= 480 && f[1] >= 75 && f[2] > 60, fin = x.fil.at(-1); assert.equal(x.gagne, 1); assert.equal(fin[0] * 10, x.tic);
  // (refondu, décision 279 a : cette partie gagne maintenant à 4 810 avec 75,009 P, comptés à la fin du tic ; la sonde lit au début, 74,7. Une seconde plus tôt, il manquait 4 P. Forme d'avant : la dernière ligne, et elle seule, à 75 P au moins)
  assert.ok(fin[1] >= 74 && fin[2] > 60 && !x.fil.slice(0, -1).some(oui), JSON.stringify(x.fil.slice(-3)));
});

// ---------------------------------------------------------------- le rejugement et les mutations, relus dans leurs relevés
const releve = n => readFileSync(new URL(`../docs/v2/s1/releves/${n}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
test('279 (c) : le jugement du lieu d\'aujourd\'hui tient chaque borne de 268 ; et une de ses parties, rejouée, finit au même tic avec le même stock (graine 5612)', () => {
  const L = releve('t36-jugement-279'), [nouveau, temoin, pare, cran, presse, attend] = L, V = releve('t36-rejugement'); assert.equal(L.length, 6); assert.deepEqual(L.map(l => [l.quoi, l.joueur, l.jeu]), V.map(l => [l.quoi, l.joueur, l.jeu]), 'les mêmes joueurs qu\'en 268');
  for (const l of L) { assert.deepEqual([l.graines, l.gagne.length, [...l.gagne].filter(c => c === '1').length], ['5601-5700', 100, l.gagnees], l.quoi); }
  assert.deepEqual(L.map(l => l.gagnees), [88, 90, 57, 62, 57, 0]); assert.match(temoin.quoi, /sans borne/);
  assert.ok(nouveau.gagnees >= 60 && nouveau.gagnees <= 90); assert.equal(attend.gagnees, 0); assert.ok(nouveau.gagnees - pare.gagnees >= 10 && nouveau.gagnees - cran.gagnees >= 10); assert.ok(presse.gagnees >= 40);
  assert.ok([...presse.gagne].every((c, k) => c === '0' || nouveau.gagne[k] === '1'), 'presser [Piller] ne perd aucune partie que ne pas le presser gagne');
  const q = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/fin-t36.mjs', '5612-5612', '--jeux', nouveau.jeu], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(q.status, 0, q.stderr); const x = JSON.parse(q.stdout.trim().split('\n')[0]);
  assert.deepEqual([String(x.gagne), x.tic, ...x.fil.at(-1).slice(1)], [nouveau.gagne[11], nouveau.tic[11], nouveau.stock[11], nouveau.basse[11]]);
});
test('268 (b) : le relevé du rejugement tient chaque borne écrite avant sa lecture ; et une de ses parties, rejouée au lieu de ce jour-là, finit au même tic avec le même stock (graine 5512)', () => {
  const L = releve('t36-rejugement'), [nouveau, temoin, pare, cran, presse, attend] = L; assert.equal(L.length, 6);
  for (const l of L) { assert.deepEqual([l.graines, l.depart, l.gagne.length], ['5501-5600', '[Récolter]', 100], l.quoi); assert.equal([...l.gagne].filter(c => c === '1').length, l.gagnees, l.quoi); }
  assert.deepEqual(L.map(l => l.gagnees), [86, 84, 49, 64, 64, 0]);
  assert.ok(nouveau.gagnees >= 60 && nouveau.gagnees <= 90); assert.equal(attend.gagnees, 0); assert.ok(nouveau.gagnees - pare.gagnees >= 10 && nouveau.gagnees - cran.gagnees >= 10); assert.ok(presse.gagnees >= 40);
  assert.ok([...presse.gagne].every((c, k) => c === '0' || nouveau.gagne[k] === '1'), 'presser [Piller] ne perd aucune partie que ne pas le presser gagne'); assert.match(temoin.quoi, /sans borne/);
  // (décision 279 a, c : ce jugement ne vaut plus pour le lieu livré, qui a pris cinq règles ; il se relit sur le lieu qu'il jugeait. Forme d'avant : `--lieu livre`)
  const q = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/fin-t36.mjs', '5512-5512', '--lieu', 'avant279', '--jeux', nouveau.jeu], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(q.status, 0, q.stderr); const x = JSON.parse(q.stdout.trim().split('\n')[0]);
  assert.deepEqual([x.gagne, x.tic, ...x.fil.at(-1).slice(1)], [1, 4860, nouveau.stock[11], nouveau.basse[11]]); assert.deepEqual([nouveau.gagne[11], nouveau.tic[11]], ['1', 4860]);
});
test('fumée : tools/sondes/mutations-t36.mjs — chaque mutation trouve son endroit une fois, et son texte muté se lit ; son relevé les a toutes, prises', () => {
  const r = spawnSync(process.execPath, ['tools/sondes/mutations-t36.mjs', '.', '--verifier', '--json'], { cwd: racine, encoding: 'utf8', timeout: 600000 }); assert.equal(r.status, 0, r.stdout.slice(-400)); const L = r.stdout.trim().split('\n').map(l => JSON.parse(l)), M = releve('t36-mutations');
  assert.ok(L.every(l => l.motifs === 1)); assert.deepEqual(M.map(m => m.id), L.map(m => m.id)); assert.ok(M.every(m => m.prise && !m.invalide));
});
