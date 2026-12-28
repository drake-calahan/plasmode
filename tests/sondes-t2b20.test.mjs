// Tâche T2b-20 (décisions 254 b, 257 et 260 e, docs/v2/s1/lot-t2b-20.md) : les fumées de ses sondes, et ses bornes relues dans ses relevés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurer as bras, resumer as resumerBras } from '../tools/sondes/bras-254.mjs';
import { comparer, jouer } from '../tools/sondes/retrait-257.mjs';
import { mesurer as sol, resumer as resumerSol } from '../tools/sondes/sol-260.mjs';
import { mesurer as fermer, nonVises, resumer as resumerFermer } from '../tools/sondes/fermer-254.mjs';
import { seVoit, table } from '../tools/banc/fiches-254.mjs';
import { resumer as marge } from '../tools/banc/marge-260.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x)), somme = (L, k) => L.reduce((a, l) => a + l[k], 0);
const COMPTES = { H: 25, F: 4, B: 25, A: 13, D: 4, S: 8, T: 11, Z: 19, E: 6 }, TELEPHONES = ['390x844', '360x740', '412x915'], LIEUX = ['contact', 'dedale', 'lampe', 'detour', 'carmin'];

test('fumée : tools/sondes/mutations-t2b20.mjs porte la fiche (H), le toucher qui ferme (F), le bras vivant (B), l\'ordre à l\'arrêt (A), le devis (D), « Sortie » (S), les titres (T), le doigt disputé et l\'aide (Z), le téléphone couché (E) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b20.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b20.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b20-mutations'); assert.deepEqual(R.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(R.map(m => m.id)), new Set(ids));
});

test('fumée : bras-254.mjs touche ton corps relié et dit ce qui répond ; sol-260.mjs touche le sol disputé et compte les touchers de l\'Appel voulu', () => {
  const b = resumerBras([bras('assaut', 4471, { fin: 1000, pas: 200, par: 3 })]); assert.ok(b['tout 0'].n >= 20, JSON.stringify(b)); assert.equal(Object.values(b['tout 0'].dit).reduce((x, y) => x + y, 0), b['tout 0'].n); assert.equal(b['tout 0'].dit.corps, undefined);
  const s = resumerSol([sol('assaut', 4461, { fin: 1000, pas: 200, ecarts: [0] })]); assert.ok(Object.keys(s).length >= 2, JSON.stringify(s)); for (const [k, q] of Object.entries(s)) assert.equal(q.coups.reduce((x, y) => x + y, 0), q.n, k);
});
test('fumée : retrait-257.mjs rejoue la même partie à l\'octet, et une autre quand elle rentre tout son corps ; la comparaison le voit', () => {
  const a = jouer('vivres', 4461, { fin: 900 }), b = jouer('vivres', 4461, { fin: 900 }), c = jouer('vivres', 4461, { fin: 900, retire: 'tout' }); assert.equal(a.empreinte, b.empreinte); assert.ok(c.touchers > 0); assert.notEqual(c.empreinte, a.empreinte);
  assert.deepEqual([comparer([a], [b]).pareilles, comparer([a], [{ ...c, retire: 'rien' }]).differentes.length], [1, 1]);
});
test('fumée : fiches-254.mjs compte un bouton vu s\'il est entier, haut de 44 px, sous le doigt à ses cinq points et sans rien dessus ; marge-260.mjs, les boutons qui agissent hors d\'eux', () => {
  const b = { nom: 'lever', texte: 'Lever', entier: true, points: 5, h: 44, dessus: null }; assert.ok(seVoit(b)); for (const plus of [{ entier: false }, { points: 4 }, { h: 43 }, { dessus: 'bulle' }]) assert.ok(!seVoit({ ...b, ...plus }), JSON.stringify(plus));
  const o = { taille: '390x844', genre: 'epingle', pause: 5, boites: [{ defile: 0 }], boutons: [b, { ...b, nom: 'dabord', h: 20 }] }, t = table([o])['390x844']; assert.deepEqual([t.fiches, t.entieres, t.boutons, t.vus, t.pause, t.par.epingle.manquent], [1, 0, 2, 1, 1, { dabord: 1 }]);
  assert.deepEqual(marge([{ r: 6, d: 8, clic: 'lever', agit: null }, { r: 6, d: 8, clic: null, agit: null }]), { 'rayon 6': { 8: [2, 1, 0] } });
});

