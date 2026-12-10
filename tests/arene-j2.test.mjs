// PLASMODE v2 — l'arène du jalon 2 (cahier du jalon 2, § 2.1 ; § 7.7, tâche 8 du lot L ; décision 90 g) : tools/arene.mjs
// et tools/fourche.mjs rejouent une tranche de 2 graines de chaque lieu du J2 sans erreur et écrivent leurs relevés au
// format du § 2.1 : une ligne JSON par partie (critère, lieu, automate, variante, graine, issue, tic de victoire, score de
// lieu, empreinte, temps), un résumé, et --agreger qui réunit des tranches et applique la règle D13 (intervalle de
// Wilson à 95 %). Pour tenir dans `npm test`, les tranches jouent ici une durée courte ; les parties entières tournent
// dans les batteries (essais/batteries-j2, GitHub Actions), et la tranche de 2 graines entière est publiée dans
// docs/v2/j2/batteries.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as J2 from '../tools/arene-j2.mjs';
import * as F from '../tools/fourche.mjs';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const FOURCHE = fileURLToPath(new URL('../tools/fourche.mjs', import.meta.url));
const lire = f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

// les champs de toute ligne d'une partie de l'arène du J2 (§ 2.1)
function formeLigne(L, { critere, lieu, graine }) {
  assert.equal(L.critere, critere); assert.equal(L.lieu, lieu); assert.equal(L.graine, graine);
  assert.equal(typeof L.automate, 'string'); assert.equal(typeof L.variante, 'string');
  assert.ok(['gagne', 'perdu', 'enCours'].includes(L.issue.etat), JSON.stringify(L.issue));
  assert.equal(typeof L.gagne, 'boolean');
  assert.ok(L.ticGagne === null || Number.isInteger(L.ticGagne));
  assert.ok(L.score >= 0 && L.score < 2, `score ${L.score}`);
  if (!L.gagne) assert.ok(L.score <= 0.999, 'un lieu non gagné vaut au plus 0,999 (décision 77 c)');
  assert.ok(Number.isInteger(L.empreinte), 'empreinte finale');
  assert.ok(L.temps > 0, 'temps de calcul en secondes');
}

