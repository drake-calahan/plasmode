// PLASMODE v2 — l'arène (cahier du jalon 1, § 2.1 et § 7.5, tâche 6) : la règle statistique D13 (intervalle de Wilson à
// 95 %, plan de 100 graines porté à 240, décision sur l'estimation à 240), une ligne JSON par partie et un résumé, des
// tranches de graines réunies par --agreger, et le journal enregistré de la graine 1 de J1-01 (tests/donnees/j1-01-g1.json),
// que la partie rejoue à l'identique. Les batteries elles-mêmes ne tournent pas ici : elles passent par l'arène.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { wilson, regleD13, agreger, ordreChronique, repuAvantVictoire, repuRequis, CHRONIQUE, jugerChronique, victoireChronique } from '../tools/arene.mjs';
import { creerPartie, avancerPartie, empreintePartie, etatPartie } from '../src/jeu/partie.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

test('arène : intervalle de Wilson à 95 %', () => {
  const [a, b] = wilson(50, 100);
  assert.ok(Math.abs(a - 0.4038) < 1e-3 && Math.abs(b - 0.5962) < 1e-3, `${a} ${b}`);
  const [c, d] = wilson(0, 10);
  assert.equal(c, 0); assert.ok(Math.abs(d - 0.2775) < 1e-3, `${d}`);
  const [e, f] = wilson(100, 100);
  assert.ok(Math.abs(e - 0.963) < 1e-3, `${e}`); assert.ok(f <= 1 && f > 0.9999, `${f}`);
});

test('arène : règle D13 — passe ou échoue quand l\'intervalle est d\'un côté du seuil, porte à 240 sinon, décide sur l\'estimation à 240', () => {
  assert.equal(regleD13(70, 100, 0.5).decision, 'passe');
  assert.equal(regleD13(30, 100, 0.5).decision, 'echoue');
  assert.equal(regleD13(55, 100, 0.5).decision, 'porter a 240');
  assert.equal(regleD13(125, 240, 0.5).decision, 'passe');      // estimation 0,52, intervalle à cheval : décidé sur l'estimation
  assert.equal(regleD13(115, 240, 0.5).decision, 'echoue');
  assert.equal(regleD13(980, 1000, 0.95).decision, 'passe');
  assert.equal(regleD13(950, 1000, 0.95, { max: 2400 }).decision, 'porter a 2400');   // touchers de J1-18 : 1 000, puis 2 400
  assert.equal(regleD13(2280, 2400, 0.95, { max: 2400 }).decision, 'passe');
  const r = regleD13(55, 100, 0.5);
  assert.ok(Math.abs(r.estimation - 0.55) < 1e-12 && r.intervalle.length === 2);
});

test('arène : J1-25, chronique recalée (F1 300, F2 700, victoire 1 750) ; l\'ordre F1, F2, victoire est exigé, un instant manquant le rompt ; le repu et l\'affamé n\'ont ni instant ni rang', () => {
  assert.deepEqual(CHRONIQUE, { intentionF1: 300, revelationF2: 700, lieuGagne: 1750 });
  assert.equal(ordreChronique({ intentionF1: 300, revelationF2: 700, coeurRepu: 1200, coeurAffame: 1500, lieuGagne: 1750 }), true);
  assert.equal(ordreChronique({ intentionF1: 269, revelationF2: 628, coeurRepu: 3030, coeurAffame: 659, lieuGagne: 1560 }), true, 'repu et affamé hors de l\'ordre');
  assert.equal(ordreChronique({ intentionF1: 300, revelationF2: 290, coeurRepu: 1200, coeurAffame: 1500, lieuGagne: 1750 }), false);
  assert.equal(ordreChronique({ intentionF1: 300, revelationF2: 700, coeurRepu: 1200, coeurAffame: 1500, lieuGagne: null }), false);
  assert.equal(ordreChronique({ intentionF1: 300, revelationF2: 700, lieuGagne: 650 }), false);
});

test('arène : J1-25, le cœur repu avant la victoire est exigé sur au moins 4 graines sur 5', () => {
  assert.equal(repuAvantVictoire({ coeurRepu: 500, lieuGagne: 1600 }), true);
  assert.equal(repuAvantVictoire({ coeurRepu: 2500, lieuGagne: 1600 }), false);
  assert.equal(repuAvantVictoire({ coeurRepu: null, lieuGagne: 1600 }), false);
  assert.equal(repuAvantVictoire({ coeurRepu: 500, lieuGagne: null }), false);
  assert.equal(repuRequis(5), 4); assert.equal(repuRequis(10), 8);
});

