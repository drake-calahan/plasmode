// PLASMODE v2 — les outils des essais E-D du J3 (Le détour refondu, la fin datée de Premier contact, les campagnes qui
// s'arrêtent à Premier contact ; cahier du J3, § 0.9, décision 64 b et h ; branche essais/detour-3 seulement, jamais
// fusionnée). Quatre outils :
//   - essais/outils/patch-detour3.py : patchs par variables d'environnement sur une copie jetable (src/ et tools/) dans une
//     tâche de GitHub Actions : F3P=x,y (F3 du Détour déplacé), DUREES=a,b (une durée par fenêtre de l'objectif relie),
//     FIN_CONTACT=t (fin datée de Premier contact), PGARDE=t (garde de la parade du Scripté du Détour), SANSPARADE=1
//     (le Scripté du Détour sans la parade, diagnostic du cran) ; toujours, la
//     mesure des évaluations où F3 est tenu (intervalles `tenus`) dans les parties du Scripté du Détour (arene-j2.mjs) ;
//   - essais/outils/bilan-detour3.mjs : les fenêtres d'une durée quelconque relues sur ces intervalles (le Scripté ne lit
//     pas l'objectif), les bras du Détour et de Premier contact, les seuils de la décision 64 b ;
//   - essais/outils/sonde-contact.mjs : le relevé d'une partie du Scripté de Premier contact (diagnostic des campagnes) ;
//   - essais/outils/jobs-detour3.sh : les tâches d'une vague (essais/jobs/*.sh).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, readFileSync, rmSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fenetres, fenetreTenue, issueScripte, bilanDetour, bilanContact, lireReleve } from '../essais/outils/bilan-detour3.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const PATCH = join(RACINE, 'essais/outils/patch-detour3.py');

