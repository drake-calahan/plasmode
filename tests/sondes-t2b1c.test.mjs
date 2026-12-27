// Lot T2b-1c (docs/v2/s1/lot-t2b-1c.md) : la fumée de ses sondes, et ses relevés relus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CAS, essayer, resumer } from '../tools/sondes/droit-199.mjs';
import { comparer, couterImage, resumerPoints, LIEUX } from '../tools/sondes/apercu-205.mjs';
import { avancerPartie, creerPartie, mondeDe } from '../src/jeu/partie.js';
import { CAUSES_POUSSEE, jugerChemin } from '../src/logique/chemin-poussee.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';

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
  assert.deepEqual(l.map(m => m.id), [...suite('R', 15), ...suite('G', 7), ...suite('S', 8), ...suite('E', 10), ...suite('U', 4), ...suite('P', 9), ...suite('A', 44)]);   // (P et A : la troisième réunion et 205 c)
  assert.equal(noeud(['tools/sondes/mutations-t2b1c.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b1c-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});

test('fumée : tools/sondes/apercu-205.mjs (critère 205-1) — dans les quatre lieux, graine 1, trois instants : l\'aperçu est le passage que la pose trace, à tous les points, et le bras qui sert part de là ; l\'image pendant qu\'on vise ; usage refusé', () => {
  const L = LIEUX.flatMap(l => comparer(l, 1, { instants: [63, 304, 707], par: 5 })), R = resumerPoints(L);
  assert.deepEqual(Object.keys(R), [...LIEUX, 'tout']); assert.deepEqual([R.tout.points, R.tout.memes, R.tout.brasLoin], [60, 60, 0], JSON.stringify(L.filter(p => p.refus !== true && (!p.memes || p.bras > 2))));
  assert.ok(R.tout.sans > 0, 'des cellules du joueur ne servent aucun Appel'); assert.deepEqual([R.tout.promis, R.tout.limite + R.tout.limiteRefus > 0, R.tout.refuses > R.tout.limiteRefus], [0, true, true], 'aucun point refusé n\'était promis ; à la limite, l\'aperçu le dit');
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

test('les relevés de la troisième réunion et de l\'aperçu portent les nombres que le rapport cite : 205-1, l\'image, [D\'abord], la ligne du gain et la carte de fin', () => {
  const A = releve('t2b1c-apercu'), P = A.filter(x => x.sonde === 'points'), S = (g, c) => P.filter(x => x.graines === g).reduce((n, x) => n + x[c], 0), milieu = l => [...l].sort((a, b) => a - b)[l.length >> 1], moyenne = l => l.reduce((n, x) => n + x, 0) / l.length;
  // (repris avec « à la limite de ta portée », 205 c : l'aperçu ne promet plus aucun point que la règle refuse. Forme d'avant : « promis », [45, 78], les mêmes points que `limiteRefus`)
  assert.deepEqual(['points', 'memes', 'tournent', 'brasLoin', 'limite', 'refuses', 'limiteRefus', 'promis'].map(c => [S('1-5', c), S('6-15', c)]), [[1000, 2000], [1000, 2000], [29, 75], [0, 1], [42, 71], [334, 690], [45, 78], [0, 0]]);
  assert.ok(P.every(x => x.points === (x.graines === '1-5' ? 250 : 500) && x.memes === x.points), 'chaque lieu, tous identiques');
  const I = A.filter(x => x.sonde === 'image'), avec = I.filter(x => x.apercu), sans = I.filter(x => !x.apercu); assert.deepEqual([avec.length, sans.length], [9, 9]); assert.ok(avec.every(x => x.traits >= 89) && sans.every(x => x.traits === 0));
  assert.deepEqual([milieu(avec.map((x, k) => x.mediane / sans[k].mediane)), moyenne(avec.map(x => x.moyenne)) / moyenne(sans.map(x => x.moyenne))].map(x => Math.round(1000 * x) / 1000), [1.071, 1.088], 'l\'image pendant qu\'on vise, 1,10 au plus');
  const D = releve('t2b1c-dabord'), d = (regle, cible) => D.filter(x => x.regle === regle && x.cible === cible).reduce(([n, g], x) => [n + x.bras, g + x.gardent], [0, 0]);
  assert.deepEqual([d('droit', 'moins de 20'), d('droit', '20 ou plus'), d('v2', 'moins de 20'), d('v2', '20 ou plus')], [[259, 82], [1330, 129], [194, 22], [1428, 102]]);
  const J = releve('t2b1c-reunion-juger'), G = J.filter(x => x.sonde === 'gain'), C = J.filter(x => x.sonde === 'carte'), s = c => G.reduce((n, x) => n + x[c], 0);
  assert.deepEqual([G.length, s('pertes'), s('nommees'), s('vertes'), s('contraires'), C.length, C.reduce((n, x) => n + x.fausses, 0)], [120, 1733, 1706, 0, 0, 160, 0]);
});

test('les relevés de la troisième réunion portent les bornes de 191 (d) que le rapport cite, par paires contre v2 à 7e789164, le tic en mêlée, les coupes d\'Azur, et les troncs de départ (209)', () => {
  const L = releve('t2b1c-reunion-bornes'), de = (plan, b = 200) => L.filter(x => x.plan === plan && x.graine <= b), g = (l, c) => l.filter(x => x[c] === 'gagne').length;
  // (le test des signes, des deux côtés : la part des parties qui changent d'issue dans un seul sens)
  const signes = l => { const p = l.filter(x => x.base !== 'gagne' && x.etat === 'gagne').length, m = l.filter(x => x.base === 'gagne' && x.etat !== 'gagne').length, n = p + m; let c = 1, s = 0; for (let i = 0; i <= Math.min(p, m); i++) { s += c; c = c * (n - i) / (i + 1); } for (let i = 0; i < n; i++) s /= 2; return [p, m, Math.round(1000 * Math.min(1, 2 * s)) / 1000]; };
  assert.deepEqual(['vivres', 'trancher', 'assaut', 'attendre3', 'attendre', 'ecran', 'j2-38'].map(q => [q, de(q).length, g(de(q), 'base'), g(de(q), 'etat'), ...signes(de(q))]), [
    ['vivres', 200, 168, 152, 26, 42, 0.068], ['trancher', 200, 115, 118, 52, 49, 0.842], ['assaut', 200, 123, 141, 54, 36, 0.073], ['attendre3', 200, 38, 21, 17, 34, 0.024], ['attendre', 200, 3, 6, 6, 3, 0.508],
    ['ecran', 80, 75, 71, 4, 8, 0.388], ['j2-38', 10, 10, 10, 0, 0, 1]]);
  assert.equal(g(de('ecran', 20), 'etat'), 19);
  const B = releve('t2b1b-reunion-bornes'), cle = x => `${x.plan} ${x.graine}`, avant = new Map(B.map(x => [cle(x), [x.etat, x.tic]])); assert.ok(L.every(x => JSON.stringify(avant.get(cle(x))) === JSON.stringify([x.base, x.ticBase])), 'la base est le relevé de v2');
  const par = (q, c) => Math.round(100 * de(q).reduce((n, x) => n + x[c], 0) / 200) / 100, dit = (q, c) => de(q).filter(x => x[c]).length;
  assert.deepEqual(['vivres', 'trancher', 'assaut', 'attendre3', 'attendre'].map(q => [par(q, 'coupesAzurBase'), par(q, 'coupesAzur'), dit(q, 'tenirBase'), dit(q, 'tenir')]), [[3.58, 3.65, 10, 140], [3.47, 3.45, 3, 1], [4.5, 5.04, 3, 1], [1.97, 1.12, 10, 129], [0.7, 0.54, 2, 1]]);
  const rang = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; }, M = releve('t2b1c-reunion-melee'), a3 = x => Math.round(1000 * x) / 1000;
  const graine = c => [1, 2, 3, 4, 5].map(k => rang(M.filter(x => x.graine === k).map(x => x.apres[c] / x.avant[c]), 0.5));
  assert.deepEqual([M.length, graine('mediane').map(a3), graine('moyenne').map(a3), a3(rang(graine('mediane'), 0.5)), a3(rang(graine('moyenne'), 0.5))], [45, [0.975, 1.04, 0.96, 1.017, 1.025], [1.016, 1.109, 1.021, 1.099, 1.037], 1.017, 1.037]);
  const X = releve('t2b1c-troncs'), T = X.filter(x => x.sonde === 'troncs'), R = r => T.filter(x => x.regle === r), moy = l => Math.round(10 * l.reduce((n, x) => n + x, 0) / l.length) / 10, bras = (r, t) => R(r).flatMap(x => [x[t].riche, x[t].haut, x[t].bas]).filter(x => x !== null);
  assert.deepEqual(['v2', 'droit'].map(r => ['600', '900', '1200'].map(t => [moy(bras(r, t).map(x => x[1])), bras(r, t).filter(x => x[2] === 1).length, bras(r, t).length])), [[[1.2, 58, 60], [1.2, 60, 60], [1.3, 59, 59]], [[1.2, 60, 60], [1.2, 60, 60], [1.2, 59, 59]]]);
  const tot = r => R(r).filter(x => x.tenir !== null && x.tenir.tic < 1000).map(x => x.tenir);
  assert.deepEqual([tot('v2').length, tot('droit').length, tot('droit').filter(x => x.long <= 16).length, ['v2', 'droit'].map(r => R(r).reduce((n, x) => n + x[600].troncs.filter(q => q[0] <= 16).length, 0))], [1, 16, 13, [7, 17]]);
  const S = r => X.filter(x => x.sonde === 'detour' && x.regle === r).flatMap(x => x.coupure); assert.deepEqual(['v2', 'droit'].map(r => [S(r).length, S(r).filter(x => x > 0).length, Math.round(S(r).reduce((n, x) => n + x, 0) / 40)]), [[40, 21, 143], [40, 17, 127]], 'Le détour : les prélèvements qui privent le corps du flocon riche, et les tics sans lui');
});

// refondu à la décision 211 (d) (cahier du J3, § 0.93 : la Poussée contourne Azur, comme l'Appel) ; forme d'avant : « l'Appel vers (76, 55) passe au-dessus d'Azur, la Poussée vers la même épingle bute sur elle, et quinze
// cellules le long du trait la mèneraient seize cases plus près » et « assert.deepEqual([jugerChemin(m, org, e, …, 15, 15, false), W.cause], [0, CAUSES_POUSSEE.rivale]); » : c'est encore vrai là où l'Appel ne va pas droit
test('le cas nommé du rapport (§ 11) : Premier contact, graine 3, tic 1470 — l\'Appel vers (76, 55) passe au-dessus d\'Azur, la Poussée vers la même épingle en fait le tour, et ses quinze cellules la mènent seize cases plus près', () => {
  const c = JSON.parse(readFileSync(new URL('../docs/v2/s1/releves/t2b1c-poussee-cas.json', import.meta.url), 'utf8')), P = creerPartie(lireLieu(c.lieu), { graine: c.graine, journal: c.journal });
  assert.deepEqual([c.lieu, c.graine, c.tic, c.journal.map(o => [o.tic, o.commande.x, o.commande.y])], ['contact', 3, 1470, [[1, 49, 55], [1, 34, 35], [540, 76, 55]]]);
  avancerPartie(P, c.tic, { auDela: true }); const m = mondeDe(P), org = m.organismes[1], e = org.etat.intentions.find(x => x.x === c.epingle[0] && x.y === c.epingle[1]), W = m.travail.cheminPoussee;
  assert.deepEqual([m.tic, org.etat.intentions.length, [...e.passage].filter(v => v >= 0)], [1470, 1, [49, 55, 49, 52, 73, 53, 75, 55, 76, 55]]);
  const juger = () => [jugerChemin(m, org, e, m.corps[org.etat.coeurs[0].cellule], 15, 15, false), W.cause], lieu = m.etatJ2.lieu;
  m.etatJ2.lieu = { ...lieu, appelDroit: 0 }; assert.deepEqual(juger(), [0, CAUSES_POUSSEE.rivale]); m.etatJ2.lieu = lieu;
  assert.deepEqual(juger(), [15, 0]); assert.equal(W.cellules[14], 53 * m.L + 64);
  assert.deepEqual([W.dOuvert - W.ouvert[53 * m.L + 64], W.dOuvert - W.ouvert[55 * m.L + 49]], [79, 0], 'en cinquièmes de case ; et le tronc est la cellule la plus proche par ce passage');
});
