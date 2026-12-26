// PLASMODE v2 — les mutations du lot S1-1c (sprint S1, paire C : docs/v2/s1/SPEC.md § 2.15, § 2.16, § 2.17 et § 4.3 ;
// docs/v2/s1/lot-s1-1c.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de
// mutations-s1b.mjs : celles que le § 4.3 nomme pour la paire C (P1, tresorMinJoueur lu pour les rivales ; C1, le champ 49
// décalé d'une colonne), et d'autres du lot.
//
// Usage : node tools/sondes/mutations-s1c.mjs <copie> [--json] [--seules=P1,C1,…]
//         node tools/sondes/mutations-s1c.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint le fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un essai nommé en échec, juger-
//   mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte
//   muté se lit ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const PO = 'src/logique/poussee.js', RU = 'src/logique/rupture.js', BU = 'src/logique/budget.js', TM = 'src/logique/trame.js', CO = 'src/logique/commandes.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const refus = ['tests/refus-s1.test.mjs'], rupture = ['tests/rupture-s1.test.mjs'], faim = essai('§ 2.16', 'tests/pouls-s1.test.mjs'), budget = essai('§ 2.17', 'tests/pouls-s1.test.mjs');
const alloc = essai('S1-1c', 'tests/alloc-s1.test.mjs'), tic = essai('désoptimisations', 'tests/tic.test.mjs');
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // § 2.15, les refus nommés
  ['P1', 'tresorMinJoueur lu pour les rivales', PO, 'const v = o === 1 ? monde.etatJ2.lieu.tresorMinJoueur : undefined;', 'const v = monde.etatJ2.lieu.tresorMinJoueur;', refus],
  ['P2', 'le seuil du joueur ignoré', PO, 'const v = o === 1 ? monde.etatJ2.lieu.tresorMinJoueur : undefined;', 'const v = undefined;', refus],
  ['P3', 'le chargeur ne pose pas la donnée', 'src/logique/lieux/charger.js', 'if (d.tresorMinJoueur !== undefined) L.tresorMinJoueur', 'if (false) L.tresorMinJoueur', refus],
  ['P4', 'l\'expert pousse sous le seuil', 'src/jeu/automates/expert.js', 'if (s >= tresorMinPoussee(monde, o)) {', 'if (s >= 1) {', refus],
  ['P5', 'un refus sans code (153 d)', CO,
    // (tâche S1-2a2 : le refus d'un Relier a sa propre ligne ; motif d'avant : 'code: RAISONS[raison]')
    'code: RAISONS[raison], epingle: Number', 'code: 0, epingle: Number', refus],
  // § 2.16, l'événement rupture
  ['R1', 'une branche rendue dite atrophie', RU, ': rendue ? SANS_NOM : e[1];', ': e[1];', rupture],
  ['R2', 'l\'essai à blanc publié', RU, 'dire = essai === 0;', 'dire = true;', rupture],
  ['R3', 'une rupture par cellule du bord', RU, 'fin = repandre(monde, W, fin, fin + 1);', 'fin++;', rupture],
  ['R4', 'le relais tu', RU, 'e[2] = h === 0 && coeurs.length > 1 ? i : e[2];', '', rupture],
  ['R5', 'la coupe du joueur sans cause', CO, 'causeMort(monde, CAUSES_RUPTURE.coupe);', '', rupture],
  ['R6', 'les morts d\'avant une restauration gardées', RU, 'apresRestauration(monde, oublier); apresCopie(monde, oublier);', '', rupture],
  ['R7', 'les ruptures d\'une rivale relevées', RU, 'if (org.id !== JOUEUR) return;', '', rupture],
  ['R8', 'aucun essai à blanc', RU, 'const ESSAIS = 16;', 'const ESSAIS = 0;', tic],
  ['R9', 'l\'essai à blanc ne passe pas par un cœur mort', RU, 'causes[c] = CAUSES_RUPTURE.coeur;', 'causes[0] = CAUSES_RUPTURE.coeur;', essai('désoptimisation', 'tests/perf-j2.test.mjs')],
  // § 2.11 et § 2.16, la faim au champ 48
  ['F1', 'la marche annoncée un pouls trop tard', TM, 't1 + (2 - k) * per', 't1 + (3 - k) * per', faim],
  ['F2', 'le pas de faim ignoré', TM, 't1 + (2 - k) * per, pas)', 't1 + (2 - k) * per, per)', faim],
  ['F3', 'les échéances triées à l\'envers', TM, 'if (d < 0 || (d === 0', 'if (d > 0 || (d === 0', faim],
  ['F4', 'le compte de faim non borné à 3', TM, 'k < 3 ? k : 3);', 'k);', faim],
  // § 2.17, le budget au champ 49
  ['C1', 'le champ 49 décalé d\'une colonne', TM, 'bp[a] = B !== undefined ? B[a] : 0;', 'bp[a] = B !== undefined ? B[a + 1] : 0;', budget],
  ['C2', 'P stocké et P en Citerne échangés', BU, 'b[BP_STOCK_P] = stocks[0]; b[BP_CITERNE_P] = stocks[1];', 'b[BP_STOCK_P] = stocks[1]; b[BP_CITERNE_P] = stocks[0];', budget],
  ['C3', 'P pourri depuis le début de la partie', BU, ' b[BUDGET_CUMUL] = c;', '', budget],
  ['C4', 'le trésor plein à 80 % du plafond', BU, 'PART_PLEIN = 0.9;', 'PART_PLEIN = 0.8;', budget],
  ['C5', 'le budget dans l\'empreinte', 'src/logique/monde.js', "if (k !== 'budget' && k !== 'comptes' && k !== 'coups' && !neutre(", "if (k !== 'comptes' && k !== 'coups' && !neutre(", budget],
  ['C6', 'une vieille sauvegarde compte tout le P pourri', 'src/logique/corps.js', 'if (sansBudget && m.K > 1)', 'if (false)', budget],
  ['C7', 'le budget calculé sans essai à blanc', BU, 'const ESSAIS = 600;', 'const ESSAIS = 0;', alloc],
  ['C8', 'le budget fait par nombres()', 'src/logique/corps.js', 'budget: budgetNeuf(),', 'budget: nombres(9),', essai('tic seul tient son budget', 'tests/perf-j2.test.mjs')],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1c.mjs <copie> [--json] [--seules=P1,C1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1c : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
