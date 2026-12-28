// Lot T2b-1a (docs/v2/s1/lot-t2b-1a.md) : les fumées de ses sondes.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as POUSSEE from '../tools/sondes/poussee-180.mjs';
import * as COEUR from '../tools/sondes/coeur-acte2-191.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/poussee-180.mjs (critères 180-1 et 180-2) — Premier contact, plan « assaut », graine 267 : celle du tic 2 580 fait huit cellules ; celles que la règle refuserait ne partent plus, l\'écran les grise ; le résumé compte à part les passages ouverts, et les refus des autres', async () => {
  // (refondu, décision 197 b : une Poussée dont le passage est bouché se refuse sans payer. Forme d'avant, graine 2 : celle du tic 1 920, passage fermé, faisait cinq cellules,
  // [1920, false, 5, 5, 4, 4] ; et un passage bouché payait quand le code était 0)
  // (refondu, décision 199 b : les Appels vont droit, la partie change ; celle du tic 1 920, au passage ouvert, n'y gagnerait rien et se refuse aussi. Forme d'avant : jusqu'au tic 1 921,
  // [1920, true, 12, 12, 4, 4])
  // (refondu, décision 266 c : le plan ne presse que ce que l'écran allume, et l'écran dit maintenant la réponse de la règle : les deux refusées des tics 1 260 et 1 920 ne partent plus. Forme d'avant :
  // [[1260, false, 0, 0, 4, 4], [1920, true, 0, 0, 4, 4], [2580, true, 8, 8, 4, 4]])
  const L = await POUSSEE.essayer('assaut', 267, { fin: 2581 }), P = L.filter(l => !l.bouche);
  assert.deepEqual(P.map(p => [p.tic, p.ouvert, p.n, p.faites, p.avec.length, p.sans.length]), [[2580, true, 8, 8, 4, 4]], JSON.stringify(P));
  // (elles étaient toutes à la graine 267 avant la décision 199 b ; la 269 en ajoute six aux trois qui y restent)
  const B = [...L, ...await POUSSEE.essayer('assaut', 269, { fin: 1921 })].filter(l => l.bouche);
  assert.ok(B.length >= 4 && B.every(l => l.code !== 0 && l.paye === 0), 'un passage bouché se refuse, et ne paie rien');
  const o = { graine: 1, tic: 1, ouvert: true, depart: 12, n: 15, faites: 14, avec: [3, 4, 0, 0], sans: [9, 9, 9, 3], loin: [2, 1] }, b = { bouche: true, code: 39, paye: 0 };
  const r = POUSSEE.resumer([o, { ...o, avec: [8, 8, 9, 9], loin: [0, 0] }, { ...o, faites: 0, n: 0 }, { ...o, ouvert: false, depart: -1, loin: [0, 0] }, b, { ...b, code: 0, paye: 3 }]);
  assert.deepEqual([r.poussees, r.ouvertes, r.payees, r.cellules, r.loin], [4, 3, 2, 14, [2, 1]]);
  assert.deepEqual(r.gains[1], { s: 12, n: 2, mediane: 3, trois: 1, atteinte: 0 }); assert.equal(r.gains[2].atteinte, 1);
  assert.deepEqual(r.bouches, { essais: 2, payees: 1, codes: { 0: 1, 39: 1 } });
  assert.equal(noeud(['tools/sondes/poussee-180.mjs', 'assaut']).status, 2);
});
test('fumée : tools/sondes/coeur-acte2-191.mjs (191 a) joue une graine du Dédale avec et sans la règle, et compte les paires ; le relevé du rapport a ses cent paires, moins une', () => {
  const L = ['marche', 'fixe'].map(regle => COEUR.jouer('dedale', 1, regle, { duree: 300 }));
  assert.deepEqual(L.map(l => [l.lieu, l.regle, l.tic, l.etat]), [['dedale', 'marche', 300, 'enCours'], ['dedale', 'fixe', 300, 'enCours']]);
  const r = COEUR.resumer([{ ...L[0], avancement: 0.5 }, { ...L[1], avancement: 0.25, cause: 'plusDeCoeur' }]);
  assert.deepEqual([r.parties, r.marche.avancement, r.fixe.avancement, r.fixe.sansCoeur, r.mieux, r.moins], [1, 0.5, 0.25, 1, 0, 1]);
  assert.equal(noeud(['tools/sondes/coeur-acte2-191.mjs', 'eveil', '1-1']).status, 2);
  const L2 = releve('191-coeur-acte2'), S = L2.filter(l => l.resume);
  assert.equal(S.reduce((a, s) => a + s.parties, 0), 99);
  for (const s of S) assert.deepEqual(COEUR.resumer(L2.filter(l => !l.resume && l.lieu === s.lieu && l.variante === s.variante)), s, `${s.lieu}, ${s.variante}`);
});
test('fumée : tools/sondes/mutations-t2b1a.mjs porte le chemin de la Poussée (P), son écran (E), le cœur (C) et la fenêtre (F) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les a toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b1a.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = [['P', 23], ['E', 16], ['C', 22], ['F', 9]].flatMap(([c, n]) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`)).filter(id => id !== 'C16');   // (C16 ôtée, lot T2b-6 : [Cœur] se tait)
  assert.deepEqual(l.map(m => m.id), ids); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b1a.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b1a-mutations'); assert.deepEqual(R.filter(m => m.prise !== true || m.invalide !== false).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(R.map(m => m.id), ids);
});
// Les tableaux du rapport (docs/v2/s1/lot-t2b-1a.md) se relisent dans les relevés
// (étendu, décision 197 a et b : la règle rendue, `final`, à côté de celles d'avant, `base`, `poussee`, `coeur` et `gratuit` ; 180-1 aux graines 241 à 320, que personne
// n'avait lues. Forme d'avant : les mêmes nombres, sans `final` ; t2b1a-j2-38 était celui de `coeur`, dix sur dix aussi)
test('les relevés t2b1a-* portent les bornes que le rapport cite : 200 graines par plan, l\'écran, J2-38, les ordres suivis, et 180-1', () => {
  const gagne = x => x.etat === 'gagne' || x.gagne === true, compte = (L, f) => [L.filter(f).filter(gagne).length, L.filter(f).length], P = releve('t2b1a-plans'), E = releve('t2b1a-ecran'), J = releve('t2b1a-j2-38-neuves'), O = releve('t2b1a-ordres');
  const plan = (regle, nom) => compte(P, x => x.regle === regle && x.plan === nom);
  for (const [nom, ...v] of [['vivres', 173, 172, 167, 167], ['trancher', 107, 111, 113, 112], ['assaut', 121, 134, 127, 124], ['attendre3', 33, 35, 35, 38], ['attendre', 1, 5, 3, 3]]) assert.deepEqual(['base', 'poussee', 'coeur', 'final'].map(r => plan(r, nom)), v.map(n => [n, 200]), nom);
  assert.deepEqual(plan('sansRefus', 'assaut'), [125, 200], 'assaut, sans le refus de 197 (b) : il n\'y perd rien');
  const ecran = (regle, a, b) => compte(E, x => x.regle === regle && x.graine >= a && x.graine <= b);
  assert.deepEqual(['base', 'poussee', 'coeur', 'gratuit', 'final'].map(r => [ecran(r, 1, 20)[0], ecran(r, 1, 80)[0]]), [[19, 74], [19, 76], [18, 74], [19, 74], [19, 75]]);
  assert.deepEqual(['base', 'coeur', 'gratuit'].map(r => ecran(r, 201, 280)), [[66, 80], [67, 80], [64, 80]]);
  assert.deepEqual(['base', 'poussee', 'coeur', 'gratuit', 'final'].map(r => compte(J, x => x.regle === r)), [[32, 40], [33, 40], [33, 40], [31, 40], [30, 40]]); assert.deepEqual(compte(releve('t2b1a-j2-38'), () => true), [10, 10]);
  assert.deepEqual(['base', 'coeur', 'gratuit'].map(r => compte(O, x => x.regle === r && x.plan === 'ordres')), [[136, 160], [128, 160], [131, 160]]);
  const Q = releve('t2b1a-180'), S = Q.filter(l => l.resume && !l.variante), poussees = Q.filter(l => !l.resume), dans = { '1-40': x => x.graine <= 40, '201-240': x => x.graine > 200 && x.graine <= 240, '1-40 et 201-240': x => x.graine <= 240, '241-320': x => x.graine > 240 };
  for (const s of S) { const { resume: _, plan: p, graines, ...r } = s; assert.equal(p, 'assaut'); assert.deepEqual(POUSSEE.resumer(poussees.filter(dans[graines])), r, graines); }
  assert.deepEqual(S.map(s => [s.gains[0].mediane, s.gains[1].mediane, s.payees]), [[5, 4, 29], [4, 1, 47], [5, 2, 76], [6.5, 5, 30]]);
  const neuves = Q.filter(l => l.resume && l.graines === '241-320'); assert.deepEqual(neuves.map(s => [s.variante ?? 'final', s.gains[1].mediane, s.gains[1].trois, s.payees, s.bouches.payees]), [['final', 5, 19, 30, 0], ['sansRefus', 1, 34, 87, 106]], '197 (b)');
  assert.deepEqual(Q.filter(l => l.variante === 'passageOuvert').map(s => s.gains[1].mediane), [2, 1, 1], 'viser par le passage ouvert ne fait pas mieux');
});
