// Lot T2b-4 du J3 (décisions 204, 206 et 208 ; docs/v2/s1/lot-t2b-4.md) : les fumées de ses sondes. causes-208, signes-204 et carte-204 ont les leurs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { noter, resume, mesurer } from '../tools/sondes/fleche-208.mjs';
import { mesurerMot, resumerMot } from '../tools/sondes/mot-225.mjs';
import { verites, reponses } from '../tools/sondes/verites-204.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/mutations-t2b4.mjs trouve chaque motif une fois (--verifier), sans deux mutations du même nom, et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-t2b4.mjs', racine, '--verifier', '--json']), L = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual(L.filter(m => m.motifs !== 1 || !m.compile).map(m => m.id), []); assert.equal(r.status, 0, r.stderr); assert.ok(L.length >= 240, `${L.length}`); assert.equal(new Set(L.map(m => m.id)).size, L.length);
  assert.equal(noeud(['tools/sondes/mutations-t2b4.mjs', racine]).status, 2);
});

test('fleche-208 : la flèche est juste si celui qu\'elle montre perd le premier, ou les deux à moins d\'une seconde ; elle montre le mauvais camp ; elle est pour rien ; elle manque', () => {
  // (toi, elle : dans combien de tics chacun perd sa première cellule ; ce que dit la flèche : qui perd)
  assert.deepEqual([[20, null, 'toi'], [20, 40, 'toi'], [40, 20, 'elle'], [22, 20, 'toi'], [20, 29, 'elle']].map(q => noter(...q)), Array(5).fill('juste'));
  assert.deepEqual([[20, null, 'elle'], [20, 30, 'elle'], [40, 20, 'toi']].map(q => noter(...q)), Array(3).fill('faux'));
  assert.deepEqual([noter(null, null, 'toi'), noter(20, null, null), noter(20, 25, null), noter(null, null, null)], ['rien', 'muet', 'muet', 'calme']);
  const p = { ici: { juste: 6, faux: 1, rien: 1, muet: 3, calme: 9 }, usees: { juste: 4, faux: 1, rien: 3, muet: 5, calme: 7 }, combat: 2, nees: 5, durees: [3, 9, 5, 0.9], vies: [12, 9, 4], retours: 3 }, R = resume([p]);
  assert.deepEqual(R, { combats: 20, fleches: 8, nees: 2.5, duree: 5, vie: 9, retours: 1.5, brefs: 25, ici: { juste: 75, faux: 12.5, rien: 12.5, muet: 30 }, usees: { juste: 50, faux: 12.5, rien: 37.5, muet: 50 } });
});
test('fleche-208 joue une partie : des combats, des flèches, et chaque combat a sa note dans les deux vérités', () => {
  const r = mesurer('assaut', 1), somme = o => Object.values(o).reduce((a, b) => a + b, 0); assert.ok(r.nees > 0 && r.durees.length > 0 && r.combat > 0, JSON.stringify(r)); assert.ok(r.retours > 0 && r.durees.length > r.vies.length, 'une flèche retournée finit un sens, pas une vie'); assert.equal(somme(r.ici), somme(r.usees)); assert.ok(r.ici.juste > r.ici.faux, JSON.stringify(r.ici));
});

