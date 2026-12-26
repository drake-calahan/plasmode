// Sprint S1, tâche S1-2c1 (décision 161, critères 2 et 3 ; S1-18) : les fumées des deux sondes de la barre d'ordres, celles dont
// docs/v2/s1/lot-s1-2c1.md cite les chiffres. ordres-s2c1.mjs joue la vraie page dans Chromium, que la suite n'ouvre pas : ses
// parties pures (scénarios, cibles, verdicts) se jouent ici sur des relevés écrits à la main.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TAILLES, MOYENS, SEUILS, CIBLES, scenarios, tailleDe, verdictGestes, verdictBarre } from '../tools/sondes/ordres-s2c1.mjs';
import { creerPartie, avancerPartie, prendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { apercuRoute } from '../src/interface/route.js';

const racine = fileURLToPath(new URL('..', import.meta.url));
const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

// (le titre a changé aux corrections après contre-épreuve sans citer l'ancien ; forme d'avant : « … l'écran (W, T, E), la bulle (B)
// et la page (P), trouve chaque motif une fois et refuse de muter le dépôt lui-même »)
test('fumée : tools/sondes/mutations-s2c1.mjs (barre d\'ordres, décision 161) porte les cases (A), un ordre armé (O), la Route (R), la croix (C), la question (Q), la disposition (D), l\'écran (W, T, E), la bulle (B), la page (P) et les corrections de la contre-épreuve (F, G, H, X), trouve chaque motif une fois et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-s2c1.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('A', 6), ...suite('O', 9), ...suite('R', 8), ...suite('C', 3), ...suite('Q', 3), ...suite('D', 7), ...suite('W', 8), ...suite('T', 3), ...suite('E', 10), ...suite('B', 2), ...suite('P', 2),
    ...suite('F', 12), ...suite('G', 10), ...suite('H', 2), ...[2, 4, 7, 9, 11, 12, 13].map(k => `X${k}`), ...suite('V', 15)]);   // X : les numéros de contre-s1-2c1.md, m2 ; V : la barre sous la décision 163 (tâche S1-2c1b ; ancienne forme : sans elles)
  // (refondu à la tâche S1-2c2 : V16 à V18 mutaient la visée de l'automate, retirée par la décision 166 e ; ce qui la remplace, plusEpaisse, a ses
  // mutations à mutations-164.mjs, A ; forme d'avant : « ...suite('V', 18) »)
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2c1.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});

test('S1-18 : ordres-s2c1.mjs — les trois tailles du cahier, les ordres du lieu à la souris, au doigt et au clavier, et des cibles que le lieu offre (sol nu, Route permise)', () => {
  assert.deepEqual([TAILLES.map(t => [...t]), [...MOYENS]], [[[1400, 966], [823, 707], [369, 905]], ['souris', 'doigt', 'clavier']]);
  assert.deepEqual(SEUILS, { souris: 3, doigt: 4, route: 6, case: 54 });
  const noms = lieu => [...new Set(scenarios(lieu).map(s => s.nom))], communs = ['Appel, toucher la cible', 'Appel, glisser depuis le corps', 'D\'abord, une cible neuve', 'Route de 3 jalons', 'Route de 4 jalons', 'Route de 3 jalons, Maj tenue', 'Route de 4 jalons, Maj tenue', 'D\'abord, une épingle posée', 'Lever, une épingle posée', 'Tab, les épingles par numéro'];
  // (refondu à la tâche S1-2c3 : Relier et le Cœur ont leurs cases, 158 d, e ; formes d'avant : `communs`, et `[...communs, 'Tenir, une place du corps', 'Lame, un trait dans son corps']`)
  const relier = ['Relier, deux bras', 'Relier, glisser d\'un bras à l\'autre'];
  assert.deepEqual(noms('detour'), [...communs, ...relier]); assert.deepEqual(noms('contact'), [...communs, 'Tenir, une place du corps', 'Lame, un trait dans son corps', ...relier, 'Cœur, une cellule du corps']);
  for (const lieu of ['detour', 'contact']) {
    for (const nom of noms(lieu)) if (!/glisser|Maj|Tab/.test(nom)) assert.deepEqual(scenarios(lieu).filter(s => s.nom === nom).map(s => s.moyen), [...MOYENS], `${lieu}, ${nom}`);
    const P = creerPartie(JSON.parse(readFileSync(new URL(`../src/logique/lieux/${lieu}.json`, import.meta.url), 'utf8')), { graine: 1 }); avancerPartie(P, 1);
    const v = creerLecteur().lire(prendreTrame(P).buffer), C = CIBLES[lieu], de = ([x, y]) => v.proprio[y * v.W + x];
    assert.equal(de(C.depart), 1, `${lieu} : le départ du glisser est au corps`);
    for (const c of [C.appel, ...C.jalons]) assert.equal(de(c), 0, `${lieu} : ${c} est du sol nu`);
    const a = apercuRoute(v, C.jalons); assert.deepEqual([a.refus, a.complete], [null, true], lieu);
  }
});

