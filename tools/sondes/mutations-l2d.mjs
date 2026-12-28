// PLASMODE v2 — les mutations du lot L2D du J3 (lot-l2d.md § 4), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (option dehors du Scripté du Dédale, seuil 112 (e) et
// culs-de-sac de verif-dedale.mjs, sonde dedale-l2.mjs et m2, m3 de contre-l2r.md, données de la refonte), sur le modèle de
// mutations-l2r.mjs.
//
// Usage : node tools/sondes/mutations-l2d.mjs <copie> [--json] [--seules=X1,Y2,…]
//         node tools/sondes/mutations-l2d.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint un fichier long à ses essais) ; le fichier est rendu à son texte
//   d'avant, et src/logique/coeur.js aussi (m1 de contre-l2r.md) ; chaque ligne nomme les fichiers rendus (`rendus`).
//   Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec).
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) ; code 1 si un motif manque ou se
//   répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// (lot L2-5, décision 120 h) le juge commun : une mutation est prise si un essai nommé échoue ; un fichier d'essais qui ne
// se charge pas la dit invalide (code 1) ; --verifier dit si le texte muté se lit. Forme d'avant : la prise lue sur le
// seul « # fail » de node --test, qui compte aussi l'échec d'un fichier.
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const P = 'src/interface/automates/politique-dedale.js', S = 'tools/sondes/dedale-l2.mjs', V = 'tools/verif-dedale.mjs', J = 'src/logique/lieux/dedale.json';
const TP = ['--test-name-pattern=politique-dedale \\(14\\)', 'tests/politique-dedale.test.mjs'], TV = ['tests/verif-dedale.test.mjs'];
const TF = ['--test-name-pattern=dedale-l2\\.mjs \\(lot L2D\\)', 'tests/outils-diagnostic.test.mjs'];
const TFR = ['--test-name-pattern=dedale-l2\\.mjs \\(lot L2R\\)', 'tests/outils-diagnostic.test.mjs'];
const TL = ['--test-name-pattern=J3-60 \\((5|6)\\)', 'tests/lieux-acte2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // option dehors (politique-dedale.js)
  ['X1', 'dehors : le point le plus proche de la sortie au lieu du plus loin', P, 'for (let k = DELA_SORTIE; k >= 1; k--) {', 'for (let k = 1; k <= DELA_SORTIE; k++) {', TP],
  ['X2', 'dehors : Appelé à moins de 4 cellules du corps', P,
    'voulus.length < APPELS_CHEMIN && distances[pd] >= DISTANCE_MIN_APPEL && distances[pd] < PORTEE_APPEL', 'voulus.length < APPELS_CHEMIN && distances[pd] < PORTEE_APPEL', TP],
  ['X3', 'dehors : un troisième Appel de chemin', P, 'if (pd >= 0 && appelsEtendue && voulus.length < APPELS_CHEMIN &&', 'if (pd >= 0 && appelsEtendue &&', TP],
  ['X4', 'dehors : le point posé sans l\'option', P, 'if (memoire.dehors) memoire.pointDehors = pointDehors(vue, memoire);', 'memoire.pointDehors = pointDehors(vue, memoire);', TP],
  // seuil 112 (e), culs-de-sac, variantes, levier 1, brut (verif-dedale.mjs)
  ['Y1', 'seuil : la fenêtre du tic médian lue de 0,75 à 1', V, 'FENETRE_L2D = Object.freeze([0.75, 0.96])', 'FENETRE_L2D = Object.freeze([0.75, 1])', TV],
  ['Y2', 'culs-de-sac : le gisement d\'à côté (g au lieu de g + 1)', V, 'gisementTenu(monde, org, g + 1); if (t && culsDeSac[k] === null)', 'gisementTenu(monde, org, g); if (t && culsDeSac[k] === null)', TV],
  // (décision 115 a, lot L2, tâche 4 : l'outil ne porte plus garde et dehors, défauts de la politique. Forme d'avant : motif
  // "complet: { automate: 'scripte', options: { garde: true, dehors: true } }," remplacé par "… options: { garde: true } },")
  ['Y3', 'variante complet sans dehors', V, "complet: { automate: 'scripte', options: {} },", "complet: { automate: 'scripte', options: { dehors: false } },", TV],
  ['Y4', 'levier 1 arrêté à y 68 (la borne d\'avant)', V, 'BRECHES_LEVIER_1 = Object.freeze([68, 66])', 'BRECHES_LEVIER_1 = Object.freeze([68])', TV],
  ['Y5', 'seuil : 4 culs-de-sac suffisent', V, 'CULS_DE_SAC_L2D = 5', 'CULS_DE_SAC_L2D = 4', TV],
  ['Y6', 'brut sans effet (les données d\'essai appliquées)', V, 'source = brut ? structuredClone(lieu) : donneesEssai(', 'source = false ? structuredClone(lieu) : donneesEssai(', TV],
  // sonde (m2 et m3 de contre-l2r.md, lieu d'avant)
  ['Z1', 'sonde : b1 et b2 lus sur le gisement d\'à côté (B1c de contre-l2r.md)', S, 'const t = gisementTenu(m, org, g + 1); if (tenus[k] === null && t)', 'const t = gisementTenu(m, org, g); if (tenus[k] === null && t)', TF],
  ['Z2', 'sonde : la copie gardée au prix réécrit (m3)', S, 'finally { if (prix !== prixAvant) writeFileSync(fichier, texte); }', 'finally { }', TFR],
  ['Z3', 'sonde : lieuAvant sans G3 remis', S, '[[1, 70, 44], [2, 40, 84], [3, 110, 72]]', '[[1, 70, 44], [2, 40, 84]]', TF],
  // données de la refonte (dedale.json)
  ['W1', 'G3 déplacé d\'une rangée', J, '{ "numero": 3, "x": 90, "y": 49,', '{ "numero": 3, "x": 90, "y": 50,', TL],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-l2d.mjs <copie> [--json] [--seules=X1,Y2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l2d : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
const GARDES = ['src/logique/coeur.js'];
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  const rendus = [...new Set([fichier, ...GARDES])], textes = new Map(rendus.map(f => [f, readFileSync(join(R, f), 'utf8')]));
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, rendus, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { for (const [f, t] of textes) writeFileSync(join(R, f), t); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, rendus, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
