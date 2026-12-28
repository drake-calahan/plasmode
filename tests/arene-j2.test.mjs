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
import { etatPartie, journal } from '../src/jeu/partie.js';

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
  // les 4 ablations de J2-33 : Appel à Éveil ; Trancher, Traiter à Premier contact ; Curiosité à La lampe. Refondu par la
  // décision 64 (f) du J3 : la Morsure sort des ablations de l'acte I (96 parties sur 100 identiques sans elle,
  // conception-acte1-criteres.md § 2.10 ; elle se mesure avec Carmin à L3). Forme d'avant 64 (f) : « les 7 ablations »,
  // clés ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite'], lieux ['eveil', 'detour', 'detour',
  // 'contact', 'contact', 'contact', 'lampe'].
  // Refondu par la décision 66 du J3 : la Poussée et le cran sortent des ablations de l'acte I, comme la Morsure (Le détour
  // garde ses données ; privés, 9 à 13 défaites sur 20 ; le novice privé de cran joue la même partie que le novice,
  // conception-detour.md § 2.3 et 2.6) ; l'ablation du cran au Détour est retirée sans remplaçant. La Poussée est
  // nécessaire à Carmin (L3) et le cran à Trois cœurs (L6), sous J3-71. Forme d'avant 66 : « les 6 ablations », clés
  // ['appel', 'cran', 'poussee', 'coupe', 'traiter', 'curiosite'], lieux ['eveil', 'detour', 'detour', 'contact', 'contact',
  // 'lampe'], avec « ab.cran.reglagesForces = { cran: 1 } » et « ab.poussee.fermees = ['poussee'] ».
  const ab = J2.ABLATIONS;
  assert.deepEqual(Object.keys(ab), ['appel', 'coupe', 'traiter', 'curiosite']);
  assert.deepEqual(Object.values(ab).map(a => a.lieu), ['eveil', 'contact', 'contact', 'lampe']);
  assert.ok(!Object.values(ab).some(a => a.lieu === 'detour'), 'aucune ablation au Détour (décision 66)');
  // (la table des notions suit : la Morsure n'est plus mesurée par J2-33 ; ancienne forme : criteres.morsure ['J2-33', 'J2-41'])
  const T = JSON.parse(readFileSync(new URL('../src/logique/lieux/notions.json', import.meta.url), 'utf8'));
  const contact = T.lieux.find(l => l.nom === 'contact');
  assert.ok(!contact.criteres.morsure.includes('J2-33'), JSON.stringify(contact.criteres.morsure));
  // (décision 66 : la table de nécessité retire les lignes « Poussée » et « Cran du pouls » du Détour ; ancienne forme :
  // criteres.cran ['J2-33', 'J2-41'], criteres.poussee ['J2-33', 'J2-41'], et leurs deux phrases de nécessité)
  const detour = T.lieux.find(l => l.nom === 'detour');
  for (const n of ['cran', 'poussee']) {
    assert.ok(!(detour.criteres?.[n] ?? []).some(c => c === 'J2-33' || c === 'J2-41'), `${n} : ${JSON.stringify(detour.criteres?.[n])}`);
    assert.equal(detour.necessite?.[n], undefined, `${n} : phrase de nécessité retirée`);
  }
  assert.deepEqual(ab.curiosite.reglagesForces, { curiosite: 0 });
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

