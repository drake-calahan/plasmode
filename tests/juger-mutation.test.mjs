// Décision 120 (h) du cahier du J3 (lot L2-5) : la règle commune des sondes de mutations (tools/sondes/mutations-*.mjs).
// Une mutation n'est prise que si un essai NOMMÉ échoue ; l'échec d'un fichier entier (erreur de syntaxe ou de chargement)
// ne compte pas : la sonde dit « mutation invalide » et rend un code non nul. Le juge commun est
// tools/sondes/juger-mutation.mjs (jugerEssais, verdictMutation, compileApres) ; chaque sonde le lit ; --verifier dit, pour
// chaque mutation, si le texte muté se lit (compile) ; C2 de mutations-i2b est réécrite pour compiler (m1 de contre-i3b.md :
// son remplacement laissait un `else` orphelin, et la sonde la comptait « prise » sur l'échec du fichier).
//   (1) jugerEssais sur des sorties TAP de node --test (Node 22) : un essai nommé en échec, un fichier qui ne se charge
//       pas, les deux à la fois, aucun échec, une sortie coupée ;
//   (2) compileApres : un module ES qui se lit, un `else` orphelin, un JSON cassé, un texte Markdown ;
//   (3) chaque tools/sondes/mutations-*.mjs lit le juge commun et ne compte plus `prise: echecs > 0` ;
//   (4) mutations-i2b.mjs --verifier : chaque mutation trouve son motif une fois et son texte muté se lit (C2 compris).
// Forme d'avant (au commit de ces essais) : chaque sonde écrivait `const echecs = lu('fail'), l = { …, prise: echecs > 0, … }`.
// Les modules sont importés dans les essais : avant le code, seul l'essai qui les lit échoue, par son nom.
// Mutations qui doivent faire échouer ces essais : un fichier en échec compté comme un essai nommé ; la sortie coupée
// jugée valide ; compileApres qui rend toujours vrai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const RACINE = new URL('..', import.meta.url).pathname;
const juge = () => import('../tools/sondes/juger-mutation.mjs');
const SONDES = readdirSync(new URL('../tools/sondes/', import.meta.url)).filter(f => /^mutations-.*\.mjs$/.test(f)).sort();

// des sorties TAP de node --test (Node 22), relevées sur des fichiers d'essais jetables
const PIED = (tests, fail) => `# tests ${tests}\n# suites 0\n# pass ${tests - fail}\n# fail ${fail}\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 76.5\n`;
const NOMME = `# Subtest: passe\nok 1 - passe\n  ---\n  duration_ms: 0.4\n  ...\n# Subtest: casse\nnot ok 2 - casse\n  ---\n  failureType: 'testCodeFailure'\n  ...\n# Subtest: parent\n    # Subtest: enfant casse\n    not ok 1 - enfant casse\n      ---\n      ...\nnot ok 3 - parent\n  ---\n  ...\n${PIED(3, 2)}`;
const FICHIER = `# file:///tmp/t/tests/synt.test.mjs:2\n# if (true) { } } else {}\n#               ^\n# SyntaxError: Unexpected token '}'\n# Subtest: tests/synt.test.mjs\nnot ok 1 - tests/synt.test.mjs\n  ---\n  failureType: 'testCodeFailure'\n  exitCode: 1\n  ...\n${PIED(1, 1)}`;
const LES_DEUX = `# Subtest: casse\nnot ok 1 - casse\n  ---\n  ...\n# Subtest: tests/b.test.mjs\nnot ok 2 - tests/b.test.mjs\n  ---\n  ...\n${PIED(3, 2)}`;
const RIEN = `# Subtest: passe\nok 1 - passe\n  ---\n  ...\n${PIED(1, 0)}`;