test('204-3, verites-204 : le monde d\'un instant, et les questions qu\'il tranche ; la même partie rend les mêmes réponses', () => {
  const v = verites('assaut', 51, 2160, 160), Q = reponses(v), q = n => Q.find(o => o.q === n); assert.deepEqual(reponses(verites('assaut', 51, 2160, 160)), Q);
  assert.equal(v.tic, 2160); assert.ok(v.contact[0] > 0 && v.combats.length === 1); assert.deepEqual(q(1).dit, 'Azur'); assert.equal(q(1).dans, v.premiere.azur);
  // ce que chaque bras a gagné dans les cinq secondes d'avant : sa distance d'alors moins celle d'à présent, lue dans une partie arrêtée cinq secondes plus tôt
  const plusTot = verites('assaut', 51, 2110, 20); for (const b of v.bras) { const a = plusTot.bras.find(k => k.n === b.n); if (b.tete !== null && a !== undefined && a.tete !== null) assert.equal(b.avant, a.loin - b.loin, `épingle ${b.n}`); }
  // (225 e ; forme d'avant : dix secondes, au tic 2060, où le bras n'avait pas bougé non plus en dix-huit) l'écran attend dix-huit secondes tant qu'une pointe est servie : `repos` aussi
  const marche = verites('assaut', 51, 1100, 20).bras[0], loin = t => verites('assaut', 51, t, 20).bras.find(k => k.n === marche.n).loin; assert.deepEqual([marche.repos, loin(1000) - marche.loin], [loin(920) - marche.loin, 4]); assert.equal(marche.repos, 9);
  assert.ok(v.bras.some(b => Number.isInteger(b.avant)));
  // la coupe annoncée : la même au 2 et au 3, à une seconde près de son arrivée
  assert.ok(v.coupe !== null && q(2).coupe === Math.ceil(v.coupe.dans / 10)); assert.deepEqual([q(3).dit, q(3).ou], ['oui', [v.coupe.x, v.coupe.y]]);
  assert.ok(Q.every((o, k) => k === 0 || o.q > Q[k - 1].q)); assert.deepEqual([q(8).ou, q(8).dit, q(8).reperes], [v.azur[0], 'cette place', undefined], 'le cœur d\'Azur se montre du doigt, sans lettre'); assert.equal(q(9).dit, null);
});
test('204-3, verites-204 : la partie finit avant l\'instant demandé : la sonde le dit, et son dernier tic', () => {
  // (215 d) une coupe annoncée se pare, et Azur paie la sienne : à la graine 15 la partie dure plus longtemps. Forme d'avant : assaut, graine 15, finie au tic 26xx
  assert.throws(() => verites('assaut', 23, 2790, 60), /assaut, graine 23 : la partie finit au tic 19\d\d, avant le tic 2790/);
});
test('204-3 : deux camps qui perdent à moins d\'une seconde l\'un de l\'autre, ou un bras à un second cœur, ne sont pas une question', () => {
  const V = { graine: 2, combats: [{ ou: [50, 50], n: 4, toi: 20, azur: 25 }], bras: [{ n: 1, type: 1, x: 60, y: 60, tete: [55, 55], cause: 'coupé', depuis: 60, second: true, touche: false, gagne: 0, reste: null }], coupe: null, morceaux: [{ n: 9, relie: true, centre: [40, 40] }], restes: [], flocons: [{ x: 1, y: 1, reste: 200, vide: false }], coeurs: [], azur: [] };
  assert.deepEqual(reponses(V).map(o => o.q), [2, 3, 5, 6, 9]);
  assert.deepEqual(reponses({ ...V, morceaux: [{ n: 20, relie: false, second: true, centre: [30, 30] }, ...V.morceaux] }).find(o => o.q === 5), { q: 5, repere: 'C', ou: [40, 40], dit: 'oui' });
  // (second passage, 208 d) la question 5 porte sur une part coupée s'il y en a une de cinq cellules ; la 7, sur un cœur à sec ou plein, jamais entre les deux
  const cinq = n => reponses({ ...V, morceaux: [...V.morceaux, { n, relie: false, second: false, centre: [70, 70] }] }).find(o => o.q === 5); assert.deepEqual([cinq(5).ou, cinq(5).dit, cinq(4).ou, cinq(4).dit], [[70, 70], 'non', [40, 40], 'oui']);
  const sucre = (tresor, repu) => reponses({ ...V, coeurs: [{ ou: [22, 57], faim: 9, repu, tresor, provisoire: 0 }] }).find(o => o.q === 7)?.dit; assert.deepEqual([sucre(0.4, 0), sucre(15, 1), sucre(9.6, 0)], ['oui', 'non', undefined]);
  const bras = o => reponses({ ...V, combats: [{ ...V.combats[0], azur: 40 }], bras: [{ ...V.bras[0], second: false, ...o }] }).find(o => o.q === 4)?.dit;
  assert.equal(reponses({ ...V, combats: [{ ...V.combats[0], azur: 40 }] })[0].dit, 'toi');
  // (219 e) la question 4 dit si elle se compte : le monde regarde les dix secondes qui suivent (`gagne`), l'écran les cinq qui précèdent (`avant`, 190 a), puis il attend que l'arrêt dure : un bras arrêté se compte s'il n'a rien gagné depuis dix-huit (`repos` ; 225 e, dix au troisième passage) ; un bras coupé l'est dans les deux
  const compte = o => reponses({ ...V, bras: [{ ...V.bras[0], second: false, ...o }] }).find(o => o.q === 4).compte;
  assert.deepEqual([compte({ avant: 3, repos: 3 }), compte({ cause: 'barré', avant: 0, repos: 0 }), compte({ cause: 'barré', avant: 0, repos: 1 }), compte({ cause: 'libre', avant: 0, repos: -1 }), compte({ cause: 'libre', avant: 0, repos: 2 }), compte({ cause: 'libre', avant: 0, repos: null }), compte({ cause: 'libre', gagne: 2, avant: 1, repos: 1 }), compte({ cause: 'libre', gagne: 2, avant: 0, repos: 3 })], [true, true, false, true, false, false, true, false]);
  assert.deepEqual([bras({}), bras({ cause: 'barré' }), bras({ cause: 'libre', touche: true }), bras({ cause: 'libre' }), bras({ cause: 'libre', gagne: 2 }), bras({ cause: 'arrivé' }), bras({ depuis: 59 })], ['a', 'b', 'b', 'c', 'd', undefined, undefined]);
});