test('la borne de 254 (b), 1 : aux trois tailles de téléphone, tous les boutons de toutes les fiches se voient à l\'ouverture, et la pause se touche ; avant, moins de neuf sur dix', () => {
  const F = releve('t2b20-fiches');
  for (const t of TELEPHONES) {
    const de = r => F.filter(l => l.regle === r && l.taille === t), a = de('apres'), b = de('avant'); assert.ok(somme(a, 'boutons') >= 500, `${t} : ${somme(a, 'boutons')} boutons`); assert.deepEqual(a.filter(l => l.vus !== l.boutons || l.entieres !== l.fiches || l.pause !== l.fiches), [], t);
    assert.ok(somme(b, 'vus') / somme(b, 'boutons') < (t === '412x915' ? 0.95 : 0.9), `avant, ${t}`); assert.ok(somme(b, 'entieres') < somme(b, 'fiches'));
    for (const n of ['epingle', 'coeur', 'structure', 'branche', 'rivale', 'question', 'pouls']) assert.ok(a.some(l => l.fiche === n), `${t} : ${n}`);
  }
});
test('fumée : fermer-254.mjs ouvre une fiche, touche ailleurs, et compte les Appels que personne n\'a visés', () => {
  const r = resumerFermer([fermer('assaut', 4481, { fin: 1000, pas: 200, par: 2 })]); assert.deepEqual(Object.keys(r), ['apres coeur 0', 'apres epingle 0', 'apres pouls 0']); for (const [k, q] of Object.entries(r)) { assert.ok(q.n >= 12, `${k} : ${q.n}`); assert.equal(Object.values(q.dit).reduce((x, y) => x + y, 0), q.n, k); }
  assert.equal(nonVises({ n: 9, dit: { 'ordre tache': 1, 'question sol': 2, 'ordre corps': 1, 'ordre flocon vide': 1, 'ordre flocon': 2, feuille: 2 } }), 5);
});
test('la borne de 254 (b), 2 : dans de vraies parties, aucun toucher qui ferme une fiche n\'envoie ni ne demande un Appel hors d\'un flocon montré ; avant, un sur trente', () => {
  const L = releve('t2b20-fermer'), de = r => L.filter(l => l.regle === r); assert.ok(somme(de('apres'), 'n') >= 10000); assert.deepEqual(de('apres').filter(l => nonVises(l) > 0), []);
  assert.ok(de('avant').reduce((a, l) => a + nonVises(l), 0) / somme(de('avant'), 'n') > 0.03); assert.ok(de('apres').some(l => l.dit['ordre flocon'] > 0), 'un flocon montré appelle toujours');
});
test('la borne de 254 (b), 3 : dans cinq lieux, aucun toucher sur ton corps relié ne reste sans réponse, et aucun n\'envoie un Appel hors d\'un flocon montré ; avant, un sur dix', () => {
  const B = releve('t2b20-bras').filter(l => l.cellule === 'tout'), RIEN = /^(corps|rien|ordre (sol|corps|flocon vide)|question (sol|flocon vide)|feuille \w+, tait)$/, rates = l => Object.entries(l.dit).filter(([d]) => RIEN.test(d)).reduce((a, [, n]) => a + n, 0), de = r => B.filter(l => l.regle === r);
  assert.deepEqual(new Set(de('apres').map(l => l.lieu)), new Set(LIEUX)); assert.ok(somme(de('apres'), 'n') >= 10000); assert.deepEqual(de('apres').filter(l => rates(l) > 0).map(l => [l.lieu, l.ecart, l.dit]), []);
  assert.ok(de('avant').reduce((a, l) => a + rates(l), 0) / somme(de('avant'), 'n') > 0.09);
});
test('les preuves de 257 (d) : les parties qui ne rétractent pas sont les mêmes à l\'octet ; tout rentrer à chaque pouls ne gagne pas plus souvent', () => {
  const L = releve('t2b20-retrait'), g = r => L.find(l => l.retire === r), c = L.find(l => l.comparaison); assert.deepEqual([c.parties, c.pareilles, c.differentes], [104, 104, []]); for (const r of ['tout', 'sec']) { assert.equal(g(r).parties, 100); assert.ok(g(r).gagnees <= g('rien').gagnees, r); }
});
test('260 (e) : le sol à côté d\'une épingle à toi se perd moins souvent ; aucun bouton n\'agit à plus de 4 px de son bord', () => {
  const S = releve('t2b20-sol'), perdu = (r, p, e) => { const q = S.find(l => l.regle === r && l.pres === p && l.ecart === e); return q.coups[0] / q.n; }; for (const e of [0, 8]) assert.ok(perdu('apres', 'epingle', e) < 0.8 * perdu('avant', 'epingle', e), `${e} px`);
  const M = releve('t2b20-marge'); assert.deepEqual(M.filter(l => l.regle === 'apres' && l.distance > 4 && l.agissent > 0), []); assert.ok(M.some(l => l.regle === 'avant' && l.distance >= 10 && l.agissent > 0));
});
test('260 (e), le compte de bout en bout : sur les mêmes images, la feuille du fil d\'Azur s\'ouvre en un ou deux touchers aussi souvent qu\'avant, à deux pour mille près ; la loupe ne perd aucun toucher de plus', () => {
  const D = releve('t2b20-deux'), de = (r, l) => D.find(q => q.regle === r && q.geste === l.geste && q.largeur === l.largeur && q.ecart === l.ecart); assert.equal(D.filter(l => l.regle === 'apres').length, 24);
  for (const a of D.filter(l => l.regle === 'apres')) {
    const b = de('avant', a), nom = `${a.geste}, ${a.largeur} px, à ${a.ecart} px près`; assert.equal(a.n, b.n, nom); assert.equal(a.coups.reduce((x, y) => x + y, 0), a.n, nom);
    assert.ok((a.coups[1] + a.coups[2]) / a.n > (b.coups[1] + b.coups[2]) / b.n - 0.002, nom); assert.ok(a.coups[0] <= b.coups[0], nom);
  }
});