test('120 (h) (1) : jugerEssais — prise sur un essai nommé ; « mutation invalide » sur un fichier qui ne se charge pas ou une sortie coupée', async () => {
  const { jugerEssais, verdictMutation } = await juge();
  const n = jugerEssais(NOMME);
  assert.deepEqual([n.tests, n.echecs, n.invalide, n.prise], [3, 2, false, true]);
  assert.deepEqual(n.nommes, ['casse', 'parent'], 'les essais de premier niveau en échec ; le sous-essai indenté n\'est pas relu');
  assert.deepEqual(n.fichiers, []);
  assert.equal(verdictMutation(n), 'prise');
  const f = jugerEssais(FICHIER);
  assert.deepEqual([f.tests, f.echecs, f.invalide, f.prise], [1, 1, true, false], 'un fichier qui ne se charge pas ne prend rien');
  assert.deepEqual(f.fichiers, ['tests/synt.test.mjs']);
  assert.equal(verdictMutation(f), 'MUTATION INVALIDE');
  const d = jugerEssais(LES_DEUX);
  assert.deepEqual([d.invalide, d.prise], [true, false], 'un essai nommé en échec ne rachète pas un fichier qui ne se charge pas');
  const r = jugerEssais(RIEN);
  assert.deepEqual([r.tests, r.echecs, r.invalide, r.prise], [1, 0, false, false]);
  assert.equal(verdictMutation(r), 'SURVIT');
  for (const coupe of ['', null, undefined, '# Subtest: casse\nnot ok 1 - casse\n']) {
    const c = jugerEssais(coupe);
    assert.deepEqual([c.invalide, c.prise], [true, false], `sortie coupée : ${JSON.stringify(coupe)}`);
  }
});

test('120 (h) (2) : compileApres — un module qui se lit, un `else` orphelin, un JSON cassé, un texte sans compilation', async () => {
  const { compileApres } = await juge();
  assert.equal(compileApres('src/x.js', 'import { a } from \'./a.js\';\nexport const b = a + 1;\n').compile, true);
  const e = compileApres('src/interface/controle.js', 'export function f(i) {\n  { const j = i; }\n  else return 0;\n}\n');
  assert.equal(e.compile, false);
  assert.match(e.erreur, /SyntaxError/);
  assert.equal(compileApres('src/logique/lieux/x.json', '{ "a": 1 }').compile, true);
  assert.equal(compileApres('src/logique/lieux/x.json', '{ "a": 1, }').compile, false);
  assert.equal(compileApres('docs/v2/trame.md', '« ` } else {').compile, true, 'un texte Markdown n\'a rien à compiler');
});

test('120 (h) (3) : chaque sonde de mutations lit le juge commun et ne compte plus `prise: echecs > 0`', () => {
  assert.ok(SONDES.length >= 20, `${SONDES.length} sondes`);
  for (const f of SONDES) {
    const t = readFileSync(new URL(`../tools/sondes/${f}`, import.meta.url), 'utf8');
    assert.match(t, /from '\.\/juger-mutation\.mjs'/, `${f} : le juge commun`);
    assert.match(t, /jugerEssais\(r\.stdout\)/, `${f} : la sortie des essais jugée par jugerEssais`);
    assert.match(t, /verdictMutation\(l\)/, `${f} : le verdict écrit par verdictMutation`);
    assert.match(t, /compileApres\(fichier, avant\.replace\(motif, remplacement\)\)/, `${f} : --verifier lit le texte muté`);
    assert.doesNotMatch(t, /prise: echecs > 0/, `${f} : la forme d'avant`);
  }
});

test('120 (h) (4) : mutations-i2b.mjs --verifier — chaque motif une fois, chaque texte muté se lit (C2 réécrite pour compiler)', () => {
  const r = spawnSync(process.execPath, ['tools/sondes/mutations-i2b.mjs', RACINE, '--verifier', '--json'], { cwd: RACINE, encoding: 'utf8' });
  const lignes = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.ok(lignes.length >= 20, `${lignes.length} mutations`);
  for (const l of lignes) {
    assert.equal(l.motifs, 1, `${l.id} : motif`);
    assert.equal(l.compile, true, `${l.id} : le texte muté ne se lit pas (${l.erreur})`);
  }
  assert.ok(lignes.some(l => l.id === 'C2'), 'C2 gardée');
  assert.equal(r.status, 0, r.stderr);
});