test('mot-225 : la phrase, la flèche et le mot, jugés par la même vérité : le mauvais camp, pour rien, le combat sans signe, la vie, et de combien les secondes se trompent', () => {
  const de = (juste, faux, rien, muet, vies, temps) => ({ juste, faux, rien, muet, calme: 0, vies, temps }), L = [{ plan: 'assaut', graine: 1, combats: 20, sauts: { moins1: 6, moins: 1, plus: 2, meme: 1 }, signes: { phrase: de(6, 2, 2, 4, [1, 2, 9], [[18, 4], [6, 5]]), fleche: de(8, 1, 1, 3, [3], [[4, 4]]), mot: de(8, 0, 2, 8, [2, 1.9, 4], [[5, 4.5], [2, 6.5], [1, 1]]) } }];
  const R = resumerMot([...L, ...L]); assert.deepEqual([R.parties, R.combats], [2, 40]); assert.deepEqual(R.phrase, { lus: 20, faux: 20, rien: 20, muet: 33.3, venus: 6, vie: 2, courts: 33.3, secondes: { mediane: 14, p90: 14, a2: 50 } }); assert.deepEqual(R.mot, { lus: 20, faux: 0, rien: 20, muet: 50, venus: 6, vie: 2, courts: 33.3, secondes: { mediane: 0.5, p90: 4.5, a2: 66.7 } }); assert.deepEqual(R.sauts, { moins1: 60, moins: 10, plus: 20, meme: 10 });
  const r = mesurerMot('assaut', 1), som = o => o.juste + o.faux + o.rien + o.muet + o.calme; for (const n of ['phrase', 'fleche', 'mot']) { assert.equal(som(r.signes[n]), r.combats, n); assert.ok(r.signes[n].vies.length > 0 && r.signes[n].temps.length > 0, n); } assert.ok(r.signes.mot.muet >= r.signes.fleche.muet, 'un seul combat a le mot');
  const erreur = n => { const E = r.signes[n].temps.map(([a, b]) => Math.abs(a - b)).sort((a, b) => a - b); return E[E.length >> 1]; }; assert.ok(erreur('mot') < 0.5 * erreur('phrase'), `${erreur('mot')} s contre ${erreur('phrase')} s`);
});
test('204 (d), relu dans les relevés : les nombres du rapport, avant et maintenant, aux trois tailles ; les sauts de 206 (f) et les bras sans cause de 208', () => {
  const lire = n => JSON.parse(readFileSync(new URL(`../docs/v2/s1/releves/t2b4-${n}.json`, import.meta.url), 'utf8')), C = lire('carte'), de = (L, f) => L.map(f);
  assert.deepEqual(de(C.avant, t => [t['204-1'].tenu, t['204-1'].presTenu, t['204-2'].mediane, t['204-2'].sous5]), [[62.8, 33.6, 7, 42], [62.8, 33.1, 0, 56.3], [79, 60.6, 0, 80.6]]);
  // (228 b) « vide » est revenu dans son flocon, et ne compte pas dans les trois textes : `sansVide`. 39, 40 et 3 images sur 73 890 en ont quatre, deux comptes et deux noms de structure (corrigé au lot T2b-13)
  assert.deepEqual(de(C.maintenant, t => [t.parties, t['204-1'].sansVide, t['204-1'].presSansVide, t['204-2'].mediane, t['204-2'].sous5]), [[160, 99.9, 100, 0, 99], [160, 99.9, 100, 0, 99], [160, 100, 100, 0, 99]]);   // (225 ; formes d'avant : 100, 100 et 99,5, 99,5, 99,7 sans « Bras coupé » ni « vide » ; 99,8, 99,9 et 100 sans le mot d'un combat)
  assert.deepEqual(de(C.maintenant, t => [t['204-1'].tenu, t['204-1'].presTenu]), [[96.7, 99.2], [96.7, 99.1], [96.8, 99.3]], '« vide » compris');
  const S = lire('signes'); assert.deepEqual(Object.values(S.tailles).map(t => [t.sauts.mediane, t.pres, t.muets]), [[2, 0, 4.6], [2, 0, 4.6], [2, 0, 4.6]]);   // (228 a : « Bras coupé » prend le seul texte permis près d'un contact, et passe avant le compte d'un bras ; forme d'avant : 0,4 partout. 225 ; forme d'avant : [2, 0, 0], [1, 0, 0], [2, 0, 0] ; un compte de bras cède parfois au mot d'un combat)
  assert.deepEqual([S.bras.part, S.bras.cas, S.cas.length], [0.7, 43, 43]); assert.deepEqual(S.passages, { tous: 154, dits: 154 });   // (réunion de la sortie 23 ; forme d'avant : 0,5 %, 39 cas, 155 passages)
  // (228 a, c) le mot du combat ne couvre plus une croix, une pastille d'un bras coupé ne dit plus « bloqué », « Bras coupé » n'est jamais dit à tort ni deux fois ; un nom ne couvre ni contact, ni cœur, ni croix, et Azur est à plus de six cases
  for (const t of Object.values(S.tailles)) { assert.deepEqual([t.croix.mot, t.croix.bloques, t.coupes.faux, t.coupes.deux, t.coupes.sur], [0, 0, 0, 0, 0]); assert.ok(t.coupes.dits >= 0.998 * t.coupes.la); assert.deepEqual([t.noms.contact, t.noms.coeur, t.noms.croix, t.noms.azur], [0, 0, 0, 0]); }
  const M = readFileSync(new URL('../docs/v2/s1/releves/t2b4-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)); assert.ok(M.length >= 423 && M.every(m => m.prise && !m.invalide));
});
test('225 (d), relu dans son relevé : le mot, et sa flèche, contre la phrase d\'avant, graines 501 à 540, quatre plans : mauvais camp, pour rien, combat sans signe, vie, secondes', () => {
  const L = readFileSync(new URL('../docs/v2/s1/releves/t2b4-mot.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), T = L.find(r => r.plan === 'tous'); assert.deepEqual([L.length, T.parties, T.combats], [5, 160, 40653]);   // (réunion de la sortie 23, la parade d'une coupe ; formes d'avant : 41 255 lectures, et [6.8, 7.5, 8.6, 3, 5.2], [6, 7.3, 8.6, 2.7, 0.8], [5.8, 6.4, 18.8, 2, 0.7])
  const de = o => [o.faux, o.rien, o.muet, o.vie, o.secondes.mediane]; assert.deepEqual([de(T.phrase), de(T.fleche), de(T.mot)], [[7.3, 7, 7.8, 2.3, 5.2], [6.4, 6.9, 7.8, 2.2, 0.8], [6.3, 6.1, 18, 2, 0.7]]);
  // la borne : pas pire que la phrase, à un point près, et deux secondes de vie au moins. La flèche est un signe : un combat sans signe n'a ni elle ni le mot, qui n'est que sur un seul à la fois (225 c)
  for (const n of ['fleche', 'mot']) for (const k of ['faux', 'rien']) assert.ok(T[n][k] <= T.phrase[k] + 1, `${n}, ${k}`); assert.ok(T.fleche.muet <= T.phrase.muet + 1 && T.mot.vie >= 2);
});
