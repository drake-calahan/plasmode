// PLASMODE v2 — l'arène du jalon 2 (cahier du jalon 2, § 2.1 ; § 7.7, tâche 8 du lot L ; décision 90 g) : tools/arene.mjs
// et tools/fourche.mjs rejouent une tranche de 2 graines de chaque lieu du J2 sans erreur et écrivent leurs relevés au
// format du § 2.1 : une ligne JSON par partie (critère, lieu, automate, variante, graine, issue, tic de victoire, score de
// lieu, empreinte, temps), un résumé, et --agreger qui réunit des tranches et applique la règle D13 (intervalle de
// Wilson à 95 %). Pour tenir dans `npm test`, les tranches jouent ici une durée courte ; les parties entières tournent
// dans les batteries (essais/batteries-j2, GitHub Actions), et la tranche de 2 graines entière est publiée dans
// docs/v2/j2/batteries.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as J2 from '../tools/arene-j2.mjs';
import * as F from '../tools/fourche.mjs';
import { etatPartie } from '../src/jeu/partie.js';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const FOURCHE = fileURLToPath(new URL('../tools/fourche.mjs', import.meta.url));
const lire = f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
// les empreintes refigées par la décision 58 du J3 des lignes de la nuit 1 que ce fichier rejoue
const EMPREINTES_D58 = JSON.parse(readFileSync(new URL('./donnees/empreintes-d58.json', import.meta.url), 'utf8'));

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

// ------------------------------------------------------------------------------------------------ valeurs des verdicts
// Corrections après la contre-épreuve (docs/v2/j2/contre-batteries.md, défaut 1) : les essais ci-dessus ne jouent aucune
// partie gagnée et ne vérifient que la présence des verdicts. Ceux qui suivent donnent à agregerJ2 des lignes fixées et
// les relevés de la nuit 1, lisent la chronique sur des événements fixés, et jouent des parties gagnées entières.

// une ligne d'arène fixée (§ 2.1) ; `ticGagne` null pour une défaite
const fixee = (critere, lieu, variante, graine, ticGagne, plus = {}) => ({
  critere, lieu, automate: variante, variante, graine, duree: null,
  issue: { etat: ticGagne === null ? 'perdu' : 'gagne', cause: ticGagne === null ? (plus.cause ?? 'finDatee') : 'objectif', tic: ticGagne ?? 6000 },
  gagne: ticGagne !== null, ticGagne, avancement: ticGagne === null ? 0.5 : 1, score: ticGagne === null ? 0.5 : 1.2, cellules: 100, empreinte: 1, temps: 1, ...plus,
});
const graines = (a, b) => Array.from({ length: b - a + 1 }, (_, q) => a + q);

