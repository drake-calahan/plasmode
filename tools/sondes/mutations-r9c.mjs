// PLASMODE v2 — les mutations du lot R9c du J3 (décision 139 ; lot-r9c.md), versées au dépôt par les décisions 78 (f) et
// 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r9b.mjs.
// C1, C2 : décision 139 (c) (la règle « un cœur dans l'anneau reste du côté relié », la scène tenue corrigée) ; R1, R2 :
// 139 (b) (le couloir nord ouvert, les Appels de la réponse « second chemin ») ; P1 : 135 (b) (sceneTrocPropose) ; T1,
// T1b : m2 de contre-a2.md (la tranche du code 11 non triée, triée sur l'acte seul).
//
// Usage : node tools/sondes/mutations-r9c.mjs <copie> [--json] [--seules=C1,R1,…]
//         node tools/sondes/mutations-r9c.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie, restreints à `--test-name-pattern` quand la mutation en donne un) ; le fichier est rendu à son
//   texte d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec d'un essai nommé,
//   tools/sondes/juger-mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) ;
//   code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CA = 'src/logique/rivales/carmin.js', SC = 'src/logique/scenes.js', AR = 'tests/aides/raid.mjs', AT = 'tests/aides/troc.mjs', EX = 'src/jeu/automates/expert.js';
const T_RAID = ['tests/raid.test.mjs'], T_PAR = ['tests/parade-raid.test.mjs'], T_MAT = ['tests/rivales-matiere.test.mjs'], T_EXP = ['tests/expert-a2.test.mjs'];
// [id, nom, fichier, motif, remplacement, essais, motif de nom des essais (ou null : tous)]
const MUTATIONS = [
  ['C1', '139 (c) : le cœur ôté sauté (relierCoeursOtes non appelée ; la forme d\'avant)', CA,
    'relierCoeursOtes(monde, q, T, m);', '', T_RAID, '139 \\(c\\)'],
  ['C2', '139 (c) : la scène tenue sans le gisement de toute la salle ouest (rayon 3, la forme d\'avant)', SC,
    'rayon: tenu ? O.r : 3,', 'rayon: 3,', T_PAR, '139 \\(c\\)'],
  ['R1', '139 (b) : nordOuvert sans effet (le couloir reste un mur)', SC,
    'else if (nordOuvert) {', 'else if (false) {', T_PAR, '139 \\(b\\)'],
  ['R2', '139 (b) : la réponse « second chemin » sans ses trois Appels', AR,
    'for (const [x, y] of APPELS_SECOND_CHEMIN) soumettre', 'for (const [x, y] of []) soumettre', T_PAR, '139 \\(b\\)'],
  ['P1', '135 (b) : sceneTrocPropose sans les réserves de P vidées', AT,
    'for (let a = 0; a < s.lichen.n; a++) prov[s.lichen.liste[a]] = 0;', '', T_MAT, '135 \\(b\\)'],
  ['T1', 'm2 de contre-a2.md : la tranche du code 11 non triée', EX,
    'const t = liste.splice(debut11).sort((p, q) => p.cible - q.cible || p.acte - q.acte);', 'const t = liste.splice(debut11);', T_EXP, 'A2 \\(10\\)'],
  ['T1b', 'm2 de contre-a2.md : la tranche du code 11 triée sur l\'acte seul', EX,
    'const t = liste.splice(debut11).sort((p, q) => p.cible - q.cible || p.acte - q.acte);', 'const t = liste.splice(debut11).sort((p, q) => p.acte - q.acte);', T_EXP, 'A2 \\(10\\)'],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r9c.mjs <copie> [--json] [--seules=C1,R1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r9c : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais, filtre] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, filtre, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...(filtre ? [`--test-name-pattern=${filtre}`] : []), ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, filtre, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