test('arène J2 : les critères de la première nuit, leurs lieux et leurs variantes (§ 2.1, § 7.7 tâche 9)', () => {
  for (const c of ['J2-32', 'J2-33', 'J2-36', 'J2-38', 'J2-39', 'J2-40', 'J2-41']) assert.ok(J2.CRITERES_J2[c], c);
  assert.deepEqual(J2.CRITERES_J2['J2-39'].lieux, ['detour', 'contact', 'lampe']);
  assert.deepEqual(J2.CRITERES_J2['J2-38'].lieux, ['detour', 'contact', 'lampe']);
  assert.deepEqual(J2.CRITERES_J2['J2-32'].lieux, ['eveil', 'detour', 'contact', 'lampe']);
  assert.deepEqual(J2.CRITERES_J2['J2-36'].lieux, ['eveil', 'detour', 'contact', 'lampe']);
  // les 7 ablations de J2-33 : Appel à Éveil ; cran et Poussée au Détour ; Trancher, Morsure, Traiter à Premier contact ;
  // Curiosité à La lampe
  const ab = J2.ABLATIONS;
  assert.deepEqual(Object.keys(ab), ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite']);
  assert.deepEqual(Object.values(ab).map(a => a.lieu), ['eveil', 'detour', 'detour', 'contact', 'contact', 'contact', 'lampe']);
  assert.deepEqual(ab.cran.reglagesForces, { cran: 1 });
  assert.deepEqual(ab.curiosite.reglagesForces, { curiosite: 0 });
  assert.deepEqual(ab.poussee.fermees, ['poussee']);
  // le score de lieu (§ 2.1) : 1 + (fin − t_v)/fin pour une victoire, l'avancement borné à 0,999 sinon
  assert.equal(J2.scoreLieu({ gagne: true, ticGagne: 3150, fin: 6300, avancement: 1 }), 1.5);
  assert.equal(J2.scoreLieu({ gagne: false, ticGagne: null, fin: 6300, avancement: 1 }), 0.999);
  assert.equal(J2.scoreLieu({ gagne: false, ticGagne: null, fin: 6300, avancement: 0.25 }), 0.25);
});

test('arène J2 : la règle D13 sur une bande (J2-32) et sur une part au plus (privé, perd au moins 80 %)', () => {
  assert.equal(J2.regleBande(65, 100, 0.5, 0.8).decision, 'passe');
  assert.equal(J2.regleBande(95, 100, 0.5, 0.8).decision, 'echoue');
  assert.equal(J2.regleBande(30, 100, 0.5, 0.8).decision, 'echoue');
  assert.equal(J2.regleBande(55, 100, 0.5, 0.8).decision, 'porter a 240');
  assert.equal(J2.regleBande(132, 240, 0.5, 0.8).decision, 'passe');   // à 240, sur l'estimation
});

test('arène J2 : une tranche de 2 graines de chaque lieu, pour chaque critère et chaque variante, écrit une ligne par partie au format du § 2.1 ; --agreger rend le verdict D13', () => {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'arene-j2-'));
  try {
    const fichiers = [];
    for (const [critere, C] of Object.entries(J2.CRITERES_J2)) {
      if (C.joueAvec) continue;   // J2-40 se lit sur les parties de J2-38
      for (const lieu of C.lieux) for (const variante of C.variantes(lieu)) {
        const f = path.join(dossier, `${critere}-${lieu}-${variante}.jsonl`);
        const r = spawnSync(process.execPath, [ARENE, '--critere', critere, '--lieu', lieu, '--variante', variante, '--graines', '1-2', '--duree', '120', '--sortie', f], { encoding: 'utf8' });
        assert.equal(r.status, 0, `${critere} ${lieu} ${variante} : ${r.stderr}`);
        const lignes = lire(f);
        assert.equal(lignes.length, 2, `${critere} ${lieu} ${variante}`);
        lignes.forEach((L, a) => { formeLigne(L, { critere, lieu, graine: a + 1 }); assert.equal(L.variante, variante); assert.equal(L.duree, 120); });
        assert.match(r.stdout, /"resume"/);
        fichiers.push(f);
      }
    }
    const a = J2.agregerJ2(fichiers.flatMap(lire));
    for (const c of ['J2-32', 'J2-33', 'J2-36', 'J2-38', 'J2-39', 'J2-40', 'J2-41']) assert.ok(a[c], `verdict de ${c}`);
    assert.ok(a['J2-32'].lieux.contact.novice.d13.intervalle.length === 2);
    const r = spawnSync(process.execPath, [ARENE, '--agreger', ...fichiers], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /"J2-38"/);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('fourche (J2-35) : une tranche de 2 graines de chaque lieu écrit ses décisions ouvertes et leurs branches ; --agreger rend la densité et les fenêtres', () => {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'fourche-'));
  try {
    const fichiers = [];
    for (const lieu of F.LIEUX_FOURCHE) {
      const f = path.join(dossier, `${lieu}.jsonl`);
      const r = spawnSync(process.execPath, [FOURCHE, '--lieu', lieu, '--graines', '1-2', '--duree', '900', '--branche', '120', '--sortie', f], { encoding: 'utf8' });
      assert.equal(r.status, 0, `${lieu} : ${r.stderr}`);
      const lignes = lire(f);
      const bases = lignes.filter(l => l.type === 'base');
      assert.deepEqual(bases.map(l => l.graine), [1, 2]);
      for (const b of bases) {
        assert.equal(b.critere, 'J2-35'); assert.equal(b.lieu, lieu);
        assert.ok(Array.isArray(b.ouvertes) && b.ouvertes.every(Number.isInteger));
        assert.ok(Number.isInteger(b.plusLongTrou) && b.temps > 0);
      }
      for (const d of lignes.filter(l => l.type === 'decision')) {
        assert.ok(d.decision === 1 || d.decision === 2);
        assert.deepEqual(d.options.map(o => o.rang), [1, 2, 0]);
        for (const o of d.options) assert.ok(o.score >= 0 && o.score < 2 && Number.isFinite(o.biomasse));
      }
      fichiers.push(f);
    }
    const a = F.agregerFourche(fichiers.flatMap(lire));
    for (const lieu of F.LIEUX_FOURCHE) assert.ok(a[lieu] && typeof a[lieu].passe === 'boolean', lieu);
    const r = spawnSync(process.execPath, [FOURCHE, '--agreger', ...fichiers], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('agregerJ2 : les heures-cœur d’un critère somment le temps de toutes ses lignes, tous lieux et variantes', () => {
  // coût relevé par les batteries (décision 90 g, projection contre plafond) : 1 800 s sur 4 lignes de 2 lieux = 0,5 h
  const ligne = (critere, lieu, variante, graine, temps, gagne) => ({ critere, lieu, automate: variante, variante, graine, duree: null,
    issue: { etat: gagne ? 'gagne' : 'perdu', cause: gagne ? 'objectif' : 'finDatee', tic: 6000 }, gagne, ticGagne: gagne ? 3000 : null,
    avancement: gagne ? 1 : 0.5, score: gagne ? 1.5 : 0.5, cellules: 100, empreinte: 1, temps });
  const L = [ligne('J2-32', 'eveil', 'novice', 1, 300, true), ligne('J2-32', 'eveil', 'expert', 1, 600, true),
    ligne('J2-32', 'detour', 'novice', 1, 400, false), ligne('J2-32', 'detour', 'expert', 1, 500, true),
    ligne('J2-36', 'eveil', 'paysage', 1, 360, true), ligne('J2-36', 'lampe', 'paysage', 1, 360, false)];
  const a = J2.agregerJ2(L);
  assert.ok(Math.abs(a['J2-32'].heures - 0.5) < 1e-9, `J2-32 : ${a['J2-32'].heures} h au lieu de 0,5`);
  assert.ok(Math.abs(a['J2-36'].heures - 0.2) < 1e-9, `J2-36 : ${a['J2-36'].heures} h au lieu de 0,2`);
});