test('agregerJ2 sur des lignes fixées : J2-38 (Premier contact gagné après 6 000, Le détour du tic 5 600 au tic 6 290), J2-40 (30 % de la chronique), J2-33 (part privée), J2-36 (garde-fou)', () => {
  const L = [];
  // J2-38 : Le détour gagne sur les 10 graines, aux deux bouts de ce que la règle permet, 5 600 et 6 290 (refondu, décision 226 a : 6 290 seul avant) ; Premier contact gagne partout, la graine 5 à 6 330 (hors du
  // seuil « avant 6 000 »), la graine 7 à 5 999 ; La lampe perd la graine 2
  for (const g of graines(1, 10)) L.push(fixee('J2-38', 'detour', 'scripte', g, g % 2 === 0 ? 5600 : 6290));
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
  // Refondu par la décision 64 (d) du J3 (J2-40 sur la méthode de J3-80). Ancienne forme : « coeurAffame : horsSeuil30
  // [[4, 2731], [5, null]], tenu false, presents 4, mediane 2415 ; premierTronc tenu true » (à 30 % de la chronique sur
  // les graines 1 à 5). Ces lignes ne portent la chronique que sur les graines 1 à 5 : présents dans moins de 8 des
  // graines 1 à 10, les deux événements passent hors mesure (la méthode neuve est éprouvée par l'essai qui suit).
  const af = a['J2-40'].lieux.detour.evenements.coeurAffame;
  assert.deepEqual([af.horsMesure, af.presents10, af.tenu, af.presents, af.mediane], [true, 4, undefined, 4, 2415]);
  const pt = a['J2-40'].lieux.detour.evenements.premierTronc;
  assert.deepEqual([pt.horsMesure, pt.presents10, pt.tenu], [true, 5, undefined]);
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

// Décision 64 (d) du J3 : J2-40 refondé sur la méthode de J3-80 — l'instant de chaque événement mesuré est recalé sur la
// médiane du Scripté aux graines 1 à 10 et jugé à 30 % près sur chaque graine de 11 à 15 ; un événement présent dans
// moins de 8 des graines 1 à 10 passe hors mesure. Ancienne forme : « à 30 % près de l'instant de la chronique, sur chaque
// graine de 1 à 5 ». Mesuré sur la nuit 3 (conception-acte1-criteres.md § 2.3) : Détour 5/9, Premier contact 1/8, La
// lampe 5/5. Mutations qui doivent faire échouer cet essai : juger contre l'instant écrit ; juger les graines 1 à 10 ;
// compter un absent des graines 11 à 15 dans le seuil ; seuil de présence à 7.
test('J2-40 refondé (décision 64 d) : recalage sur la médiane des graines 1 à 10, jugé à 30 % sur les graines 11 à 15 ; présent dans moins de 8 des graines 1 à 10 : hors mesure', () => {
  const L = [];
  // Le détour, graines 1 à 15 : coeurAffame vaut 500 + 10·g sur 1 à 10 (médiane 555 ; la chronique écrit 2 100), puis
  // 722 (≤ 555·1,3 = 721,5 ? non : hors), 389 (≥ 388,5 : tenu), 555, 600, absent ; premierTronc 660 partout ;
  // F1 épuisé présent dans 7 des graines 1 à 10 seulement (hors mesure, même jugé partout tenu sur 11 à 15)
  const affame = { 11: 722, 12: 389, 13: 555, 14: 600, 15: null };
  for (const g of graines(1, 15)) {
    const l = fixee('J2-38', 'detour', 'scripte', g, 6290);
    l.chronique = { coeurAffame: g <= 10 ? 500 + 10 * g : affame[g], premierTronc: 660, 'gisementEpuise F1': g <= 7 || g > 10 ? 4800 : null };
    L.push(l);
  }
  const ev = J2.agregerJ2(L)['J2-40'].lieux.detour.evenements;
  const af = ev.coeurAffame;
  assert.deepEqual([af.chronique, af.recale, af.presents10, af.horsMesure], [2100, 555, 10, false]);
  assert.deepEqual(af.horsSeuil30, [[11, 722], [15, null]], 'à 30 % de la médiane des graines 1 à 10, bornes comprises ; absent : hors du seuil');
  assert.equal(af.tenu, false);
  assert.deepEqual([ev.premierTronc.recale, ev.premierTronc.tenu], [660, true]);
  const f1 = ev['gisementEpuise F1'];
  assert.deepEqual([f1.presents10, f1.horsMesure, f1.tenu], [7, true, undefined]);
  // les graines 11 à 15 toutes dans le seuil : tenu ; une graine 11 à 15 manquante : non tenu (5 graines fixes)
  const ok = J2.agregerJ2(L.map(l => (l.graine === 11 ? { ...l, chronique: { ...l.chronique, coeurAffame: 721 } } : l.graine === 15 ? { ...l, chronique: { ...l.chronique, coeurAffame: 556 } } : l)));
  assert.equal(ok['J2-40'].lieux.detour.evenements.coeurAffame.tenu, true);
  const manque = J2.agregerJ2(L.filter(l => l.graine !== 13));
  assert.equal(manque['J2-40'].lieux.detour.evenements.premierTronc.tenu, false, 'il faut les 5 graines de 11 à 15');
});

// Décision 64 (e) du J3 : la ligne Curiosité 0 de J2-41 devient « F6 jamais révélé dans au moins 18 graines sur 20 »
// (ancienne forme : « forcée à 0, lampe annoncée à la fin de la ronde 1, au plus 2/20 » : la lampe est annoncée à date
// fixe, la ligne ne pouvait pas manquer pour une raison de jeu, conception-acte1-criteres.md § 2.4) ; la ligne du pont de
// la brèche est retirée (ancienne forme : « contact Trancher : pont d'Azur dans la brèche, D ≥ 0,5·Dmax à 4:00, 16/20 » ;
// les données d'Azur n'ont pas de Pont, mesuré 0/20, médiane 0,083 Dmax ; la coupe de la brèche est mesurée par J2-38 et
// d21). Mutations : compter les parties où F6 est révélé ; seuil à 17 ; garder la ligne du pont.
test('J2-41 refondé (décision 64 e) : Curiosité 0, F6 jamais révélé dans au moins 18 graines sur 20 ; plus de ligne du pont de la brèche', () => {
  const L = [];
  for (const g of graines(1, 20)) {
    L.push({ ...fixee('J2-41', 'lampe', 'curiosite0', g, null), revelationF6: g <= 2 ? 3000 + g : null, annonces: [1799] });
    L.push({ ...fixee('J2-38', 'contact', 'scripte', g, 3000), pontBreche2400: 0.08 });
  }
  const j41 = J2.agregerJ2(L)['J2-41'].lignes;
  const c0 = j41['lampe Curiosite : forcee a 0, F6 jamais revele (18/20)'];
  assert.deepEqual([c0.n, c0.k, c0.passe], [20, 18, true]);
  assert.ok(!Object.keys(j41).some(n => /pont/.test(n)), 'la ligne du pont est retirée');
  assert.ok(!Object.keys(j41).some(n => /forcee a 0, lampe annoncee/.test(n)), 'l\'ancienne ligne Curiosité 0 est remplacée');
  const trois = J2.agregerJ2(L.map(l => (l.variante === 'curiosite0' && l.graine === 3 ? { ...l, revelationF6: 4000 } : l)))['J2-41'].lignes['lampe Curiosite : forcee a 0, F6 jamais revele (18/20)'];
  assert.deepEqual([trois.k, trois.passe], [17, false]);
  // une ligne sans la mesure (relevé d'avant la décision : pas de champ revelationF6) n'est pas comptée
  const sans = J2.agregerJ2(L.map(l => { const { revelationF6, ...r } = l; return r; }))['J2-41'].lignes['lampe Curiosite : forcee a 0, F6 jamais revele (18/20)'];
  assert.deepEqual([sans.n, sans.passe], [0, false]);
});

// Décision 66 du J3 : la Poussée et le cran sortent des lignes de nécessité du Détour (J2-41), comme la Morsure (64 f).
// Formes retirées, citées : « detour Poussee : sans Poussee, F3 non tenu a 3 600 (18/20) » et « complet, F3 tenu a chaque
// evaluation de [3 600, 3 719] (18/20) » (J2-41, Poussée ; lue sous la décision 87 b comme « jamais tenu dans [3 600,
// 4 499] » : 2 sur 100, conception-detour.md § 2.6), avec leurs deux lectures publiées ; « detour cran : Calme, F3 non tenu
// dans [5 400, 5 519] (18/20) » et « Calme, perd (publie) » (J2-41, cran ; 2 sur 100). Restent « premier coeurRepu du
// Scripté à 30 % de 4:40 » et « complet, victoire du tic 5 600 au tic 6 290 (18/20) »
// (décision 226 a ; forme d'avant : « au tic 6 290 »). Les variantes sansPoussee et cranCalme ne sont
// plus jouées par l'arène. Mutations : garder une des lignes retirées ; retirer une ligne qui reste ; garder une variante.
test('J2-41 refondé (décision 66) : plus de ligne de nécessité de la Poussée ni du cran au Détour ; le premier coeurRepu et la victoire du complet restent ; plus de variante sansPoussee ni cranCalme', () => {
  assert.deepEqual(Object.keys(J2.VARIANTES_41.detour ?? {}), [], 'aucune variante de J2-41 au Détour');
  assert.deepEqual(J2.CRITERES_J2['J2-41'].variantes('detour'), []);
  const L = [];
  for (const g of graines(1, 20)) {
    L.push({ ...fixee('J2-38', 'detour', 'scripte', g, 6290), premierRepu: 2800, f3: { t3600: true, tous3600_3719: true, un3600_4499: true, tous5400_5519: true, un5400_6299: true } });
    // des lignes d'un relevé d'avant la décision : elles ne font plus naître aucune ligne
    L.push({ ...fixee('J2-41', 'detour', 'sansPoussee', g, 6290), f3: { t3600: false, un3600_4499: false } });
    L.push({ ...fixee('J2-41', 'detour', 'cranCalme', g, null), f3: { tous5400_5519: false } });
  }
  const noms = Object.keys(J2.agregerJ2(L)['J2-41'].lignes).filter(n => n.startsWith('detour'));
  assert.deepEqual(noms, ['detour Poussee : premier coeurRepu du Scripte a 30 % de 4:40 (mediane)', 'detour cran : complet, victoire du tic 5 600 au tic 6 290 (decision 226 a ; 6 290 avant) (18/20)']);
  const a = J2.agregerJ2(L)['J2-41'].lignes;
  assert.equal(a['detour cran : complet, victoire du tic 5 600 au tic 6 290 (decision 226 a ; 6 290 avant) (18/20)'].passe, true);
  assert.equal(a['detour Poussee : premier coeurRepu du Scripte a 30 % de 4:40 (mediane)'].passe, true);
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
  // Refondu par la décision 64 (d) du J3 (méthode de J3-80 : recalage sur la médiane des graines 1 à 10, jugé sur les
  // graines 11 à 15, hors mesure sous 8 présents sur 10). Ancienne forme (instants écrits, graines 1 à 5) : coeurAffame
  // médiane 539, non tenu ; tenus : Détour ['gisementEpuise F0', 'coeurRepu', 'lieuGagne'], Premier contact
  // ['contactNoue'], La lampe ['annonce lampe', 'intervention lampe', 'lieuGagne', 'piocheOuverte']. Nouvelle lecture des
  // mêmes relevés : Détour 5 sur 9, Premier contact 1 sur 8, La lampe 5 sur 5 (comme la nuit 3, § 2.3).
  assert.deepEqual([ev.detour.evenements.coeurAffame.mediane, ev.detour.evenements.coeurAffame.tenu], [539, true]);
  const tenus = l => Object.entries(ev[l].evenements).filter(([, e]) => e.tenu).map(([n]) => n);
  const horsMesure = l => Object.entries(ev[l].evenements).filter(([, e]) => e.horsMesure).map(([n]) => n);
  assert.deepEqual(tenus('detour'), ['premierTronc', 'gisementEpuise F0', 'coeurAffame', 'coeurRepu', 'lieuGagne']);
  assert.deepEqual(horsMesure('detour'), ['structure Delta', 'structure boucle anneau', 'annonce prelevement 2', 'structure Fourche', 'gisementEpuise F1', 'intervention prelevement 2']);
  assert.deepEqual(tenus('contact'), ['contactNoue']);
  assert.deepEqual(horsMesure('contact'), ['telegraphe morsure Azur', 'entaille Azur']);
  assert.deepEqual(tenus('lampe'), ['gisementRevele F1', 'annonce lampe', 'intervention lampe', 'lieuGagne', 'piocheOuverte']);
  assert.deepEqual(horsMesure('lampe'), []);
  const j41 = Object.values(a['J2-41'].lignes);
  // Refondu par la décision 64 (e) du J3 : la ligne du pont de la brèche est retirée (elle échouait) et la ligne
  // Curiosité 0 se lit sur F6, que ces relevés ne portent pas (non comptée : échoue). Ancienne forme : « 12 lignes jugées
  // (7 passent, 5 échouent) et 3 lectures publiées sans seuil », [7, 5, 3].
  // Refondu par la décision 66 du J3 : les lignes de nécessité de la Poussée et du cran au Détour sont retirées (sans
  // Poussée, F3 non tenu à 3 600 ; complet, F3 tenu à chaque évaluation de [3 600, 3 719] ; leurs deux lectures publiées
  // de la décision 87 ; Calme, F3 non tenu dans [5 400, 5 519] ; Calme, perd, publiée), soit 3 lignes qui échouaient et 3
  // publiées sans seuil ; restent le premier coeurRepu et la victoire du complet. Forme d'avant 66 : [7, 4, 3].
  // Refondu au lot S1-1b (décision 151 e) : la ligne neuve du Scripté sans coupe, que ces relevés ne portent pas (non comptée :
  // échoue, 0 partie). Ancienne forme : [7, 1, 0].
  assert.deepEqual([j41.filter(x => x.passe === true).length, j41.filter(x => x.passe === false).length, j41.filter(x => x.passe === undefined).length], [7, 2, 0]);
  assert.equal(a['J2-41'].lignes['contact Trancher : Scripte sans coupe, merci au moins 5 % plus tard que le complet ou defaite (16/20)'].n, 0);
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(l => { const x = a['J2-32'].lieux[l]; return [x.novice.victoires, x.novice.parties, x.novice.d13.decision, x.expert.victoires, x.expert.parties, x.expert.d13.decision]; }),
    [[138, 240, 'passe', 72, 100, 'echoue'], [117, 240, 'echoue', 42, 100, 'echoue'], [203, 240, 'echoue', 218, 240, 'passe'], [200, 240, 'echoue', 74, 100, 'echoue']]);
  assert.deepEqual(Object.fromEntries(Object.entries(a['J2-33'].notions).map(([n, x]) => [n, [x.prive.defaites, x.prive.parties, x.prive.d13.decision === 'passe' && x.avec.d13.decision === 'passe']])),
    // (décision 64 f du J3 : la Morsure sort des ablations ; ancienne forme : « morsure: [13, 100, false] » en plus ;
    // décision 66 du J3 : la Poussée et le cran aussi ; forme d'avant 66 : « cran: [52, 100, false], poussee: [44, 100,
    // false] » en plus)
    { appel: [100, 100, false], coupe: [46, 100, false], traiter: [91, 100, true], curiosite: [188, 240, false] });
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
    // (refondu au lot S1-1a du sprint S1, § 0.4 et S1-12 : les relevés ont été joués avant les données S1 des lieux, la partie
    // comparée se joue donc sans elles, avantS1 ; ancienne forme : le même appel sans avantS1)
    const [l] = await J2.jouerTranche({ critere, lieu, variante, graines: [graine, graine], avantS1: true }, () => {});
    const quoi = `${critere} ${lieu} graine ${graine}`;
    formeLigne(l, { critere, lieu, graine });
    assert.equal(l.gagne, true, quoi);
    assert.ok(Number.isInteger(l.ticGagne) && l.ticGagne === l.issue.tic, `${quoi} : ticGagne ${l.ticGagne}, issue au tic ${l.issue.tic}`);
    assert.ok(l.score > 1, `${quoi} : score ${l.score}`);
    assert.equal(l.score, +(1 + (J2.lireLieu(lieu).fin - l.ticGagne) / J2.lireLieu(lieu).fin).toFixed(4));
    if (l.chronique) assert.equal(l.chronique.lieuGagne, l.ticGagne, `${quoi} : la chronique date la victoire`);
    // Refondu par la décision 63 du J3 (La lampe S8S : F6 en (46, 64), objectif avec toucher, révélation par les
    // exploratrices, garde-manger du Scripté) : la partie de La lampe n'est plus celle de la nuit 1. Elle se compare à la
    // ligne de la course de la tâche T2 (docs/v2/j3/batteries/t2-2026-12-11/, J2-38 La lampe, graines 1 à 10, machines de
    // GitHub), empreinte comprise. Ancienne forme : la ligne de la nuit 1 (n1-J2-38), empreinte refigée par la décision 58.
    if (lieu === 'lampe') {
      const t2 = fileURLToPath(new URL('../docs/v2/j3/batteries/t2-2026-12-11/', import.meta.url));
      const r2 = readdirSync(t2).filter(f => f.startsWith('J2-38-lampe')).flatMap(f => lire(path.join(t2, f))).find(x => x.critere === critere && x.variante === variante && x.graine === graine);
      assert.ok(r2, `${quoi} : relevé de la tâche T2`);
      const { temps: _t1, ...sans } = l, { temps: _t2, ...attendu } = r2;
      assert.deepEqual(sans, attendu, `${quoi} : la ligne de la course T2`);
      continue;
    }
    // Refondu par la décision 72 du J3 (Premier contact : fin datée à 6 000, Scripté sous P1) : le score lit la fin du lieu,
    // l'empreinte hache l'état du lieu (sa fin comprise) ; la partie n'est plus celle de la nuit 1. Elle se compare à la
    // ligne du run 48905713030 de la tâche T5 (docs/v2/j3/batteries/t5-2026-12-12/, essai P60, J2-38 Premier contact, Scripté,
    // machines de GitHub), empreinte comprise. Ancienne forme : la ligne de la nuit 1 (n1-J2-38), empreinte refigée par la
    // décision 58, comme les autres lignes ci-dessous.
    if (lieu === 'contact') {
      const t5 = fileURLToPath(new URL('../docs/v2/j3/batteries/t5-2026-12-12/', import.meta.url));
      const r5 = readdirSync(t5).filter(f => f.startsWith('c-P60~J2-38~contact~scripte~')).flatMap(f => lire(path.join(t5, f))).find(x => x.critere === critere && x.variante === variante && x.graine === graine);
      assert.ok(r5, `${quoi} : relevé de la tâche T5`);
      // (refondu au lot S1-1b, décision 151 e : la ligne porte en plus ticMerci, que ce relevé n'a pas ; elle est retirée et
      // vérifiée à part. Ancienne forme : « const { temps: _t1, ...sans } = l »)
      const { temps: _t1, ticMerci, ...sans } = l, { temps: _t2, ...attendu } = r5;
      assert.equal(ticMerci, 2881, `${quoi} : le tic de la merci`);
      assert.deepEqual(sans, attendu, `${quoi} : la ligne de la course T5`);
      continue;
    }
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

// Sprint S1, lot S1-1b (docs/v2/s1/SPEC.md, proposition 12 et § 6.2 ; décision 151 e) : sous le siège sans brèche, on gagne
// Premier contact sans couper ; la nécessité de la coupe s'y lit « le siège vient plus tôt brèche coupée ». Ligne neuve de
// J2-41 : le Scripté sans coupe (variante scripteSansCoupe) met Azur à merci au moins 5 % plus tard que le Scripté complet de
// la même graine (J2-38), ou perd (pas de merci), dans au moins 16 graines sur 20. La ligne d'avant (l'expert sans Trancher,
// aucune cellule dans l'anneau avant 5 400) reste publiée. Mutations : seuil à 15 ; 5 % compté sur la partie sans coupe ;
// une partie sans mesure comptée ; la défaite non comptée.
const LIGNE_SANS_COUPE = 'contact Trancher : Scripte sans coupe, merci au moins 5 % plus tard que le complet ou defaite (16/20)';
test('J2-41 (S1-1b, 151 e) : le Scripté sans coupe est une variante de Premier contact, qui ne soumet aucune coupe et relève le tic de la merci', async () => {
  assert.deepEqual(J2.VARIANTES_41.contact.sansCoupe, { automate: 'expert', fermees: ['coupe'] }, 'la variante d\'avant reste');
  const V = J2.VARIANTES_41.contact.scripteSansCoupe;
  assert.ok(V, 'variante scripteSansCoupe');
  assert.equal(V.automate, 'scripte');
  // (décision 171 : Azur garde un jeton et se hâte, le Scripté ne la tranche plus avant 2 400 qu'à la graine 7. Forme d'avant : graine 1)
  // (décision 197 a et b : son cœur ne paie plus l'ordre donné quand il a faim, les parties changent ; de 1 à 20, il la tranche avant 2 400 aux
  // graines 10, 11, 13, 14, 15 et 20. Forme d'avant : graine 7)
  // (décision 199 b : l'Appel va droit, les parties changent ; de 1 à 20, il la tranche avant 2 400 aux graines 5, 13, 14 et 18. Forme d'avant : graine 10)
  // (décision 224 a : la Lame s'arrête à sa portée, les parties changent ; de 1 à 20, il la tranche avant 2 400 à la seule graine 14. Forme d'avant : graine 13)
  // (décision 253 a : le nouveau lieu change les parties ; de 1 à 10, il la tranche avant 2 400 à la seule graine 4. Forme d'avant : graine 14)
  const r = J2.jouerLieu({ lieu: 'contact', graine: 4, automate: 'scripte', options: V.options, duree: 2400 });
  const complet = J2.jouerLieu({ lieu: 'contact', graine: 4, automate: 'scripte', duree: 2400 });
  const coupes = P => journal(P).filter(e => e.commande.type === 'couper' && (e.commande.org ?? 1) === 1).length;
  assert.equal(coupes(r.P), 0, 'aucune coupe du joueur');
  assert.ok(coupes(complet.P) > 0, 'le Scripté complet coupe avant 2 400');
  const l = await J2.CRITERES_J2['J2-41'].partie({ critere: 'J2-41', lieu: 'contact', automate: 'scripte', variante: 'scripteSansCoupe', graine: 1 }, 60);
  assert.equal(l.ticMerci, null, 'une partie sans merci relève null, pas l\'absence du champ');
  assert.equal(l.automate, 'scripte');
});

test('J2-41 (S1-1b, 151 e) : la ligne du Scripté sans coupe, bornes de 5 % et de 16 sur 20', () => {
  const lignes = f => {
    const L = [];
    for (const g of graines(1, 20)) {
      L.push({ ...fixee('J2-38', 'contact', 'scripte', g, 3040), ticMerci: 3000 });
      const t = f(g);
      if (t !== undefined) L.push({ ...fixee('J2-41', 'contact', 'scripteSansCoupe', g, t === null ? null : t + 40), ticMerci: t });
    }
    return J2.agregerJ2(L)['J2-41'].lignes[LIGNE_SANS_COUPE];
  };
  const a = lignes(g => (g <= 10 ? 3150 : g <= 16 ? null : 3149));
  assert.ok(a, 'la ligne existe');
  assert.deepEqual([a.n, a.k, a.passe], [20, 16, true], '3 150 = 1,05 × 3 000 compte, 3 149 non, la défaite compte');
  const b = lignes(g => (g <= 15 ? 3150 : 3000));
  assert.deepEqual([b.n, b.k, b.passe], [20, 15, false]);
  const c = lignes(g => (g <= 19 ? 3150 : undefined));
  assert.deepEqual([c.n, c.passe], [19, false], 'il faut les 20 graines');
});
