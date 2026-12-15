// PLASMODE v2 — les mutations du lot E2 du J3 (lot-e2.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de tools/sondes/mutations-e1.mjs. X1 est la mutation nommée par la partie 3 § 6.1 (« E2,
// revérification au paiement ôtée ») ; X2 à X17, une ou plusieurs par règle livrée : l'acquis (exprimer, pioche, état
// porté), l'exclusion à la commande, les greffes dans les cases, la greffe offerte (gratuité, plafond, refus), et l'onde
// d'expression de la décision 88 (e).
//
// Usage : node tools/sondes/mutations-e2.mjs <copie> [--json] [--seules=X1,X2,…]
//         node tools/sondes/mutations-e2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// (lot L2-5, décision 120 h) le juge commun : une mutation est prise si un essai nommé échoue ; un fichier d'essais qui ne
// se charge pas la dit invalide (code 1) ; --verifier dit si le texte muté se lit. Forme d'avant : la prise lue sur le
// seul « # fail » de node --test, qui compte aussi l'échec d'un fichier.
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const E2 = ['tests/expression-acte2.test.mjs', 'tests/greffes.test.mjs'];
const EXPR = 'src/logique/evolution/expression.js';
const MUTATIONS = [
  ['X1', 'partie 3 § 6.1 : la revérification de l\'exclusion au pouls de paiement ôtée', EXPR,
    "    if (exclue(org, X)) { J.expressionEnAttente = null; refuser(monde, EXPRIMER, o, 'greffe exclue'); continue; }\n", '', E2],
  ['X2', 'exprimer n\'exige plus l\'acquis', EXPR,
    "  if (!estAcquis(org, carte)) { refuser(monde, c, org.id, 'allèle non acquis'); return; }\n", '', E2],
  ['X3', 'exprimer ne vérifie plus l\'exclusion à la commande', EXPR,
    "  if (exclue(org, carte)) { refuser(monde, c, org.id, 'greffe exclue'); return; }\n", '', E2],
  ['X4', 'la greffe payée va toujours à la case 1', EXPR,
    'if (g) { org.greffes[X.case] = X.greffe;', 'if (g) { org.greffes[1] = X.greffe;', E2],
  ['X5', 'la greffe offerte paie le prix plein', EXPR,
    'prix = gratuite ? GRATUIT : prixExpression', 'prix = false ? GRATUIT : prixExpression', E2],
  ['X6', 'la gratuité gardée après la première expression', EXPR,
    ' if (gratuite) org.greffeOfferte[0] &= ~bitOffert(X.greffe);', '', E2],
  ['X7', 'la greffe offerte exclue passe en attente sans refus', EXPR,
    "  if (exclue(org, X)) { refuser(monde, EXPRIMER, o, 'greffe exclue'); return; }\n  J.expressionEnAttente = X;", '  J.expressionEnAttente = X;', E2],
  ['X8', 'la carte choisie à la pioche n\'est pas acquise', 'src/logique/evolution/pioche.js',
    '  if (monde.etat.acte >= 2) acquerir(org, C.greffe > 0 ? { greffe: C.greffe } : C);\n', '', E2],
  ['X9', 'la carte choisie à la pioche acquise dès l\'acte I (J2-45)', 'src/logique/evolution/pioche.js',
    'if (monde.etat.acte >= 2) acquerir(', 'if (monde.etat.acte >= 1) acquerir(', ['tests/journaux-j2.test.mjs']],
  ['X10', 'la greffe offerte monte le plafond du cœur au prix', 'src/logique/coeur.js',
    '  if (attenteGratuite(org, J.expressionEnAttente)) return base;\n', '', E2],
  ['X11', 'la carte en attente portée n\'entre pas dans l\'acquis', 'src/logique/evolution/acquis.js',
    '  if (attente) ou(bitCarte(attente.greffe > 0 ? { greffe: attente.greffe } : attente));\n', '', E2],
  ['X12', 'une greffe déjà portée dans l\'autre case acceptée', EXPR,
    ' || org.greffes[1 - k] === n)', ')', E2],
  ['X13', 'une greffe choisie ou offerte va toujours à la case 0', EXPR,
    '  return org.greffes[0] === 0 ? 0 : org.greffes[1] === 0 ? 1 : 0;', '  return 0;', E2],
  ['X14', 'le bit d\'une greffe décalé d\'un rang', 'src/logique/evolution/acquis.js',
    'return Number.isInteger(n) && n <= 7 ? 1 << (23 + n) : 0;', 'return Number.isInteger(n) && n <= 7 ? 1 << (24 + n) : 0;', E2],
  ['X15', 'au paiement, le refus d\'exclusion n\'est pas publié', EXPR,
    "    if (exclue(org, X)) { J.expressionEnAttente = null; refuser(monde, EXPRIMER, o, 'greffe exclue'); continue; }", '    if (exclue(org, X)) { J.expressionEnAttente = null; continue; }', E2],
  ['X16', 'au paiement, l\'attente exclue reste posée (le refus revient à chaque pouls)', EXPR,
    "    if (exclue(org, X)) { J.expressionEnAttente = null; refuser(monde, EXPRIMER, o, 'greffe exclue'); continue; }", "    if (exclue(org, X)) { refuser(monde, EXPRIMER, o, 'greffe exclue'); continue; }", E2],
  ['X17', 'décision 88 (e) : placeJeu lit l\'ancien jeu pendant l\'onde (le mode 2 ignoré)', 'src/logique/evolution/regles-propres.js',
    'if (mode === 2) monde.appels.parametresCellule(monde, org.id, i, JEU_PLACE);', 'if (mode === 2) monde.appels.parametresCellule(monde, org.id, -1, JEU_PLACE);', ['tests/expression-acte2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e2.mjs <copie> [--json] [--seules=X1,X2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, () => remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