test('S1-18 : ordres-s2c1.mjs — le verdict des gestes nomme l\'ordre au-dessus de son seuil, celui qui n\'est pas parti, et dit si le clavier seul les donne tous', () => {
  const r = (nom, moyen, gestes, o = {}) => ({ nom, moyen, gestes, route: false, parti: true, ...o });
  const bons = [r('Appel', 'souris', 1), r('Tenir', 'doigt', 4), r('Route de 4 jalons', 'souris', 6, { route: true }), r('Appel', 'clavier', 9)];
  assert.deepEqual(verdictGestes(bons), { depassent: [], manques: [], clavier: true });
  assert.deepEqual(verdictGestes([...bons, r('Lame', 'souris', 4), r('Route de 4 jalons', 'doigt', 7, { route: true }), r('Lame', 'clavier', 5, { parti: false })]),
    { depassent: ['Lame (souris) : 4', 'Route de 4 jalons (doigt) : 7'], manques: ['Lame (clavier)'], clavier: false });
  // les épingles posées avant le geste (`avant`, qui ne compte pas) : D'abord sur la deuxième, Lever la première, Tab dans l'ordre des numéros
  const S = nom => scenarios('contact').filter(s => s.nom === nom);
  for (const s of S('D\'abord, une épingle posée')) { assert.equal(typeof s.avant, 'function'); assert.equal(s.voulu([{ type: 'prioriser', epingle: 2 }]), true); assert.equal(s.voulu([{ type: 'prioriser', epingle: 1 }]), false, 'la mauvaise épingle'); }
  for (const s of S('Lever, une épingle posée')) { assert.equal(s.voulu([{ type: 'rappeler', epingle: 1 }]), true); assert.equal(s.voulu([]), false); }
  const [tab] = S('Tab, les épingles par numéro'); assert.equal(tab.moyen, 'clavier'); assert.equal(tab.voulu([], [1, 2, 3]), true); assert.equal(tab.voulu([], [1, 3, 2]), false);
  // les commandes du journal : la Route porte ses jalons d'avant et finit à l'épingle
  const route = scenarios('detour').find(s => s.nom === 'Route de 3 jalons'), [a, b, c] = CIBLES.detour.jalons, dite = { type: 'appeler', ordre: 'route', jalons: [a, b], x: c[0], y: c[1] };
  assert.equal(route.voulu([dite]), true); assert.equal(route.voulu([{ ...dite, jalons: [a] }]), false, 'un jalon manque'); assert.equal(route.voulu([]), false);
});

