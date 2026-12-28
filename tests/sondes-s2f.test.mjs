// Tâche S1-2f (docs/v2/s1/lot-s1-2f.md) : les fumées de ses sondes.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as DUREE from '../tools/sondes/duree-coeur-186.mjs';
import * as ARRIVE from '../tools/sondes/morsure-arrive-186.mjs';
import { releverAzur } from '../tools/sondes/ordres-azur.mjs';

const lire = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/duree-coeur-186.mjs (critère 186-1) — à La lampe, graine 1, l\'aperçu annonce le temps que son cœur met ; le résumé ne compte juste qu\'une durée annoncée et tenue à 20 % près', () => {
  const o = DUREE.mesurerDeplacement('lampe', 1);
  // (refondu, lot T2b-1a, décision 191 a : à trois pouls de faim, les pas ordonnés sont gratuits aussi là où le cœur est fixe ; il arrive plus tôt. Forme d'avant : 629 annoncés et vécus ;
  // puis, décision 197 a, nourri en route il ne paie plus : il n'attend plus son Trésor pour finir. Forme d'avant : 499 ; puis, décision 199 b, les Appels vont droit et la partie change. Forme d'avant : 479)
  assert.deepEqual([o.lieu, o.graine, o.pas, o.annonce, o.vecu, o.fin, o.juste], ['lampe', 1, 12, 529, 529, 'arrivé', true]);
  const l = [o, { ...o, vecu: 900, juste: false }, { ...o, annonce: -1, juste: false, fin: 'arrêté' }];
  assert.deepEqual(DUREE.resumer(l, 'lampe'), { resume: true, lieu: 'lampe', dates: 2, justes: 1, sansDuree: 1, sansDureeArrives: 0 });
});
test('fumée : tools/sondes/morsure-arrive-186.mjs (critère 186-2) — Premier contact, graine 23 : « elle mordra d\'ici 15 s » dit au tic 900, et elle mord ; le résumé compte à part ce que « Trop loin » dit à tort', () => {
  const l = ARRIVE.horsDePortee(23, { points: 1, fin: 1000 }), p = l.find(o => o.dit === 'arrive');
  // (refondu, décision 199 b : les bras se joignent plus tôt. Forme d'avant : au tic 960)
  assert.equal(p?.tic, 900); assert.ok(p.annonce >= 0.3 && p.S > 0, JSON.stringify(p));
  const r = ARRIVE.resumer([p, { ...p, S: 0 }, { ...p, dit: 'loin', S: 1 }, { ...p, dit: 'loin', S: 0 }]);
  assert.deepEqual([r.promesses, r.tenues, r.loin, r.loinQuiMordent], [2, 1, 2, 1]);
});
// Sur les sources d'aujourd'hui, avec un journal vide, la sonde note ce qu'Azur ordonne : une partie sans joueur, assez pour lire ses Appels et ses empreintes
test('fumée : tools/sondes/ordres-azur.mjs (186 i) note ce qu\'Azur ordonne à l\'étape des rivales et une empreinte tous les dix tics ; deux relevés de la même partie sont les mêmes', async () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), d = { lieu: 'contact', graine: 21, fin: 600, ordres: [] };
  const a = await releverAzur(racine, d), b = await releverAzur(racine, d);
  assert.equal(a.empreintes.length, 60); assert.ok(a.azur.some(([, acte]) => acte.type === 'appeler' && acte.org === undefined), 'aucun Appel d\'Azur noté');
  assert.deepEqual([b.azur, b.empreintes], [a.azur, a.empreintes]);
});
test('fumée : tools/sondes/mutations-s2f.mjs porte la durée (A), la marche ordonnée (B), la Morsure qui arrive (C), les mots (D), la dernière cause (E), les petites choses (F), la réunion (R) et la clôture (Q, décision 189 a) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2f.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  // (lot T2b-4, décisions 206 et 208) F6 est sortie avec son code ; le relevé, d'avant, la garde ; forme d'avant : suite('F', 9) entière, et le relevé égal à la liste
  const sorties = ['F6'], ids = [...suite('A', 9), ...suite('B', 9), ...suite('C', 4), ...suite('D', 4), ...suite('E', 4), ...suite('F', 9), ...suite('R', 6).filter(r => r !== 'R2' && r !== 'R3'), ...suite('Q', 13)].filter(i => !sorties.includes(i));
  // (R2 et R3 ôtées, lot T2b-6 : la proposition du [Cœur] se tait)
  assert.deepEqual(l.map(m => m.id), ids); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2f.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = lire('../docs/v2/s1/releves/s2f-mutations.jsonl');
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set([...ids, ...sorties]));
});
test('fumée : tools/sondes/cout-melee.mjs (décision 189 e) reprend une scène de Premier contact dans deux copies et y mesure chaque tic à tour de rôle, puis la page ; le bilan donne la médiane des rapports et ses bornes', async () => {
  const { bilan, mesurer } = await import('../tools/sondes/cout-melee.mjs'), J = await import('../src/jeu/partie.js'), { lireLieu } = await import('../tools/automates/scriptes.mjs'), ici = fileURLToPath(new URL('..', import.meta.url));
  const lieu = lireLieu('contact'), P = J.creerPartie(lieu, { graine: 1 }); J.avancerPartie(P, 30);
  const r = await mesurer([ici, ici], { lieu, instantane: J.instantanePartie(P) }, 12, 0);
  for (const c of [r.avant, r.apres]) assert.ok(c.tics === 12 && c.tic.mediane > 0 && c.lecture.mediane > 0 && c.somme.mediane >= c.tic.mediane && c.cellules[0] > 0, JSON.stringify(c));
  assert.deepEqual(r.avant.cellules, r.apres.cellules);
  const x = (a, b) => { const q = m => ({ tic: { mediane: m }, lecture: { mediane: 1 }, somme: { mediane: m + 1 } }); return { avant: q(a), apres: q(b), rapport: { tic: b / a, lecture: 1, somme: 1 } }; };
  assert.deepEqual(bilan([x(1, 3), x(2, 2.2), x(4, 4)]).tic, { avant: 2, apres: 3, rapport: 1.1, de: [1, 3] });
});
// (186 g) 163-1 comptait les Morsures : sous 172 (b), un glisser douteux ouvre une feuille, et 96, 98, 93 Morsures sur 100 disaient l'écran en faute là où il demandait
test('186-3, fumée de viser-163.mjs, VISER=points : un glisser relâché sur la peau d\'Azur tient s\'il donne ce que le ruban disait, ou la feuille des deux ordres ; un Appel, posé ou demandé, ne tient jamais', async () => {
  const { glisserTient } = await import('../tools/sondes/viser-163.mjs'), g = (ruban, fait, doute = false) => ({ ruban, fait, doute });
  assert.equal(typeof glisserTient, 'function', 'viser-163.mjs : glisserTient, pas encore');
  assert.deepEqual([glisserTient(g('morsure', 'morsure')), glisserTient(g('morsure', 'azur', true)), glisserTient(g('appel', 'azur', true))], [true, true, true]);
  assert.equal(glisserTient(g('morsure', 'azur')), false, 'une feuille d\'Azur sans les deux ordres'); assert.equal(glisserTient(g('morsure', 'appel')), false);
  assert.deepEqual([glisserTient(g('appel', 'appel')), glisserTient(g('appel', 'appel demandé'))], [false, false], 'le ruban le disait, mais jamais un Appel');
  assert.equal(glisserTient(g('appel', 'morsure')), false, 'le ruban disait Appel'); assert.equal(glisserTient(g(null, 'rien')), false);
  assert.match(readFileSync(new URL('../tools/sondes/viser-163.mjs', import.meta.url), 'utf8'), /tenus, appelsBleu, morsures: bilan\.bleu\.glisser\.morsure/, 'le résumé les compte');
});
// les chiffres du rapport (186-1, 186-2) sont ceux des relevés gardés, une seule mesure, graines 61 à 90
test('186-1 et 186-2 : les relevés du jugement, graines 61 à 90 — trente déplacements dans trois lieux ; quarante promesses de Morsure au moins ; leurs résumés se refont d\'après leurs lignes', () => {
  const c = lire('../docs/v2/s1/releves/s2f-duree-coeur.jsonl').filter(o => !o.resume), m = lire('../docs/v2/s1/releves/s2f-morsures.jsonl').filter(o => !o.resume);
  assert.ok([...c, ...m].every(o => o.graine >= 61 && o.graine <= 90));
  const C = DUREE.resumer(c), M = ARRIVE.resumer(m); assert.equal(C.dates, 30); assert.deepEqual(new Set(c.map(o => o.lieu)), new Set(DUREE.LIEUX_COEUR));
  assert.ok(M.promesses >= 40, `${M.promesses} promesses`);
});
test('186-3 : le relevé, aux trois tailles, trois scènes, 200 points de la peau d\'Azur — 98 glissers sur 100 au moins tiennent ; chaque manque est un Appel que le ruban annonçait, sur un pixel hors de PORTEE_PEAU', async () => {
  const { PORTEE_PEAU } = await import('../src/interface/visee.js'), l = lire('../docs/v2/s1/releves/s2f-points.jsonl'); assert.equal(l.length, 9);
  assert.deepEqual([...new Set(l.map(o => o.ecran))], ['1400x966', '823x707', '390x844']);
  for (const o of l) {
    const ou = `${o.ecran}, ${o.scene}`, appels = o.manques.filter(m => m[0] === 'bleu' && /^appel/.test(m[4])); assert.equal(o.points, 200);
    assert.ok(o.tenus >= 196, ou); assert.equal(o.tenus + o.appelsBleu, 200, ou); assert.equal(o.tenus, o.morsures + o.doutes, ou); assert.equal(o.bilan.bleu.ruban.appel ?? 0, o.appelsBleu, ou);
    assert.equal(appels.length, o.appelsBleu, ou); assert.ok(appels.every(m => m[3] > PORTEE_PEAU), ou); assert.deepEqual([o.morsuresSol, o.feuillesSol], [0, 0], ou);
  }
});

