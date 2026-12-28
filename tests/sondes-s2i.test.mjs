// Tâche S1-2i (décision 190, docs/v2/s1/lot-s1-2i.md) : les fumées de ses sondes.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as BULLES from '../tools/sondes/bulles-190.mjs';
import * as POUSSEE from '../tools/sondes/poussee-190.mjs';
import * as ROMPU from '../tools/sondes/rompu-190.mjs';
import * as SUCRE from '../tools/sondes/sucre-190.mjs';
import { creerArrets } from '../src/interface/arret.js';

const vers = (x, y) => ({ tic: 0, commande: { type: 'appeler', x, y, typeAppel: 'etendue', org: 1 } });

test('fumée : tools/sondes/sucre-190.mjs (critère 190-1) — Premier contact, graine 1 : un mot « sucre » écrit au tic 49, comme avant la décision, est démenti deux tics après ; l\'écran d\'aujourd\'hui n\'en écrit aucun avant 0:10', async () => {
  // un écran qui dit « sucre » au tic 49 sur l'Appel 1, là où la forme d'avant l'écrivait
  const faux = () => { const dits = []; return { dits, suivre(v) { dits.length = 0; if (v.tic >= 49) dits.push({ numero: 1, cause: 'sucre', neuf: v.tic === 49 }); } }; };
  const M = new Map(SUCRE.motsSucre(1, [vers(47, 55), vers(34, 36)], [['faux', faux], ['écran', creerArrets]], { fin: 620 }));
  assert.deepEqual(M.get('faux'), [{ n: 1, t: 49, vrai: 'sucre', suite: 'avance', dt: 2 }]);
  // (225 f, lot T2b-4) depuis 208, le même manque se dit aussi « l'épingle N passe d'abord », quand une autre, mieux placée, mange tout : il se compte avec l'autre ; derrière un « d'abord » que le
  // joueur a donné, non : ce n'est pas du sucre qui manque
  const deux = place => () => { const dits = []; return { dits, suivre(v) { dits.length = 0; if (v.tic >= 49) dits.push({ numero: 1, cause: 'dabord', place, neuf: v.tic === 49 }); } }; };
  const D = new Map(SUCRE.motsSucre(1, [vers(47, 55), vers(34, 36)], [['place', deux(true)], ['donne', deux(false)]], { fin: 60 })); assert.deepEqual([D.get('place').length, D.get('donne').length], [1, 0]);
  // (refondu, décision 199 b : l'Appel va droit ; son bras attend du sucre au tic 447, et repart quatorze secondes après. Forme d'avant : au tic 604, l'épingle partie 17 tics après)
  // (lot T2b-4, décision 208, qui étend 190 b) ici l'épingle 2, mieux placée, reçoit tout : l'écran dit « l'épingle 2 passe d'abord », et « sucre » ne s'y écrit plus. Forme d'avant :
  // [{ n: 1, t: 447, vrai: 'sucre', suite: 'avance', dt: 143 }].
  // (refondu à la réunion avec T2b-7 : l'épingle 1 attend vraiment du sucre au tic 578, et repart 12 tics après. Forme d'avant : [], et le mot lu au plan « vivres », graine 12)
  // (225 f : la sonde compte le manque sous ses deux noms, et retrouve le mot du tic 447, qui nomme l'épingle 2. Forme d'avant : [{ n: 1, t: 578, vrai: 'sucre', suite: 'avance', dt: 12 }])
  assert.deepEqual(M.get('écran'), [{ n: 1, t: 447, vrai: 'dabord', suite: 'avance', dt: 143 }]);
  const mots = M.get('écran');
  const L = [...M.get('faux'), ...mots, { n: 2, t: 100, suite: 'avance', dt: 20 }, { n: 2, t: 200, suite: 'arrive', dt: 21 }, { n: 2, t: 300, suite: 'fin', dt: 5 }];
  assert.deepEqual(SUCRE.compter(L), { mots: 5, en1s: 1, en2s: 2, en10s: 3, eteints: 1, avant10s: 1 });
});
// (lot T2b-4, décision 206 d : la bulle se lit en bas, où aucune étiquette datée ne vient) forme d'avant : le témoin était l'écran sans les places datées, `placesDatees: undefined` ; il n'en
// couvre plus une seule. Le témoin est un écran dont la bulle est remise au milieu de la carte
test('fumée : tools/sondes/bulles-190.mjs (critère 190-3) — Premier contact, graine 3, à 823 × 707, jusqu\'à une Poussée d\'Azur : un écran dont la bulle est au milieu de la carte en couvre une ; celui d\'aujourd\'hui, aucune', async () => {
  // (refondu, décision 199 b : au Détour, graine 2, la bulle ne passe plus sur le scalpel, avec ou sans les places. Forme d'avant : 'detour', 2, 1 810 tics, « ✂ Scalpel »)
  const M = await BULLES.chargerEcran(), auMilieu = (...a) => { const m = M.modeleHud(...a); return m.bulle === null ? m : { ...m, bulle: { ...m.bulle, x: 200, y: 100, l: 420, h: 420 } }; }, de = m => BULLES.bullesDe(m, 'contact', 3, { tailles: [[823, 707]], duree: 1300 })[0], avant = de({ ...M, modeleHud: auMilieu }), apres = de(M);
  assert.equal(typeof M.placesDatees, 'function'); assert.ok(avant.datees >= 5, JSON.stringify(avant)); assert.ok(avant.couvertes >= 5, JSON.stringify(avant)); assert.match(avant.cas[0][2], /^Poussée d'Azur dans \d+ s$/);
  assert.deepEqual([apres.couvertes, apres.pire, apres.cas], [0, 0, []]);
  assert.equal(BULLES.couvert({ x: 0, y: 0, l: 10, h: 10 }, { x: 10, y: 10, l: 4, h: 4 }), 4); assert.equal(BULLES.couvert({ x: 0, y: 0, l: 10, h: 10 }, { x: 20, y: 5, l: 4, h: 4 }), 0);
  const r = BULLES.resumer([avant, apres]); assert.deepEqual([r['823x707'].parties, r['823x707'].couvertes], [2, avant.couvertes]);
});
test('fumée : tools/sondes/poussee-190.mjs (190 d) — Premier contact, plan « vivres », graine 2 : la première épingle arrêtée attend son tour, une Poussée la fait avancer, sans elle bien moins ; le résumé compte par cause les gains d\'une cellule de plus', async () => {
  // (refondu, lot T2b-1a, décision 182 a : la Poussée fait son chemin, près de neuf cellules en six secondes. Forme d'avant : au tic 1 370, avec [21, 21])
  // (refondu, décision 199 b : à la graine 8, aucune épingle n'est plus arrêtée. Forme d'avant : graine 8, au tic 1 340, avec [44, 44], sans [0, 0])
  // (refondu, décision 278 a, lot T2b-28 : une autre partie. Forme d'avant : graine 5, au tic 1 420, l'épingle 6, avec [76, 76], sans [7, 14])
  const L = await POUSSEE.essayer('vivres', 2, { fin: 1200 }); assert.deepEqual(L, [{ t: 1199, n: 3, cause: 'dabord', reste: 0, avec: [85, 90], sans: [12, 17] }]);   // (réunion : 208 dit « une autre passe d'abord » ; forme d'avant : 'sucre')
  assert.deepEqual(POUSSEE.resumer([...L, { ...L[0], avec: [4, 20] }, { ...L[0], cause: 'plaie', avec: [0, 0] }]), { plaie: { essais: 1, avance: 0, douze: 0, avec: 0, sans: 12 }, dabord: { essais: 2, avance: 1, douze: 1, avec: 85, sans: 12 } });
});
test('fumée : tools/sondes/rompu-190.mjs (190 e) — Premier contact, plan « vivres », graine 4 : une cellule séparée par une mort ; graine 3 : treize par une coupe d\'Azur ; le résumé compte les petites et les recousues', async () => {
  // (refondu, décision 199 b : à la graine 1, plus de rupture avant le tic 1 800. Forme d'avant : graine 1, une coupe d'Azur au tic 1 383, dix cellules)
  // (refondu, décision 278 a, lot T2b-28 : les deux ruptures ne sont plus dans la même partie. Forme d'avant : graine 3, la cellule au tic 1 045, vingt-deux au tic 1 243)
  const L = [...await ROMPU.rupturesDe('vivres', 4, { fin: 1000 }), ...await ROMPU.rupturesDe('vivres', 3, { fin: 1750 })]; assert.deepEqual(L, [{ t: 913, cause: 'atrophie', taille: 1, recousu: null }, { t: 1723, cause: 'coupeEtrangere', taille: 13, recousu: null }]);
  assert.deepEqual(ROMPU.resumer([...L, { t: 1, cause: 'atrophie', taille: 4, recousu: null }, { t: 2, cause: 'atrophie', taille: 30, recousu: 7 }]), { ruptures: 4, petites: 2, recousues: 1, tailles: { 1: 1, 4: 1, 13: 1, '20 et plus': 1 }, causes: { atrophie: [3, 2], coupeEtrangere: [1, 0] } });
});
test('fumée : tools/sondes/mutations-s2i.mjs porte le sucre (A), l\'épingle d\'abord (B), le compte à rebours sous la bulle (C), la Poussée (D), la rupture (E), le refus (F), la page des gestes (G), les quatre lignes (H) et les captures de la clôture (I) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2i.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  // (lot T2b-4, décision 206 d : la bulle est en bas) I6 est sortie avec son code, et (T2b-28, 278 b) B2 avec le sien ; le relevé, d'avant, la garde ; forme d'avant : suite('I', 7) entière, et le relevé égal à la liste
  const sorties = ['I6', 'B2'], ids = [...suite('A', 8), ...suite('B', 8), ...suite('C', 5), ...suite('D', 9), ...suite('E', 5), ...suite('F', 5), ...suite('G', 6), ...suite('H', 12), ...suite('I', 7)].filter(i => !sorties.includes(i));
  assert.deepEqual(l.map(m => m.id), ids); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2i.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/s2i-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set([...ids, ...sorties]));
});