test('S1-18 : ordres-s2c1.mjs lève un Appel avant de compter quand le Scripté les a tous donnés à l\'ouverture (décision 162) : un ordre neuf ouvrirait « Remplacer quelle épingle ? », un geste de plus', async () => {
  const { aLever } = await import('../tools/sondes/ordres-s2c1.mjs'), S = nom => scenarios('contact').find(s => s.nom === nom), trois = [{ numero: 1 }, { numero: 3 }, { numero: 2 }];
  assert.equal(aLever(S('Appel, toucher la cible'), trois, 0), 3, 'la dernière posée');
  assert.equal(aLever(S('Tenir, une place du corps'), trois, 0), 3);
  assert.equal(aLever(S('Appel, toucher la cible'), trois.slice(0, 2), 1), null, 'un jeton est libre : rien à lever');
  assert.equal(aLever(S('D\'abord, une épingle posée'), trois, 0), null, 'ce scénario veut ses trois épingles');
  assert.equal(aLever(S('Appel, toucher la cible'), [], 0), null);
  // (S1-2c3) après deux minutes et demie, le Scripté tient ses trois Appels : Relier en prend un, le Cœur et la Lame aucun
  assert.deepEqual(['Relier, deux bras', 'Cœur, une cellule du corps', 'Lame, un trait dans son corps'].map(n => aLever(S(n), trois, 0)), [3, null, null]);
});

test('161, critère 2 : ordres-s2c1.mjs — le verdict de la barre rend, par taille, la plus petite case, celles qui bougent ou s\'en vont, et les fautes de l\'écran avec leur instant', () => {
  const c = (nom, x, cote = 60) => ({ nom, x, y: 600, l: cote, h: cote }), r = (o = {}) => ({ taille: '823 × 707', instant: 'tic 1', tic: 1, carte: false, cases: [c('appel', 0), c('dabord', 70, 56)], coupes: [], chevauchements: [], hors: [], ...o });
  const [bon] = verdictBarre([r({ disque: { dessous: 0, basse: { dessus: true } } }), r({ instant: 'tic 2' })]);
  assert.deepEqual([bon.taille, bon.instants, bon.plusPetite, bon.bougent, bon.coupes, bon.sousLaBarre, bon.basse.dessus], ['823 × 707', 2, { nom: 'dabord', cote: 56 }, [], [], 0, true]);
  assert.deepEqual(bon.defilent, []); assert.deepEqual(verdictBarre([r({ defilent: ['question'] })])[0].defilent, [{ instant: 'tic 1', tic: 1, quoi: 'question' }], 'un panneau qui défile cache une part de lui-même');
  const [mal] = verdictBarre([r(), r({ instant: 'tic 2', cases: [c('appel', 1)], coupes: ['Objectif'], hors: ['pause'] })]);
  assert.deepEqual([mal.bougent, mal.coupes, mal.hors], [['appel', 'dabord'], [{ instant: 'tic 2', tic: 1, quoi: 'Objectif' }], [{ instant: 'tic 2', tic: 1, quoi: 'pause' }]]);
  assert.deepEqual(verdictBarre([r(), r({ carte: true, cases: [] })])[0].bougent, [], 'une carte plein écran cache la barre : ce n\'est pas une case qui bouge');
  assert.equal(verdictBarre([r(), { ...r(), taille: '369 × 905' }]).length, 2);
});

test('fumée : ordres-s2c1.mjs lancée sans conteneur dit son usage (code 2)', () => {
  const r = noeud(['tools/sondes/ordres-s2c1.mjs']); assert.equal(r.status, 2); assert.match(r.stderr, /usage : LIEU=detour\|contact MODE=barre\|gestes/);
});

// Tâche S1-2c2 : ses critères se lisent à 390 × 844, la taille du portrait dans la vraie page ; la troisième taille de 161 (369 × 905) reste au mode barre.
test('S1-18, critères de 166 : TAILLE prend aussi une taille écrite, « 390x844 » ; sinon le rang de TAILLES, 0 par défaut', () => {
  assert.deepEqual(['390x844', '1', '2', undefined, ''].map(t => [...tailleDe(t)]), [[390, 844], [823, 707], [369, 905], [1400, 966], [1400, 966]]);
  assert.throws(() => tailleDe('390 par 844'), /TAILLE/, 'une taille illisible ne se rabat pas en silence sur la première');
});