// (décision 189 d) la clôture de T2a compare les journaux de chaque lieu entre la version en ligne et la tête
test('fumée : tools/sondes/journaux-lieux.mjs, une copie contre elle-même ne trouve aucun écart ; un tic de moins, un champ changé, il le dit', async () => {
  const { charger, comparerJournal, journalJoue, ecartMondes } = await import('../tools/sondes/journaux-lieux.mjs'), racine = fileURLToPath(new URL('..', import.meta.url)), A = await charger(racine);
  const ordres = journalJoue(A, 'eveil', 1, 'scripte', 300); assert.ok(ordres.length >= 1);
  const r = comparerJournal(A, A, 'eveil', 1, ordres, { fin: 300 }); assert.deepEqual([r.tics, r.ecart, r.neufs, r.avant], [300, null, [], r.apres]);
  const autre = comparerJournal(A, { ...A, creerPartie: (L, o) => A.creerPartie(L, { ...o, journal: [] }) }, 'eveil', 1, ordres, { fin: 300 }); assert.ok(autre.ecart[0] <= ordres[0].tic + 1, JSON.stringify(autre.ecart));
  const P = [0, 1].map(() => A.creerPartie(A.lireLieu('eveil'), { graine: 1 })), [m, n] = P.map(A.mondeDe), neufs = new Set(); n.etatJ2.deplus = 1; assert.equal(ecartMondes(m, n, neufs), null); assert.deepEqual([...neufs], ['monde.etatJ2.deplus']);
  n.phi[0][5] += 1; assert.equal(ecartMondes(m, n), 'monde.phi.0');
});
