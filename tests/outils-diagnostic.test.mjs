// PLASMODE v2 — essais de fumée des outils de diagnostic commis sur j3 sans essai (décision 62 a du cahier du J3, tâche
// T1 ; manquement de 09a7fe2 relevé par `tools/verif-j3.mjs --taches`) : tools/repro-r2.mjs (lot P0, l'intermittent R2)
// et tools/plafond-empreintes.mjs (lot P0, décision 6 ; tâche T1, décision 58). Hors réseau : chaque outil tourne sur la
// copie du dépôt, sur de petites entrées, et l'essai vérifie la forme de ce qu'il rend et son code de sortie, pas une
// mesure. Mutations qui doivent faire échouer ces essais : la sortie de repro-r2 sans ses champs (apres, nonNuls,
// octetsApres) ou une erreur rendue comme une ligne ; la comparaison de plafond-empreintes qui compte l'empreinte complète
// d'avant au lieu de l'empreinte sans la clé ; --comparer-journal qui rend 0 sur une différence autre que la clé ;
// --refiger qui touche autre chose que les empreintes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const noeud = (args, opts = {}) => spawnSync(process.execPath, args, { cwd: RACINE, encoding: 'utf8', timeout: 120000, ...opts });

test('fumée : tools/repro-r2.mjs rejoue la passe des essais R2 (une reprise, sans délai) et rend une ligne par reprise', { timeout: 180000 }, () => {
  const r = noeud(['tools/repro-r2.mjs', RACINE, 'aucun', '0', '1']);
  assert.equal(r.status, 0, r.stderr);
  const lignes = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 1);
  const [l] = lignes;
  assert.equal(l.erreur, undefined, l.erreur);
  assert.deepEqual([l.essai, l.delai, l.reprise], ['aucun', '0', 1]);
  for (const k of ['apres', 'nonNuls', 'octetsApres', 'mediane']) assert.ok(Number.isFinite(l[k]) && l[k] >= 0, `${k} : ${l[k]}`);
  assert.equal(typeof l.premieres, 'string');
});