test('agregerJ2 sur des lignes fixées : J2-38 (Premier contact gagné après 6 000, Le détour au tic 6 290), J2-40 (30 % de la chronique), J2-33 (part privée), J2-36 (garde-fou)', () => {
  const L = [];
  // J2-38 : Le détour gagne au tic 6 290 sur les 10 graines ; Premier contact gagne partout, la graine 5 à 6 330 (hors du
  // seuil « avant 6 000 »), la graine 7 à 5 999 ; La lampe perd la graine 2
  for (const g of graines(1, 10)) L.push(fixee('J2-38', 'detour', 'scripte', g, 6290));
  for (const g of graines(1, 10)) L.push(fixee('J2-38', 'contact', 'scripte', g, g === 5 ? 6330 : g === 7 ? 5999 : 3000 + g));
  for (const g of graines(1, 10)) L.push(fixee('J2-38', 'lampe', 'scripte', g, g === 2 ? null : 4600, g === 2 ? { cause: 'plusDeCoeur' } : {}));
  // J2-40, Le détour : coeurAffame (chronique 2 100, 30 % = 630) à 2 730 et 1 470 (bornes, tenues), 2 100, 2 731 (hors),
  // absent ; premierTronc (660) à 660 sur les 5 graines
  const affame = [2730, 1470, 2100, 2731, null];
  for (const l of L) if (l.lieu === 'detour' && l.graine <= 5) l.chronique = { coeurAffame: affame[l.graine - 1], premierTronc: 660 };
  // J2-33 : l'Appel privé perd 95 parties sur 100, Trancher privé 50 ; avec la notion (novice de J2-32), Éveil 70 sur 100
  for (const g of graines(1, 100)) L.push(fixee('J2-33', 'eveil', 'appel', g, g <= 95 ? null : 2000));
  for (const g of graines(1, 100)) L.push(fixee('J2-33', 'contact', 'coupe', g, g <= 50 ? null : 3000));
  for (const g of graines(1, 100)) L.push(fixee('J2-32', 'eveil', 'novice', g, g <= 70 ? 2000 : null));
  // J2-36 : Éveil gagne 97 sur 100 mais perd les graines 3, 4 et 5 (7 sur 10) ; Le détour perd la graine 2 et les graines
  // 50 à 59 (9 sur 10) ; Premier contact et La lampe gagnent tout
  for (const g of graines(1, 100)) {
    L.push(fixee('J2-36', 'eveil', 'paysage', g, [3, 4, 5].includes(g) ? null : 1500));
    L.push(fixee('J2-36', 'detour', 'paysage', g, g === 2 || (g >= 50 && g <= 59) ? null : 6290));
    L.push(fixee('J2-36', 'contact', 'paysage', g, 3000));
    L.push(fixee('J2-36', 'lampe', 'paysage', g, 4600));
  }
  const a = J2.agregerJ2(L);
  const j38 = a['J2-38'].lieux;
  assert.deepEqual(j38.detour.dix, { parties: 10, tenues: 10, manquees: [] });
  assert.deepEqual(j38.contact.dix, { parties: 10, tenues: 9, manquees: [[5, 6330]] }, 'gagnée à 6 330 : hors du seuil ; à 5 999 : dans le seuil');
  assert.equal(j38.contact.victoires, 10); assert.equal(j38.contact.dansLeSeuil, 9);
  assert.deepEqual(j38.lampe.dix, { parties: 10, tenues: 9, manquees: [[2, 'plusDeCoeur']] });
  assert.equal(a['J2-38'].passe, false);
  const af = a['J2-40'].lieux.detour.evenements.coeurAffame;
  assert.deepEqual(af.horsSeuil30, [[4, 2731], [5, null]], 'à 30 % près, bornes comprises ; absent = hors du seuil');
  assert.equal(af.tenu, false); assert.equal(af.presents, 4); assert.equal(af.mediane, 2415);
  assert.equal(a['J2-40'].lieux.detour.evenements.premierTronc.tenu, true);
  const ab = a['J2-33'].notions;
  assert.deepEqual([ab.appel.prive.parties, ab.appel.prive.defaites, ab.appel.prive.d13.decision], [100, 95, 'passe'], 'la part privée compte les défaites');
  assert.deepEqual([ab.coupe.prive.defaites, ab.coupe.prive.d13.decision], [50, 'echoue']);
  assert.deepEqual([ab.appel.avec.victoires, ab.appel.avec.parties, ab.appel.avec.d13.decision], [70, 100, 'passe']);
  assert.equal(a['J2-33'].passe, false);
  const j36 = a['J2-36'].lieux;
  assert.deepEqual([j36.eveil.victoires, j36.eveil.d13.decision, j36.eveil.gardeFou], [97, 'passe', { parties: 10, victoires: 7 }]);
  assert.deepEqual(j36.eveil.perdues, [[3, 'finDatee'], [4, 'finDatee'], [5, 'finDatee']]);
  assert.deepEqual([j36.detour.victoires, j36.detour.gardeFou], [89, { parties: 10, victoires: 9 }]);
  assert.equal(a['J2-36'].passe, false, 'garde-fou : 7 sur 10 à Éveil (au moins 8, décision 90 d)');
  // 8 sur 10 suffit
  const b = J2.agregerJ2(L.map(l => (l.critere === 'J2-36' && l.lieu === 'eveil' && l.graine === 3 ? fixee('J2-36', 'eveil', 'paysage', 3, 1500) : l)));
  assert.deepEqual(b['J2-36'].lieux.eveil.gardeFou, { parties: 10, victoires: 8 });
  assert.equal(b['J2-36'].passe, true);
});

