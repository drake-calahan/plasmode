// PLASMODE v2 — les mutations du lot R8 du J3 (Fusionner, J3-30 ; décision 131 d ; lot-r8.md), versées au dépôt par les
// décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r7.mjs.
// F1 à F15 portent sur la Fusion (F1 : « contactAmi non remis à 0 par une Morsure », la mutation que nomme la partie 2
// § 6.1 pour R8 ; F2 à F4 le compteur contactAmi et la Morsure notée ; F5 à F9 les conditions et la fusion de l'acte ;
// F10 à F15 les effets), T1 à T3 sur la trame (champ 23 bit 4, champ 39 colonne 15, événement fusion), A1 sur l'arène
// (ACTES_DE_NOTION, décision 90 e) ; E1 reprend la mutation E1 de la contre-épreuve du lot R7 (docs/v2/j3/contre-r7.md,
// m1 : pacteDe jamais remis à 0 dans remplirSouches), que l'essai de la décision 131 (d) doit prendre.
//
// Usage : node tools/sondes/mutations-r8.mjs <copie> [--json] [--seules=F1,F2,…]
//         node tools/sondes/mutations-r8.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec d'un essai nommé). --verifier : sans rien changer, compte chaque motif dans son
//   fichier (1 attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FU = 'src/logique/fusion.js', TRAME = 'src/logique/trame.js';
const T_FU = ['tests/fusion.test.mjs'], T_TP = ['tests/tribut-pacte.test.mjs'];
const MUTATIONS = [
  // le compteur contactAmi et la Morsure notée (§ 3.6, condition 3)
  ['F1', 'contactAmi non remis à 0 par une Morsure (partie 2 § 6.1)', FU,
    'E.contactAmi = !morsure && T.contactAmiN[r] >= FUSION.cellules ? Math.min(CONTACT_MAX, E.contactAmi + 1) : 0;',
    'E.contactAmi = T.contactAmiN[r] >= FUSION.cellules ? (morsure ? E.contactAmi : Math.min(CONTACT_MAX, E.contactAmi + 1)) : 0;', T_FU],
  ['F2', 'contactAmi avance à 2 cellules de contact', FU,
    'cellules: FU.cellules,', 'cellules: FU.cellules - 1,', T_FU],
  ['F3', 'une épingle de Morsure tenue à la fin du pouls ne compte pas', FU,
    'const morsure = E.derniereMorsure >= debut || morsureTenue(monde, r);', 'const morsure = E.derniereMorsure >= debut;', T_FU],
  ['F4', 'la Morsure de la rivale sur le joueur n\'est pas notée', FU,
    'const r = o === 1 ? q : q === 1 ? o : 0;', 'const r = o === 1 ? q : 0;', T_FU],
  // les conditions et la fusion de l'acte
  ['F5', 'la Fusion à Humeur +4', FU,
    'humeur: 5, contactAmi: FU.contactAmi', 'humeur: 4, contactAmi: FU.contactAmi', T_FU],
  ['F6', 'glyphesFusion ignoré (3 glyphes, même sous l\'Anastomose)', FU,
    'const c2 = glyphesCommuns(J, R) >= glyphesFusion(monde);', 'const c2 = glyphesCommuns(J, R) >= 3;', T_FU],
  ['F7', 'la biomasse lue en cellules', FU,
    'const c4 = biomasse(monde, J) >= biomasse(monde, R);', 'const c4 = J.n >= R.n;', T_FU],
  ['F8', 'le garde de 300 tics à 299', FU,
    'tic - E.derniereMorsure < FUSION.sansMorsure;', 'tic - E.derniereMorsure < FUSION.sansMorsure - 1;', T_FU],
  ['F9', 'la fusion de l\'acte n\'est pas notée (une seconde fusion possible)', FU,
    '  monde.etatJ2.fusionFaite = 1;\n', '', T_FU],
  // les effets
  ['F10', 'le trésor reçu plafonné', FU,
    'tresor[k] += H.tresor[k]; Tj[k] += H.tresor[k]; H.tresor[k] = 0;', 'tresor[k] += H.tresor[k]; Tj[k] = Math.min(Tj[k] + H.tresor[k], 120 - 60 * k); H.tresor[k] = 0;', T_FU],
  ['F11', 'le cœur de la rivale toujours du tissu', FU,
    'if (Jc.length < FUSION.coeurs) Jc.push(', 'if (Jc.length < 0) Jc.push(', T_FU],
  ['F12', 'la greffe de la rivale non offerte', FU,
    '{ offrirGreffe(monde, 1, GREFFES[g].numero); break; }', '{ break; }', T_FU],
  ['F13', 'la ligne Échanges de la Fusion n\'est pas tenue', FU,
    'J.etatJ2.echange[k] += passe[k]; R.etatJ2.echange[k] -= passe[k];', '', T_FU],
  ['F14', 'organismeMort publié pour la rivale fusionnée', FU,
    '  R.etat.mort = true;\n', '', T_FU],
  ['F15', 'les cellules reçues ne sont pas révélées au joueur', FU,
    'J.liste[J.n++] = i; J.revele[i] = 1;', 'J.liste[J.n++] = i;', T_FU],
  // la trame
  ['T1', 'champ 23 : le bit 4 (fusionnée) jamais posé', TRAME,
    ' | (x.etatJ2.fusionnee === true ? SO_FUSIONNEE : 0)', '', T_FU],
  ['T2', 'champ 39 : contactAmi à 0', 'src/logique/troc.js',
    'rel[b + 15] = E.contactAmi | 0;', 'rel[b + 15] = 0;', [...T_FU, 'tests/trame-rivales.test.mjs']],
  ['T3', 'fusion : a3 sans le P du trésor', TRAME,
    'return s + 65536 * p;', 'return s;', T_FU],
  // l'arène
  ['A1', 'l\'arène lit traiter { acte: \'fusionner\' } sous la notion traiter', 'tools/arene-acte2.mjs',
    "const ACTES_DE_NOTION = Object.freeze(['tribut', 'pacte', 'fusionner']);", "const ACTES_DE_NOTION = Object.freeze(['tribut', 'pacte']);", ['tests/arene-acte2.test.mjs']],
  // reprise de contre-r7.md (m1) : la mutation E1, que l'essai de la décision 131 (d) prend
  ['E1', 'pacteDe jamais remis à 0 dans remplirSouches (la paire reste sautée après la fin du Pacte)', 'src/logique/contact.js',
    'pd[id] = p; un |= p;', 'pd[id] |= p; un |= pd[id];', T_TP],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r8.mjs <copie> [--json] [--seules=F1,F2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r8 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