test('fumée : tools/plafond-empreintes.mjs compare des relevés du Scripté (--comparer) : l\'empreinte sans la clé d\'avant contre l\'empreinte complète d\'après', async () => {
  const { comparer } = await import('../tools/plafond-empreintes.mjs');
  const avant = [{ issue: 'gagne', ticGagne: 10, complete: [1, 2], sans: [5, 6], sansCle: [3, 4], finSans: 7, finSansCle: 9 }];
  const apres = [{ issue: 'gagne', ticGagne: 10, complete: [3, 4], sans: [5, 6], sansCle: [3, 4], finSans: 7, finComplete: 9 }];
  assert.deepEqual(comparer(avant, apres), { parties: 1, gagneesDesDeuxCotes: 1, ticsEgaux: 1, empreintesSansPEgales: 1, points: 2, pointsEmpreinteCompleteEgale: 0, pointsSansCleAvantEgauxCompletApres: 2, finsSansCleAvantEgalesCompletApres: 1 });
  const autre = [{ ...apres[0], complete: [3, 8], ticGagne: 20 }];
  const r = comparer(avant, autre);
  assert.deepEqual([r.ticsEgaux, r.pointsSansCleAvantEgauxCompletApres], [0, 1]);
  // par la ligne de commande, sur deux fichiers JSONL
  const d = mkdtempSync(join(tmpdir(), 'plafond-'));
  try {
    writeFileSync(join(d, 'a.jsonl'), avant.map(x => JSON.stringify(x)).join('\n') + '\n');
    writeFileSync(join(d, 'b.jsonl'), apres.map(x => JSON.stringify(x)).join('\n') + '\n');
    const c = noeud(['tools/plafond-empreintes.mjs', '--comparer', join(d, 'a.jsonl'), join(d, 'b.jsonl')]);
    assert.equal(c.status, 0, c.stderr);
    assert.equal(JSON.parse(c.stdout).pointsSansCleAvantEgauxCompletApres, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('fumée : tools/plafond-empreintes.mjs rejoue un journal court (--journal), le compare (--comparer-journal) et le refige (--refiger) sans toucher au reste', { timeout: 120000 }, () => {
  const d = mkdtempSync(join(tmpdir(), 'plafond-'));
  try {
    // 30 tics d'Éveil, sans commande, une empreinte par seconde (format de tools/journaux-j2.mjs)
    const journal = { critere: 'J2-45', lieu: 'eveil', automate: 'scripte', graine: 1, porte: null, duree: 30, pas: 10, journal: [], empreintes: [1, 2, 3], empreinteFin: 4, issue: { etat: 'enCours' } };
    const f = join(d, 'j.json');
    writeFileSync(f, JSON.stringify(journal));
    const r = noeud(['tools/plafond-empreintes.mjs', '--journal', RACINE, f]);
    assert.equal(r.status, 0, r.stderr);
    const rel = JSON.parse(r.stdout);
    assert.equal(rel.blocs.length, 1);
    const b = rel.blocs[0];
    assert.equal(b.complete.length, 3);
    for (const k of ['complete', 'sans', 'sansCle']) assert.ok(b[k].every(Number.isInteger), k);
    // sur j3, org.P ne porte plus la clé : l'empreinte sans la clé est l'empreinte complète
    assert.deepEqual(b.sansCle, b.complete);
    assert.equal(b.finSansCle, b.finComplete);
    assert.deepEqual(b.enregistrees, [1, 2, 3]);
    // la comparaison d'un relevé à lui-même : la seule différence est la clé (aucune) ; code 0
    writeFileSync(join(d, 'r.json'), r.stdout);
    const c = noeud(['tools/plafond-empreintes.mjs', '--comparer-journal', join(d, 'r.json'), join(d, 'r.json')]);
    assert.equal(c.status, 0, c.stdout + c.stderr);
    assert.equal(JSON.parse(c.stdout).seuleDifferenceLaCle, true);
    // une empreinte sans org.P qui change n'est pas la clé : code 1
    const faux = JSON.parse(r.stdout); faux.blocs[0].sans[1] += 1;
    writeFileSync(join(d, 'faux.json'), JSON.stringify(faux));
    const c2 = noeud(['tools/plafond-empreintes.mjs', '--comparer-journal', join(d, 'r.json'), join(d, 'faux.json')]);
    assert.equal(c2.status, 1, c2.stdout);
    assert.equal(JSON.parse(c2.stdout).seuleDifferenceLaCle, false);
    // --refiger écrit les empreintes du relevé, et rien d'autre
    const g = noeud(['tools/plafond-empreintes.mjs', '--refiger', join(d, 'r.json'), f]);
    assert.equal(g.status, 0, g.stderr);
    const refige = JSON.parse(readFileSync(f, 'utf8'));
    assert.deepEqual(refige.empreintes, b.complete);
    assert.equal(refige.empreinteFin, b.finComplete);
    const { empreintes: _e, empreinteFin: _f, ...reste } = refige, { empreintes: _e2, empreinteFin: _f2, ...resteAvant } = journal;
    assert.deepEqual(reste, resteAvant);
    assert.deepEqual(JSON.parse(g.stdout).cites[0].premiere, [1, b.complete[0]]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('fumée : tools/plafond-empreintes.mjs sans mode connu rend un usage et le code 2', () => {
  const r = noeud(['tools/plafond-empreintes.mjs', '--inconnu']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/);
});

// Décision 74 (e) du J3 (mineur m3 de contre-t4.md) : le bilan de T4, script exécutable commis sous docs/ sans essai
// (docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs, a4e93a9), passe sous tools/ avec cet essai de fumée (décision 62 a).
// Lecture seule, hors réseau : il relit le relevé commis du run 48877706546 et rend le bilan commis (bilan-t4.json), son
// verdict compris. Mutations : le script laissé sous docs/ ; un dossier par défaut qui n'est plus celui du relevé ; une
// sortie qui n'est plus celle de bilan-t4.json.
test('fumée : tools/bilan-t4.mjs (décision 74 e du J3) relit le relevé de T4 et rend bilan-t4.json, verdict compris ; plus rien d\'exécutable sous docs/', () => {
  const D = 'docs/v2/j3/batteries/t4-2026-12-11/';
  const attendu = JSON.parse(readFileSync(join(RACINE, D, 'bilan-t4.json'), 'utf8'));
  for (const args of [['tools/bilan-t4.mjs'], ['tools/bilan-t4.mjs', join(RACINE, D)]]) {
    const r = noeud(args);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), attendu, args.join(' '));
  }
  assert.equal(attendu.regle, 'retour au directeur (ni 6 000 ni 5 400 ne tient les trois conditions)');
  const executables = spawnSync('git', ['ls-files', 'docs/'], { cwd: RACINE, encoding: 'utf8' }).stdout.split('\n').filter(f => /\.(m?js|cjs|sh)$/.test(f));
  assert.deepEqual(executables, [], 'aucun script exécutable commis sous docs/');
});

// Tâche T5 du J3 (décision 72) : le bilan de la remesure à la fin de 6 000 sous P1 (tools/bilan-t5.mjs), lu sur un relevé
// de releve-ci (lignes « @@ » des journaux), avec son essai de fumée (décision 62 a). Lecture seule. Sur un relevé fabriqué
// (graines 1 à 10 de chaque bras, deux campagnes) : comptes, Wilson à 95 % de « privé perd », J2-38 graines 1 à 10,
// campagnes arrêtées à Premier contact par la fin datée, et la règle de la décision 72 (Wilson ≥ 0,80 et J2-38 10 sur 10 :
// « 6000 » ; sinon « arrêt »). Mutations : Wilson sur les victoires du privé ; J2-38 lu sur toutes les graines ; une
// campagne arrêtée avant Premier contact comptée comme arrêtée à Premier contact ; la règle sans la condition de J2-38.
test('fumée : tools/bilan-t5.mjs (tâche T5, décision 72) lit un relevé à la fin de 6 000 : bras, Wilson du privé, J2-38 graines 1 à 10, campagnes, règle', () => {
  const d = mkdtempSync(join(tmpdir(), 'bilan-t5-'));
  try {
    const ligne = (critere, variante, automate, g, gagne) => JSON.stringify({ critere, lieu: 'contact', automate, variante, graine: g, issue: gagne ? { etat: 'gagne', cause: 'objectif', tic: 3000 + g } : { etat: 'perdu', cause: 'finDatee', tic: 5999 }, gagne, ticGagne: gagne ? 3000 + g : null });
    const ecrire = (f, lignes) => writeFileSync(join(d, f), lignes.join('\n') + '\n');
    const G = Array.from({ length: 10 }, (_, i) => i + 1);
    ecrire('c-P60~J2-33~contact~coupe~1-10.jsonl', G.map(g => ligne('J2-33', 'coupe', 'novice', g, g === 3)));
    ecrire('c-P60~J2-32~contact~novice~1-10.jsonl', G.map(g => ligne('J2-32', 'novice', 'novice', g, g <= 8)));
    ecrire('c-P60~J2-32~contact~expert~1-10.jsonl', G.map(g => ligne('J2-32', 'expert', 'expert', g, g !== 5)));
    ecrire('c-P60~J2-38~contact~scripte~1-10.jsonl', G.map(g => ligne('J2-38', 'scripte', 'scripte', g, true)));
    const camp = (c, lieux) => lieux.map(([lieu, gagne, cause]) => JSON.stringify({ critere: 'campagne', campagne: c, lieu, graine: 7, issue: gagne ? { etat: 'gagne', tic: 4000, cause: 'objectif' } : { etat: 'perdu', tic: cause === 'finDatee' ? 5999 : 3000, cause }, ticGagne: gagne ? 4000 : null, gagne }));
    ecrire('c-P60~campagne~1.jsonl', camp(1, [['eveil', true], ['detour', true], ['contact', true], ['lampe', true]]));
    ecrire('c-P60~campagne~2.jsonl', camp(2, [['eveil', true], ['detour', true], ['contact', false, 'finDatee']]));
    ecrire('c-P60~campagne~3.jsonl', camp(3, [['eveil', true], ['detour', false, 'finDatee']]));
    ecrire('resume.jsonl', ['{"resume":true}']);
    const r = noeud(['tools/bilan-t5.mjs', d]);
    assert.equal(r.status, 0, r.stderr);
    const b = JSON.parse(r.stdout);
    assert.deepEqual([b.prive.parties, b.prive.defaites, b.prive.gagnees], [10, 9, [[3, 3003]]]);
    assert.deepEqual(b.prive.wilson, [0.596, 0.982]);
    assert.deepEqual([b.novice.victoires, b.expert.victoires, b.scripte.victoires], [8, 9, 10]);
    assert.deepEqual(b.expert.perdues, [5]);
    assert.equal(b.j238dix, '10/10');
    assert.deepEqual(b.campagnes, { 1: 'gagne 4000', 2: 'finDatee 5999', 3: 'arrêtée avant (detour finDatee)' });
    assert.deepEqual(b.arreteesAuContact, [2]);
    assert.deepEqual(b.conditions, { wilsonBas080: false, j238dixSurDix: true });
    assert.equal(b.regle, 'arrêt (décision 72 : Wilson du privé sous 0,80 ou J2-38 sous 10 sur 10)');
    // un privé qui perd 10 sur 10 : borne basse 0,722, sous 0,80 ; la règle dit encore « arrêt »
    ecrire('c-P60~J2-33~contact~coupe~1-10.jsonl', G.map(g => ligne('J2-33', 'coupe', 'novice', g, false)));
    const r2 = JSON.parse(noeud(['tools/bilan-t5.mjs', d]).stdout);
    assert.deepEqual(r2.prive.wilson, [0.722, 1]);
    assert.equal(r2.conditions.wilsonBas080, false);
    // 40 graines de privé toutes perdues (Wilson 0,912) et J2-38 10 sur 10 : « 6000 »
    ecrire('c-P60~J2-33~contact~coupe~1-10.jsonl', Array.from({ length: 40 }, (_, i) => ligne('J2-33', 'coupe', 'novice', i + 1, false)));
    const r3 = JSON.parse(noeud(['tools/bilan-t5.mjs', d]).stdout);
    assert.deepEqual([r3.prive.parties, r3.prive.wilson[0]], [40, 0.912]);
    assert.equal(r3.regle, '6000');
    // J2-38 : une graine de 1 à 10 perdue suffit à l'arrêt, une graine au-delà de 10 non
    ecrire('c-P60~J2-38~contact~scripte~1-10.jsonl', [...G.map(g => ligne('J2-38', 'scripte', 'scripte', g, g !== 7)), ligne('J2-38', 'scripte', 'scripte', 11, false)]);
    const r4 = JSON.parse(noeud(['tools/bilan-t5.mjs', d]).stdout);
    assert.deepEqual([r4.j238dix, r4.scripte.parties, r4.scripte.victoires, r4.regle.startsWith('arrêt')], ['9/10', 11, 9, true]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// Décisions 77 et 78 (f) du J3 : la sonde de la gaine (tools/sondes/gaine.mjs), qui donne le tableau de lot-c1.md § 12.5
// et celui de la tâche C1d (§ 13), est versée au dépôt avec cet essai de fumée. Il vérifie la forme et les bornes de ce
// qu'elle rend sur des parties courtes (--court), pas une mesure : les cinq scènes dessinées, puis Éveil et la bande de
// 3 000 tics ; chaque compte de cellules entre 0 et n ; les inclusions que les critères imposent (D > max(25 ; Dmax/2)
// est plus étroit que D > max(25 ; Dmax/4), lui-même plus étroit que D > Dmax/4 et que D > 25 ; le candidat (iii) est
// dans D > 25 et dans les troncs ; un candidat avec la qualité des voisines est dans le candidat seul) ; --sans-
// structures rend c3 = 0 et les mêmes colonnes ailleurs ; un argument inconnu rend un usage et le code 2. Mutations qui
// le font échouer (vues dans la tâche C1d) : les seuils de c1 et c2 permutés ; c3 compté hors des troncs ; une scène
// oubliée.
test('fumée : tools/sondes/gaine.mjs (décision 77) mesure les critères de la gaine sur les six scènes (--court) : une ligne JSON par échantillon, comptes bornés et emboîtés', { timeout: 180000 }, () => {
  const lire = args => {
    const r = noeud(['tools/sondes/gaine.mjs', RACINE, ...args, '--court', '--json']);
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim().split('\n').map(l => JSON.parse(l));
  };
  const scenes = lire(['scenes']);
  assert.deepEqual([...new Set(scenes.map(l => l.scene))], ['bande-nourrie', 'front-1col', 'front-2col', 'plaque', 'disque-r5']);
  const eveil = lire(['eveil']), bande = lire(['bande']);
  assert.deepEqual([eveil.length, new Set(eveil.map(l => l.scene)).size, eveil[0].scene], [2, 1, 'eveil']);
  assert.deepEqual([bande.length, bande[0].scene], [3, 'bande-3000']);
  for (const l of [...scenes, ...eveil, ...bande]) {
    const quoi = `${l.scene}, tic ${l.tic}`;
    assert.ok(Number.isInteger(l.n) && l.n > 0 && Number.isFinite(l.Dmax) && l.Dmax >= 0, quoi);
    for (const k of ['ancien', 'regle73d', 'dRel', 'qm', 'd25', 'c1', 'c2', 'c3', 'c1Q', 'c2Q', 'c3Q', 'gaines', 'greniers', 'troncs'])
      assert.ok(Number.isInteger(l[k]) && l[k] >= 0 && l[k] <= l.n, `${quoi} : ${k} = ${l[k]} sur ${l.n}`);
    assert.ok(l.c2 <= l.c1 && l.c1 <= l.dRel && l.c1 <= l.d25, `${quoi} : c2 ⊂ c1 ⊂ (D > Dmax/4) ∩ (D > 25)`);
    assert.ok(l.c3 <= l.d25 && l.c3 <= l.troncs, `${quoi} : c3 ⊂ (D > 25) ∩ troncs`);
    assert.ok(l.c1Q <= l.c1 && l.c2Q <= l.c2 && l.c3Q <= l.c3, `${quoi} : la qualité des voisines retranche`);
    assert.ok(l.dRel <= l.regle73d && l.qm <= l.regle73d && l.d25 <= l.ancien && l.qm <= l.ancien, quoi);
    for (const k of ['dRel', 'd25', 'c1', 'c2']) assert.ok(l.aretes[k] >= 0 && l.aretes[k] <= 100, `${quoi} : arêtes ${k}`);
  }
  const sans = lire(['scenes', '--sans-structures']);
  assert.equal(sans.length, scenes.length);
  sans.forEach((l, r) => {
    assert.equal(l.c3, 0);
    for (const k of ['n', 'Dmax', 'ancien', 'regle73d', 'c1', 'c2', 'c1Q', 'c2Q', 'gaines']) assert.equal(l[k], scenes[r][k], `${l.scene}, tic ${l.tic} : ${k} sans les structures`);
  });
  const div = lire(['scenes', '--diviseur=3']);
  for (const l of div) assert.ok(l.c2 <= l.cx && l.cx <= l.c1 && l.cxQ <= l.cx, `${l.scene}, tic ${l.tic} : Dmax/3 entre Dmax/2 et Dmax/4`);
  const faux = noeud(['tools/sondes/gaine.mjs', RACINE, 'nulle-part']);
  assert.equal(faux.status, 2);
  assert.match(faux.stderr, /usage/);
});

// Décision 77 du J3 (tâche C1d) : les copies jetables des trois candidats de la gaine sont faites par un outil du dépôt
// (tools/sondes/gaine-candidat.mjs), pour que les gaines réelles du tableau de lot-c1.md § 13 se rejouent depuis le dépôt
// seul (décision 78 f ; mineur m4 de contre-c1c). L'outil réécrit src/logique/tissu.js d'une copie : (i) q = D / max(25 ;
// Dmax/4), (ii) q = D / max(25 ; Dmax/2), (iii) q = D / 25 dans l'empreinte d'un tronc visible, 0 ailleurs ; |Qm| ôté
// des trois. Il refuse le dépôt lui-même (code 2) et une copie déjà réécrite (code 1). Hors réseau : sur une copie de
// tissu.js dans un dossier temporaire, l'essai lit le texte rendu et sa syntaxe (node --check), pas une mesure.
// Mutations qui le font échouer : le diviseur de (ii) écrit 4 ; le refus du dépôt ôté ; |Qm| gardé.
test('fumée : tools/sondes/gaine-candidat.mjs (décision 77) réécrit la gaine d\'une copie jetable pour chacun des trois candidats ; refuse le dépôt lui-même et une copie déjà réécrite', () => {
  const tissu = readFileSync(join(RACINE, 'src/logique/tissu.js'), 'utf8');
  const attendu = { i: /Dmax \/ 4/, ii: /Dmax \/ 2/, iii: /lireStructures/ };
  for (const c of ['i', 'ii', 'iii']) {
    const d = mkdtempSync(join(tmpdir(), `gaine-${c}-`));
    try {
      mkdirSync(join(d, 'src/logique'), { recursive: true });
      const f = join(d, 'src/logique/tissu.js');
      writeFileSync(f, tissu);
      const r = noeud(['tools/sondes/gaine-candidat.mjs', d, c]);
      assert.equal(r.status, 0, r.stderr);
      assert.equal(JSON.parse(r.stdout.trim()).candidat, c);
      const neuf = readFileSync(f, 'utf8');
      assert.notEqual(neuf, tissu, `${c} : tissu.js réécrit`);
      assert.match(neuf, attendu[c], c);
      assert.ok(!neuf.includes('Qm0[e] * iQ'), `${c} : |Qm| ôté de la gaine`);
      assert.equal(noeud(['--check', f]).status, 0, `${c} : syntaxe`);
      if (c === 'ii') assert.ok(!/Dmax \/ 4/.test(neuf), 'ii : Dmax/2, pas Dmax/4');
      const deux = noeud(['tools/sondes/gaine-candidat.mjs', d, c]);
      assert.equal(deux.status, 1, `${c} : une copie déjà réécrite est refusée`);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
  const r = noeud(['tools/sondes/gaine-candidat.mjs', RACINE, 'ii']);
  assert.equal(r.status, 2, 'le dépôt lui-même est refusé');
  assert.equal(readFileSync(join(RACINE, 'src/logique/tissu.js'), 'utf8'), tissu, 'le dépôt est intact');
  assert.equal(noeud(['tools/sondes/gaine-candidat.mjs']).status, 2);
});

// Décision 77 du J3 (tâche C1d) : la bande nourrie de 3 000 tics (mode bande de la sonde de la gaine) rend aussi le
// compteur grenierT de chacune de ses 8 cellules, dans l'ordre de x = 2 à 9 (lot-c1.md § 13 : sans gaine, seules les
// deux cellules des bouts passent 600). Mutation qui le fait échouer : grenierT lu sur les 7 premières cellules.
test('fumée : tools/sondes/gaine.mjs bande (--court) rend grenierT des 8 cellules de la bande à chaque échantillon', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/gaine.mjs', RACINE, 'bande', '--court', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const lignes = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 3);
  for (const l of lignes) {
    assert.ok(Array.isArray(l.grenierT) && l.grenierT.length === 8, `tic ${l.tic} : ${l.grenierT}`);
    for (const g of l.grenierT) assert.ok(Number.isInteger(g) && g >= 0 && g <= 65535 && g % 10 === 0, `tic ${l.tic} : grenierT ${g}`);
  }
  const texte = noeud(['tools/sondes/gaine.mjs', RACINE, 'bande', '--court']);
  assert.match(texte.stdout.split('\n')[0], /\tgrenierT( \d+){8}$/);
});

// Décision 78 (f) du J3 (tâche T6) : les sondes dont les rapports de C1c (lot-c1.md § 12) et de C2 (lot-c2.md § 5) citent
// les chiffres, versées au dépôt sous tools/sondes/ : paiement-p.mjs (§ 12.2, organes de la bande nourrie et cuirasses
// du front sous le périssable), grenier.mjs (§ 12.6, compteurs du grenier, bande aux veines tenues, disque),
// colonie.mjs (§ 5 de lot-c2.md et décision 78 a, tic du lysat sous Piller selon les cellules tenues), retenue-apercu.mjs
// (§ 5 de lot-c2.md, écart de l'aperçu de la Retenue à l'effet mesuré). L'essai vérifie la forme de ce que chaque sonde
// rend sur une entrée courte et son code de sortie (2 sur un usage faux), pas la mesure. Mutations qui le font échouer :
// une sonde absente ; une ligne JSON sans un de ses champs ; un mode inconnu accepté.
const lignesJson = r => r.stdout.trim().split('\n').map(l => JSON.parse(l));
const entierTic = (t, max) => Number.isInteger(t) && t >= -1 && t <= max;

test('fumée : tools/sondes/paiement-p.mjs (décision 78 f) rend les tics des organes de la bande et des cuirasses du front (--court)', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/paiement-p.mjs', RACINE, 'tout', '--court', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const [b, f, ...reste] = lignesJson(r);
  assert.equal(reste.length, 0);
  assert.equal(b.scene, 'bande');
  assert.ok(Array.isArray(b.organes) && b.organes.length === 8 && b.organes.every(t => entierTic(t, b.tics)), `${b.organes}`);
  assert.ok(Number.isFinite(b.perissableP) && b.perissableP >= 0);
  assert.equal(f.scene, 'front');
  assert.ok(entierTic(f.demande, f.tics));
  assert.ok(Array.isArray(f.cuirasses) && f.cuirasses.length === 6 && f.cuirasses.every(t => entierTic(t, f.tics)), `${f.cuirasses}`);
  assert.equal(noeud(['tools/sondes/paiement-p.mjs', RACINE, 'nulle-part']).status, 2);
});

test('fumée : tools/sondes/grenier.mjs (décision 78 f) rend les compteurs du grenier des trois scènes, de la bande aux veines tenues et du disque (--court)', { timeout: 180000 }, () => {
  const r = noeud(['tools/sondes/grenier.mjs', RACINE, 'scenes', '--court', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const s = lignesJson(r);
  assert.deepEqual(s.map(l => l.scene), ['bande-sur-gisements', 'bande-gisement-r4', 'disque-r5']);
  for (const l of s) {
    for (const c of [l.lu, l.hors]) {
      assert.ok(Number.isInteger(c.max) && c.max >= 0 && c.max % 10 === 0, `${l.scene} : max ${c.max}`);
      assert.ok(Number.isInteger(c.n600) && c.n600 >= 0 && entierTic(c.t600, 1e6), `${l.scene} : ${JSON.stringify(c)}`);
    }
    assert.ok(Number.isInteger(l.greniersMax) && entierTic(l.premierGrenier, 1e6));
    assert.ok(Array.isArray(l.types) && l.types.length >= 1, `${l.scene} : types`);
  }
  const v = lignesJson(noeud(['tools/sondes/grenier.mjs', RACINE, 'veines', '--court', '--json']));
  assert.equal(v.length, 1);
  assert.equal(v[0].scene, 'bande-veines-tenues');
  assert.ok(entierTic(v[0].premierGrenier, 1e6) && v[0].types.length === 8 && Number.isInteger(v[0].vivantes));
  const d = lignesJson(noeud(['tools/sondes/grenier.mjs', RACINE, 'disque', '--court', '--json']));
  assert.equal(d.length, 1);
  assert.equal(d[0].scene, 'disque-r5-regle');
  assert.ok(entierTic(d[0].premierGrenier, 1e6) && Number.isInteger(d[0].greniersMax) && Number.isInteger(d[0].n));
  assert.equal(noeud(['tools/sondes/grenier.mjs', RACINE, 'nulle-part']).status, 2);
});

test('fumée : tools/sondes/colonie.mjs (décisions 78 a et f) rend le tic du lysat sous Piller selon les cellules tenues', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/colonie.mjs', RACINE, '--deltas=6,13', '--graines=1', '--tics=1200', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.delta, x.graine, x.cran, x.cellules]), [[6, 1, 2, 6], [13, 1, 2, 13]]);
  for (const x of l) {
    assert.ok(entierTic(x.lysat, 1200), `delta ${x.delta} : lysat ${x.lysat}`);
    assert.ok(Array.isArray(x.parPouls) && x.parPouls.every(Number.isFinite));
  }
  assert.ok(l[1].lysat > 0, 'à 13 cellules, la colonie lyse avant 1 200 tics');
  assert.equal(noeud(['tools/sondes/colonie.mjs', RACINE, '--deltas=0']).status, 2);
  assert.equal(noeud(['tools/sondes/colonie.mjs', RACINE, '--inconnu']).status, 2);
});

test('fumée : tools/sondes/retenue-apercu.mjs (décision 78 f) rend, par cran, l\'écart de l\'aperçu de la Retenue à l\'effet mesuré', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/retenue-apercu.mjs', RACINE, '--graines=2', '--chauffe=60', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.cran, x.graines]), [[0, 2], [1, 2], [2, 2]]);
  for (const x of l) for (const c of ['pMoy', 'pMax', 'nMoy', 'nMax']) assert.ok(Number.isFinite(x[c]) && x[c] >= 0, `cran ${x.cran} : ${c} ${x[c]}`);
  assert.equal(noeud(['tools/sondes/retenue-apercu.mjs', RACINE, '--graines=0']).status, 2);
});

// Décision 78 (f) du J3, contre-épreuve du lot I1 (docs/v2/j3/contre-i1.md, mineur m6) : les sondes dont lot-i1.md et ses
// corrections citent les chiffres, versées au dépôt sous tools/sondes/ : retenue-bout.mjs (la Retenue bout à bout par le
// contrôle, lot-i1.md § 1.6 et § 5), retenue-suivi.mjs (quand l'aperçu du champ 38 suit un changement de cran, m3),
// bandeau-places.mjs (places des puces et des icônes du bandeau à K ≥ 2 dans la disposition du J2, D1) et
// mutations-i1.mjs (les mutations de lot-i1.md § 2 et de la contre-épreuve, sur une copie jetable). Hors réseau, petites
// entrées ; l'essai lit la forme de ce que rend chaque sonde et son code de sortie, pas une mesure. Mutations qui les font
// échouer : un champ ôté d'une ligne rendue ; une option fausse acceptée ; le dépôt lui-même accepté par mutations-i1.
test('fumée : tools/sondes/retenue-bout.mjs (décision 78 f, lot I1) rend une ligne par bouton de la Retenue : feuille ouverte, une commande, cran et plafond relus à la trame', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/retenue-bout.mjs', RACINE, '--departs=1', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.depart, x.bouton]), [[1, 'cueillir'], [1, 'recolter'], [1, 'piller']]);
  for (const x of l) {
    for (const c of ['cranAvant', 'cranApres', 'plafondAvant', 'plafondApres', 'tic', 'commandes']) assert.ok(Number.isInteger(x[c]), `${x.bouton} : ${c} ${x[c]}`);
    for (const c of ['prevu', 'equilibre']) assert.ok(Number.isFinite(x[c]), `${x.bouton} : ${c} ${x[c]}`);
    assert.equal(typeof x.feuille, 'string'); assert.equal(typeof x.tenu, 'boolean');
  }
  assert.equal(noeud(['tools/sondes/retenue-bout.mjs', RACINE, '--departs=3']).status, 2);
  assert.equal(noeud(['tools/sondes/retenue-bout.mjs', RACINE, '--inconnu']).status, 2);
});

test('fumée : tools/sondes/retenue-suivi.mjs (décision 78 f, m3 de contre-i1) rend, tic par tic après un changement de cran, le cran, le plafond et l\'aperçu du champ 38', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/retenue-suivi.mjs', RACINE, '--tics=12', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.ok(l.length >= 2, `${l.length} lignes`);
  for (const x of l) {
    for (const c of ['tic', 'cran', 'plafond', 'epuisement']) assert.ok(Number.isInteger(x[c]), `${c} ${x[c]}`);
    for (const c of ['prevu', 'equilibre']) assert.ok(Number.isFinite(x[c]), `${c} ${x[c]}`);
  }
  assert.ok(l.every((x, k) => k === 0 || x.tic > l[k - 1].tic), 'les tics croissent');
  assert.equal(noeud(['tools/sondes/retenue-suivi.mjs', RACINE, '--cran=5']).status, 2);
});

test('fumée : tools/sondes/bandeau-places.mjs (décision 78 f, D1 de contre-i1) rend, à K = 2 et 3 et dans les deux orientations de la disposition du J2, les places des puces et des icônes, leurs chevauchements et leur aire sur le disque', () => {
  const r = noeud(['tools/sondes/bandeau-places.mjs', RACINE, '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r), cas = l.filter(x => x.genre === 'cas');
  assert.deepEqual(cas.map(x => [x.K, x.largeur, x.hauteur]), [[2, 823, 707], [2, 369, 905], [3, 823, 707], [3, 369, 905]]);
  for (const x of cas) {
    assert.equal(x.puces.length, x.K - 1);
    for (const p of [...x.puces, x.icones]) for (const c of ['x', 'y', 'l', 'h']) assert.ok(Number.isFinite(p[c]), `${c} ${p[c]}`);
    assert.ok(Array.isArray(x.chevauchements));
    assert.ok(Number.isInteger(x.disque) && x.disque >= 0, `disque ${x.disque}`);
  }
  for (const x of l.filter(y => y.genre === 'candidat')) assert.ok(typeof x.nom === 'string' && Number.isInteger(x.disque) && Array.isArray(x.chevauchements));
  assert.equal(noeud(['tools/sondes/bandeau-places.mjs', RACINE, '--inconnu']).status, 2);
});

test('fumée : tools/sondes/mutations-i1.mjs (décision 78 f, lot I1) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.ok(l.length >= 13, `${l.length} mutations`);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  const d = noeud(['tools/sondes/mutations-i1.mjs', RACINE]);
  assert.equal(d.status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i1.mjs']).status, 2);
});

// Décision 86 (j) du J3 (n1 de la seconde contre-épreuve d'E1, contre-e1-b.md ; décision 78 f) : le script des mutations
// du lot E1, versé au dépôt sur le modèle de mutations-i1.mjs : M1 à M6 (lot-e1.md § 8.1), puis celles de la tâche E1b.
// Hors réseau : --verifier compte chaque motif dans les sources du dépôt (1 attendu), sans rien muter ; le dépôt lui-même
// est refusé pour une vraie passe (code 2), comme un usage faux. Mutations qui font échouer l'essai : le script absent ;
// un motif qui ne se trouve plus (le code a changé sans que le script suive) ; M1 à M6 ôtées ; le dépôt accepté.
test('fumée : tools/sondes/mutations-e1.mjs (décision 86 j, lot E1) porte M1 à M6, trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  for (const id of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']) assert.ok(l.some(x => x.id === id), `${id} dans le script`);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(new Set(l.map(x => x.id)).size, l.length, 'identifiants uniques');
  assert.equal(noeud(['tools/sondes/mutations-e1.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e1.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e1.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L1 : le script des mutations du lot L1 (J3-61 a à e, J3-62 a à e, J3-83 a à d),
// versé au dépôt parce que le rapport lot-l1.md en cite les chiffres. Hors réseau : --verifier compte chaque motif dans les
// sources du dépôt (1 attendu), sans rien muter ; le dépôt lui-même est refusé pour une vraie passe (code 2), comme un
// usage faux. Mutations qui font échouer l'essai : le script absent ; un motif qui ne se trouve plus ; une des dix-neuf
// mutations ôtée ; le dépôt accepté.
// Refonte après la contre-épreuve de L1 (contre-l1.md, D1, m1 à m3) : la sonde porte aussi les cinq mutations qui
// survivaient ou que D1 nomme, S61f (repose d'un sel encore actif ôtée, C8), S61g (perte d'autodigestion hors des Pertes,
// C11), O62f (sortie : un chemin introuvable lu comme une victoire), O62g (sortie : L par ouverte(), les cases d'un
// organisme barrent) et D83e (prix pris avant de savoir la case libre, C4). Forme d'avant : le titre « porte les quatorze
// mutations des J3-61, J3-62 et J3-83 » et la liste des quatorze, S61a à S61e, O62a à O62e, D83a à D83d.
test('fumée : tools/sondes/mutations-l1.mjs (lot L1) porte les dix-neuf mutations des J3-61, J3-62 et J3-83, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  const ids = ['S61a', 'S61b', 'S61c', 'S61d', 'S61e', 'S61f', 'S61g', 'O62a', 'O62b', 'O62c', 'O62d', 'O62e', 'O62f', 'O62g', 'D83a', 'D83b', 'D83c', 'D83d', 'D83e'];
  assert.deepEqual(l.map(x => x.id), ids);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l1.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l1.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l1.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Lot A1 du J3 (décisions 78 f et 86 j) : la sonde des mutations du lot, tools/sondes/mutations-a1.mjs, dont le rapport
// (docs/v2/j3/lot-a1.md) cite les prises. L'essai lit sa forme (les identifiants, un motif unique par mutation, les essais
// nommés) et ses refus (le dépôt lui-même, l'usage), pas les prises. Mutations qui le font échouer : une mutation ôtée ou
// renommée ; un motif qui ne se trouve plus, ou deux fois ; le refus du dépôt ôté.
// Refonte après la contre-épreuve de A1 (contre-a1.md, D1, D2, m1) : la sonde porte aussi les cinq mutations que la
// contre-épreuve nomme ou que ses corrections visent : A1j (les places des critères du jalon 2 recopiées, « reference »
// seule : D1), A1k (l'expert fermé qui ne filtre plus la notion : C5, D2), A1l (la notion ôtée du lieu malgré la rivale :
// C6, D2), A1m (le refus d'une notion sans commande connue ôté : D2) et X1h (le gain de la Retenue sous sain ôté : C8,
// m1). Forme d'avant : le titre « porte les seize mutations du lot (arène de l'acte II, candidats de l'expert) » et la
// liste des seize, A1a à A1i, X1a à X1g.
test('fumée : tools/sondes/mutations-a1.mjs (lot A1) porte les vingt et une mutations du lot et de sa contre-épreuve (arène de l\'acte II, candidats de l\'expert), trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-a1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  const ids = ['A1a', 'A1b', 'A1c', 'A1d', 'A1e', 'A1f', 'A1g', 'A1h', 'A1i', 'A1j', 'A1k', 'A1l', 'A1m', 'X1a', 'X1b', 'X1c', 'X1d', 'X1e', 'X1f', 'X1g', 'X1h'];
  assert.deepEqual(l.map(x => x.id), ids);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-a1.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-a1.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-a1.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Lot A1 du J3 (décisions 78 f et 86 j) : la sonde de la scène de la sortie, tools/sondes/couloir-a1.mjs, dont le rapport
// (docs/v2/j3/lot-a1.md) cite les chiffres (victoires, tics, commandes deplacerCoeur et pas du cœur, par automate et par
// bras). L'essai lit sa forme sur la graine 1 (quatre lignes, expert et novice, bras privé puis muni ; aucune commande
// deplacerCoeur au bras privé ; une ligne de résumé), pas la mesure. Mutations qui le font échouer : un bras ou un
// automate ôté ; la notion non fermée au bras privé ; le résumé absent.
test('fumée : tools/sondes/couloir-a1.mjs (lot A1) joue la scène de la sortie de L1 par l\'expert et le novice, bras privé de deplacerCoeur puis muni, et la résume', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/couloir-a1.mjs', '--graines', '1-1', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r), parties = l.filter(x => x.resume === undefined), resume = l.filter(x => x.resume !== undefined);
  assert.deepEqual(parties.map(x => [x.graine, x.automate, x.bras]), [[1, 'expert', 'prive'], [1, 'expert', 'muni'], [1, 'novice', 'prive'], [1, 'novice', 'muni']]);
  for (const x of parties) {
    assert.equal(typeof x.gagne, 'boolean'); assert.equal(typeof x.pasCoeur, 'number');
    if (x.bras === 'prive') { assert.equal(x.commandes.deplacerCoeur ?? 0, 0, 'aucun deplacerCoeur au bras privé'); assert.ok(!x.notions.includes('deplacerCoeur')); }
    else assert.ok(x.notions.includes('deplacerCoeur'));
  }
  assert.equal(resume.length, 1);
  assert.deepEqual(Object.keys(resume[0].resume).sort(), ['expert/muni', 'expert/prive', 'novice/muni', 'novice/prive']);
});

// Décision 80 du J3 (tâche C1e) : le jugement (1') de la gaine se refait sur un petit corps nourri à deux dimensions, un
// disque de rayon 3 (29 cellules) posé sur un gisement de S et de P de rayon 1 (5 cellules), nourri 1 200 tics, sans
// montage ; au plus la moitié de ses cellules sont gaines aux tics 599, 899 et 1 199. La sonde de la gaine le dessine
// (mode disque3) : une ligne de scène, un échantillon tous les 100 tics, puis, sans --court, la ligne du jugement (1').
// L'essai lit la forme et la scène (29 cellules au départ, gisement de 5 cellules, 3 échantillons sous --court), pas la
// mesure. Mutations qui le font échouer : le mode absent ; un disque de rayon 2 ou 4 ; un gisement de rayon 0 ou 2.
test('fumée : tools/sondes/gaine.mjs disque3 (décision 80) dessine le disque de rayon 3 sur un gisement de rayon 1, nourri sans montage, et l\'échantillonne tous les 100 tics (--court)', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/gaine.mjs', RACINE, 'disque3', '--court', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const [tete, ...l] = r.stdout.trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual([tete.scene, tete.cellules, tete.gisement, tete.tics], ['disque-r3', 29, 5, 1200], JSON.stringify(tete));
  assert.deepEqual(l.map(x => [x.scene, x.tic]), [['disque-r3', 99], ['disque-r3', 199], ['disque-r3', 299]]);
  assert.equal(l[0].n, 29, 'le disque entier au premier échantillon');
  for (const x of l) for (const k of ['gaines', 'greniers', 'c1', 'c2', 'ancien']) assert.ok(Number.isInteger(x[k]) && x[k] >= 0 && x[k] <= x.n, `tic ${x.tic} : ${k} = ${x[k]}`);
  assert.ok(!l.some(x => x.jugement), 'pas de jugement sous --court');
  const texte = noeud(['tools/sondes/gaine.mjs', RACINE, 'disque3', '--court']);
  assert.equal(texte.status, 0, texte.stderr);
  assert.match(texte.stdout.split('\n')[1], /^disque-r3\ttic 99\tn 29\t/);
});

// Mineur m1 de contre-c1d.md (décision 80 du J3) : l'essai de fumée de tools/sondes/gaine-candidat.mjs garde aussi le
// comptage des gaines réelles. Sur une copie de src/ réécrite par l'outil pour (i) et (ii), tissusPassifs est appelé une
// fois sur deux plaques 3 × 3 closes, de deux organismes : la première, aux arêtes internes à D = 200 (Dmax = 200), la
// seconde aux arêtes à D = 22, sauf une à D = 40 (Dmax = 40 : Dmax/4 = 10 et Dmax/2 = 20, sous 25). Attendu : 9 gaines
// dans la première (200 > max(25 ; 50) et > max(25 ; 100)), 2 dans la seconde (les deux bouts de l'arête à 40 : seuil
// max(25 ; Dmax/x) = 25 ; les arêtes à 22 restent sous lui). Mutations qui le font échouer (contre-c1d.md § 5) : les
// branches du seuil permutées, D > min(25 ; Dmax/x) (la seconde plaque entière, 9) ; Dmax jamais remis à 0 (déclaré au
// niveau du module, ou une fois pour tous les organismes : la seconde plaque lit Dmax = 200, aucune gaine).
test('fumée : tools/sondes/gaine-candidat.mjs (m1 de contre-c1d, décision 80) : les copies (i) et (ii) comptent les gaines réelles, Dmax par organisme et seuil max(25 ; Dmax/x)', async () => {
  for (const c of ['i', 'ii']) {
    const d = mkdtempSync(join(tmpdir(), `gaine-reelle-${c}-`));
    try {
      cpSync(join(RACINE, 'src'), join(d, 'src'), { recursive: true });
      const r = noeud(['tools/sondes/gaine-candidat.mjs', d, c]);
      assert.equal(r.status, 0, r.stderr);
      const u = f => pathToFileURL(join(d, 'src/logique', f)).href;
      const { creerMonde, arete } = await import(u('monde.js'));
      const { installerRegles } = await import(u('regles.js'));
      const { creerCorps, naitre } = await import(u('corps.js'));
      const { placerCoeur } = await import(u('coeur.js'));
      const { tissusPassifs } = await import(u('tissu.js'));
      const W = 12, H = 7, A = [], B = [];
      for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) { A.push([x, y]); B.push([x + 5, y]); }
      const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
      for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
      for (const [x, y] of [...A, ...B]) monde.mur[y * W + x] = 0;
      installerRegles(monde, { structures: false });
      monde.etat.acte = 2;
      const poser = (nom, cel, joueur) => {
        const org = creerCorps(monde, { nom, joueur, surcharges: { gExploratrice: 0, perte: [0, 0] } });
        const cs = cel.map(([x, y]) => y * W + x);
        for (const i of cs) assert.ok(naitre(monde, org, i, 1));
        placerCoeur(monde, org, cs[0]);
        return { org, cs };
      };
      const a = poser('grande', A, true), b = poser('petite', B, false);
      const i0 = 2 * W + 7, j0 = 2 * W + 8;
      const tenir = (o, f) => { for (const i of o.cs) for (let k = 0; k < 8; k++) { const j = i + monde.voisin[k]; if (monde.proprio[j] === o.org.id) monde.D[arete(monde, i, k)] = f(i, j); } };
      tenir(a, () => 200);
      tenir(b, (i, j) => ((i === i0 && j === j0) || (i === j0 && j === i0) ? 40 : 22));
      monde.tic = 9;
      tissusPassifs(monde);
      const gaines = o => o.cs.filter(i => monde.typeTissu[i] === 6).length;
      assert.deepEqual([gaines(a), gaines(b)], [9, 2], `${c} : gaines des deux plaques`);
      assert.deepEqual(b.cs.filter(i => monde.typeTissu[i] === 6), [i0, j0], `${c} : les deux bouts de l'arête à D = 40`);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
});

// Décision 84 (b) du J3 (m4 de contre-c1e) : la branche « c1b » de gaine-candidat.mjs (la règle de C1b, |Qm[S]| > 0,1 ou
// D > 25, base des tableaux de lot-c1.md § 13 et § 14) est retirée de l'outil : plus aucun essai ne la jouait à la tête.
// Une copie dont tissu.js est celui de e918a6e (règle de C1b, lu par git show) est refusée (code 1, texte attendu non
// trouvé), sans être touchée ; la colonne (i) du § 14.2 se rejoue avec l'outil de d78e196 (errata du § 14.2). Mutation qui
// fait échouer l'essai : la branche « c1b » gardée.
test('fumée : tools/sondes/gaine-candidat.mjs (décision 84 b) refuse une copie à la règle de C1b (tissu.js de e918a6e) : la branche « c1b » est retirée', () => {
  const ancien = spawnSync('git', ['show', 'e918a6e:src/logique/tissu.js'], { cwd: RACINE, encoding: 'utf8' });
  assert.equal(ancien.status, 0, ancien.stderr);
  assert.match(ancien.stdout, /Qm0\[e\] \* iQ/, 'tissu.js de e918a6e porte la règle de C1b');
  for (const c of ['i', 'ii', 'iii']) {
    const d = mkdtempSync(join(tmpdir(), `gaine-c1b-${c}-`));
    try {
      mkdirSync(join(d, 'src/logique'), { recursive: true });
      const f = join(d, 'src/logique/tissu.js');
      writeFileSync(f, ancien.stdout);
      const r = noeud(['tools/sondes/gaine-candidat.mjs', d, c]);
      assert.equal(r.status, 1, `${c} : une base « c1b » est refusée (${r.stdout.trim()})`);
      assert.equal(readFileSync(f, 'utf8'), ancien.stdout, `${c} : la copie n'est pas touchée`);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
});

// Décision 81 (b) du J3 (tâche C1e) : les sondes de la tâche C1b (lot-c1.md § 10.5 : mesures-j304, grenier, grenier2,
// blocage et blocage2), retrouvées au scratchpad, versées au dépôt en un outil, tools/sondes/tissus-c1b.mjs. L'essai lit
// la forme de ce qu'il rend (--json) et son code de sortie (2 sur un usage faux), pas la mesure. Mutations qui le font
// échouer : la sonde absente ; un mode oublié de « tout » ; un champ ôté d'une ligne ; un mode inconnu accepté.
test('fumée : tools/sondes/tissus-c1b.mjs (décision 81 b) rejoue les sondes de C1b : front mince, front épais et bande nourrie (j304), bandes du grenier, blocage du périssable', { timeout: 180000 }, () => {
  const r = noeud(['tools/sondes/tissus-c1b.mjs', RACINE, 'tout', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r), par = m => l.filter(x => x.mode === m);
  assert.deepEqual([...new Set(l.map(x => x.mode))], ['j304', 'grenier', 'grenier2', 'blocage', 'blocage2']);
  const j = par('j304');
  assert.deepEqual(j.map(x => x.partie), ['a', 'b', 'b', 'b', 'b', 'c']);
  assert.ok(entierTic(j[0].demande, 600) && entierTic(j[0].cuirasses, 600) && j[0].types.length === 6);
  assert.deepEqual(j.slice(1, 5).map(x => x.epaisseur), [1, 2, 3, 5]);
  for (const x of j.slice(1, 5)) assert.ok(Number.isInteger(x.contact) && Number.isInteger(x.cuirasses) && x.Q.length === x.contact && x.Q.every(Number.isFinite));
  assert.ok(entierTic(j[5].premiereGaine, 300) && Number.isInteger(j[5].gaines) && Number.isFinite(j[5].Dmax) && Number.isFinite(j[5].usageMin));
  const g = par('grenier');
  assert.deepEqual(g.map(x => x.t), Array.from({ length: 14 }, (_, k) => 50 * k + 9));
  for (const x of g) assert.ok(x.usage.length === 8 && x.usage.every(Number.isFinite) && Number.isFinite(x.m) && Array.isArray(x.repu));
  const g2 = par('grenier2');
  assert.equal(g2.length, 11);
  assert.ok(Number.isInteger(g2[0].gisement) && Number.isFinite(g2[10].maxU));
  for (const x of g2.slice(1, 10)) assert.ok(x.usage.length === 8 && x.m.length === 8 && x.tresor.length === 2);
  const b = par('blocage');
  assert.deepEqual(b.map(x => x.perteP), [0, 0.0174]);
  for (const x of b) assert.ok(entierTic(x.premier, 3000) && entierTic(x.tous, 3000) && Number.isFinite(x.ratio));
  const b2 = par('blocage2');
  assert.deepEqual(b2.map(x => x.t), [250, 500, 750, 1000, 1250, 1500]);
  for (const x of b2) for (const k of ['n', 'm', 'phiP', 'sP', 'chanP', 'manque', 'solP', 'provP']) assert.ok(Number.isFinite(x[k]), `t ${x.t} : ${k}`);
  const texte = noeud(['tools/sondes/tissus-c1b.mjs', RACINE, 'j304']);
  assert.equal(texte.status, 0, texte.stderr);
  assert.match(texte.stdout.split('\n')[0], /^\(a\) front mince : demande au tic -?\d+, les 6 cuirasses au tic -?\d+/);
  assert.equal(noeud(['tools/sondes/tissus-c1b.mjs', RACINE, 'nulle-part']).status, 2);
  assert.equal(noeud(['tools/sondes/tissus-c1b.mjs', RACINE, 'j304', '--inconnu']).status, 2);
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d91b-corrections.md,
// mineur 1 : la sonde du cran que lot-d91b.md cite n'était pas rejouable (son patch d'objectifs.js avait disparu avec la
// copie jetable). Le patch reconstruit par la contre-épreuve (bloc-notes ccorr/poser-sondes.py et sonde-cran-moi.mjs, sur
// une copie à 4ba0478) est versé sous tools/sondes/sonde-cran-d91b.mjs (décision 78 f du J3) : poserSonde(texte) pose le
// patch dans le texte d'objectifs.js (chaque motif une fois, sinon une erreur), et la ligne de commande le pose dans une
// copie jetable puis joue J2-07 au Détour (variante avec) graine par graine. La fumée lit la pose sur un texte qui porte
// les deux motifs, le refus d'un texte qui ne les porte pas (ou qui la porte déjà), et les codes de sortie (usage, dépôt
// lui-même refusé). Mutations qui la font échouer : un motif oublié ; le dépôt accepté.
test('fumée : tools/sondes/sonde-cran-d91b.mjs (décision 93 c du J2, contre-d91b-corrections mineur 1) pose le patch de la sonde du cran, refuse un objectifs.js sans ses motifs et le dépôt lui-même', async () => {
  const chemin = new URL('../tools/sondes/sonde-cran-d91b.mjs', import.meta.url);
  const { poserSonde, MOTIFS_SONDE } = await import(chemin.href);
  assert.ok(Array.isArray(MOTIFS_SONDE) && MOTIFS_SONDE.length === 2);
  const texte = `// avant\n${MOTIFS_SONDE[0]}  return 0;\n}\nfunction f() {\n  if (x) {\n${MOTIFS_SONDE[1]}  return apres;\n}\n`;
  const pose = poserSonde(texte);
  assert.match(pose, /globalThis\.__sonde/); assert.match(pose, /function estimerRelieBase\(monde, L, ob, o, c, H, forcer\) \{/);
  assert.match(pose, /if \(forcer\) apres = 1;/);
  assert.throws(() => poserSonde(pose), /motif/, 'une seconde pose est refusée');
  // Refondu une fois, avant le code : objectifs.js d'aujourd'hui porte encore les deux motifs (le cran y est valu depuis
  // 4ba0478), si bien que la pose ne le refuse pas ; la ligne de commande refuse une copie qui n'est pas à 4ba0478. Forme
  // d'avant :
  //   assert.throws(() => poserSonde(readFileSync(new URL('../src/logique/lieux/objectifs.js', import.meta.url), 'utf8')), /motif/, 'objectifs.js d\'aujourd\'hui : refusé');
  for (const m of MOTIFS_SONDE) assert.throws(() => poserSonde(texte.replace(m, '')), /motif/, `sans le motif ${JSON.stringify(m)} : refusé`);
  assert.equal(noeud(['tools/sondes/sonde-cran-d91b.mjs']).status, 2, 'usage');
  assert.equal(noeud(['tools/sondes/sonde-cran-d91b.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/sonde-cran-d91b.mjs', RACINE, '--graines=x']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I2 : le script des mutations dont lot-i2.md cite les résultats
// (tools/sondes/mutations-i2.mjs, sur le modèle de mutations-i1.mjs).
test('fumée : tools/sondes/mutations-i2.mjs (lot I2) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i2.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (forme de 06cfb7a : « ['G1', 'J1', 'A1', 'T1', 'T2', 'T3', 'F1', 'F2', 'L1', 'L2'] » ; les corrections après la
  // contre-épreuve d'I2 ajoutent T4 (m1), F3 et F4 (m2), F5 (m3) et L3 (D1), sans rien ôter)
  assert.deepEqual(l.map(x => x.id), ['G1', 'J1', 'A1', 'T1', 'T2', 'T3', 'T4', 'F1', 'F2', 'F3', 'F4', 'F5', 'L1', 'L2', 'L3']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i2.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i2.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i2.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I2b : le script des mutations dont lot-i2b.md cite les résultats
// (tools/sondes/mutations-i2b.mjs, sur le modèle de mutations-i2.mjs). Mutations qui doivent faire échouer l'essai : une
// mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté. Corrections après la
// contre-épreuve d'I2b : neuf mutations de plus (D1, D2, N3, N5, P1, G1, G2, A1, T1), celles que lot-i2b.md § 7 cite
// (forme d'avant de la liste attendue : de 'C1' à 'F1', 13 identifiants).
test('fumée : tools/sondes/mutations-i2b.mjs (lot I2b) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i2b.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['C1', 'C2', 'C3', 'H1', 'H2', 'H3', 'O1', 'O2', 'V1', 'E1', 'E2', 'E3', 'F1', 'D1', 'D2', 'N3', 'N5', 'P1', 'G1', 'G2', 'A1', 'T1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i2b.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i2b.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i2b.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Lot C3 (décision 78 f) : la sonde des deux cœurs du test du § 4 (J3-08, point 3, variante c ; lot-c3.md), dont le
// rapport cite les tics « trésor plein » et « repu » de chaque cœur selon la taille du disque et la place du second cœur.
// Mutations qui doivent faire échouer l'essai : la sonde absente ; une ligne sans ses champs ; le second cœur oublié (un
// seul cœur jugé) ; un usage faux accepté.
test('fumée : tools/sondes/deux-coeurs-c3.mjs (lot C3, J3-08 point 3 c) rend, par disque, décalage et graine, les tics du trésor plein et du repu de chaque cœur', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/deux-coeurs-c3.mjs', RACINE, '--cellules=200', '--decalages=4', '--graines=1', '--tics=900', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.cellules, x.decalage, x.graine]), [[200, 4, 1]]);
  const [x] = l;
  for (const k of ['plein', 'repu', 'ecart']) assert.ok(Array.isArray(x[k]) && x[k].length === 2 && x[k].every(Number.isInteger), `${k} : ${x[k]}`);
  assert.ok(x.plein.every(t => t > 0 && t <= 900), `trésors pleins avant 900 tics : ${x.plein}`);
  assert.deepEqual(x.ecart, x.repu.map((t, h) => t < 0 ? -1 : t - x.plein[h]));
  assert.equal(noeud(['tools/sondes/deux-coeurs-c3.mjs', RACINE, '--decalages=0']).status, 2);
  assert.equal(noeud(['tools/sondes/deux-coeurs-c3.mjs', RACINE, '--inconnu']).status, 2);
});

test('fumée : tools/cout-depart.mjs (lot C3, J3-11) mesure, dans un Worker, le chargement d\'un départ pré-simulé et les mêmes tics joués en direct, entrelacés, et rend la charge, la voie et le verdict', { timeout: 120000 }, () => {
  const r = noeud(['tools/cout-depart.mjs', RACINE, '--tics=60', '--mesures=1', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const [x] = lignesJson(r);
  assert.equal(x.tics, 60);
  assert.equal(x.worker, true, 'mesuré dans un Worker (node:worker_threads)');
  for (const k of ['chargement', 'direct']) assert.ok(Array.isArray(x[k]) && x[k].length === 1 && x[k].every(v => v > 0), `${k} : ${x[k]}`);
  for (const k of ['medianeChargement', 'medianeDirect', 'ratio', 'charge']) assert.ok(typeof x[k] === 'number' && Number.isFinite(x[k]), `${k} : ${x[k]}`);
  assert.ok(x.voie === 2 || x.voie === 4, `voie ${x.voie} (2 : charge ≤ 1,5 ; 4 : publié sans verdict)`);
  assert.ok(['passe', 'echoue', 'sans verdict'].includes(x.verdict));
  assert.ok(['passe', 'echoue'].includes(x.gardeFou), 'le garde-fou de la voie 3 se juge à toute charge');
  assert.equal(x.empreintesEgales, true, 'le chargement et la partie en direct finissent au même état');
  assert.equal(noeud(['tools/cout-depart.mjs', RACINE, '--tics=1201']).status, 2);
  assert.equal(noeud(['tools/cout-depart.mjs', RACINE, '--inconnu']).status, 2);
});

// J3-13 (a), lot C4 : tools/tests-fil.mjs lance chaque fichier d'essais dans un Worker de node:worker_threads, recueille
// le TAP et compte les essais et les échecs ; --comparer joue aussi les mêmes fichiers par `node --test` (le fil
// principal, comme npm test) et compare les comptes.
test('fumée : tools/tests-fil.mjs (lot C4, J3-13 a) joue chaque fichier dans un Worker, compte essais et échecs, et compare au fil principal', { timeout: 180000 }, () => {
  const dossier = mkdtempSync(join(tmpdir(), 'tests-fil-'));
  try {
    const bon = join(dossier, 'bon.test.mjs'), rate = join(dossier, 'rate.test.mjs');
    writeFileSync(bon, "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { isMainThread } from 'node:worker_threads';\n"
      + "test('un', () => assert.equal(1, 1));\ntest('deux', () => assert.ok(true));\ntest('dans le fil', () => assert.equal(isMainThread, false));\n");
    writeFileSync(rate, "import test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('passe', () => {});\ntest('rate', () => assert.equal(1, 2));\n");
    const r = noeud(['tools/tests-fil.mjs', '--fichiers', `${bon},${rate}`, '--json']);
    assert.equal(r.status, 1, 'un échec : code 1');
    const [x] = lignesJson(r);
    assert.equal(x.fichiers.length, 2);
    const parNom = Object.fromEntries(x.fichiers.map(f => [f.fichier.split(/[\\/]/).pop(), f]));
    assert.deepEqual([parNom['bon.test.mjs'].tests, parNom['bon.test.mjs'].pass, parNom['bon.test.mjs'].fail, parNom['bon.test.mjs'].code], [3, 3, 0, 0]);
    assert.deepEqual([parNom['rate.test.mjs'].tests, parNom['rate.test.mjs'].pass, parNom['rate.test.mjs'].fail, parNom['rate.test.mjs'].code], [2, 1, 1, 1]);
    assert.deepEqual([x.total.tests, x.total.pass, x.total.fail], [5, 4, 1]);
    assert.deepEqual(x.echecs.map(e => e.essai), ['rate']);
    // --comparer : le même compte par `node --test` sur le fil principal (sauf l'essai qui veut un fil : 1 échec de plus)
    const c = noeud(['tools/tests-fil.mjs', '--fichiers', bon, '--comparer', '--json']);
    const [y] = lignesJson(c);
    assert.deepEqual([y.total.tests, y.total.fail], [3, 0]);
    assert.deepEqual([y.principal.tests, y.principal.fail], [3, 1], 'sur le fil principal, isMainThread est vrai');
    assert.equal(y.memeNombre, true);
    assert.equal(c.status, 1, 'un échec sur le fil principal : code 1');
    // tout le dépôt par défaut ; une option inconnue : code 2
    assert.equal(noeud(['tools/tests-fil.mjs', '--inconnu']).status, 2);
    assert.equal(noeud(['tools/tests-fil.mjs', '--fichiers', join(dossier, 'absent.test.mjs')]).status, 2);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('fumée : tools/perf.mjs --fil (lot C4, J3-14 c) : le rapport des temps du tic Worker / fil principal sur grandCorps, paires entrelacées, cellules comptées, refus sous 4 900', { timeout: 180000 }, () => {
  const r = noeud(['tools/perf.mjs', '--fil', '--scene', 'grandCorps', '--K', '2', '--cellules', '5000', '--chauffe', '3', '--tics', '4', '--executions', '2']);
  assert.equal(r.status, 0, r.stderr);
  const [m] = lignesJson(r);
  assert.equal(m.mesure, 'J3-14 (c) : tic au Worker (node:worker_threads) / tic au fil principal');
  assert.deepEqual(m.scene, { scene: 'grandCorps', K: 2, cellules: 5000, graine: 1 });
  assert.deepEqual([m.chauffe, m.tics, m.executions], [3, 4, 2]);
  assert.equal(m.series.length >= 1, true);
  const s = m.series[0];
  assert.equal(s.paires.length, 2);
  assert.deepEqual(s.paires.map(p => p.ordre), ['local→fil', 'fil→local'], "l'ordre alterne d'une paire à l'autre");
  for (const p of s.paires) {
    for (const k of ['fil', 'local']) {
      assert.equal(p[k].tics, 4, 'les tics mesurés');
      assert.ok(p[k].cellules >= 4900, 'au moins 4 900 cellules vivantes');
      assert.ok(p[k].moyenne > 0 && p[k].murale > 0);
    }
    assert.ok(Math.abs(p.rapport - p.fil.moyenne / p.local.moyenne) < 1e-9);
  }
  assert.ok(s.mediane > 0);
  assert.equal(typeof m.charge.avant, 'number');
  assert.ok(['tenu sous charge', 'au directeur', 'plafond de vitesse', 'sans verdict'].includes(m.verdict), m.verdict);
  assert.equal(m.note, 'sous charge, sans valeur de coût');
  // moins de 4 900 cellules vivantes : la mesure est refusée (code 1)
  const petit = noeud(['tools/perf.mjs', '--fil', '--scene', 'grandCorps', '--K', '2', '--cellules', '1000', '--chauffe', '1', '--tics', '1', '--executions', '1']);
  assert.equal(petit.status, 1);
  assert.match(petit.stderr, /refusée/);
  // une autre scène : refusée (code 2)
  assert.equal(noeud(['tools/perf.mjs', '--fil', '--scene', 'gelose']).status, 2);
});

test('fumée : tools/cout-tic.mjs et tools/cout-entrelace.mjs --scene grandCorps|reference (lot C4, J3-15 a) : le tic d\'un arbre donné, puis deux arbres alternés et le surcoût', { timeout: 180000 }, () => {
  // un arbre : la scène grandCorps bâtie avec les primitives de l'arbre (--racine), le temps de avancer(monde) par tic
  const t = noeud(['tools/cout-tic.mjs', '--racine', RACINE, '--scene', 'grandCorps', '--K', '2', '--cellules', '5000', '--chauffe', '1', '--tics', '3']);
  assert.equal(t.status, 0, t.stderr);
  const [m] = lignesJson(t);
  assert.equal(m.scene, 'grandCorps');
  assert.equal(m.K, 2);
  assert.equal(m.tics, 3);
  assert.ok(m.cellules >= 4900, 'au moins 4 900 cellules');
  assert.ok(m.moy > 0 && m.p99 >= m.moy * 0 && m.pire >= m.p99);
  const r = noeud(['tools/cout-tic.mjs', '--racine', RACINE, '--scene', 'reference', '--chauffe', '1', '--tics', '2']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(lignesJson(r)[0].K, 1);
  // deux arbres (ici le même) alternés : la dernière ligne porte le surcoût, le seuil et le verdict
  const e = noeud(['tools/cout-entrelace.mjs', '--base', RACINE, '--scene', 'grandCorps', '--essais', '2', '--tics', '2', '--chauffe', '1']);
  assert.equal(e.status, 0, e.stderr);
  const fin = JSON.parse(e.stdout.trim().split('\n').pop());
  assert.equal(fin.mesure, 'J3-15 (a) : surcoût moyen du tic, autre / base − 1');
  assert.equal(fin.seuil, 0.10);
  assert.equal(fin.essais, 2);
  assert.equal(fin.series.length >= 1, true);
  assert.equal(fin.series[0].base.length, 2);
  assert.equal(typeof fin.surcout, 'number');
  assert.ok(['tenu', 'dépassé', 'sans verdict'].includes(fin.verdict));
  assert.equal(fin.note, 'sous charge');
  const k1 = noeud(['tools/cout-entrelace.mjs', '--base', RACINE, '--scene', 'reference-tic', '--essais', '1', '--tics', '2', '--chauffe', '1']);
  assert.equal(k1.status, 0, k1.stderr);
  assert.equal(JSON.parse(k1.stdout.trim().split('\n').pop()).seuil, 0.02);
});

// Décisions 78 (f) et 86 (j) du J3, lot E2 : le script des mutations dont lot-e2.md cite les résultats
// (tools/sondes/mutations-e2.mjs, sur le modèle de mutations-e1.mjs), dont la mutation nommée par la partie 3 § 6.1
// (« E2, revérification au paiement ôtée », X1). Hors réseau : --verifier compte chaque motif dans les sources (1 attendu),
// sans rien muter. Mutations qui doivent faire échouer l'essai : le script absent ; une mutation ôtée de la liste ; un motif
// qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-e2.mjs (lot E2) porte X1 à X17, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e2.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), Array.from({ length: 17 }, (_, k) => `X${k + 1}`));
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-e2.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e2.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e2.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e2.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot E4 : le script des mutations dont lot-e4.md cite les résultats
// (tools/sondes/mutations-e4.mjs, sur le modèle de mutations-e2.mjs), dont la mutation nommée par la partie 3 § 6.1
// (« E4, maturité qui baisse sous Nourrir d'abord », M1). Hors réseau : --verifier compte chaque motif dans les sources
// (1 attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : le script absent ; une mutation ôtée de la
// liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux accepté.
// (refondu au lot E4b, qui complète la sonde de M13 à M26 : les points 98 a, g à j, la Citerne fu × 1,2, la Bouche et
// les mineurs m1 à m4 de contre-e2.md (97 i). Forme d'avant : « porte M1 à M12 » et
// « assert.deepEqual(l.map(x => x.id), Array.from({ length: 12 }, …)) ».)
test('fumée : tools/sondes/mutations-e4.mjs (lots E4 et E4b) porte M1 à M26, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e4.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), Array.from({ length: 26 }, (_, k) => `M${k + 1}`));
  assert.match(l[0].nom, /maturité qui baisse sous Nourrir d'abord/);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-e4.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e4.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e4.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e4.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot E4c (décision 100 g) : le script des mutations dont lot-e4c.md cite les
// résultats (tools/sondes/mutations-e4c.mjs, sur le modèle de mutations-e4.mjs) : CB2, CB3 et CB6 de contre-e4b.md, que
// prennent les deux essais manquants, et C1 à C10, la Citerne C × 4 (décision 100 c). Hors réseau : --verifier compte
// chaque motif dans les sources (1 attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : le script
// absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux
// accepté.
test('fumée : tools/sondes/mutations-e4c.mjs (lot E4c) porte CB2, CB3, CB6 et C1 à C10, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e4c.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // refondu après contre-e4c.md (m1 : X4 à X8, les lectures de facteurC sans essai, ajoutées à la sonde ; le nom de l'essai
  // est inchangé) ; forme d'avant : « assert.deepEqual(l.map(x => x.id), ['CB2', 'CB3', 'CB6', ...Array.from({ length: 10 },
  // (_, k) => `C${k + 1}`)]); »
  assert.deepEqual(l.map(x => x.id), ['CB2', 'CB3', 'CB6', ...Array.from({ length: 10 }, (_, k) => `C${k + 1}`), 'X4', 'X5', 'X6', 'X7', 'X8']);
  assert.match(l[0].nom, /antibiotique/);
  for (const x of l.slice(13)) assert.match(x.nom, /m1 de contre-e4c/, x.id);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-e4c.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e4c.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e4c.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e4c.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Lot E4 du J3 : la sonde des scores des sites (tools/sondes/scores-e4.mjs), dont lot-e4.md cite les relevés (§ 5).
// Fumée : 600 tics de la scène de référence à l'acte II rendent une ligne JSON de la forme attendue ; un usage faux rend 2.
test('fumée : tools/sondes/scores-e4.mjs (lot E4) rend une ligne JSON par graine et refuse un usage faux', () => {
  const r = noeud(['tools/sondes/scores-e4.mjs', '--graines=7', '--tics=600', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [l] = lignesJson(r);
  assert.equal(l.graine, 7); assert.equal(l.tics, 600);
  for (const k of ['nes', 'premierMur', 'mursFin', 'src', 'pont', 'moy', 'cellules']) assert.ok(k in l, k);
  assert.equal(noeud(['tools/sondes/scores-e4.mjs', '--inconnu']).status, 2);
});

// Lot E4b du J3 (décision 98 a ; décisions 78 f et 86 j) : la sonde de la maturité des sites sur la scène de référence
// de l'acte II avec son joueur scripté (tools/sondes/maturite-e4b.mjs), dont lot-e4b.md cite les relevés. Fumée : 600
// tics d'une graine rendent une ligne JSON de la forme attendue et le résumé ; le rejeu au seuil du jeu (0,5) s'accorde
// au premier siteMur ; un usage faux rend 2.
test('fumée : tools/sondes/maturite-e4b.mjs (lot E4b) rend une ligne JSON par graine, le résumé, et refuse un usage faux', () => {
  const r = noeud(['tools/sondes/maturite-e4b.mjs', '--graines=3', '--tics=600', '--seuils=0.5,0.3', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [l, fin] = lignesJson(r);
  assert.equal(l.graine, 3); assert.equal(l.tics, 600);
  for (const k of ['cellules', 'nes', 'premierMur', 'typeMur', 'premierRejoue', 'accord', 'src']) assert.ok(k in l, k);
  assert.deepEqual(Object.keys(l.premierRejoue).sort(), ['0.3', '0.5']);
  assert.equal(l.accord, true, 'le rejeu au seuil 0,5 retrouve le premier siteMur du jeu');
  assert.deepEqual(Object.keys(fin.resume).sort(), ['avant', 'graines', 'mur', 'parSeuil']);
  assert.equal(fin.resume.graines, 1);
  assert.equal(noeud(['tools/sondes/maturite-e4b.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/maturite-e4b.mjs', '--seuils=x']).status, 2);
});

// Lot R1 du J3 (partie 2 § 5.1, J3-23 b) : tools/perf.mjs --rivales, le coût de la décision des rivales à trois souches
// (joueur, Azur et Carmin de 5 000 cellules chacune, scène dessinée), par rivale et pour les deux rivales au même tic
// (deciderRivales), entrelacé avec la décision d'Azur seule à l'acte I sur la même scène (Carmin ôtée), garde-fou sans
// seuil (reprise, M6). Le raid et le Front commun n'existent pas avant R9 et R5 : la sortie le dit (raid, frontCommun à
// false) ; le critère est remesuré à R9. Verdict : seulement si la charge relevée avant et après est ≤ 1,5 (voie 2 du
// § 2.1), sinon null (voie 4, « sous charge »). Fumée sur peu de décisions : forme de la ligne, pas une mesure. Mutations
// qui doivent faire échouer : une rivale manquante ; les cellules de Carmin non comptées ; le verdict rendu sous charge ;
// l'option inconnue acceptée ; (après la contre-épreuve, m3) les deux mondes laissés à l'acte 0 (forme d'avant : l'acte
// n'était ni posé ni rendu ; le témoin s'appelait « à l'acte I » sans l'être).
test('fumée : tools/perf.mjs --rivales (lot R1, J3-23 b) : coût par rivale et des deux au même tic à trois souches, rapport à Azur seule à l\'acte I, charge et voie', { timeout: 300000 }, () => {
  const r = noeud(['tools/perf.mjs', '--rivales', '--decisions', '60', '--executions', '1'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.match(l.mesure, /J3-23 \(b\)/);
  assert.equal(l.souches, 3); assert.equal(l.raid, false); assert.equal(l.frontCommun, false);
  for (const o of ['joueur', 'azur', 'carmin']) assert.ok(l.cellules[o] >= 4900, `${o} : ${l.cellules[o]} cellules`);
  assert.deepEqual(l.rivales.map(x => x.souche), [2, 3]);
  for (const x of [...l.rivales, l.deuxMemeTic, l.azurSeuleActeI]) for (const k of ['moyenneMs', 'p99Ms', 'pireMs']) assert.ok(Number.isFinite(x[k]) && x[k] > 0, `${k} : ${JSON.stringify(x)}`);
  assert.ok(l.rivales.every(x => x.decisions === 10), 'les 50 premières décisions de chauffe ôtées');
  assert.ok(Number.isFinite(l.rapportAzur) && l.rapportAzur > 0);
  assert.equal(l.acte, 2, 'la scène à trois souches est à l\'acte II'); assert.equal(l.azurSeuleActeI.acte, 1, 'le témoin est à l\'acte I');
  assert.equal(l.charge.length, 2);
  const calme = Math.max(...l.charge) <= 1.5;
  assert.equal(l.voie, calme ? 2 : 4);
  if (calme) assert.equal(typeof l.verdict, 'boolean'); else assert.equal(l.verdict, null, 'sous charge : aucun verdict');
  assert.equal(noeud(['tools/perf.mjs', '--rivales', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot R1 : le script des mutations dont lot-r1.md cite les résultats
// (tools/sondes/mutations-r1.mjs, sur le modèle de mutations-e2.mjs). La partie 2 § 6.1 ne nomme aucune mutation pour R1 ;
// N1 à N13 portent sur les poids à trois souches, adversairesDe, l'Humeur nulle entre rivales, le sort d'une autre
// rivale, les candidats par adversaire et vigilance ; N14 (après la contre-épreuve, MD de contre-r1.md) sur l'ordre du
// sort quand la rivale tient des cœurs de plusieurs adversaires. Hors réseau : --verifier compte chaque motif dans les
// sources (1 attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : le script absent ; une mutation ôtée
// de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux accepté. Forme d'avant (lot
// R1) : la liste attendue était N1 à N13 (`length: 13`), le nom de l'essai disait « porte N1 à N13 ».
test('fumée : tools/sondes/mutations-r1.mjs (lot R1) porte N1 à N13, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), Array.from({ length: 14 }, (_, k) => `N${k + 1}`), 'N1 à N13, puis N14 (contre-r1.md, m1)');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r1.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r1.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r1.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r1.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Lot R2 du J3 (Carmin) : les mutations du lot (tools/sondes/mutations-r2.mjs, sur le modèle de mutations-r1.mjs ; la
// partie 2 § 6.1 nomme « plafond fini pour Carmin », Q1) et la sonde de jeu dont lot-r2.md cite les chiffres
// (tools/sondes/carmin-r2.mjs ; décisions 78 f et 86 j). Hors réseau : --verifier compte chaque motif dans les sources (1
// attendu), sans rien muter ; la sonde joue une graine, 60 tics. Mutations qui doivent faire échouer l'essai : un script
// absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux
// accepté ; la sonde qui ne pose plus Carmin (pouls de 60 tics) ou ne rend plus son bilan.
// Forme d'avant (lot R2) : la liste attendue était Q1 à Q7 (`length: 7`) ; MD s'y ajoute au lot R3 (décision 102 i,
// mineur m1 de contre-r2.md), le nom de l'essai n'a pas changé.
test('fumée : tools/sondes/mutations-r2.mjs (lot R2) porte Q1 à Q7, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r2.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), [...Array.from({ length: 7 }, (_, k) => `Q${k + 1}`), 'MD'], 'Q1 à Q7, puis MD (contre-r2.md, m1)');
  assert.match(l[0].nom, /plafond fini pour Carmin/, 'Q1 : la mutation nommée par la partie 2 § 6.1');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r2.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r2.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r2.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r2.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

test('fumée : tools/sondes/carmin-r2.mjs (lot R2) joue une graine de duelMiroir avec Carmin et rend une ligne par graine et un bilan', () => {
  const r = noeud(['tools/sondes/carmin-r2.mjs', '--graines', '1-1', '--tics', '60', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [g, b] = lignesJson(r);
  assert.equal(g.graine, 1); assert.equal(g.tics, 60);
  assert.equal(g.marquerRivale, true); assert.equal(g.periode2, 30, 'Carmin bat à 30 tics');
  for (const c of ['cellules1', 'cellules2', 'biomasse1', 'biomasse2', 'part1', 'tresorMax2', 'actions2', 'morsuresSurJoueur', 'empreinte']) assert.equal(typeof g[c], 'number', c);
  assert.equal(b.bilan, true); assert.equal(b.graines, 1);
  for (const c of ['partJoueur', 'victoiresCarmin', 'carminEteinte', 'tresorMax2', 'actions2']) assert.equal(typeof b[c], 'number', c);
  assert.equal(noeud(['tools/sondes/carmin-r2.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-r2.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-r2.mjs', '--depot', '/nulle/part']).status, 2);
});

// Lot R2 du J3 : la sonde de la scène à trois souches avec la vraie Carmin (tools/sondes/trois-souches-carmin.mjs ;
// lot-r2.md § 4 en cite les chiffres ; décisions 78 f et 86 j). Mutations qui doivent faire échouer l'essai : le script
// absent ; Carmin non posée par marquerRivale (pouls de 60 tics) ; le bilan ou un usage faux accepté.
test('fumée : tools/sondes/trois-souches-carmin.mjs (lot R2) joue la scène à trois souches avec Carmin au pouls de 30 tics', () => {
  const r = noeud(['tools/sondes/trois-souches-carmin.mjs', '--tics', '60', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [l, b] = lignesJson(r);
  assert.equal(l.graine, 1); assert.equal(l.cx, 87); assert.equal(l.cy, 68);
  assert.equal(l.periodeCarmin, 30, 'Carmin posée par marquerRivale');
  assert.equal(l.decisions, 12, 'deux rivales, six décisions chacune en 60 tics');
  for (const c of ['morsuresSurRivale', 'sortsSurRivale', 'coupesSurRivale']) assert.equal(typeof l[c], 'number', c);
  assert.equal(l.cellules.length, 3); assert.equal(typeof l.assertion, 'boolean');
  assert.equal(b.bilan, true); assert.equal(b.parties, 1);
  assert.equal(noeud(['tools/sondes/trois-souches-carmin.mjs', '--positions', '0,0']).status, 2);
  assert.equal(noeud(['tools/sondes/trois-souches-carmin.mjs', '--inconnu']).status, 2);
});

// Lot R3 du J3 (le Lichen) : les mutations du lot (tools/sondes/mutations-r3.mjs, sur le modèle de mutations-r2.mjs ; la
// partie 2 § 6.1 nomme « Morsure du Lichen gardée », L1) et la sonde de jeu dont lot-r3.md cite les chiffres
// (tools/sondes/lichen-r3.mjs ; décisions 78 f et 86 j). Hors réseau : --verifier compte chaque motif dans les sources (1
// attendu), sans rien muter ; la sonde joue une graine, 130 tics (une décision de pouls du Lichen au tic 122).
// Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se
// trouve plus ; le dépôt lui-même accepté ; un usage faux accepté ; la sonde qui ne pose plus le Lichen (pouls de 60
// tics), plus la lumière (aucun sucre) ou ne rend plus son bilan.
test('fumée : tools/sondes/mutations-r3.mjs (lot R3) porte L1 à L17, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r3.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (refondu aux corrections de contre-r3 : L18 à L21 ajoutées, les mutations C2, C5, C7 et M1 de la contre-épreuve ;
  // forme d'avant : « Array.from({ length: 17 }, (_, k) => `L${k + 1}`) » ; puis au lot R34b : L22 à L28, décision 104 a,
  // b et g ; forme d'avant : « Array.from({ length: 21 }, (_, k) => `L${k + 1}`) »)
  assert.deepEqual(l.map(x => x.id), Array.from({ length: 28 }, (_, k) => `L${k + 1}`));
  assert.match(l[11].nom, /zone du gué/, 'L12 : la zone du gué (décision 104 a ; avant, le seuil de calibre de la veine)');
  assert.ok(l[27].essais.includes('tests/lieux-acte2.test.mjs'), 'L28 (décision 104 g) joue J3-60 (2)');
  assert.match(l[0].nom, /Morsure du Lichen gardée/, 'L1 : la mutation nommée par la partie 2 § 6.1');
  assert.match(l[20].nom, /commande couper/, 'L21 : la commande couper atteint la coupe du gué (M1 de contre-r3)');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r3.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r3.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r3.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r3.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

test('fumée : tools/sondes/lichen-r3.mjs (lot R3) joue une graine de duelMiroir contre le Lichen et rend une ligne par graine et un bilan', () => {
  const r = noeud(['tools/sondes/lichen-r3.mjs', '--graines', '1-1', '--tics', '130', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [g, b] = lignesJson(r);
  assert.equal(g.graine, 1); assert.equal(g.tics, 130);
  assert.equal(g.lichen, true); assert.equal(g.periode2, 120, 'le Lichen bat à 120 tics');
  assert.ok(g.sucre2 > 0, `du sucre de lumière : ${g.sucre2}`);
  // (le sucre compté à part égale apporte[0] du monde : la scène n'a pas d'autre apport ; ajout du lot R3, après la
  // première forme de la sonde qui ne rendait que apporte[0] sous le nom sucre2)
  assert.ok(Math.abs(g.apporte - g.sucre2) <= 1e-6, `apporte[0] ${g.apporte}, sucre compté ${g.sucre2}`);
  assert.equal(g.poulsDecisions, 2, 'deux premières décisions de pouls (tics 2 et 122)');
  // (refondu au lot R34b, décision 104 a : plus de seuil de veine ; le seuil de coupe 0,25·Dmax, la zone du gué, les gardes
  // en coupe et en entaille, les pouls où le joueur tient le gué ; forme d'avant : « assert.equal(g.seuilVeine, 1800); »)
  assert.equal(g.seuilCoupe, 900); assert.equal(g.rayonGue, 4);
  for (const c of ['cellules1', 'cellules2', 'biomasse1', 'biomasse2', 'part1', 'coupesGue', 'actionsGue', 'refus2', 'poulsJetonLibre', 'maxDJoueur', 'maxVeinesJoueur', 'morsures2', 'devorer2', 'actions2', 'empreinte',
    'gardesCoupe', 'gardesEntaille', 'poulsGueTenu', 'poulsTenusAgis', 'maxDGue', 'poulsVeineVue']) assert.equal(typeof g[c], 'number', c);
  assert.ok(g.poulsVeineVue <= g.poulsGueTenu, 'la veine vue : un pouls où le joueur tient le gué');
  assert.equal(g.gardesCoupe + g.gardesEntaille, g.coupesGue, 'les gardes : coupes et entailles');
  assert.equal(typeof g.gardee, 'boolean');
  assert.equal(b.bilan, true); assert.equal(b.graines, 1);
  for (const c of ['partJoueur', 'victoiresLichen', 'lichenEteint', 'sucre2', 'coupesGue', 'maxDJoueur', 'grainesAvecVeine', 'poulsJetonLibre', 'morsures2', 'devorer2',
    'gardesCoupe', 'gardesEntaille', 'poulsGueTenu', 'poulsTenusAgis', 'grainesGardees', 'grainesTenues', 'poulsVeineVue']) assert.equal(typeof b[c], 'number', c);
  assert.equal(noeud(['tools/sondes/lichen-r3.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/lichen-r3.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/lichen-r3.mjs', '--tics', '0']).status, 2);
});

// Lot R4 du J3 (le Phage) : les mutations du lot (tools/sondes/mutations-r4.mjs, sur le modèle de mutations-r3.mjs ; la
// partie 2 § 6.1 nomme « f_i ôté de q_e », P1) et la sonde de jeu dont lot-r4.md cite les chiffres
// (tools/sondes/phage-r4.mjs ; décisions 78 f et 86 j). Hors réseau : --verifier compte chaque motif dans les sources (1
// attendu), sans rien muter ; la sonde joue une graine, 240 tics, avec et sans le Sphincter.
// Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se
// trouve plus ; le dépôt lui-même accepté ; un usage faux accepté ; la sonde qui ne lit plus ses lectures (--litterale,
// --sans-facteur) ou ne rend plus son bilan.
test('fumée : tools/sondes/mutations-r4.mjs (lot R4) porte P1 à P16, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r4.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (refondu après contre-r4.md : la forme d'avant, `assert.deepEqual(l.map(x => x.id), Array.from({ length: 16 }, (_, k) =>
  // \`P${k + 1}\`))`, voulait P1 à P16 et rien d'autre ; P17 à P22 s'y ajoutent, l'essai suivant les compte)
  assert.deepEqual(l.slice(0, 16).map(x => x.id), Array.from({ length: 16 }, (_, k) => `P${k + 1}`));
  assert.match(l[0].nom, /f_i ôté de q_e/, 'P1 : la mutation nommée par la partie 2 § 6.1');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r4.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r4.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r4.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r4.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// (ajout après contre-r4.md : les mutations C8 à C11 de la contre-épreuve, qui survivaient, et la mutation qui sépare les
// graines au point 6 (m1) ; chacune est prise par un essai neuf de tests/phage.test.mjs ou tests/rivales-matiere.test.mjs)
test('fumée : tools/sondes/mutations-r4.mjs porte aussi P17 à P22 (contre-r4.md : C8, C9, C10, C11, σ du début, graines du point 6), et P19 joue l\'essai de J3-38 (a)', () => {
  const r = noeud(['tools/sondes/mutations-r4.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (refondu au lot R34b : P23 ajoutée, décision 105 a ; forme d'avant : « assert.deepEqual(l.map(x => x.id),
  // Array.from({ length: 22 }, (_, k) => `P${k + 1}`)) » et « for (const x of l.slice(16)) »)
  assert.deepEqual(l.slice(0, 22).map(x => x.id), Array.from({ length: 22 }, (_, k) => `P${k + 1}`));
  for (const x of l.slice(16, 22)) assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  assert.ok(l[18].essais.includes('tests/rivales-matiere.test.mjs'), 'P19 (fuite de matière) joue J3-38 (a)');
});

// (lot R34b, décision 105 a : l'étiquette × facteurG sur la seule arête fermée ; P5 suit le code neuf, P23 rend la forme
// d'avant, × min(facteurG) sur toute arête, donc × 0,8 sur un Sphincter ouvert)
test('fumée : tools/sondes/mutations-r4.mjs porte aussi P23 (décision 105 a : l\'étiquette × facteurG sur un Sphincter ouvert), et P5 suit le code neuf', () => {
  const r = noeud(['tools/sondes/mutations-r4.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), Array.from({ length: 23 }, (_, k) => `P${k + 1}`));
  assert.match(l[22].nom, /Sphincter ouvert/, 'P23 : la forme d\'avant de la décision 105 (a)');
  for (const x of [l[4], l[22]]) assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
});

test('fumée : tools/sondes/phage-r4.mjs (lot R4) joue une graine de scenePhage, avec et sans Sphincter, et rend une ligne par partie et un bilan', () => {
  const r = noeud(['tools/sondes/phage-r4.mjs', '--graines', '1-1', '--tics', '240', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [t, s, b] = lignesJson(r);
  assert.equal(t.graine, 1); assert.equal(t.sphincter, false); assert.equal(s.sphincter, true); assert.equal(t.tics, 240);
  assert.equal(t.litterale, 0); assert.equal(t.facteurG, 1);
  assert.ok(t.mortsPhage >= 3, `des morts du Phage : ${t.mortsPhage}`);
  assert.ok(t.mortPhageP > 0, 'la ligne « Mort par Phage » compte du P');
  assert.ok(t.pireMatiere <= 1e-12, `matière : ${t.pireMatiere}`);
  for (const c of ['aval', 'avalTic', 'max', 'min', 'ticsHors', 'evenements', 'mortPhageS', 'cellules', 'flux20', 'ms']) assert.equal(typeof t[c], 'number', c);
  assert.equal(b.bilan, true); assert.equal(b.graines, 1);
  for (const c of ['point5', 'avalMaxSphincter', 'temoinAuDessus', 'ticsHors', 'maxIota', 'minIota', 'mortsPhage', 'pireMatiere', 'flux20Temoin', 'flux20Sphincter', 'ms']) assert.equal(typeof b[c], 'number', c);
  const l = lignesJson(noeud(['tools/sondes/phage-r4.mjs', '--graines', '1-1', '--tics', '30', '--litterale', '--sans-facteur', '--json']));
  assert.equal(l[0].litterale, 1); assert.equal(l[0].facteurG, 0, 'les lectures se choisissent');
  assert.equal(noeud(['tools/sondes/phage-r4.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/phage-r4.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/phage-r4.mjs', '--tics', '0']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I3 : le script des mutations dont lot-i3.md cite les résultats
// (tools/sondes/mutations-i3.mjs, sur le modèle de mutations-i2b.mjs). Mutations qui doivent faire échouer l'essai : une
// mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-i3.mjs (lot I3) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i3.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (corrections après contre-i3.md) C4, C5, C6, C9, C10 (les mutations de la contre-épreuve qui survivaient) et N1 (le
  // nom du Phototrophe, m3) s'ajoutent. Refondu une fois ; forme d'avant :
  //   assert.deepEqual(l.map(x => x.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'R1', 'R2', 'R3', 'D1', 'D2']);
  assert.deepEqual(l.map(x => x.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'R1', 'R2', 'R3', 'D1', 'D2',
    'C4', 'C5', 'C6', 'C9', 'C10', 'N1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i3.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i3.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i3.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I3b : le script des mutations dont lot-i3b.md cite les résultats
// (tools/sondes/mutations-i3b.mjs, sur le modèle de mutations-i3.mjs). Mutations qui doivent faire échouer l'essai : une
// mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-i3b.mjs (lot I3b) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i3b.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['X1', 'A1', 'A2', 'T1', 'T2', 'P1', 'P2', 'P3', 'P4', 'G1', 'G2', 'G3', 'O1', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5',
    'W1', 'W2', 'W4', 'L1', 'J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i3b.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i3b.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i3b.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L2 (tâche 1) : la sonde du levier 3 du Dédale (tools/sondes/prix-pas-l2.mjs),
// dont lot-l2-1.md cite les chiffres au directeur. Elle réécrit PRIX_PAS_COEUR dans une copie jetable seulement, puis y
// joue tools/verif-dedale.mjs. Hors réseau : sur une copie de src/, tools/ et package.json dans un dossier temporaire, une
// partie inerte de 60 tics. Mutations qui doivent faire échouer l'essai : le refus du dépôt ôté ; le prix non écrit dans
// la copie ; le prix d'avant mal relu.
test('fumée : tools/sondes/prix-pas-l2.mjs (lot L2) réécrit le prix d\'un pas du cœur dans une copie jetable, y joue le relevé du Dédale, et refuse le dépôt lui-même', { timeout: 180000 }, () => {
  const coeur = readFileSync(join(RACINE, 'src/logique/coeur.js'), 'utf8');
  const d = mkdtempSync(join(tmpdir(), 'prix-pas-'));
  try {
    for (const x of ['src', 'tools']) cpSync(join(RACINE, x), join(d, x), { recursive: true });
    cpSync(join(RACINE, 'package.json'), join(d, 'package.json'));
    const r = noeud(['tools/sondes/prix-pas-l2.mjs', d, '1,5', '--variante', 'inerte', '--graines', '1-1', '--duree', '60', '--json']);
    assert.equal(r.status, 0, r.stderr);
    const l = lignesJson(r);
    assert.deepEqual([l[0].prix, l[0].variante, l[0].graine, l[0].l0, l[0].pas], [1.5, 'inerte', 1, 151, 0]);
    assert.deepEqual([l[1].resume.prix, l[1].resume.prixAvant, l[1].resume.parties], [1.5, 2, 1]);
    assert.match(readFileSync(join(d, 'src/logique/coeur.js'), 'utf8'), /^export const PRIX_PAS_COEUR = 1\.5;$/m, 'la copie porte le prix');
    const deux = lignesJson(noeud(['tools/sondes/prix-pas-l2.mjs', d, '2', '--variante', 'inerte', '--graines', '1-1', '--duree', '10', '--json']));
    assert.equal(deux.at(-1).resume.prixAvant, 1.5, 'le prix d\'avant est relu dans la copie');
  } finally { rmSync(d, { recursive: true, force: true }); }
  assert.equal(noeud(['tools/sondes/prix-pas-l2.mjs', RACINE, '1.5']).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(readFileSync(join(RACINE, 'src/logique/coeur.js'), 'utf8'), coeur, 'le dépôt est intact');
  assert.equal(noeud(['tools/sondes/prix-pas-l2.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/prix-pas-l2.mjs', RACINE, '1.5', '--inconnue']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L2 (tâche 2) : la sonde du budget de sucre du Dédale (tools/sondes/dedale-l2.mjs),
// dont lot-l2-2.md cite les chiffres au directeur. Elle joue le Scripté complet sur des données d'essai tenues en mémoire
// (dedale.json n'est pas touché). Mutations qui doivent faire échouer l'essai : une donnée d'essai ôtée ; le budget lu sur
// un autre organisme ; dedale.json réécrit ; une option inconnue acceptée ; le rayon du cœur lu au carré.
test('fumée : tools/sondes/dedale-l2.mjs (lot L2) joue le Scripté du Dédale sur ses données d\'essai en mémoire et rend une ligne par partie, le budget de sucre et un résumé', { timeout: 180000 }, () => {
  const avant = readFileSync(join(RACINE, 'src/logique/lieux/dedale.json'), 'utf8');
  const r = noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'base,relais', '--graines', '1-1', '--duree', '60']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.donnees, x.resume ?? false]), [['base', false], ['base', true], ['relais', false], ['relais', true]]);
  const [b, , rl] = l;
  assert.deepEqual([b.graine, b.l0, b.tic, b.ticGagne, b.issue], [1, 151, -1, null, 'enCours'], 'en cours au tic 60 (tic d\'issue -1)');
  for (const k of ['extrait', 'entretien', 'pompe', 'construit', 'pertes', 'perissable']) assert.equal(typeof b.budget[k], 'number', k);
  assert.ok(b.cellulesMax >= 1 && b.avance >= 0);
  // (ajout du lot L2, tâche 2 : le rayon le plus grand du cœur de départ, sqrt(coeurDepart.rayon2Max) de jouerDedale,
  // pour chiffrer le retard du cœur sur le corps ; au départ en (62, 62), 0)
  assert.equal(b.rayonCoeurMax, 0);
  assert.equal(typeof rl.rayonCoeurMax, 'number');
  assert.equal(rl.l0, 151, 'les relais ne changent pas le chemin');
  assert.deepEqual([l[1].parties, l[1].victoires], [1, 0]);
  assert.equal(readFileSync(join(RACINE, 'src/logique/lieux/dedale.json'), 'utf8'), avant, 'dedale.json est intact');
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'nulle']).status, 2);
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--inconnue']).status, 2);
});

// Décisions 78 (f), 86 (j) et 108 du J3, lot L2R : la sonde du Dédale étendue (tools/sondes/dedale-l2.mjs), dont lot-l2r.md
// cite les chiffres des échelons a à c. Mineur F5 de contre-l2-2.md : l'essai d'avant lisait le rayon du cœur à 0 (départ)
// ou par son seul type, si bien que « le rayon lu au carré » passait ; ici le cœur a bougé et la ligne porte rayon2Max, le
// carré relu de jouerDedale. Options neuves : --scripte (morceaux de la marche économe, listes séparées par « ; »),
// --variante (complet, sansDeplacer, autoCoupe), --copie et --prix (le prix d'un pas réécrit dans une copie jetable, comme
// tools/sondes/prix-pas-l2.mjs ; le dépôt refusé). Mutations qui doivent faire échouer l'essai : le rayon lu au carré ;
// --scripte sans effet ; le prix non écrit dans la copie ; le refus du dépôt ôté ; un morceau inconnu accepté.
// (refondu, lot T2b-1a, décision 191 a : au Dédale le cœur ne marche plus que sur ordre, et le Scripté l'envoie entre les tics 1 900 et 2 600. Forme d'avant : '--duree', '1900')
test('fumée : tools/sondes/dedale-l2.mjs (lot L2R) joue les morceaux de la marche économe, les variantes et un prix réécrit dans une copie jetable, et lit le rayon du cœur à la racine', { timeout: 180000 }, () => {
  const r = noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'relais', '--graines', '1-1', '--duree', '2600', '--scripte', 'aucun;garde']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.scripte, x.variante, x.resume ?? false]), [['aucun', 'complet', false], ['aucun', 'complet', true], ['garde', 'complet', false], ['garde', 'complet', true]]);
  const [a, , g] = l;
  for (const x of [a, g]) {
    assert.ok(x.rayon2Max > 1, `le cœur a bougé (rayon2Max ${x.rayon2Max})`);
    assert.equal(x.rayonCoeurMax, +Math.sqrt(x.rayon2Max).toFixed(1), 'le rayon est la racine du carré relu');
    assert.equal(typeof x.rendre3, 'number');
    assert.equal(typeof x.rendreTraine, 'number');
    assert.deepEqual(Object.keys(x.tenus), ['b1', 'b2']);
  }
  assert.equal(a.commandes.regler, undefined, 'sans morceau, aucun regler');
  assert.ok(g.commandes.regler >= 1, 'la garde règle φC');
  for (const k of ['avant7200', 'ticSortieMedian', 'rMoyen', 'coeursSortis', 'rendre3', 'rendreTraine', 'b1Tenu', 'b2Tenu']) assert.ok(k in l[1], k);
  const s = lignesJson(noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'relaisDoubles,relaisDoublesG3', '--graines', '1-1', '--duree', '30', '--scripte', 'econome', '--variante', 'sansDeplacer']));
  assert.deepEqual(s.filter(x => !x.resume).map(x => [x.donnees, x.scripte, x.variante]), [['relaisDoubles', 'remplir,sansGrandir,traine,garde', 'sansDeplacer'], ['relaisDoublesG3', 'remplir,sansGrandir,traine,garde', 'sansDeplacer']]);
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--scripte', 'voler']).status, 2);
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--variante', 'nulle']).status, 2);
  const coeur = readFileSync(join(RACINE, 'src/logique/coeur.js'), 'utf8');
  const d = mkdtempSync(join(tmpdir(), 'dedale-l2r-'));
  try {
    for (const x of ['src', 'tools']) cpSync(join(RACINE, x), join(d, x), { recursive: true });
    cpSync(join(RACINE, 'package.json'), join(d, 'package.json'));
    const p = noeud(['tools/sondes/dedale-l2.mjs', '--copie', d, '--prix', '1,5', '--donnees', 'base', '--graines', '1-1', '--duree', '60']);
    assert.equal(p.status, 0, p.stderr);
    const lp = lignesJson(p);
    assert.deepEqual(lp.map(x => [x.prix, x.resume ?? false]), [[1.5, false], [1.5, true]]);
    assert.equal(lp[1].prixAvant, 2);
    // Refondu au lot L2D (m3 de contre-l2r.md : une copie réutilisée rendait en prixAvant le prix de la passe d'avant). La
    // sonde rend à la copie son prix d'avant après la passe ; le prix joué se lit dans les lignes (prixJeu, la constante
    // importée par la sonde de la copie). Forme d'avant :
    //     assert.match(readFileSync(join(d, 'src/logique/coeur.js'), 'utf8'), /^export const PRIX_PAS_COEUR = 1\.5;$/m, 'la copie porte le prix');
    assert.equal(lp[0].prixJeu, 1.5, 'la partie est jouée au prix réécrit');
    assert.match(readFileSync(join(d, 'src/logique/coeur.js'), 'utf8'), /^export const PRIX_PAS_COEUR = 2;$/m, 'la copie rendue à son prix d\'avant');
    const p2 = lignesJson(noeud(['tools/sondes/dedale-l2.mjs', '--copie', d, '--prix', '1', '--donnees', 'base', '--graines', '1-1', '--duree', '10']));
    assert.deepEqual([p2[0].prixJeu, p2[1].prixAvant], [1, 2], 'la copie réutilisée : prixAvant est le prix d\'origine');
  } finally { rmSync(d, { recursive: true, force: true }); }
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--copie', RACINE, '--prix', '1']).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--prix', '1']).status, 2, 'un prix sans copie est refusé');
  assert.equal(readFileSync(join(RACINE, 'src/logique/coeur.js'), 'utf8'), coeur, 'le dépôt est intact');
});

// Décisions 78 (f) et 86 (j) du J3, lot L2R : le script des mutations dont lot-l2r.md cite les résultats
// (tools/sondes/mutations-l2r.mjs, sur le modèle de mutations-i3.mjs). Mutations qui doivent faire échouer l'essai : une
// mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
// Lot L2D (m1 de contre-l2r.md : après F8, la copie restait au prix 1 pour les mutations suivantes) : chaque mutation rend
// aussi src/logique/coeur.js à son texte d'avant (`rendus`).
test('fumée : tools/sondes/mutations-l2r.mjs (lot L2R) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l2r.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['A4', 'A4b', 'O2', 'M3', 'T1', 'T2', 'R1', 'R2', 'R3', 'G1', 'G2', 'S1', 'F5', 'F6', 'F7', 'F8', 'D5', 'V1', 'V2', 'V3']);
  for (const x of l) assert.deepEqual(x.rendus, [...new Set([x.fichier, 'src/logique/coeur.js'])], `${x.id} : les fichiers rendus après la mutation`);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l2r.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l2r.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l2r.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Décisions 78 (f), 86 (j) et 112 du J3, lot L2D : la sonde du Dédale étendue (tools/sondes/dedale-l2.mjs), dont lot-l2d.md
// cite les chiffres. Données neuves : « adopte » (dedale.json tel quel) et des variantes écrites (« geom:morceau:… »,
// varianteL2d) sur le lieu d'avant la refonte (lieuAvant : les gisements du § 3.5, sans relais), si bien que les noms du lot
// L2R rejouent les mêmes parties ; le morceau dehors ; b1 et b2 tenus (m2 de contre-l2r.md, l'essai de valeur : b2 sous la
// goutte est tenu à la fin du premier pouls, b1 jamais) ; les pas du cœur de départ par cause (sauts : la migration de faim
// et le saut de morceau, coeurMorceau = 1, déplacent le cœur sans deplacerCoeur). Mutations qui doivent faire échouer
// l'essai : le gisement d'à côté lu (g au lieu de g + 1, B1c) ; lieuAvant sans G3 remis ; une variante écrite qui n'est pas
// le lieu adopté ; dehors refusé ; les sauts comptés pour un autre cœur.
test('fumée : tools/sondes/dedale-l2.mjs (lot L2D) joue le lieu adopté et des variantes écrites sur le lieu d\'avant, le morceau dehors, et relève b1 et b2 tenus', { timeout: 180000 }, async () => {
  const S = await import(pathToFileURL(join(RACINE, 'tools/sondes/dedale-l2.mjs')).href);
  const av = S.lieuAvant().gisements.map(g => [g.numero, g.x, g.y, g.parCellule * 13]);
  assert.deepEqual(av, [[0, 62, 62, 299], [1, 70, 44, 299], [2, 40, 84, 299], [3, 110, 72, 1404], [4, 62, 10, 988], [5, 62, 112, 988], [6, 16, 62, 988]], 'les gisements du § 3.5 (lot L2R)');
  const adopte = JSON.parse(readFileSync(join(RACINE, 'src/logique/lieux/dedale.json'), 'utf8'));
  assert.deepEqual(S.varianteL2d('base:r40-75-110@598:g3@130:b1@84,58:b2@31,66'), adopte, 'la variante écrite D1 est le lieu adopté');
  assert.deepEqual([...S.MORCEAUX], ['remplir', 'sansGrandir', 'traine', 'garde']);
  assert.deepEqual(S.optionsScripte('garde,dehors'), { garde: true, dehors: true });
  assert.deepEqual(Object.keys(S.optionsScripte('econome')), ['remplir', 'sansGrandir', 'traine', 'garde'], 'econome : les quatre de L2R');
  const r = noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'adopte;base:r40-75-110@598:g3@130:b1@84,58:b2@31,66;base:b2@62,67', '--graines', '1-1', '--duree', '130', '--scripte', 'garde,dehors']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r).filter(x => !x.resume);
  assert.deepEqual(l.map(x => [x.donnees, x.scripte]), [['adopte', 'garde,dehors'], ['base:r40-75-110@598:g3@130:b1@84,58:b2@31,66', 'garde,dehors'], ['base:b2@62,67', 'garde,dehors']]);
  assert.equal(l[0].empreinte, l[1].empreinte, 'la même partie');
  assert.deepEqual([l[0].tenus, l[2].tenus], [{ b1: null, b2: null }, { b1: null, b2: 60 }], 'b2 sous la goutte : tenu à la fin du premier pouls ; b1 jamais');
  assert.deepEqual(l[2].tenusFin, { b1: false, b2: true });
  const res = lignesJson(r).filter(x => x.resume);
  for (const k of ['culsDeSac', 'fracMediane']) assert.ok(k in res[0], k);
  assert.equal(res[2].culsDeSac, 1);
  // les pas du cœur de départ par cause (coeurDeplace : commande, faim, morceau, refuge) : sous la commande, autant que les
  // pas relevés par jouerDedale
  const m = lignesJson(noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'adopte', '--graines', '1-1', '--duree', '1900', '--scripte', 'garde,dehors']))[0];
  assert.deepEqual(Object.keys(m.sauts), ['commande', 'faim', 'morceau', 'refuge']);
  assert.ok(m.pas >= 1 && m.sauts.commande === m.pas, `pas ${m.pas}, sauts ${JSON.stringify(m.sauts)}`);
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'base:x9']).status, 2, 'un morceau inconnu');
  assert.equal(noeud(['tools/sondes/dedale-l2.mjs', '--donnees', 'nulle:r40@598']).status, 2, 'une géométrie inconnue');
});

// Décisions 78 (f) et 86 (j) du J3, lot L2D : le script des mutations dont lot-l2d.md cite les résultats
// (tools/sondes/mutations-l2d.mjs). Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ; un motif
// qui ne se trouve plus ; le dépôt lui-même accepté ; coeur.js non rendu.
test('fumée : tools/sondes/mutations-l2d.mjs (lot L2D) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l2d.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['X1', 'X2', 'X3', 'X4', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Z1', 'Z2', 'Z3', 'W1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.deepEqual(x.rendus, [...new Set([x.fichier, 'src/logique/coeur.js'])]);
  }
  assert.equal(noeud(['tools/sondes/mutations-l2d.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l2d.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l2d.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L2, tâche 3 : le script des mutations dont lot-l2-3.md cite les résultats
// (tools/sondes/mutations-l23.mjs : suivi des culs-de-sac et publication de tools/verif-dedale.mjs). Mutations qui doivent
// faire échouer l'essai : une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-l23.mjs (lot L2, tâche 3) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l23.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['S1', 'S2', 'S3', 'S4', 'P1', 'P2', 'P3']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(x.fichier, 'tools/verif-dedale.mjs');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l23.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l23.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l23.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

// Lot R5 du J3 (Front commun, rivale contre rivale, prise par paire ; décisions 78 f et 86 j) : les mutations du lot
// (tools/sondes/mutations-r5.mjs ; la partie 2 § 6.1 nomme « × 0,25 ôté », F1) et la sonde de jeu dont lot-r5.md cite les
// chiffres (tools/sondes/front-commun-r5.mjs). Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter ;
// la sonde joue une graine, 120 tics, avec et sans le Front commun. Mutations qui doivent faire échouer l'essai : un script
// absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux
// accepté ; la sonde qui ne rend plus ses deux parties ou son bilan.
test('fumée : tools/sondes/mutations-r5.mjs (lot R5) porte F1 à F11, Q1 à Q5, M4, M5, A1, A2, E1, C1 et C2, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r5.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), [...Array.from({ length: 11 }, (_, k) => `F${k + 1}`), 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'M4', 'M5', 'A1', 'A2', 'E1', 'C1', 'C2']);
  assert.match(l[0].nom, /× 0,25 ôté/, 'F1 : la mutation nommée par la partie 2 § 6.1');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r5.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r5.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r5.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r5.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

test('fumée : tools/sondes/front-commun-r5.mjs (lot R5) joue une graine de la scène à trois souches, avec et sans le Front commun, et rend une ligne par partie et un bilan', () => {
  const r = noeud(['tools/sondes/front-commun-r5.mjs', '--graines', '1-1', '--tics', '120', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [a, s, b] = lignesJson(r);
  assert.equal(a.graine, 1); assert.equal(a.front, true); assert.equal(s.front, false); assert.equal(a.tics, 120);
  assert.equal(a.decisions, 24, 'deux rivales, 12 décisions chacune en 120 tics');
  for (const c of ['entrees', 'sorties', 'premiereEntree', 'decisionsActif', 'part', 'seuil', 'surJoueur', 'surRivale', 'morsuresSurRivale', 'ms']) assert.equal(typeof a[c], 'number', c);
  assert.equal(a.cellules.length, 3);
  assert.equal(s.decisionsActif, 0, 'sans le Front commun : aucune décision sous lui');
  assert.equal(b.bilan, true); assert.equal(b.graines, 1);
  for (const c of ['grainesEntrees', 'decisionsActif', 'decisions', 'surRivaleAvec', 'surRivaleSans', 'surJoueurAvec', 'surJoueurSans', 'morsuresSurRivaleAvec', 'morsuresSurRivaleSans', 'ms']) assert.equal(typeof b[c], 'number', c);
  assert.equal(noeud(['tools/sondes/front-commun-r5.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/front-commun-r5.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/front-commun-r5.mjs', '--tics', '0']).status, 2);
});

// Lot L2, tâche 4 du J3 (Le dédale, politique écran ; décisions 78 f et 86 j) : les mutations du lot
// (tools/sondes/mutations-l24.mjs) et la sonde dont lot-l2-4.md cite les chiffres (tools/sondes/dedale-ecran-l24.mjs : la
// politique écran du Dédale jouée par gestes, et son ombre — les décisions qu'elle prend sur observer() seul, comparées à
// celles du Scripté). Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter ; la sonde joue la graine
// 1 sur 300 tics. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif
// qui ne se trouve plus ; le dépôt lui-même accepté ; la sonde qui ne rend plus sa partie ou son résumé.
test('fumée : tools/sondes/mutations-l24.mjs (lot L2, tâche 4) porte A1 à A3, E1 à E3, K1, L1, L2, G1, V1, V2, P1, P2 et F1, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l24.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['A1', 'A2', 'A3', 'E1', 'E2', 'E3', 'K1', 'L1', 'L2', 'G1', 'V1', 'V2', 'P1', 'P2', 'F1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois dans ${x.fichier}`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l24.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l24.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l24.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

test('fumée : tools/sondes/dedale-ecran-l24.mjs (lot L2, tâche 4) joue la politique écran du Dédale par gestes et son ombre sur une graine, et rend une ligne par graine et un résumé', { timeout: 180000 }, () => {
  const r = noeud(['tools/sondes/dedale-ecran-l24.mjs', '--graines', '1-1', '--duree', '300', '--json'], { timeout: 170000 });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.equal(l.length, 2, r.stdout);
  const [p, { resume }] = l;
  assert.equal(p.graine, 1);
  for (const c of ['gagne', 'soumises', 'jouees', 'manques', 'pasCoeur', 'refus', 'directes', 'manquements', 'ms']) assert.ok(c in p.ecran, `ecran.${c}`);
  for (const c of ['issue', 'decisions', 'ombre', 'ecarts', 'ms']) assert.ok(c in p.ombre, `ombre.${c}`);
  assert.ok(p.ombre.decisions >= 1 && p.ombre.ecarts === 0, JSON.stringify(p.ombre));
  for (const c of ['graines', 'gagnees', 'ticsGagne', 'medianeTic', 'refusNotion', 'directes', 'ecartsOmbre', 'deplacerCoeur']) assert.ok(c in resume, `resume.${c}`);
  assert.equal(noeud(['tools/sondes/dedale-ecran-l24.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/dedale-ecran-l24.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/dedale-ecran-l24.mjs', '--duree', '0']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I5-dédale : le script des mutations dont lot-i5-dedale.md cite les résultats
// (tools/sondes/mutations-i5d.mjs ; les mutations nommées dans l'en-tête de tests/carnet-acte2.test.mjs et de
// tests/page-acte2.test.mjs). Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ; un motif qui ne se
// trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-i5d.mjs (lot I5-dédale) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i5d.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (forme d'avant la reprise après contre-épreuve, contre-i5-dedale.md : ['M1', …, 'M9'] ; M10, la page du jour 13 jamais
  // retenue, C3 de la contre-épreuve, D2 ; M11, le conseil du site mûr ancré hors du joueur, D1 ; M12, la sauvegarde gardée
  // à l'acte II, m1 ; forme intermédiaire de la reprise : ['M1', …, 'M11'])
  assert.deepEqual(l.map(x => x.id), ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.deepEqual(x.rendus, [x.fichier]);
  }
  assert.equal(noeud(['tools/sondes/mutations-i5d.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i5d.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i5d.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L2-5 (décision 118 b) : la sonde de la première divergence d'état entre la partie
// par gestes et celle du Scripté au Dédale (tools/sondes/divergence-l25.mjs), dont lot-l2-5.md cite les chiffres. Fumée sur
// 120 tics : sans bruit, aucune divergence et les mêmes journaux ; au bruit de J3-100 (12 px), la divergence est relevée au
// tic 1 (le premier Appel d'étendue), avec la commande de chaque partie ; des arguments mal formés rendent 2. Mutations
// qui doivent faire échouer l'essai : le bruit ignoré ; la comparaison des empreintes ôtée ; la ligne sans sa commande.
test('fumée : tools/sondes/divergence-l25.mjs (lot L2-5, 118 b) relève la première divergence entre gestes et Scripté, et rien sans bruit', { timeout: 180000 }, () => {
  const sans = noeud(['tools/sondes/divergence-l25.mjs', '--graines', '9-9', '--bruit', '0', '--duree', '120', '--json'], { timeout: 170000 });
  assert.equal(sans.status, 0, sans.stderr + sans.stdout);
  const [a] = lignesJson(sans);
  assert.deepEqual([a.graine, a.bruit, a.premierTic, a.premierEcart], [9, 0, null, null], JSON.stringify(a));
  assert.equal(a.gestes.commandes, a.scripte.commandes);
  const avec = noeud(['tools/sondes/divergence-l25.mjs', '--graines', '9-9', '--duree', '120', '--json'], { timeout: 170000 });
  assert.equal(avec.status, 0, avec.stderr + avec.stdout);
  const [b] = lignesJson(avec);
  assert.deepEqual([b.graine, b.bruit, b.bruitGraine, b.premierTic], [9, 12, 9, 1], JSON.stringify(b));
  assert.equal(b.premierEcart.rang, 0);
  assert.deepEqual([b.premierEcart.gestes.commande.type, b.premierEcart.scripte.commande.type], ['appeler', 'appeler']);
  assert.notDeepEqual([b.premierEcart.gestes.commande.x, b.premierEcart.gestes.commande.y], [b.premierEcart.scripte.commande.x, b.premierEcart.scripte.commande.y]);
  for (const c of ['gagne', 'ticGagne', 'issue', 'commandes', 'manques', 'manquesParType']) assert.ok(c in b.gestes, `gestes.${c}`);
  for (const args of [['--graines', '0-1'], ['--inconnu'], ['--bruit', '-1'], ['--exact', 'nimporte']]) assert.equal(noeud(['tools/sondes/divergence-l25.mjs', ...args]).status, 2, args.join(' '));
});

// Décisions 78 (f) et 86 (j) du J3, lot L2-5 (décision 119 g) : la sonde des aides de vouer et du soin au Dédale
// (tools/sondes/aides-dedale-l25.mjs), dont lot-l2-5.md cite les chiffres. Fumée sur la graine 1, 2 600 tics (le premier
// siteMur du joueur vient au tic 2 519, carnet-acte2 (5)) : une ligne par graine, le premier site mûr et ses cartes, le
// conseil qui sortirait (une carte ouverte), les gestes vouer et soin comptés dans le journal ; des arguments mal formés
// rendent 2. Mutations qui doivent faire échouer l'essai : les cartes non décodées ; le site mûr d'un autre organisme
// compté ; le conseil sans carte ouverte.
// (refondu, lot T2b-1a, décision 191 a : le cœur du Dédale ne marche plus que sur ordre, son corps mûrit un pouls plus tard : 2 519. Forme d'avant : 2 459)
// (refondu, lot T3-1, décision 230 : au Dédale rien ne part seul, son corps ne grandit que vers l'ordre, et mûrit plus tard : 3 659, sur 3 700 tics. Forme d'avant : 2 519, sur 2 600)
test('fumée : tools/sondes/aides-dedale-l25.mjs (lot L2-5, 119 g) relève les sites mûrs, leurs cartes ouvertes et les gestes vouer et soin du Scripté', { timeout: 300000 }, () => {
  const r = noeud(['tools/sondes/aides-dedale-l25.mjs', '--graines', '1-1', '--duree', '3700'], { timeout: 290000 });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [a, { resume }] = lignesJson(r);
  assert.equal(a.graine, 1);
  assert.equal(a.premierMur, 3659, JSON.stringify(a));
  assert.ok(a.sitesMurs >= 1 && a.murs.length === a.sitesMurs && a.murs[0].tic === 3659, JSON.stringify(a));
  const vocations = ['citerne', 'sphincter', 'relais', 'bouche', 'jardin', 'enclos'];
  for (const m of a.murs) {
    assert.ok(m.cartes.length >= 1 && m.cartes.every(n => vocations.includes(n)), JSON.stringify(m));
    assert.ok(m.ouvertes.every(n => m.cartes.includes(n)), JSON.stringify(m));
  }
  assert.equal(a.conseilSiteMur, a.murs.find(m => m.ouvertes.length > 0)?.tic ?? null);
  assert.ok(Number.isInteger(a.vouer) && Number.isInteger(a.soin));
  assert.equal(resume.parties, 1);
  for (const args of [['--graines', '3-1'], ['--inconnu'], ['--duree', '0']]) assert.equal(noeud(['tools/sondes/aides-dedale-l25.mjs', ...args]).status, 2, args.join(' '));
});

// Décisions 78 (f) et 86 (j) du J3, lot L2-5 : le script des mutations dont lot-l2-5.md cite les résultats
// (tools/sondes/mutations-l25.mjs ; les mutations nommées dans les en-têtes des essais écrits à L2-5 : 118 a, 119 b, c, e,
// g, 120 b, h). Fumée sans muter : chaque motif une fois, chaque texte muté se lit (le juge commun, 120 h) ; le dépôt
// lui-même est refusé ; une mutation inconnue rend 2. Mutations qui doivent faire échouer l'essai : une mutation ôtée de
// la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-l25.mjs (lot L2-5) trouve chaque motif une fois, chaque texte muté se lit (--verifier), et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l25.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10', 'N11', 'N12', 'N13']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length === 2 && x.essais[0].startsWith('--test-name-pattern='), x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.nom} : ${x.erreur}`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l25.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l25.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l25.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

// Lot R6 du J3 (le Troc, J3-27 et J3-28 ; J3-20 points 4 et 5 ; la Retenue dynamique d'Azur, décision 116 b ; le champ 39,
// décision 116 d ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-r6.mjs) et la sonde dont
// lot-r6.md cite les chiffres (tools/sondes/retenue-azur-r6.mjs : la satisfaction en P d'Azur et ses réglages de Retenue
// dans le lieu de tests/retenue-azur.test.mjs). Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter ;
// la sonde joue une graine, 120 tics. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de
// la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un usage faux accepté ; la sonde qui ne rend plus
// sa partie ou son bilan.
test('fumée : tools/sondes/mutations-r6.mjs (lot R6) porte T1 à T14, P1 à P7, R1 à R4, C1 à C5, F1, A1 et J1, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r6.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (Refondu après la contre-épreuve du lot R6, docs/v2/j3/contre-r6.md : la sonde porte aussi T15 (signe de la valeur
  // nette, M1 de la contre-épreuve), T16 (« Troc refusé » avant « y changé », M2), P8 (accepter ne ferme pas la
  // proposition, M3) et P9 (accepter refuse « trésor insuffisant » avant « y changé », D3). La forme d'avant :
  // « const ids = [...Array.from({ length: 14 }, (_, k) => `T${k + 1}`), ...Array.from({ length: 7 }, (_, k) => `P${k + 1}`), »
  // suivie des mêmes R1 à J1. Le titre de l'essai est gardé.)
  const ids = [...Array.from({ length: 16 }, (_, k) => `T${k + 1}`), ...Array.from({ length: 9 }, (_, k) => `P${k + 1}`),
    'R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4', 'C5', 'F1', 'A1', 'J1'];
  assert.deepEqual(l.map(x => x.id), ids);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r6.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r6.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r6.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r6.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

test('fumée : tools/sondes/retenue-azur-r6.mjs (lot R6) joue une graine du lieu de la Retenue d\'Azur et rend une ligne par partie et un bilan', () => {
  const r = noeud(['tools/sondes/retenue-azur-r6.mjs', '--graines', '1-1', '--tics', '120', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [a, b] = lignesJson(r);
  assert.equal(a.graine, 1); assert.equal(a.tics, 120);
  assert.equal(a.pouls, 2, 'deux premières décisions du pouls en 120 tics (tics 2 et 62)');
  for (const c of ['sMin', 'sMoy', 'sMax', 'sousSeuil', 'commandes', 'refus', 'bascules', 'pillerSous', 'cellules', 'ms']) assert.equal(typeof a[c], 'number', c);
  assert.ok(a.sMin <= a.sMoy && a.sMoy <= a.sMax);
  assert.equal(b.bilan, true); assert.equal(b.graines, 1);
  for (const c of ['commandes', 'refus', 'grainesAvecReglage', 'grainesDeuxCrans', 'sMoy', 'ms']) assert.equal(typeof b[c], 'number', c);
  assert.equal(noeud(['tools/sondes/retenue-azur-r6.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/retenue-azur-r6.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/retenue-azur-r6.mjs', '--tics', '0']).status, 2);
});

// lot R6, après la mutation R3 (lot-r6.md § 5.1) : la sonde joue aussi la colonie pauvre sous Azur de l'essai 21d426d
// (--colonie capacité,taux1000), et la ligne porte la colonie jouée. Mutations qui doivent faire échouer l'essai :
// l'option refusée ; l'option sans effet sur la colonie ; un usage faux accepté.
test('fumée : tools/sondes/retenue-azur-r6.mjs --colonie 2,5 joue la colonie pauvre sous Azur et la porte dans sa ligne', () => {
  const r = noeud(['tools/sondes/retenue-azur-r6.mjs', '--graines', '1-1', '--tics', '120', '--colonie', '2,5', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const [a, b] = lignesJson(r);
  assert.deepEqual(a.colonie, { capacite: 2, taux1000: 5 });
  assert.equal(a.pouls, 2); assert.equal(b.bilan, true);
  const d = lignesJson(noeud(['tools/sondes/retenue-azur-r6.mjs', '--graines', '1-1', '--tics', '120', '--json']))[0];
  assert.deepEqual(d.colonie, { capacite: 120, taux1000: 150 }, 'la colonie du lieu de l\'essai par défaut');
  assert.equal(noeud(['tools/sondes/retenue-azur-r6.mjs', '--colonie', '2']).status, 2);
  assert.equal(noeud(['tools/sondes/retenue-azur-r6.mjs', '--colonie', 'a,b']).status, 2);
});

// Lot R6, corrections après contre-épreuve (contre-r6.md, m1 ; décision 102 d, satisfaction_k d'un organisme pour k = S,
// au directeur) : la sonde dont lot-r6.md § 8 cite les chiffres (tools/sondes/satisfaction-s-r6.mjs : la satisfaction en
// S du joueur et d'Azur dans le lieu de tests/retenue-azur.test.mjs, sous deux lectures, et v_S de chacune). Une graine,
// 120 tics. Mutations qui doivent faire échouer l'essai : un script absent ; une ligne d'organisme ou de bilan perdue ;
// les comptes de v_S qui ne somment pas aux pouls ; un usage faux accepté.
test('fumée : tools/sondes/satisfaction-s-r6.mjs (lot R6, m1) rend, par graine, une ligne pour le joueur et pour Azur, puis un bilan par organisme', () => {
  const r = noeud(['tools/sondes/satisfaction-s-r6.mjs', '--graines', '1-1', '--tics', '120', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => [x.bilan === true, x.org]), [[false, 1], [false, 2], [true, 1], [true, 2]]);
  for (const x of l) {
    assert.equal(x.pouls, 2, 'deux premières décisions du pouls d\'Azur en 120 tics (tics 2 et 62)');
    for (const c of ['aMoy', 'aSous', 'bMoy', 'bSous', 'differents']) assert.equal(typeof x[c], 'number', c);
    for (const c of ['vA', 'vB']) { assert.equal(x[c].length, 3, c); assert.equal(x[c][0] + x[c][1] + x[c][2], x.pouls, `${c} somme aux pouls`); }
    assert.ok(x.aSous >= 0 && x.aSous <= 1 && x.bSous >= 0 && x.bSous <= 1);
  }
  assert.equal(l[0].graine, 1); assert.equal(l[2].graines, 1);
  assert.equal(noeud(['tools/sondes/satisfaction-s-r6.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/satisfaction-s-r6.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/satisfaction-s-r6.mjs', '--tics', '0']).status, 2);
});

// lot R7 (Tribut et Pacte, J3-29 ; décision 104 e ; décision 110 m4 ; n1 de contre-r6-b ; décisions 78 f et 86 j) : les
// mutations du lot (tools/sondes/mutations-r7.mjs), dont lot-r7.md cite les chiffres. Hors réseau : --verifier compte
// chaque motif (1 attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation
// ôtée de la liste ; un motif qui ne se trouve plus (ou se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux
// accepté.
test('fumée : tools/sondes/mutations-r7.mjs (lot R7) porte B1 à B8, K1 à K11, N1 à N6, G1, C1, C2, T1 à T3, A1, X6 et X8, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r7.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  const ids = [...Array.from({ length: 8 }, (_, k) => `B${k + 1}`), ...Array.from({ length: 11 }, (_, k) => `K${k + 1}`),
    ...Array.from({ length: 6 }, (_, k) => `N${k + 1}`), 'G1', 'C1', 'C2', 'T1', 'T2', 'T3', 'A1', 'X6', 'X8'];
  assert.deepEqual(l.map(x => x.id), ids);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r7.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r7.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r7.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r7.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// lot R8 (Fusionner, J3-30 ; décision 131 d ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-r8.mjs),
// dont lot-r8.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter. Mutations
// qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus (ou
// se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-r8.mjs (lot R8) porte F1 à F15, T1 à T3, A1 et E1, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r8.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), [...Array.from({ length: 15 }, (_, k) => `F${k + 1}`), 'T1', 'T2', 'T3', 'A1', 'E1']);
  assert.equal(l[0].nom, 'contactAmi non remis à 0 par une Morsure (partie 2 § 6.1)', 'F1 : la mutation que nomme le cahier pour R8');
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r8.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r8.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r8.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r8.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot P1 : le script des mutations dont lot-p1.md cite les résultats
// (tools/sondes/mutations-p1.mjs ; les mutations nommées dans les en-têtes des essais écrits à P1 : 122 a, c, d ; 123 a,
// c, d). Fumée sans muter : chaque motif une fois, chaque texte muté se lit (le juge commun, 120 h ; 123 d) ; le dépôt
// lui-même est refusé ; une mutation inconnue rend 2. Mutations qui doivent faire échouer l'essai : une mutation ôtée de
// la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-p1.mjs (lot P1) trouve chaque motif une fois, chaque texte muté se lit (--verifier), et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-p1.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12', 'Y3', 'Y4', 'X1', 'X2', 'Z1', 'Z2']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length === 2 && x.essais[0].startsWith('--test-name-pattern='), x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.nom} : ${x.erreur}`);
  }
  assert.equal(noeud(['tools/sondes/mutations-p1.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-p1.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-p1.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

// Lot R9 du J3 (J3-23 b, décision 101 a) : tools/perf.mjs --rivales --raid --front, la remesure avec le raid de Carmin
// (le lieu donne raids, desRonde 1 ; les 3 jetons de l'acte II) et le Front commun actif. Fumée sur peu de décisions :
// forme de la ligne, pas une mesure. Mutations qui doivent faire échouer : --raid sans effet (aucun candidat de genre 10
// chez Carmin) ; raid ou frontCommun rendus à false ; un candidat raid chez Azur.
test('fumée : tools/perf.mjs --rivales --raid --front (lot R9, J3-23 b) : Carmin calcule son candidat raid, le Front commun est actif, la sortie le dit', { timeout: 300000 }, () => {
  const r = noeud(['tools/perf.mjs', '--rivales', '--raid', '--front', '--decisions', '55', '--executions', '1'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(l.raid, true); assert.equal(l.frontCommun, true);
  const [azur, carmin] = l.rivales;
  assert.equal(carmin.parGenre['10'], 1, `Carmin : un candidat raid (${JSON.stringify(carmin.parGenre)})`);
  assert.equal(azur.parGenre['10'], undefined, 'Azur n\'a pas de raid');
  for (const x of [...l.rivales, l.deuxMemeTic]) assert.ok(Number.isFinite(x.moyenneMs) && x.moyenneMs > 0);
});

// Lot R9 du J3 (J3-34 b) : tools/parade-raid.mjs, la table de parade (parade-raid.md cite ses chiffres). Fumée sur une
// graine et deux parades : une ligne par partie (t_A, cellules de front, tic de la première perdue, issue publiée par
// raidFini), puis un bilan par parade ; usage faux en code 2. Mutations qui doivent faire échouer : l'issue lue sans
// raidFini ; la parade non transmise à la scène ; la ligne de bilan absente ; une parade inconnue acceptée.
test('fumée : tools/parade-raid.mjs (lot R9, J3-34 b) joue sceneRaid sans parade à la graine 1 et rend t_A, le front, la première cellule perdue et l\'issue', { timeout: 300000 }, () => {
  const r = noeud(['tools/parade-raid.mjs', '--graines', '1-1', '--parades', 'aucune', '--json'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.equal(l.length, 2);
  const [p, b] = l;
  assert.deepEqual([p.graine, p.parade, p.lecture], [1, 'aucune', 'front']);
  assert.ok(p.tA >= 600 && p.front > 0, JSON.stringify(p));
  assert.ok(p.perteFront > p.tA, 'une cellule de front perdue après t_A');
  assert.ok(['sauvé', 'tombé'].includes(p.issue) && typeof p.sauve === 'boolean' && Number.isInteger(p.pertes) && p.fini === p.tA + 420, JSON.stringify(p));
  assert.deepEqual([b.bilan.parade, b.bilan.parties, b.bilan.raids], ['aucune', 1, 1]);
  const t = noeud(['tools/parade-raid.mjs', '--graines', '1-1', '--parades', 'aucune', '--table'], { timeout: 300000 });
  assert.equal(t.status, 0, t.stderr);
  assert.match(t.stdout, /^\| Parade \| g1 \| Sauvé \|/);
  assert.equal(noeud(['tools/parade-raid.mjs', '--parades', 'inconnue']).status, 2);
  assert.equal(noeud(['tools/parade-raid.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/parade-raid.mjs', '--inconnu']).status, 2);
});

// Lot R9b du J3 (décision 133 (a) ; m8 de contre-r9.md) : tools/parade-raid.mjs --tenue joue sceneRaid({ tenu: true }) ; la
// table gagne la ligne « parade écrite complète » (`complete`) et les colonnes « sans parade » ; une partie sans raid est
// jugée par la règle « Pont sauvé » au tic du raidFini de la même graine sans parade (`relie`). Mutations qui doivent
// faire échouer : --tenue non transmis à la scène ; la ligne complete absente ; relie non calculé ; la colonne « Perdu sans
// parade » absente.
test('fumée : tools/parade-raid.mjs --tenue (lot R9b, décision 133 a) rend la parade complète et l\'issue sans parade de la même graine', { timeout: 300000 }, () => {
  const r = noeud(['tools/parade-raid.mjs', '--tenue', '--graines', '1-1', '--parades', 'aucune,complete', '--json'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.equal(l.length, 4);
  const [a, c] = l;
  assert.deepEqual([a.graine, a.parade, a.tenu, a.issue], [1, 'aucune', true, 'tombé'], JSON.stringify(a));
  assert.deepEqual([c.graine, c.parade, c.tenu], [1, 'complete', true], JSON.stringify(c));
  assert.ok(c.issue === 'sauvé' || (c.issue === 'sans raid' && c.relie === true && c.juge === a.fini), JSON.stringify(c));
  assert.equal(l[3].bilan.parade, 'complete');
  assert.equal(l[3].bilan.perdusSansParade, 1);
  const t = noeud(['tools/parade-raid.mjs', '--tenue', '--graines', '1-1', '--parades', 'aucune,complete', '--table'], { timeout: 300000 });
  assert.equal(t.status, 0, t.stderr);
  assert.match(t.stdout, /^\| Parade \| g1 \| Sauvé \| Perdu sans parade \| Les deux \|/);
  assert.match(t.stdout, /\| complete \|/);
});

// Lot R9c du J3 (décision 139 (b), la parade de réponse ; Choix R9c-3) : tools/parade-raid.mjs --reponse joue sceneRaid({
// tenu: true, nordOuvert: true }) sans parade posée, et les lignes de PARADES_REPONSE commencées à l'annonce
// (jouerReponseRaid) ; chaque ligne porte `reponse` et les refus des commandes du joueur. Mutations qui doivent faire
// échouer : nordOuvert non transmis (le second chemin ne se prend pas, le pont tombe) ; la réponse jouée comme la
// parade posée ; --reponse avec --tenue, ou une ligne hors de PARADES_REPONSE, acceptés.
test('fumée : tools/parade-raid.mjs --reponse (lot R9c, décision 139 b) rend, à la graine 1, le pont tombé sans parade et sauvé par le second chemin pris à l\'annonce', { timeout: 300000 }, () => {
  const r = noeud(['tools/parade-raid.mjs', '--reponse', '--graines', '1-1', '--parades', 'aucune,secondChemin', '--json'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.equal(l.length, 4);
  const [a, c] = l;
  assert.deepEqual([a.graine, a.parade, a.reponse, a.tenu, a.issue], [1, 'aucune', true, true, 'tombé'], JSON.stringify(a));
  assert.deepEqual([c.graine, c.parade, c.reponse, c.issue, c.tA], [1, 'secondChemin', true, 'sauvé', a.tA], JSON.stringify(c));
  assert.deepEqual(c.refus, [], JSON.stringify(c));
  assert.equal(l[3].bilan.parade, 'secondChemin');
  assert.equal(l[3].bilan.lesDeux, 1);
  assert.equal(noeud(['tools/parade-raid.mjs', '--reponse', '--tenue']).status, 2);
  assert.equal(noeud(['tools/parade-raid.mjs', '--reponse', '--parades', 'cuirasseMorsure']).status, 2);
});

// Lot R9b (décision 133 (a) ; décisions 78 f et 86 j) : tools/sondes/raid-tenue-r9b.mjs, la sonde dont lot-r9b.md § 5.1
// cite les chiffres : par graine, parade (aucune, complete) et scène (de base, tenue), les cellules du joueur aux tics 0 et
// 600, ses cellules sous sFaim et celles dont la biomasse visée est sous mMort au tic 200, la cellule de son cœur au tic
// 602, et, à ce tic, l'utilité U du candidat raid de Carmin et celle de son meilleur autre candidat. Mutations qui doivent
// faire échouer : --tenue non transmis ; la sonde qui joue le tic de décision (Carmin décide alors avant la lecture) ;
// l'U du raid absent ; un usage faux accepté.
test('fumée : tools/sondes/raid-tenue-r9b.mjs (lot R9b) rend, à la graine 1, la résorption sans famine et l\'U du raid avec et sans parade', { timeout: 300000 }, () => {
  const r = noeud(['tools/sondes/raid-tenue-r9b.mjs', '--graines', '1-1', '--tenue', '--json'], { timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r);
  assert.equal(l.length, 2);
  const [a, c] = l;
  assert.deepEqual([a.graine, a.parade, a.tenu, c.parade], [1, 'aucune', true, 'complete']);
  assert.ok(a.cellules0 > 0 && a.cellules600 >= 0.9 * a.cellules0, JSON.stringify(a));
  assert.equal(a.sousFaim200, 0);
  // (refondu au lot R9c, décision 139 (c) : sur la scène tenue corrigée, le cœur du joueur n'est plus dans l'anneau du Pont,
  // et, avec la parade complète, plus aucun Pont n'isole de gisement : Carmin n'a pas de candidat raid (uRaid null). Forme
  // d'avant : « Number.isFinite(a.uRaid) && Number.isFinite(c.uRaid) && a.uRaid > a.uAutre && c.uRaid < c.uAutre ».)
  assert.ok(Number.isFinite(a.uRaid) && a.uRaid > a.uAutre && (c.uRaid === null || (Number.isFinite(c.uRaid) && c.uRaid < c.uAutre)) && Number.isFinite(c.uAutre), JSON.stringify([a, c]));
  assert.match(a.coeur602, /^\(\d+, \d+\)$/);
  const b = lignesJson(noeud(['tools/sondes/raid-tenue-r9b.mjs', '--graines', '1-1', '--json'], { timeout: 300000 }))[0];
  assert.ok(b.tenu === false && b.cellules600 < 0.7 * b.cellules0 && b.sousFaim200 === 0 && b.sousMort200 > 0, JSON.stringify(b));
  assert.equal(noeud(['tools/sondes/raid-tenue-r9b.mjs', '--graines', 'x']).status, 2);
});

// lot R9 (le raid de Carmin, J3-34 ; décision 130 d ; décisions 78 f et 86 j) : les mutations du lot
// (tools/sondes/mutations-r9.mjs), dont lot-r9.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1
// attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la
// liste ; un motif qui ne se trouve plus (ou se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-r9.mjs (lot R9) porte D1 à D10, T1, T2, C1 et C2, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r9.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), [...Array.from({ length: 10 }, (_, k) => `D${k + 1}`), 'T1', 'T2', 'C1', 'C2']);
  assert.equal(l[0].nom, 'coupe 2 ôtée (partie 2 § 6.1)', 'D1 : la mutation que nomme le cahier pour R9');
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r9.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r9.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r9.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// lot R9b (décisions 134 et 135 ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-r9b.mjs), dont
// lot-r9b.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter. Mutations qui
// doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus (ou
// se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-r9b.mjs (lot R9b) porte B1 à B5, G1, F1 à F4, D3, D7, P1, et S1, O1, E1, E2 de contre-r9.md, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r9b.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (forme d'avant, commit 027c554 : la liste s'arrêtait à 'P1' ; S1, O1, E1, E2 ajoutées pour m1 de contre-r9.md)
  assert.deepEqual(l.map(x => x.id), ['B1', 'B2', 'B3', 'B4', 'B5', 'G1', 'F1', 'F2', 'F3', 'F4', 'D3', 'D7', 'P1', 'S1', 'O1', 'E1', 'E2']);
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r9b.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r9b.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r9b.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// lot R9c (décision 139 ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-r9c.mjs), dont
// lot-r9c.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter. Mutations qui
// doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus (ou
// se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-r9c.mjs (lot R9c) porte C1, C2, R1, R2, P1, T1 et T1b, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-r9c.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['C1', 'C2', 'R1', 'R2', 'P1', 'T1', 'T1b']);
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-r9c.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-r9c.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-r9c.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Lot R9b (décision 135 (c) ; décisions 78 f et 86 j) : tools/sondes/mort-azur-r9b.mjs, la sonde dont lot-r9b.md § 3
// cite les chiffres de la mort d'Azur en colonie pauvre (2,5) : à la graine 6, le tic de la mort, des relevés tous les
// `pas` tics (colonie vidée, trésor du cœur nul, matière qui descend) et le dernier événement (le cœur perdu). Avec une
// colonie riche (120,150), Azur vit. Mutations qui doivent faire échouer : --colonie non transmis ; la mort non relevée ;
// les relevés absents ; un usage faux accepté.
test('fumée : tools/sondes/mort-azur-r9b.mjs (lot R9b) rend, à la graine 6, la mort d\'Azur en colonie pauvre et sa vie en colonie riche', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/mort-azur-r9b.mjs', '--graines', '6', '--tics', '2200', '--pas', '500', '--json'], { timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  const [l, b] = lignesJson(r);
  assert.deepEqual([l.graine, l.colonie, b.bilan, b.morts.length], [6, { capacite: 2, taux1000: 5 }, true, 1]);
  assert.ok(l.mort > 0 && l.mort <= 2200, JSON.stringify(l.mort));
  assert.deepEqual(l.releves.map(x => x.tic).slice(0, 5), [0, 500, 1000, 1500, 2000]);
  assert.equal(l.releves[1].resteColonie, 0, 'la colonie pauvre vidée au tic 500');
  assert.ok(l.releves[1].matS < l.releves[0].matS, JSON.stringify(l.releves.slice(0, 2)));
  assert.match(l.derniers.at(-1), /"type":"coeurPerdu"/);
  const v = lignesJson(noeud(['tools/sondes/mort-azur-r9b.mjs', '--graines', '6', '--tics', '2200', '--pas', '500', '--colonie', '120,150', '--json'], { timeout: 120000 }))[0];
  assert.equal(v.mort, -1, 'en colonie riche, Azur vit');
  assert.equal(noeud(['tools/sondes/mort-azur-r9b.mjs', '--graines', 'x']).status, 2);
});

// Lot R9c (décision 139 (e) ; décisions 78 f et 86 j) : tools/sondes/tresor-azur-r9c.mjs, la sonde dont lot-r9c.md cite
// les chiffres : pourquoi le gisement qu'Azur atteint ne crédite pas son trésor en colonie pauvre (2,5). À la graine 6 :
// le seul gisement atteint est la colonie (gisement 7, de P), devenue lysat avant le tic 100 ; le puits du cœur n'est
// jamais ouvert en S (φ de sa cellule sous phiCoeur), le crédit du puits est nul ; en colonie riche (120,150), pas de
// lysat, le puits de P s'ouvre et crédite le trésor (plus de 10 P), toujours rien en S. Mutations qui doivent faire
// échouer : --colonie non transmis ; le lysat non relevé ; le crédit lu sur le trésor (et non sur cumul.coeur) ; les
// fenêtres absentes ; un usage faux accepté.
test('fumée : tools/sondes/tresor-azur-r9c.mjs (lot R9c, décision 139 e) rend, à la graine 6, le gisement atteint, le lysat de la colonie pauvre, le puits du cœur fermé et le crédit nul ; en colonie riche, le crédit de P', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/tresor-azur-r9c.mjs', '--graines', '6', '--tics', '2200', '--pas', '500', '--json'], { timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  const [l, b] = lignesJson(r);
  assert.deepEqual([l.graine, l.colonie.capacite, l.colonie.taux1000, l.colonie.nutriment, b.bilan, b.morts.length], [6, 2, 5, 1, true, 1]);
  assert.deepEqual(l.atteints.map(a => [a.gisement, a.nutriment, a.colonie]), [[l.colonie.gisement, 1, true]]);
  assert.ok(l.lysat >= 0 && l.lysat < 100, `lysat au tic ${l.lysat}`);
  assert.deepEqual(l.creditTotal, [0, 0]);
  assert.equal(l.puitsTotal[0], 0);
  assert.deepEqual(l.fenetres.map(x => x.jusqua).slice(0, 4), [500, 1000, 1500, 2000]);
  assert.ok(l.fenetres.every(x => x.surS === 0), 'Azur sur aucun gisement de S');
  const v = lignesJson(noeud(['tools/sondes/tresor-azur-r9c.mjs', '--graines', '6', '--tics', '1000', '--pas', '500', '--colonie', '120,150', '--json'], { timeout: 120000 }))[0];
  assert.deepEqual([v.mort, v.lysat, v.creditTotal[0]], [-1, -1, 0]);
  assert.ok(v.creditTotal[1] > 10 && v.puitsTotal[1] > 0, JSON.stringify([v.creditTotal, v.puitsTotal]));
  assert.equal(noeud(['tools/sondes/tresor-azur-r9c.mjs', '--graines', 'x']).status, 2);
});

// lot A2 (les candidats de l'expert Troc, accepter, Tribut, Pacte et Fusionner ; décisions 78 f et 86 j) : les mutations
// du lot (tools/sondes/mutations-a2.mjs), dont lot-a2.md cite les chiffres. Hors réseau : --verifier compte chaque motif
// (1 attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la
// liste ; un motif qui ne se trouve plus (ou se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-a2.mjs (lot A2) porte X2a à X2y, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-a2.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), Array.from('abcdefghijklmnopqrstuvwxy', c => `X2${c}`));
  assert.equal(l[0].nom, 'le candidat Troc ôté', 'X2a : la première des mutations que nomme l\'essai A2 (1)');
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-a2.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-a2.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-a2.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-a2.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// lot E3 (décisions 97 d, 106 c, 120 f et 136 ; décisions 78 f et 86 j) : les mutations du lot
// (tools/sondes/mutations-e3.mjs), dont lot-e3.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1
// attendu), sans rien muter. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la
// liste ; un motif qui ne se trouve plus (ou se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-e3.mjs (lot E3) porte B1 à B6, P1, P2, G1, G2, S1, N1, N2, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e3.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'P1', 'P2', 'G1', 'G2', 'S1', 'N1', 'N2']);
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-e3.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e3.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e3.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e3.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot I4 : le script des mutations dont lot-i4.md cite les résultats
// (tools/sondes/mutations-i4.mjs, sur le modèle de mutations-i3b.mjs), dont la mutation nommée de la décision 106 (f),
// N1. Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le
// dépôt lui-même accepté.
test('fumée : tools/sondes/mutations-i4.mjs (lot I4) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i4.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (lot I4b, contre-i4.md m1 à m3 et m5 : les mutations X4, X8, X10 de la contre-épreuve et H2, l'Humeur du champ 31
  // laissée à 0, rejoignent la sonde ; forme d'avant : la liste s'arrêtait à 'P3')
  // (lot I4b, D1 : S1 et S2, les mutations de l'essai J3-93 de tests/touchers-acte2.test.mjs ; forme d'avant : la liste
  // s'arrêtait à 'H2')
  assert.deepEqual(l.map(x => x.id), ['N1', 'C1', 'C2', 'C3', 'R1', 'R2', 'R3', 'F1', 'F2', 'F3', 'E1', 'M1', 'H1', 'P1', 'P2', 'P3', 'X4', 'X8', 'X10', 'H2', 'S1', 'S2']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i4.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i4.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i4.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// Lot E3b (J3-43, décision 140 c ; décisions 78 f et 86 j) : tools/sondes/dedale-pioche-e3b.mjs, la sonde dont lot-e3b.md
// cite les chiffres : le Scripté du Dédale, l'état porté donnant marquesDepuisPioche. À la graine 1, compte porté 5 : la
// première marque du joueur ouvre une pioche passable (numéro 1) à la fin de son pouls, au milieu du lieu ; le Scripté y
// prend la carte 0 (au journal, au tic de la pause) et la partie reprend ; le compte vaut 0 ensuite. Compte porté 0 :
// aucune pioche dans les mêmes tics. Mutations qui doivent faire échouer : --marques non transmis à l'état porté ; la
// pioche non relevée ; le choix lu ailleurs qu'au journal ; un usage faux accepté.
// (refondu, lot T3-1, décision 230 : la première marque du Dédale vient plus tard, à 4 619 ; la partie est suivie 4 700 tics. Forme d'avant : 2 600)
test('fumée : tools/sondes/dedale-pioche-e3b.mjs (lot E3b, J3-43) rend, à la graine 1 et au compte porté 5, une pioche passable au milieu du Dédale, la carte 0 et la reprise ; au compte 0, aucune pioche', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/dedale-pioche-e3b.mjs', '--graines', '1', '--duree', '4700', '--json'], { timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  const [l, b] = lignesJson(r);
  assert.deepEqual([l.graine, l.marquesPortees, b.bilan, b.graines, b.piochesAuMilieu, b.reprises], [1, 5, true, 1, 1, 1]);
  assert.equal(l.ouvertes.length, 1);
  const o = l.ouvertes[0];
  assert.deepEqual([o.passable, o.numero], [1, 1]);
  assert.equal(o.tic % 60, 59, 'à une fin de pouls');
  assert.equal(o.tic, l.marques[0][0], 'au pouls de la première marque');
  assert.deepEqual(l.choix, [[o.tic + 1, 0]], 'la carte 0, inscrite au tic de la pause');
  assert.deepEqual([l.compte, l.piochesOuvertes, l.piochesPassees, l.dernierTic], [l.marques.length - 1, 1, 0, 4699]);
  const z = lignesJson(noeud(['tools/sondes/dedale-pioche-e3b.mjs', '--graines', '1', '--duree', '4700', '--marques', '0', '--json'], { timeout: 120000 }))[0];
  assert.deepEqual([z.marquesPortees, z.ouvertes.length, z.choix.length, z.compte], [0, 0, 0, z.marques.length]);
  assert.equal(noeud(['tools/sondes/dedale-pioche-e3b.mjs', '--graines', 'x']).status, 2);
});

// lot E3b (décision 140 c, d ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-e3b.mjs), dont
// lot-e3b.md cite les chiffres. Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter. Mutations qui
// doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se trouve plus (ou
// se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
test('fumée : tools/sondes/mutations-e3b.mjs (lot E3b) porte E3, E3b, P1 à P6, O1 et F18 à F23, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-e3b.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['E3', 'E3b', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'O1', 'F18', 'F19', 'F20', 'F21', 'F21b', 'F22', 'F22b', 'F23']);
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-e3b.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-e3b.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-e3b.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
});

// lot I4c (décisions 141 c et 141 d ; décisions 78 f et 86 j) : les mutations du lot (tools/sondes/mutations-i4c.mjs),
// dont lot-i4c.md cite les résultats. Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter.
// Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée de la liste ; un motif qui ne se
// trouve plus (ou se trouve deux fois) ; le dépôt lui-même accepté ; un usage faux accepté.
// (corrections après la contre-épreuve d'I4c : la sonde gagne H1, la borne « au plus + 5 » rendue à la feuille de la
// rivale de l'acte II (M1), et X3, X5, X7, les mutations de la contre-épreuve qui survivaient (m1 à m3). Forme d'avant :
// « l.map(x => x.id), ['U1', 'U2', 'U3', 'U4', 'F1', 'F2', 'E1', 'E2', 'E3', 'E4', 'A1', 'A2', 'A3', 'A4'] » ; le titre de
// l'essai est gardé tel quel)
test('fumée : tools/sondes/mutations-i4c.mjs (lot I4c) porte U1 à U4, F1, F2, E1 à E4 et A1 à A4, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-i4c.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['U1', 'U2', 'U3', 'U4', 'F1', 'F2', 'E1', 'E2', 'E3', 'E4', 'A1', 'A2', 'A3', 'A4', 'H1', 'X3', 'X5', 'X7']);
  for (const x of l) {
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.id} ${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.id} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-i4c.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-i4c.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i4c.mjs', RACINE, '--verifier', '--seules=Z9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-i4c.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L3, tâche 1 : le script des mutations dont lot-l3-1.md cite les résultats
// (tools/sondes/mutations-l31.mjs : tools/verif-carmin.mjs, stockCompte de objectifs-acte2.js, carmin.json, la ligne de
// Carmin de notions.json). Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ; un motif qui ne se
// trouve plus ; le dépôt lui-même accepté ; un fichier muté non rendu.
test('fumée : tools/sondes/mutations-l31.mjs (lot L3, tâche 1) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l31.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'O1', 'D1', 'D2', 'D3', 'D4', 'D5']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.nom} : le texte muté se lit`);
    assert.deepEqual(x.rendus, [x.fichier]);
  }
  assert.equal(noeud(['tools/sondes/mutations-l31.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l31.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l31.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l31.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L3, tâche 2 : le script des mutations dont lot-l3-2.md cite les résultats
// (tools/sondes/mutations-l32.mjs : le Scripté de Carmin, src/interface/automates/politique-carmin.js, et M1 à M5 et m1 de
// contre-l3-1.md sur tools/verif-carmin.mjs). Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ;
// un motif qui ne se trouve plus ; le dépôt lui-même accepté ; un fichier muté non rendu.
test('fumée : tools/sondes/mutations-l32.mjs (lot L3, tâche 2) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l32.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12', 'M1', 'M2', 'M3', 'M3b', 'M4', 'M5', 'm1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.nom} : le texte muté se lit`);
    assert.deepEqual(x.rendus, [x.fichier]);
  }
  assert.equal(noeud(['tools/sondes/mutations-l32.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l32.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l32.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l32.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L3, tâche 2 : la sonde de Carmin dont lot-l3-2.md cite les mesures
// (tools/sondes/carmin-l32.mjs : une partie du Scripté, relevée par pas de tics ; colonies, crans, demandes du joueur et de
// Carmin). Mutations qui doivent faire échouer l'essai : le relevé hors du pas ; les colonies lues au numéro du lieu (C1 au
// lieu de C1 + 1 : N reste 120 sous l'extraction) ; une option inconnue acceptée ; la faim du cœur non relevée.
test('fumée : tools/sondes/carmin-l32.mjs (lot L3, tâche 2) joue le Scripté de Carmin et relève colonies, crans et demandes au pas donné', { timeout: 120000 }, () => {
  const r = noeud(['tools/sondes/carmin-l32.mjs', '--graine=1', '--duree=1210', '--pas=600', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r), rel = l.filter(x => x.tic !== undefined && x.cellules !== undefined), fin = l.find(x => x.fin);
  assert.deepEqual(rel.map(x => x.tic), [600, 1200]);
  for (const x of rel) {
    for (const k of ['joueurC1', 'joueurC2', 'carminC1', 'carminC2']) assert.ok([0, 1, 2].includes(x[k].cran), k);
    assert.ok(x.c1 > 0 && x.c1 <= 120 && x.c2 > 0 && x.c2 <= 120);
  }
  assert.ok(rel[1].c1 < 120, 'C1 extraite par le joueur au tic 1 200 (le numéro du monde)');
  assert.equal(rel[1].joueurC1.cran, 1, 'la Retenue du Scripté sur C1');
  assert.deepEqual([fin.fin.graine, fin.fin.tic], [1, 1210]);
  // (lot L3, tâche 2, rapport : la faim du cœur et les corps déliés de 10 cellules ou plus, relevés aussi ; graine 1 : le
  // cœur 0 affamé au tic 539)
  const faim = l.filter(x => x.type === 'coeurAffame');
  assert.ok(faim.some(x => x.tic === 539 && x.coeur === 0), JSON.stringify(faim));
  assert.ok(l.filter(x => x.type === 'delie').every(x => x.cellules >= 10));
  assert.equal(noeud(['tools/sondes/carmin-l32.mjs', '--inconnue']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-l32.mjs', '--options={"cran":5}']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L3, tâche 3 : le script des mutations dont lot-l3-3.md cite les résultats
// (tools/sondes/mutations-l33.mjs : la variante pillerPartout de tools/verif-carmin.mjs et la sonde carmin-l33.mjs).
// Mutations qui doivent faire échouer l'essai : une mutation ôtée de la liste ; un motif qui ne se trouve plus ; le dépôt
// lui-même accepté ; un fichier muté non rendu.
// Refondu au m1 de contre-l3-3.md : la liste porte aussi S5 à S9, les mutations X1 à X5 de la contre-épreuve (signe du
// télégraphe, ordre de l'automate et de la pioche, session des distances non refermée, < devenu <=, pacte lu avant les
// jetons). Ancienne forme : assert.deepEqual(l.map(x => x.id), ['Q1', 'S1', 'S2', 'S3', 'S4']);
test('fumée : tools/sondes/mutations-l33.mjs (lot L3, tâche 3) trouve chaque motif une fois dans les sources (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l33.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.deepEqual(l.map(x => x.id), ['Q1', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string'); assert.equal(typeof x.fichier, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois`);
    assert.equal(x.compile, true, `${x.nom} : le texte muté se lit`);
    assert.deepEqual(x.rendus, [x.fichier]);
  }
  assert.equal(noeud(['tools/sondes/mutations-l33.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l33.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l33.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l33.mjs', RACINE, '--verifier', '--inconnu']).status, 2);
});

// Décisions 78 (f) et 86 (j) du J3, lot L3, tâche 3 : la sonde de Carmin dont lot-l3-3.md cite les mesures
// (tools/sondes/carmin-l33.mjs : une partie de Carmin par une variante de tools/verif-carmin.mjs ; à chaque décision des
// rivales dès la ronde `raids.desRonde`, la première condition du raid de Carmin (candidatRaid, rivales/carmin.js) qui
// manque, ou le candidat raid et son rang ; la part des tics où un cœur non provisoire du joueur est repu en S et en P,
// J3-16) ; les raids annoncés (raidAnnonce) ; un plantage de la partie (exception : tic, message, dernières commandes du
// joueur ; code 3). La sonde ne doit pas changer la partie : son empreinte finale est celle de verif-carmin sur la même
// graine et la même durée. Mutations qui doivent faire échouer l'essai : la vérification une ronde trop tard (S1) ; la
// vérification hors du tic de décision des rivales (S2) ; la vérification dès la ronde 1 (S3).
// Corrigé au m1 de contre-l3-3.md : cet essai ne prend pas S4 (sur la graine 1, aucun cœur n'est repu avant le tic 3 700) ;
// l'ancien en-tête le nommait (« le repu compté sur les cœurs provisoires aussi (S4, la part S de la graine 1 : 0,0 sur
// 3 700 tics, et tous les tics comptés) »). S4 est pris par l'essai du repu d'un tic, plus bas ; S5 à S9 par les deux
// essais qui suivent celui-ci. Les assertions de cet essai ne changent pas.
test('fumée : tools/sondes/carmin-l33.mjs (lot L3, tâche 3) relève les conditions du raid et le repu sans changer la partie', { timeout: 240000 }, async () => {
  const r = noeud(['tools/sondes/carmin-l33.mjs', '--graine=1', '--duree=3700', '--json'], { timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  const l = lignesJson(r), f = l.find(x => x.fin), rd = l.find(x => x.raid), rp = l.find(x => x.repu);
  assert.deepEqual([f.fin.graine, f.fin.variante, f.fin.tic], [1, 'complet', 3700]);
  assert.equal(f.fin.plantage, null);
  assert.deepEqual(rd.raid.annonces, [], 'graine 1 : aucun raid annoncé avant le tic 3 700');
  const { jouerCarmin } = await import(pathToFileURL(join(RACINE, 'tools/verif-carmin.mjs')).href);
  assert.equal(f.fin.empreinte, jouerCarmin({ graine: 1, variante: 'complet', duree: 3700 }).empreinteFin, 'la sonde ne change pas la partie');
  // les décisions des rivales aux tics ≡ 2 (mod 10), dès le tic 3 600 (ronde 3, raids.desRonde de carmin.json)
  assert.equal(rd.raid.verifications, 10);
  assert.equal(rd.raid.premiere, 3602);
  const RAISONS = ['ronde', 'dejaRaide', 'enRaid', 'jetons', 'pacte', 'notions', 'joueur', 'aucunPontIsole', 'horsPortee', 'coteOuEpingle', 'candidat'];
  assert.ok(Object.keys(rd.raid.raisons).every(k => RAISONS.includes(k)), JSON.stringify(rd.raid.raisons));
  assert.equal(Object.values(rd.raid.raisons).reduce((a, b) => a + b, 0), 10);
  assert.ok(rd.raid.candidats >= 0 && rd.raid.meilleur <= rd.raid.candidats);
  // le repu : tous les tics joués comptés, une part par nutriment dans [0, 1]
  assert.equal(rp.repu.tics, 3700);
  for (const k of ['S', 'P']) assert.ok(rp.repu[k] >= 0 && rp.repu[k] <= 1, k);
  assert.equal(rp.repu.S, 0, 'graine 1 : aucun cœur non provisoire repu en S avant le tic 3 700');
  assert.equal(noeud(['tools/sondes/carmin-l33.mjs', '--inconnue']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-l33.mjs', '--graine=1', '--variante=glouton']).status, 2);
});

// m1 de contre-l3-3.md (décisions 78 f et 86 j du J3) : la mesure qui fonde D2 de lot-l3-3.md (les raisons du raid de
// Carmin) n'était gardée par aucun essai : la fumée de la graine 1 s'arrête toujours à « jetons ». Ici, la graine 10 du
// Scripté complet jusqu'au tic 4 100, où Carmin a 3 jetons libres dans 7 décisions (docs/v2/j3/sonde-carmin-l3-3.jsonl :
// premier candidat au tic 3 632), jouée dans ce processus par sonder() : les comptes exacts des raisons ; après chaque
// lecture qui ouvre la session des distances de Carmin (horsPortee, coteOuEpingle, candidat), la session est refermée ;
// au premier candidat, trois lectures sur l'état touché puis rendu : un télégraphe de Morsure en attente ôte un jeton
// (raison « jetons ») ; un pacte en cours donne « pacte » ; un pacte et un jeton pris donnent « jetons », lu avant le pacte
// comme dans candidatRaid. L'empreinte finale est celle de jouerCarmin (la sonde et ces lectures ne changent pas la
// partie). Mutations qui doivent faire échouer l'essai : le télégraphe compté n++ dans jetonsDisponibles (S5, X1 de la
// contre-épreuve) ; la session non refermée (S7, X3) ; jetons < devenu <= (S8, X4) ; le pacte lu avant les jetons (S9, X5).
// Ajout après la première passe des mutations (S7 survivait : candidatsRivale referme la session après la sonde, seule
// la raison horsPortee la laisserait ouverte, et la graine 10 n'en a pas) : au premier candidat, la distance de Carmin
// aux Ponts isolés du joueur (distancePonts, la lecture de d_r de raisonRaid) est lue seule, et la session est refermée.
// Refonte L3-5 (décision 145 b : Carmin à 4 jetons, raid.jetons à 3). Titre d'avant : « … quand Carmin a 3 jetons libres
// (graine 10, tic 4 100) … » ; à la graine 10, les 50 vérifications jusqu'au tic 4 100 échouent désormais toutes sur les
// jetons (mesuré), l'essai n'aurait plus de candidat. Il passe à la graine 3 (premier candidat au tic 3 682, Carmin y a 3
// jetons libres sur 4). Comptes d'avant : vus.ouvertes 7 ; raisons { jetons: 43, candidat: 7 } ; premiers { jetons: 3602,
// candidat: 3632 } ; candidats 7 ; écarts aux tics [3632, 3872, 3962, 4012, 4042] ; empreinte de jouerCarmin graine 10.
// Reprise (lot T2b-1a, décision 182 d : les Poussées du joueur et de Carmin font leur chemin) : à la graine 3, Carmin n'a plus que deux jetons libres aux 50
// vérifications. L'essai passe à la graine 4, la première où Carmin a 3 jetons libres sur 4 à son premier candidat et 5 candidats. Forme d'avant : graine 3, premier
// candidat au tic 3 682, écarts aux tics [3682, 3942, 3982, 4022, 4092].
test('fumée : tools/sondes/carmin-l33.mjs (m1 de contre-l3-3) compte exactement les raisons du raid quand Carmin a 3 jetons libres sur 4 (graine 4, tic 4 100), referme la session des distances et lit les jetons avant le pacte', { timeout: 300000 }, async () => {
  const S = await import(pathToFileURL(join(RACINE, 'tools/sondes/carmin-l33.mjs')).href);
  const { LIBRE, PRIS } = await import(pathToFileURL(join(RACINE, 'src/logique/intention.js')).href);
  const { GENRES_INTENTION: G } = await import(pathToFileURL(join(RACINE, 'src/logique/trame-format.js')).href);
  const { jouerCarmin } = await import(pathToFileURL(join(RACINE, 'tools/verif-carmin.mjs')).href);
  const CARMIN = 2, vus = { ouvertes: 0, touchees: 0 };
  const r = S.sonder({ graine: 4, variante: 'complet', duree: 4100, surVerification(monde, x) {
    if (x.raison === 'horsPortee' || x.raison === 'coteOuEpingle' || x.raison === 'candidat') {
      vus.ouvertes++;
      assert.equal(monde.travail.estim.session, 0, `tic ${monde.tic} : session des distances de Carmin restée ouverte`);
    }
    if (x.raison !== 'candidat' || vus.touchees > 0) return;
    vus.touchees++;
    const org = monde.organismes[CARMIN], E = org.etatJ2, J = org.etat.jetons, pacte = E.pacte;
    assert.equal(J.length, 4, 'Carmin a 4 jetons (145 b)');
    assert.equal(J.filter(j => j.etat === LIBRE).length, 3, 'au candidat, 3 jetons de Carmin sont libres');
    // un télégraphe de Morsure en attente prendra un jeton : 2 disponibles
    const t = E.telegraphes.findIndex(l => l.genre === 0);
    E.telegraphes[t].genre = G.morsure;
    try { assert.equal(S.raisonRaid(monde, CARMIN).raison, 'jetons', 'télégraphe de Morsure en attente'); } finally { E.telegraphes[t].genre = 0; }
    E.pacte = { fin: monde.tic + 1 };
    try {
      assert.equal(S.raisonRaid(monde, CARMIN).raison, 'pacte', 'pacte en cours, 3 jetons libres');
      const a = J.findIndex(j => j.etat === LIBRE);
      J[a].etat = PRIS;
      try { assert.equal(S.raisonRaid(monde, CARMIN).raison, 'jetons', 'pacte en cours et un jeton pris : les jetons d\'abord'); } finally { J[a].etat = LIBRE; }
    } finally { E.pacte = pacte; }
    assert.equal(S.raisonRaid(monde, CARMIN).raison, 'candidat', 'état rendu');
    // la lecture de d_r seule : ouverte, puis refermée (S7)
    const ponts = S.pontsIsoles(monde);
    assert.ok(ponts.length > 0, 'au candidat, le joueur a un Pont isolé');
    const d = S.distancePonts(monde, CARMIN, ponts);
    assert.ok(d <= 60, `d_r ${d}`);
    assert.equal(monde.travail.estim.session, 0, 'distancePonts referme la session des distances de Carmin');
  } });
  assert.equal(vus.touchees, 1);
  assert.equal(vus.ouvertes, 5);
  assert.equal(r.fin.plantage, null);
  assert.deepEqual([r.fin.tic, r.fin.etat], [4100, 'enCours']);
  assert.equal(r.raid.verifications, 50);
  assert.equal(r.raid.premiere, 3602);
  assert.deepEqual(r.raid.raisons, { jetons: 45, candidat: 5 });
  assert.deepEqual(r.raid.premiers, { jetons: 3602, candidat: 3702 });
  assert.deepEqual([r.raid.candidats, r.raid.meilleur], [5, 0]);
  assert.deepEqual(r.raid.ecarts.map(e => e.tic), [3702, 3752, 3822, 3892, 3962]);
  assert.ok(r.raid.ecarts.every(e => e.choisi === false && e.uRaid < 0 && e.uMax > 0), JSON.stringify(r.raid.ecarts));
  assert.deepEqual(r.raid.annonces, []);
  assert.equal(r.fin.empreinte, jouerCarmin({ graine: 4, variante: 'complet', duree: 4100 }).empreinteFin, 'la sonde et ses lectures ne changent pas la partie');
});

// m1 de contre-l3-3.md : la sonde joue dans l'ordre de jouerCarmin (tools/verif-carmin.mjs) : l'automate (apres), puis la
// pioche passable qu'il n'a pas prise (prendrePiochePassable). L'aléatoire de la graine 15 ne prend pas la pioche passable
// du tic 7 200 : l'ordre change la partie. L'empreinte finale de la sonde est celle du relevé de L3-3
// (docs/v2/j3/verif-carmin-l3-3.jsonl, aléatoire, graine 15, empreinteFin). Mutation qui doit faire échouer l'essai : la
// pioche prise avant l'automate (S6, X2 de la contre-épreuve).
// Refonte L3-5 (décision 145 b). Forme d'avant : titre « … comme jouerCarmin (aléatoire, graine 15) », relevé
// docs/v2/j3/verif-carmin-l3-3.jsonl, ligne aléatoire graine 15 (pioche 1, empreinteFin), sonder({ graine: 15, variante:
// 'aleatoire' }), et la sonde comparée à la ligne du relevé (tics, issue, empreinte). Avec 4 jetons, l'aléatoire ne prend
// plus de pioche passable aux graines 1 à 20 (mesuré), et le relevé de L3-3 ne décrit plus la partie. Les variantes du
// Scripté prennent la pioche elles-mêmes (l'ordre n'y change rien : S6 survit aux graines complet 2, c1 1 et 2, b1 2,
// c1b1 2, mesuré) ; le naïf de la graine 9 la laisse et l'ordre y change la partie (S6 pris, mesuré). La référence est
// jouerCarmin de la même partie, jouée ici (aucun relevé ne porte le naïf).
test('fumée : tools/sondes/carmin-l33.mjs (m1 de contre-l3-3) joue l\'automate avant la pioche passable, comme jouerCarmin (naïf, graine 9)', { timeout: 300000 }, async () => {
  const S = await import(pathToFileURL(join(RACINE, 'tools/sondes/carmin-l33.mjs')).href);
  const { jouerCarmin } = await import(pathToFileURL(join(RACINE, 'tools/verif-carmin.mjs')).href);
  const j = jouerCarmin({ graine: 9, variante: 'naif' });
  const ligne = { tics: j.tics, issue: j.issue, empreinteFin: j.empreinteFin, commandes: j.commandes };
  assert.equal(ligne.commandes.pioche, 1, 'jouerCarmin prend la pioche passable');
  const r = S.sonder({ graine: 9, variante: 'naif' });
  assert.equal(r.fin.plantage, null);
  assert.deepEqual([r.fin.tic, r.fin.etat, r.fin.cause], [ligne.tics, ligne.issue.etat, ligne.issue.cause]);
  assert.equal(r.fin.empreinte, ligne.empreinteFin);
});

// m1 de contre-l3-3.md : le repu d'un tic (J3-16) ne compte que les cœurs non provisoires du joueur (repuDuTic, la règle
// que la sonde applique à chaque tic). Mutation qui doit faire échouer l'essai : le repu compté sur les cœurs provisoires
// aussi (S4).
test('fumée : tools/sondes/carmin-l33.mjs (m1 de contre-l3-3) ne compte le repu que sur les cœurs non provisoires', async () => {
  const { repuDuTic } = await import(pathToFileURL(join(RACINE, 'tools/sondes/carmin-l33.mjs')).href);
  const provisoireRepu = { provisoire: 1, repu: [1, 1] };
  assert.deepEqual([repuDuTic([], 0), repuDuTic([], 1)], [0, 0]);
  assert.deepEqual([repuDuTic([provisoireRepu], 0), repuDuTic([provisoireRepu], 1)], [0, 0], 'un cœur provisoire repu ne compte pas');
  const H = [provisoireRepu, { provisoire: 0, repu: [0, 1] }];
  assert.deepEqual([repuDuTic(H, 0), repuDuTic(H, 1)], [0, 1]);
  assert.deepEqual([repuDuTic([{ provisoire: 0, repu: [1, 0] }, provisoireRepu], 0), repuDuTic([{ provisoire: 0, repu: [1, 0] }], 1)], [1, 0]);
});

// Lot L3, tâche 4 du J3 (Carmin, politique écran ; décision 144 d ; décisions 78 f et 86 j) : les mutations du lot
// (tools/sondes/mutations-l34.mjs) et la sonde dont lot-l3-4.md cite les chiffres (tools/sondes/carmin-ecran-l34.mjs : la
// politique écran de Carmin jouée par gestes, Carmin posé livré, et son ombre — les décisions qu'elle prend sur observer()
// seul, comparées à celles du Scripté). Hors réseau : --verifier compte chaque motif (1 attendu), sans rien muter ; la
// sonde joue la graine 1 sur 300 tics. Mutations qui doivent faire échouer l'essai : un script absent ; une mutation ôtée
// de la liste ; un motif qui ne se trouve plus ; le dépôt lui-même accepté ; la sonde qui ne rend plus sa partie, ses
// manquées par type ou son résumé.
test('fumée : tools/sondes/mutations-l34.mjs (lot L3, tâche 4) porte L1, L2, C1, E1, V1 à V4, N1, P1, G1, F1, S1 à S4 et A1, trouve chaque motif une fois (--verifier) et refuse de muter le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-l34.mjs', RACINE, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  // (corrections après contre-épreuve, M1 et m2 de contre-l3-4.md) la liste gagne N2 (le cran noté toujours 1, X4 de la
  // contre-épreuve), H1 et H2 (LU_HORS_ECRAN vide, ou nommant un autre champ) et R1 (la ligne `retenue` de la table
  // montrée sans condition) ; forme d'avant :
  //     assert.deepEqual(l.map(x => x.id), ['L1', 'L2', 'C1', 'E1', 'V1', 'V2', 'V3', 'V4', 'N1', 'P1', 'G1', 'F1', 'S1', 'S2', 'S3', 'S4', 'A1']);
  assert.deepEqual(l.map(x => x.id), ['L1', 'L2', 'C1', 'E1', 'V1', 'V2', 'V3', 'V4', 'N1', 'P1', 'G1', 'F1', 'S1', 'S2', 'S3', 'S4', 'A1', 'N2', 'H1', 'H2', 'R1']);
  for (const x of l) {
    assert.equal(typeof x.nom, 'string');
    assert.ok(Array.isArray(x.essais) && x.essais.length > 0, x.nom);
    assert.equal(x.motifs, 1, `${x.nom} : motif trouvé ${x.motifs} fois dans ${x.fichier}`);
    assert.equal(x.compile, true, `${x.nom} : le texte muté se lit`);
  }
  assert.equal(noeud(['tools/sondes/mutations-l34.mjs', RACINE]).status, 2, 'le dépôt lui-même est refusé');
  assert.equal(noeud(['tools/sondes/mutations-l34.mjs']).status, 2);
  assert.equal(noeud(['tools/sondes/mutations-l34.mjs', RACINE, '--verifier', '--seules=Q9']).status, 2);
});

test('fumée : tools/sondes/carmin-ecran-l34.mjs (lot L3, tâche 4) joue la politique écran de Carmin par gestes et son ombre sur une graine, et rend une ligne par graine et un résumé', { timeout: 180000 }, () => {
  const r = noeud(['tools/sondes/carmin-ecran-l34.mjs', '--graines', '1-1', '--duree', '300', '--json'], { timeout: 170000 });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const l = lignesJson(r);
  assert.equal(l.length, 2, r.stdout);
  const [p, { resume }] = l;
  assert.equal(p.graine, 1);
  for (const c of ['gagne', 'issue', 'avancement', 'soumises', 'jouees', 'manques', 'manquesTypes', 'refus', 'directes', 'manquements', 'ms']) assert.ok(c in p.ecran, `ecran.${c}`);
  for (const c of ['issue', 'decisions', 'ombre', 'ecarts', 'premierEcart', 'ms']) assert.ok(c in p.ombre, `ombre.${c}`);
  assert.ok(p.ombre.decisions >= 1 && p.ombre.ecarts === 0, JSON.stringify(p.ombre));
  assert.equal(p.ecran.directes, 0);
  for (const c of ['graines', 'options', 'gagnees', 'refusNotion', 'directes', 'manquesTypes', 'retenue', 'seuilsTenus', 'ecartsOmbre', 'decisionsOmbre', 'issuesScripte']) assert.ok(c in resume, `resume.${c}`);
  assert.equal(noeud(['tools/sondes/carmin-ecran-l34.mjs', '--graines', '0-1']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-ecran-l34.mjs', '--inconnu']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-ecran-l34.mjs', '--duree', '0']).status, 2);
  assert.equal(noeud(['tools/sondes/carmin-ecran-l34.mjs', '--options', '{non']).status, 2);
});

// Décision 145 (b) du J3 (lot L3, tâche 5), décisions 78 (f) et 86 (j) : tools/sondes/raids-carmin-l35.mjs, le bilan des
// raids de Carmin sur une plage de graines (la part des décisions qui échouent sur les jetons, les raids annoncés), joué
// par sonder() de carmin-l33.mjs. Fumée : la graine 1 jusqu'au tic 3 700 (les décisions des tics 3 602 à 3 692) ; les
// raisons somment aux décisions ; les comptes sont ceux de sonder() ; une option fausse rend le code 2.
test('fumée : tools/sondes/raids-carmin-l35.mjs (décision 145 b) somme les raisons du raid de sonder() sur une plage de graines', { timeout: 300000 }, async () => {
  const B = await import(pathToFileURL(join(RACINE, 'tools/sondes/raids-carmin-l35.mjs')).href);
  const S = await import(pathToFileURL(join(RACINE, 'tools/sondes/carmin-l33.mjs')).href);
  const r = B.bilanRaids({ a: 1, b: 1, duree: 3700 }), s = S.sonder({ graine: 1, duree: 3700 });
  assert.equal(r.graines.length, 1);
  assert.equal(r.decisions, s.raid.verifications);
  assert.equal(r.decisions, 10, 'les décisions des tics 3 602 à 3 692');
  assert.equal(Object.values(r.raisons).reduce((x, y) => x + y, 0), r.decisions, 'les raisons somment aux décisions');
  assert.deepEqual(r.raisons, s.raid.raisons);
  assert.equal(r.jetons, s.raid.raisons.jetons ?? 0);
  assert.equal(r.partJetons, r.jetons / r.decisions);
  assert.deepEqual([r.annonces, r.parties], [s.raid.annonces.length, s.raid.annonces.length > 0 ? 1 : 0]);
  assert.equal(noeud(['tools/sondes/raids-carmin-l35.mjs', '--inconnue']).status, 2);
  assert.equal(noeud(['tools/sondes/raids-carmin-l35.mjs', '--graines=3-1']).status, 2);
});

// Décision 145 (d) du J3 (lot L3, tâche 5), décisions 78 (f) et 86 (j) : tools/sondes/delie-carmin-l35.mjs, la topologie
// du corps délié de Carmin (ce que porte la branche déliée du joueur : ses cellules sur C1, sur C2, en Citerne ; le lien
// avec le corps du cœur ; les cellules perdues depuis la composition d'avant et leur nouveau propriétaire). Fumée : la
// graine 10 du complet jusqu'au tic 5 730, `options` du Scripté passées telles quelles ; chaque délié relevé est celui de
// l'événement `delie` de la partie, et ses comptes tiennent entre eux ; une option fausse rend le code 2.
test('fumée : tools/sondes/delie-carmin-l35.mjs (décision 145 d) relève la topologie de chaque corps délié du joueur', { timeout: 300000 }, async () => {
  const D = await import(pathToFileURL(join(RACINE, 'tools/sondes/delie-carmin-l35.mjs')).href);
  // (refondu au lot S1-1f, décision 154 a : le corps délié de la graine 10 est un relevé du lot L3, d'avant la pousse choisie ; il
  // se rejoue sur les données de son temps. Forme d'avant : sans `source`)
  const { lieuCarmin } = await import(pathToFileURL(join(RACINE, 'tools/verif-carmin.mjs')).href), { pousseChoisie, usureMorsure, ...source } = lieuCarmin();
  const r = D.sonderDelie({ graine: 10, duree: 5730, options: D.OPTIONS_SANS_RELIER, source });
  assert.equal(r.graine, 10);
  assert.ok(Array.isArray(r.delies) && Array.isArray(r.evenementsDelie));
  assert.deepEqual(r.delies.map(d => [d.tic, d.cellules]), r.evenementsDelie.map(e => [e.tic, e.cellules]), 'un relevé par événement delie du joueur (seuil de 10 cellules)');
  for (const d of r.delies) {
    assert.equal(d.tic % 10, 9, 'les corps se composent au tic ≡ 9 mod 10');
    assert.equal(d.deliee.cellules, d.cellules);
    for (const c of [d.deliee, d.avecCoeur]) {
      assert.ok(c.surC1 >= 0 && c.surC1 <= c.cellules && c.surC2 >= 0 && c.surC2 <= c.cellules && c.citerne >= 0 && c.citerne <= c.cellules);
    }
    assert.ok(d.deliee.cellules + d.avecCoeur.cellules <= d.cellulesJoueur);
    assert.equal(Object.values(d.perdues.parProprio).reduce((x, y) => x + y, 0), d.perdues.total, 'les perdues somment par propriétaire');
    assert.ok(d.perdues.pont.length <= d.perdues.total);
    assert.equal(d.lien.paires, d.lien.mur + d.lien.autre + d.lien.ouvertes);
    assert.equal(d.lien.ouvertes, 0, 'un délié n’a aucun pas ouvert vers le corps du cœur');
  }
  assert.ok(r.delies.length >= 1, 'graine 10 : le corps de 112 cellules délié au tic 5 719 (lot-l3-2.md § 5.2), sans l’étape qui relie');
  assert.equal(noeud(['tools/sondes/delie-carmin-l35.mjs', '--inconnue']).status, 2);
  assert.equal(noeud(['tools/sondes/delie-carmin-l35.mjs', '--graine=0']).status, 2);
});