// Lot L2-5, après contre-épreuve (m2 de contre-l2-5.md) : compileApres n'était appelé qu'avec --verifier. Une mutation qui
// ne compile pas, dans un module que l'essai charge dans son corps (import() : juger-mutation.mjs, ecran-j2.js…), fait
// échouer l'essai par son nom, et le juge la disait « prise ». Chaque sonde lit désormais le texte muté par compileApres
// avant de le jouer, et avecCompilation dit la mutation invalide s'il ne se lit pas, quel que soit le sort des essais.
// Mutation qui doit faire échouer l'essai : avecCompilation qui rend le jugement tel quel.
test('120 (h) (5), m2 de contre-l2-5.md : une mutation dont le texte ne compile pas est invalide, même si un essai nommé échoue ; chaque sonde lit le texte muté avant de le jouer', async () => {
  const { jugerEssais, verdictMutation, compileApres, avecCompilation } = await juge();
  assert.equal(typeof avecCompilation, 'function', 'avecCompilation exporté par le juge commun');
  const casse = compileApres('tools/sondes/juger-mutation.mjs', 'export function f(n) {\n  if (n) fichiers.push(n); } else nommes.push(n);\n}\n');
  assert.equal(casse.compile, false);
  const j = avecCompilation(jugerEssais(NOMME), casse);
  assert.deepEqual([j.invalide, j.prise], [true, false], 'un essai nommé en échec ne rachète pas un texte qui ne se lit pas');
  assert.equal(verdictMutation(j), 'MUTATION INVALIDE');
  assert.match(j.erreur ?? '', /SyntaxError/);
  const bon = avecCompilation(jugerEssais(NOMME), { compile: true, erreur: null });
  assert.deepEqual([bon.invalide, bon.prise], [false, true], 'un texte qui se lit : le jugement des essais');
  assert.equal(avecCompilation(jugerEssais(FICHIER), { compile: true, erreur: null }).invalide, true, 'un fichier en échec reste invalide');
  for (const f of SONDES) {
    const t = readFileSync(new URL(`../tools/sondes/${f}`, import.meta.url), 'utf8');
    assert.match(t, /const mute = avant\.replace\(motif, (\(\) => )?remplacement\), lu = compileApres\(fichier, mute\);/, `${f} : le texte muté lu avant d'être joué`);
    assert.match(t, /writeFileSync\(p, mute\)/, `${f} : le texte joué est celui qui a été lu`);
    assert.match(t, /const j = avecCompilation\(jugerEssais\(r\.stdout\), lu\)/, `${f} : le jugement tient compte de la lecture`);
  }
});

// Décision 123 (d) du cahier du J3 (lot P1) : « mutation invalide » (120 h) devient une règle du cahier pour toutes les
// sondes : une mutation dont le texte muté ne se lit pas est déclarée invalide et ne compte jamais comme prise. (3) et (5)
// lisent le juge commun et le texte muté lu avant d'être joué ; cet essai garde le reste, dans chaque sonde :
//   - la ligne de la mutation jouée tient sa prise du jugement lu (`prise: j.prise, invalide: j.invalide`), et d'aucun
//     autre calcul ; une mutation non prise (invalide comprise) rend un code non nul (`if (!l.prise) code = 1;`) ;
//   - --verifier rend un code non nul si un motif n'est pas trouvé une fois ou si un texte muté ne se lit pas ;
//   - sur le dépôt, --verifier de chaque sonde trouve chaque motif une fois et lit chaque texte muté (code 0) : aucune
//     mutation d'aucune sonde n'est invalide par construction, et un motif que le code a déplacé se voit ici.
// Mutations qui doivent faire échouer l'essai : une sonde qui écrit `prise: j.echecs > 0` ; un motif qui ne se trouve plus.
test('123 (d) : « mutation invalide » dans toutes les sondes — la prise vient du jugement lu, une mutation non prise fait échouer la sonde, et --verifier lit chaque mutation de chaque sonde', () => {
  assert.ok(SONDES.length >= 21, `${SONDES.length} sondes`);
  for (const f of SONDES) {
    const t = readFileSync(new URL(`../tools/sondes/${f}`, import.meta.url), 'utf8');
    assert.match(t, /prise: j\.prise, invalide: j\.invalide/, `${f} : la prise et l'invalidité du jugement lu`);
    assert.deepEqual(t.match(/prise: [^,}]+/g), ['prise: j.prise'], `${f} : aucune autre prise`);
    assert.match(t, /if \(!l\.prise\) code = 1;/, `${f} : une mutation non prise fait échouer la sonde`);
    assert.match(t, /if \(n !== 1 \|\| !c\.compile\) code = 1;/, `${f} : --verifier échoue sur un motif absent ou un texte qui ne se lit pas`);
    const r = spawnSync(process.execPath, [`tools/sondes/${f}`, RACINE, '--verifier', '--json'], { cwd: RACINE, encoding: 'utf8' });
    const lignes = r.stdout.trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
    assert.ok(lignes.length > 0, `${f} : des mutations`);
    const fautes = lignes.filter(l => l.motifs !== 1 || l.compile !== true).map(l => `${l.id} (motifs ${l.motifs}, compile ${l.compile}${l.erreur ? ', ' + l.erreur : ''})`);
    assert.deepEqual(fautes, [], `${f} : mutations invalides ou motifs perdus`);
    assert.equal(r.status, 0, `${f} : ${r.stderr}`);
  }
});
