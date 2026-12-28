// PLASMODE v2 — les mutations du lot I4c du J3 (lot-i4c.md), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (décision 141 c, l'épingle avec proposition hors de la
// case de contact ; 141 d, les feuilles d'I4 et le Front commun à la grammaire d'U1, les cas de l'automate à l'écran pour
// Troc, Accepter, Tribut, Pacte et Fusionner), sur le modèle de mutations-i4.mjs.
//
// Usage : node tools/sondes/mutations-i4c.mjs <copie> [--json] [--seules=U1,U2,…]
//         node tools/sondes/mutations-i4c.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const U1 = ['tests/feuilles-u1-acte2.test.mjs'], RIVALE = ['tests/feuilles-u1-acte2.test.mjs', 'tests/rivale-acte2.test.mjs'];
const TOUCHERS = ['tests/touchers-acte2.test.mjs'], AUTOMATE = ['tests/automate-ecran-i4c.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // décision 141 d : les feuilles d'I4 à la grammaire d'U1
  ['U1', 'les feuilles d\'I4 hors de la grammaire d\'U1 (enU1 sans u1)', 'src/interface/hud.js',
    '  f.u1 = true;\n  for (const d of f.decisions) {', '  f.u1 = false;\n  for (const d of f.decisions) {', RIVALE],
  ['U2', 'les décisions d\'I4 sans signe ni mot (le texte seul)', 'src/interface/ecran-j2.js',
    "    if (x.signe !== undefined) {\n      b.className += ' u1b';", "    if (false) {\n      b.className += ' u1b';", U1],
  ['U3', 'la liste des décisions d\'U1 en colonne (la règle de rangée ôtée)', 'src/interface/hud.js',
    'section.decision > div { flex-direction: row; align-items: stretch; }', 'section.decision > div { }', U1],
  ['U4', 'sous data-u1, un Pourquoi vide montré', 'src/interface/hud.js',
    'montrer(pourquoi, (f.u1 !== true && f.genre !== \'bilan\') || f.pourquoi.length > 0);', 'montrer(pourquoi, true);', U1],   // (198 b : la feuille du bilan s'y ajoute ; avant, « f.u1 !== true || f.pourquoi.length > 0 »)
  // (data-grille gardé sous data-u1 n'est pas ici : la règle d'U1 vient après celles de la grille dans STYLE et l'emporte,
  // la mutation ne change rien à l'écran ; vue survivre, 0 échec sur 7, au rapport du lot)
  ['F1', 'le Front commun posé d\'une hauteur d\'étiquette sans l\'échelle', 'src/interface/lentilles.js',
    'Math.round(HAUTEUR_ETIQUETTE * (echelle > 1 ? echelle : 1))', 'HAUTEUR_ETIQUETTE', U1],
  ['F2', 'le Front commun écrit à l\'échelle 1 (la page ne passe pas d.e)', 'src/interface/ecran-j2.js',
    'optionsActe2.echelle = d.e;', 'optionsActe2.echelle = 1;', U1],
  // décision 141 c : l'épingle avec proposition hors de la case de contact
  ['E1', '141 c : l\'épingle avec proposition au centre de sa case (aucun écart)', 'src/interface/vue-ecran.js',
    'const k = 0.5 / Math.max(Math.abs(dx), Math.abs(dy)) + ECART_PROPOSITION / echelle;', 'const k = 0;', TOUCHERS],
  ['E2', '141 c : la sélection cherche l\'épingle au centre de sa case', 'src/interface/selection.js',
    'q = placeEpingleRivale(vue, l, echelleCarte, placeRivale)', 'q = placeEpingleRivale(vue, l, 0, placeRivale)', TOUCHERS],
  ['E3', '141 c : l\'épingle dessinée au centre de sa case', 'src/interface/lentilles.js',
    'placeEpingleRivale(vue, l, ech, PLACE_RIVALE);', 'placeEpingleRivale(vue, l, 0, PLACE_RIVALE);', TOUCHERS],
  ['E4', '141 c : dans la loupe, l\'épingle placée à l\'échelle grossie', 'src/interface/controle.js',
    '{ j2, echelleCarte: camera.echelle, vise: w }', '{ j2, vise: w }', TOUCHERS],
  // décision 141 d : les cas de l'automate à l'écran
  ['A1', 'l\'acte troc lu notion traiter (forme d\'avant de notionCommande)', 'src/interface/automates/ecran.js',
    // (lot S1-1b du sprint S1 : l'ordre « tenir » se lit avant ; motif d'avant : « (c.type === 'traiter' && … » et « (false »)
    " c.type === 'traiter' && ACTES_DE_NOTION.includes(c.acte) ? c.acte", " false ? c.acte", AUTOMATE],
  ['A2', 'le Troc lancé n\'attend pas son aperçu', 'src/interface/automates/ecran.js',
    '      attente = { d, trames: 0 };\n      return ATTENDU;', '      return false;', AUTOMATE],
  ['A3', 'Accepter touché au centre de la case de l\'épingle', 'src/interface/automates/ecran.js',
    'genre: GENRES_INTENTION.trocPropose }, echelle(), placeRivale);', 'genre: GENRES_INTENTION.trocPropose }, 0, placeRivale);', AUTOMATE],
  ['A4', 'le Tribut au montant de rang 0 (k = 3 k1)', 'src/interface/automates/ecran.js',
    "bouton('tributMontant', d.k1 * MONTANTS_ECHANGE.length + m)", "bouton('tributMontant', d.k1 * MONTANTS_ECHANGE.length)", AUTOMATE],
  // corrections après la contre-épreuve d'I4c (contre-i4c.md) : M1, et les mutations X3, X5, X7 qui y survivaient
  ['H1', 'M1 : la borne du report de campagne rendue à la ligne de l\'Humeur de l\'acte II (« · au plus + 5 »)', 'src/interface/textes/acte2.js',
    '`${cellulesVues(cellules)} · Humeur ${signeEntier(humeur)}`];', '`${cellulesVues(cellules)} · Humeur ${signeEntier(humeur)} · au plus + 5`];', RIVALE],
  ['X3', 'm1 : la place gardée de l\'épingle sans l\'échelle dans sa clé', 'src/interface/lentilles.js',
    ' && M[b + 5] === ech)) {', ')) {', TOUCHERS],
  ['X5', 'm3 : un fantôme parti ne finit pas l\'attente de l\'aperçu', 'src/interface/automates/ecran.js',
    "    if (!f || !voulu(d)(f)) fin = false;\n    else if (controle.bouton('confirmer')) {", "    if (false) fin = false;\n    else if (f && controle.bouton('confirmer')) {", AUTOMATE],
  ['X7', 'm2 : l\'attente non remise à null après sa fin', 'src/interface/automates/ecran.js',
    "fermer(); }\n    attente = null;\n    return true;", "fermer(); }\n    return true;", AUTOMATE],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i4c.mjs <copie> [--json] [--seules=U1,U2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i4c : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 600000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
