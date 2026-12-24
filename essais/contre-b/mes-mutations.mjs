// contre-épreuve b de S1-2a2 : mes mutations des corrections, une à la fois dans une copie jetable. usage : node mes-mutations.mjs <copie> <sortie>
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const [, , C, sortie, seules = ''] = process.argv, { jugerEssais, verdictMutation, compileApres, avecCompilation } = await import(pathToFileURL(join(C, 'tools/sondes/juger-mutation.mjs')));
const RE = 'src/logique/relier.js', IN = 'src/logique/intention.js', PU = 'src/logique/poussee.js', SO = 'tools/sondes/relier-s1.mjs';
const T = ['tests/relier-s1.test.mjs'], S = ['--test-name-pattern=S1-2a2', 'tests/sondes-s1.test.mjs'];
const M = [
  ['Y1', 'la Poussée : le second bout pris à (x, y2)', PU, 'chanfrein(e.x2 - x, e.y2 - y)', 'chanfrein(e.x - x, e.y2 - y)', T],
  ['Y2', 'la Poussée : le second bout pris à (x2, y)', PU, 'chanfrein(e.x2 - x, e.y2 - y)', 'chanfrein(e.x2 - x, e.y - y)', T],
  ['Y3', 'la Poussée : le plus loin des deux bouts', PU, 'if (d2 < d) d = d2;', 'if (d2 > d) d = d2;', T],
  ['Y4', 'la Poussée : le second bout seul', PU, 'if (d2 < d) d = d2;', 'd = d2;', T],
  ['Y5', 'boucle dite fermée quand le premier bout est mort', RE, '=== CAUSES_RELIER.bras && proprio[c[0]] === id && proprio[c[n - 1]] === id };', '=== CAUSES_RELIER.bras && proprio[c[n - 1]] === id };', T],
  ['Y6', 'boucle dite fermée quand le second bout est mort', RE, '=== CAUSES_RELIER.bras && proprio[c[0]] === id && proprio[c[n - 1]] === id };', '=== CAUSES_RELIER.bras && proprio[c[0]] === id };', T],
  ['Y7', 'le second bout mort repris près du premier', RE, 'presDe(monde, org, c[n - 1], c);', 'presDe(monde, org, c[0], c);', T],
  ['Y8', 'le compte oublie le joueur', IN, 'const O = monde.organismes, poses = monde.travail.posesRelier;\n  for (let id = 1; id < O.length; id++) {', 'const O = monde.organismes, poses = monde.travail.posesRelier;\n  for (let id = 2; id < O.length; id++) {', T],
  ['Y9', 'le compte compte les Routes', IN, "n += liste[r].type === TYPE_RELIER ? 1 : 0;\n    poses[id] = n;", "n += liste[r].type === TYPE_ROUTE ? 1 : 0;\n    poses[id] = n;", T],
  ['Y10', 'le compte ne lit que la première épingle', IN, "for (let r = 0; r < liste.length; r++) n += liste[r].type === TYPE_RELIER ? 1 : 0;\n    poses[id] = n;", "for (let r = 0; r < Math.min(1, liste.length); r++) n += liste[r].type === TYPE_RELIER ? 1 : 0;\n    poses[id] = n;", T],
  ['Y11', 'la sonde recompte avant de poser l\'épingle', SO, "  j.etat = PRIS;\n  org.etat.intentions.push({ n,", "  j.etat = PRIS; compterRelier(M);\n  org.etat.intentions.push({ n,", S, ["  compterRelier(M);\n}", '}']],
  ['Y12', 'le compte jamais remis à zéro après une copie ou une reprise', IN, "    poses[id] = n;\n", "    if (n > 0) poses[id] = n;\n", T],
];
for (const [id, nom, f, a, b, essais, plus] of M.filter(m => !seules || seules.split(',').includes(m[0]))) {
  const p = join(C, f), avant = readFileSync(p, 'utf8'), n = avant.split(a).length - 1; let mute = avant.replace(a, b); if (plus) mute = mute.replace(plus[0], plus[1]);
  if (n !== 1) { const l = { id, nom, motifs: n }; appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(l); continue; }
  const lu = compileApres(f, mute); writeFileSync(p, mute); let r;
  try { r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...essais], { cwd: C, encoding: 'utf8', timeout: 1500000 }); } finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, verdict: verdictMutation(j), tests: j.tests, echecs: j.echecs, noms: j.nommes.map(x => x.slice(0, 90)) };
  appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l));
}