test('suiviChronique (J2-40) : chaque événement est lu à sa première occurrence, et au rang écrit pour les répétés', () => {
  const s = J2.suiviChronique('detour');
  s.suivre([{ type: 'coeurAffame', org: 2, tic: 100 }]);   // l'autre organisme : ne compte pas
  s.suivre([{ type: 'coeurAffame', org: 1, tic: 539 }, { type: 'annonce', genre: 1, tic: 539 }]);
  s.suivre([{ type: 'coeurRepu', org: 1, tic: 2341 }, { type: 'annonce', genre: 1, tic: 3599 }]);
  s.suivre([{ type: 'coeurAffame', org: 1, tic: 4139 }, { type: 'coeurRepu', org: 1, tic: 4415 }, { type: 'annonce', genre: 1, tic: 5399 }]);
  assert.equal(s.tics.coeurAffame, 539, 'première occurrence, pas la dernière');
  assert.equal(s.tics.coeurRepu, 2341);
  assert.equal(s.tics['annonce prelevement'], 539);
  assert.equal(s.tics['annonce prelevement 2'], 3599, 'la 2e annonce, pas la 3e');
  assert.equal(s.tics.lieuGagne, null);
  assert.deepEqual(Object.keys(s.tics), J2.CHRONIQUES.detour.map(c => c.nom));
});

test('agregerJ2 sur les relevés de la nuit 1 (docs/v2/j2/batteries/n1-*) : les verdicts publiés dans batteries.md', () => {
  const dossier = fileURLToPath(new URL('../docs/v2/j2/batteries/', import.meta.url));
  const fichiers = readdirSync(dossier).filter(f => /^n1-J2-(3[2-9]|4[01])-run\d+\.jsonl$/.test(f));
  assert.equal(fichiers.length, 12);
  const a = J2.agregerJ2(fichiers.flatMap(f => lire(path.join(dossier, f))));
  assert.deepEqual(['J2-39', 'J2-38', 'J2-40', 'J2-41', 'J2-32', 'J2-33', 'J2-36'].map(c => a[c].passe), [true, false, false, false, false, false, true]);
  assert.deepEqual(Object.values(a['J2-39'].lieux).map(x => [x.parties, x.gagnees.length]), [[10, 0], [10, 0], [10, 0]]);
  const j38 = a['J2-38'].lieux;
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => [j38[l].dix.tenues, j38[l].victoires, j38[l].dansLeSeuil, j38[l].ticGagne.mediane]),
    [[10, 98, 98, 6290], [9, 82, 72, 3180], [10, 93, 91, 4660]]);
  assert.deepEqual(j38.contact.dix.manquees, [[5, 6330]]);
  const ev = a['J2-40'].lieux;
  assert.deepEqual([ev.detour.evenements.coeurAffame.mediane, ev.detour.evenements.coeurAffame.tenu], [539, false]);
  assert.deepEqual(Object.entries(ev.detour.evenements).filter(([, e]) => e.tenu).map(([n]) => n), ['gisementEpuise F0', 'coeurRepu', 'lieuGagne']);
  assert.deepEqual(Object.entries(ev.contact.evenements).filter(([, e]) => e.tenu).map(([n]) => n), ['contactNoue']);
  assert.deepEqual(Object.entries(ev.lampe.evenements).filter(([, e]) => e.tenu).map(([n]) => n), ['annonce lampe', 'intervention lampe', 'lieuGagne', 'piocheOuverte']);
  const j41 = Object.values(a['J2-41'].lignes);
  // 12 lignes jugées (7 passent, 5 échouent) et 3 lectures publiées sans seuil (la table de batteries.md, ligne par ligne)
  assert.deepEqual([j41.filter(x => x.passe === true).length, j41.filter(x => x.passe === false).length, j41.filter(x => x.passe === undefined).length], [7, 5, 3]);
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(l => { const x = a['J2-32'].lieux[l]; return [x.novice.victoires, x.novice.parties, x.novice.d13.decision, x.expert.victoires, x.expert.parties, x.expert.d13.decision]; }),
    [[138, 240, 'passe', 72, 100, 'echoue'], [117, 240, 'echoue', 42, 100, 'echoue'], [203, 240, 'echoue', 218, 240, 'passe'], [200, 240, 'echoue', 74, 100, 'echoue']]);
  assert.deepEqual(Object.fromEntries(Object.entries(a['J2-33'].notions).map(([n, x]) => [n, [x.prive.defaites, x.prive.parties, x.prive.d13.decision === 'passe' && x.avec.d13.decision === 'passe']])),
    { appel: [100, 100, false], cran: [52, 100, false], poussee: [44, 100, false], coupe: [46, 100, false], morsure: [13, 100, false], traiter: [91, 100, true], curiosite: [188, 240, false] });
  assert.deepEqual(Object.values(a['J2-36'].lieux).map(x => [x.victoires, x.gardeFou.victoires]), [[100, 10], [86, 9], [82, 9], [80, 9]]);
});