function copie(env) {
  const d = mkdtempSync(join(tmpdir(), 'detour3-'));
  cpSync(join(RACINE, 'src'), join(d, 'src'), { recursive: true });
  cpSync(join(RACINE, 'tools'), join(d, 'tools'), { recursive: true });
  const sortie = execFileSync('python3', [PATCH, 'src'], { cwd: d, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
  return { d, sortie };
}
const lire = (d, n) => JSON.parse(readFileSync(join(d, 'src/logique/lieux', n + '.json'), 'utf8'));

test('patch-detour3 : sans variable, src/ ne change pas ; la mesure des évaluations tenues entre dans arene-j2.mjs', () => {
  const { d, sortie } = copie({});
  try {
    for (const f of ['logique/lieux/detour.json', 'logique/lieux/contact.json', 'logique/lieux/objectifs.js', 'interface/automates/politique-detour.js'])
      assert.equal(readFileSync(join(d, 'src', f), 'utf8'), readFileSync(join(RACINE, 'src', f), 'utf8'), f);
    assert.match(sortie, /aucun/);
    assert.match(readFileSync(join(d, 'tools/arene-j2.mjs'), 'utf8'), /tenus: /);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('patch-detour3 : F3P, DUREES, FIN_CONTACT et PGARDE changent les données et le Scripté ; une fenêtre de 200 tics fait perdre l\'inerte à 3 790', async () => {
  const { d, sortie } = copie({ F3P: '57,80', DUREES: '200,240', FIN_CONTACT: '5400', PGARDE: '600' });
  try {
    assert.match(sortie, /F3P=57,80/);
    const det = lire(d, 'detour'), f3 = det.gisements.find(g => g.numero === 3);
    assert.deepEqual([f3.x, f3.y], [57, 80]);
    assert.deepEqual(det.objectif.duree, [200, 240]);
    assert.equal(lire(d, 'contact').fin, 5400);
    assert.match(readFileSync(join(d, 'src/interface/automates/politique-detour.js'), 'utf8'), /garde: 600,/);
    const { creerPartie, avancerPartie, etatPartie } = await import(pathToFileURL(join(d, 'src/jeu/partie.js')).href);
    const P = creerPartie(det, { graine: 1 });
    for (let t = 0; t < 4000 && etatPartie(P).etat === 'enCours'; t++) avancerPartie(P, 1);
    const e = etatPartie(P);
    assert.deepEqual([e.etat, e.cause, e.tic], ['perdu', 'objectifManque', 3790]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('patch-detour3 : SANSPARADE=1 retire la parade du Scripté du Détour (ni jeton gardé, ni étape 2 ter) ; le Scripté joue encore', async () => {
  const { d, sortie } = copie({ SANSPARADE: '1' });
  try {
    assert.match(sortie, /SANSPARADE=1/);
    const js = readFileSync(join(d, 'src/interface/automates/politique-detour.js'), 'utf8');
    assert.match(js, /const garde = 0;/);
    assert.match(js, /if \(g3 >= 0 && false\) libres = paradeDetour/);
    const { creerScripteLieu, lireLieu } = await import(pathToFileURL(join(d, 'tools/automates/scriptes.mjs')).href);
    const { creerPartie, avancerPartie, etatPartie, evenements } = await import(pathToFileURL(join(d, 'src/jeu/partie.js')).href);
    const P = creerPartie(lireLieu('detour'), { graine: 1 }), A = creerScripteLieu('detour');
    evenements(P); A.avant(P);
    for (let t = 0; t < 600 && etatPartie(P).etat === 'enCours'; t++) { avancerPartie(P, 1); A.apres(P, evenements(P)); }
    assert.ok(A.decisions.length > 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('bilan-detour3 : fenêtres d\'une durée par fenêtre et intervalles d\'évaluations tenues', () => {
  assert.deepEqual(fenetres([3599, 5399], [900, 900]), [[3600, 4490], [5400, 6290]]);
  assert.deepEqual(fenetres([3599, 5399], [900, 240]), [[3600, 4490], [5400, 5630]]);
  const tenus = [[3000, 3590], [4700, 5390], [5640, 6290]];
  assert.equal(fenetreTenue(tenus, [3600, 4490]), false);
  assert.equal(fenetreTenue(tenus, [3600, 4700]), true);
  assert.equal(fenetreTenue(tenus, [5400, 5630]), false);
  assert.equal(fenetreTenue(tenus, [5400, 5640]), true);
  // une partie du Scripté : F3 tenu de 3 300 à 5 398, puis de 5 700 à la fin : la première fenêtre tient, la seconde
  // tient à 900 tics et tombe à 240
  const l = { issue: { etat: 'gagne', tic: 6290 }, gagne: true, f3: { tenus: [[3300, 5390], [5700, 6290]], dernier: 6290 } };
  assert.deepEqual(issueScripte(l, [3599, 5399], [900, 900]), { f1: true, f2: true, gagne: true, tic: 6290 });
  assert.deepEqual(issueScripte(l, [3599, 5399], [900, 240]), { f1: true, f2: false, gagne: false, tic: 5630 });
  // perdue à la première fenêtre (4 490) : perdue pour toute durée plus courte
  const p = { issue: { etat: 'perdu', cause: 'objectifManque', tic: 4490 }, gagne: false, f3: { tenus: [[4500, 4600]], dernier: 4490 } };
  assert.deepEqual(issueScripte(p, [3599, 5399], [600, 240]), { f1: false, f2: null, gagne: false, tic: 4190 });
});

// lignes synthétiques d'un essai du Détour : 20 graines par bras
const serie = (critere, variante, f) => Array.from({ length: 20 }, (_, k) => ({ critere, lieu: 'detour', variante, graine: k + 1, ...f(k + 1) }));
const tenusDe = (a, b) => ({ f3: { tenus: [[a, b]], dernier: Math.max(b, 4490) } });

test('bilan-detour3 : les bras du Détour et les seuils de la décision 64 b (lecture de la décision 87)', () => {
  const L = [
    // Scripté : F3 tenu de 3 400 à la fin sur 19 graines ; la graine 20 tient tard (4 600, hors de la première fenêtre)
    ...serie('J2-38', 'scripte', g => (g < 20 ? { gagne: true, issue: { etat: 'gagne', tic: 6290 }, ...tenusDe(3400, 6290) } : { gagne: false, issue: { etat: 'perdu', tic: 4490 }, ...tenusDe(4600, 4700) })),
    // sans Poussée : F3 jamais tenu dans la première fenêtre sur 18 graines
    ...serie('J2-41', 'sansPoussee', g => (g <= 18 ? { gagne: false, issue: { etat: 'perdu', tic: 4490 }, f3: { tenus: [], dernier: 4490 } } : { gagne: true, issue: { etat: 'gagne', tic: 6290 }, ...tenusDe(4000, 6290) })),
    // Calme : la seconde fenêtre se perd sur 17 graines seulement à 900 tics ; à 240 tics, sur 20
    ...serie('J2-41', 'cranCalme', g => ({ gagne: g > 17, issue: { etat: g > 17 ? 'gagne' : 'perdu', tic: 6290 }, f3: { tenus: g > 17 ? [[3400, 5398], [5800, 6290]] : [[3400, 5390]], dernier: 6290 } })),
    ...serie('J2-33', 'poussee', g => ({ gagne: g > 16 })),
    ...serie('J2-33', 'cran', g => ({ gagne: g > 10 })),
    ...serie('J2-32', 'novice', g => ({ gagne: g <= 13 })),
    ...serie('J2-18', 'expert', g => ({ gagne: g <= 8, j24: { part: g <= 10 ? 0.2 : 0.3 }, j23: { depense: 30, prelevement: 60 } })),
  ];
  const b9 = bilanDetour(L, { prelevements: [3599, 5399], durees: [900, 900] });
  assert.deepEqual([b9.scripte.victoires, b9.scripte.n, b9.scripte.g1_10, b9.scripte.perdues], [19, 20, 10, [20]]);
  assert.deepEqual([b9.seuils.j238.passe, b9.seuils.complet1.k, b9.seuils.complet1.passe], [true, 19, true]);
  assert.deepEqual([b9.seuils.sansPoussee.k, b9.seuils.sansPoussee.passe], [18, true]);
  assert.deepEqual([b9.seuils.calme.k, b9.seuils.calme.passe], [17, false]);
  assert.deepEqual([b9.seuils.victoire.k, b9.seuils.victoire.passe], [19, true]);
  assert.deepEqual([b9.privePoussee.defaites, b9.privePoussee.n, b9.priveCran.defaites], [16, 20, 10]);
  assert.deepEqual([b9.novice.victoires, b9.expert.victoires], [13, 8]);
  assert.equal(b9.expert.j24, 0.25);
  const b2 = bilanDetour(L, { prelevements: [3599, 5399], durees: [900, 240] });
  assert.deepEqual([b2.seuils.calme.k, b2.seuils.calme.passe], [20, true]);
  // les bras qui lisent l'objectif (novice, expert, privés) ne se relisent pas à une autre durée : ils sont marqués
  assert.equal(b2.novice.relu, false);
  assert.equal(b9.novice.relu, true);
});

test('bilan-detour3 : Premier contact à une fin datée (victoire avant la fin et avant 6 000 pour J2-38)', () => {
  const s = (critere, variante, f) => Array.from({ length: 10 }, (_, k) => ({ critere, lieu: 'contact', variante, graine: k + 1, ...f(k + 1) }));
  const L = [
    ...s('J2-38', 'scripte', g => ({ gagne: true, ticGagne: g === 3 ? 5500 : 3000 })),
    ...s('J2-33', 'coupe', g => ({ gagne: g <= 2 })),
    ...s('J2-32', 'novice', g => ({ gagne: g <= 8 })),
    ...s('J2-41', 'sansCoupe', g => ({ dansAnneauAvant5400: g <= 1 ? 4000 : null })),
  ];
  const b = bilanContact(L, { fin: 5400 });
  assert.deepEqual([b.scripte.g1_10, b.scripte.manquees], [9, [3]]);
  assert.deepEqual([b.priveCoupe.defaites, b.priveCoupe.n, b.novice.victoires, b.sansCoupe.k], [8, 10, 8, 9]);
});

test('bilan-detour3 : lireReleve range les lignes par essai d\'après le nom du fichier « c-<essai>~<critère>~… »', () => {
  const d = mkdtempSync(join(tmpdir(), 'releve-'));
  try {
    writeFileSync(join(d, 'c-D8~J2-38~detour~scripte~1-5.jsonl'), '{"critere":"J2-38","graine":1}\n{"critere":"J2-38","graine":2}\n');
    writeFileSync(join(d, 'c-D8~J2-41~detour~cranCalme~1-5.jsonl'), '{"critere":"J2-41","graine":1}\n');
    writeFileSync(join(d, 'c-B~J2-38~detour~scripte~1-5.jsonl'), '{"critere":"J2-38","graine":1}\n');
    writeFileSync(join(d, 'resume.jsonl'), '{"tache":"x"}\n');
    const r = lireReleve(d);
    assert.deepEqual(Object.keys(r).sort(), ['B', 'D8']);
    assert.equal(r.D8.length, 3);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('sonde-contact : une partie courte du Scripté de Premier contact rend son relevé (essai de fumée)', () => {
  const s = execFileSync('node', [join(RACINE, 'essais/outils/sonde-contact.mjs'), '--graine', '1', '--duree', '120'], { cwd: RACINE, encoding: 'utf8' });
  const l = JSON.parse(s.trim().split('\n').at(-1));
  assert.equal(l.graine, 1);
  assert.equal(l.issue.etat, 'enCours');
  assert.ok(Array.isArray(l.releves) && l.releves.length >= 1);
  assert.equal(typeof l.empreinte, 'number');
});

test('jobs-detour3 : une tâche par ligne de la vague, variables et cas en tête', () => {
  const d = mkdtempSync(join(tmpdir(), 'jobs-'));
  try {
    execFileSync('bash', [join(RACINE, 'essais/outils/jobs-detour3.sh'), 'v1', 'D8', 'F3P=57,80', 'J2-38:detour:scripte:1-20 J2-41:detour:cranCalme:1-20'], { cwd: d });
    const f = readdirSync(join(d, 'essais/jobs'));
    assert.deepEqual(f, ['v1-D8.sh']);
    const t = readFileSync(join(d, 'essais/jobs/v1-D8.sh'), 'utf8');
    assert.match(t, /F3P=57,80 bash essais\/outils\/tache-detour3\.sh D8 J2-38:detour:scripte:1-20 J2-41:detour:cranCalme:1-20/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