test('arène : J1-25, la passe d\'une graine exige la victoire (arbitrage 5 du 07/12, 14 h 30), avec la tolérance et l\'ordre', () => {
  const t = { intentionF1: 269, revelationF2: 649, coeurRepu: 418, coeurAffame: 659, lieuGagne: 1580 };
  assert.deepEqual({ ...jugerChronique(t), ecarts: undefined }, { ecarts: undefined, ordre: true, victoire: true, passe: true });
  // sans victoire : ni victoire ni passe, même avec F1 et F2 à l'heure
  const sans = jugerChronique({ ...t, lieuGagne: null });
  assert.equal(sans.victoire, false); assert.equal(sans.passe, false); assert.equal(sans.ecarts.lieuGagne, null);
  // une victoire après la fin de l'acte I (tic 2 400) n'en est pas une
  assert.equal(victoireChronique({ lieuGagne: 2400 }), false); assert.equal(victoireChronique({ lieuGagne: 2399 }), true);
  assert.equal(jugerChronique({ ...t, lieuGagne: 2410 }).passe, false);
  // hors tolérance (F1 à 391 = +30,3 %) ou hors d'ordre : pas de passe, victoire comprise
  assert.equal(jugerChronique({ ...t, intentionF1: 391 }).passe, false);
  assert.equal(jugerChronique({ ...t, intentionF1: 390 }).passe, true);
  assert.equal(jugerChronique({ ...t, revelationF2: 260 }).passe, false);
});

test('arène : --critere 1 sur une tranche courte écrit une ligne JSON par partie et un résumé ; --agreger réunit des tranches', () => {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'arene-'));
  try {
    const fichiers = [];
    for (const g of ['1-1', '2-2']) {
      const f = path.join(dossier, `t${g}.jsonl`);
      const r = spawnSync(process.execPath, [ARENE, '--critere', '1', '--graines', g, '--duree', '200', '--sortie', f], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      const lignes = readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
      assert.equal(lignes.length, 1);
      const L = lignes[0];
      assert.equal(L.critere, 1); assert.equal(L.graine, Number(g[0])); assert.equal(L.duree, 200);
      assert.equal(L.lieu, 'eveil'); assert.equal(L.automate, 'eveil');
      assert.equal(L.ticGagne, null); assert.equal(L.passe, false);
      assert.ok(Number.isInteger(L.empreinte) && L.temps > 0);
      assert.match(r.stdout, /"resume"/);
      fichiers.push(f);
    }
    const a = agreger(fichiers);
    assert.equal(a.length, 1);
    assert.equal(a[0].critere, 1); assert.equal(a[0].parties, 2); assert.equal(a[0].passe, false);
    assert.deepEqual(a[0].graines, [1, 2]);
    const r = spawnSync(process.execPath, [ARENE, '--agreger', ...fichiers], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /"critere":1/);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('arène : le journal enregistré de la graine 1 de J1-01 se rejoue à l\'identique (empreintes de chaque minute, issue)', () => {
  const d = JSON.parse(readFileSync(new URL('./donnees/j1-01-g1.json', import.meta.url), 'utf8'));
  assert.equal(d.critere, 1); assert.equal(d.graine, 1); assert.equal(d.lieu, 'eveil'); assert.equal(d.automate, 'eveil');
  assert.ok(d.journal.length > 0 && d.journal.every(e => Number.isInteger(e.tic) && e.commande && typeof e.commande.type === 'string'));
  // (S1 § 0.4 : le journal a été enregistré avant les données S1 du lieu ; ancienne forme : creerPartie(eveil(), …))
  const P = creerPartie(sansS1(eveil()), { graine: 1, journal: d.journal });
  for (let t = 0; t < d.duree; t++) {
    avancerPartie(P, 1, { auDela: true });
    if (t % 600 === 599) assert.equal(empreintePartie(P), d.empreintes[(t + 1) / 600 - 1], `minute ${(t + 1) / 600}`);
  }
  assert.equal(etatPartie(P).etat, d.issue.etat);
});