test('arène J2 : des parties gagnées entières (Éveil, Scripté et expert ; Premier contact et La lampe, Scripté) portent un tic de victoire entier et un score au-dessus de 1, comme les relevés des batteries', async () => {
  // Éveil, Scripté, graine 1 : jouerLieu lit la victoire dans les événements du tic où elle tombe
  const e = J2.jouerLieu({ lieu: 'eveil', graine: 1, automate: 'scripte' });
  const fin = J2.lireLieu('eveil').fin;
  assert.equal(etatPartie(e.P).etat, 'gagne');
  assert.ok(Number.isInteger(e.ticGagne) && e.ticGagne === etatPartie(e.P).tic, `ticGagne ${e.ticGagne}`);
  assert.ok(J2.scoreLieu({ gagne: true, ticGagne: e.ticGagne, fin, avancement: 1 }) > 1);
  // les lignes de l'arène, contre celles des batteries de la nuit 1 (mêmes graines, machines de GitHub)
  const dossier = fileURLToPath(new URL('../docs/v2/j2/batteries/', import.meta.url));
  const releve = (motif, critere, lieu, variante, graine) => readdirSync(dossier).filter(f => f.startsWith(motif)).flatMap(f => lire(path.join(dossier, f)))
    .find(l => l.critere === critere && l.lieu === lieu && l.variante === variante && l.graine === graine);
  for (const [critere, lieu, variante, graine] of [['J2-32', 'eveil', 'expert', 4], ['J2-38', 'contact', 'scripte', 3], ['J2-38', 'lampe', 'scripte', 4]]) {
    const [l] = await J2.jouerTranche({ critere, lieu, variante, graines: [graine, graine] }, () => {});
    const quoi = `${critere} ${lieu} graine ${graine}`;
    formeLigne(l, { critere, lieu, graine });
    assert.equal(l.gagne, true, quoi);
    assert.ok(Number.isInteger(l.ticGagne) && l.ticGagne === l.issue.tic, `${quoi} : ticGagne ${l.ticGagne}, issue au tic ${l.issue.tic}`);
    assert.ok(l.score > 1, `${quoi} : score ${l.score}`);
    assert.equal(l.score, +(1 + (J2.lireLieu(lieu).fin - l.ticGagne) / J2.lireLieu(lieu).fin).toFixed(4));
    if (l.chronique) assert.equal(l.chronique.lieuGagne, l.ticGagne, `${quoi} : la chronique date la victoire`);
    const r = releve('n1-' + critere, critere, lieu, variante, graine);
    assert.ok(r, `${quoi} : relevé`);
    // Refondu par la décision 58 du J3 (la clé plafondActeI sort de org.P, que l'empreinte hache). Ancienne forme : la
    // ligne rejouée, hors temps, égale à la ligne des batteries de la nuit 1 du J2, empreinte comprise. Les relevés de la
    // nuit 1 restent tels que la CI les a écrits (docs/v2/j2/batteries/, J2 fermé) ; l'empreinte refigée de ces trois
    // lignes est dans tests/donnees/empreintes-d58.json, avec l'ancienne, qui doit être celle du relevé, et la nouvelle,
    // que tools/plafond-empreintes.mjs --lignes prouve égale à l'ancienne empreinte sans la clé. Tout le reste de la ligne
    // est comparé comme avant.
    const refigee = EMPREINTES_D58.lignes.find(x => x.critere === critere && x.lieu === lieu && x.variante === variante && x.graine === graine);
    assert.ok(refigee, `${quoi} : empreinte refigée (décision 58)`);
    assert.equal(r.empreinte, refigee.ancienne, `${quoi} : l'ancienne empreinte est celle du relevé`);
    const { temps: _t1, ...sans } = l, { temps: _t2, ...attendu } = r;
    assert.deepEqual(sans, { ...attendu, empreinte: refigee.nouvelle }, `${quoi} : la ligne des batteries`);
  }
});
