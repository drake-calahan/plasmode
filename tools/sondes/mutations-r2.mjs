// PLASMODE v2 — les mutations du lot R2 du J3 (Carmin ; lot-r2.md), versées au dépôt par les décisions 78 (f) et 86 (j)
// du cahier du J3, sur le modèle de tools/sondes/mutations-r1.mjs. La partie 2 § 6.1 nomme pour R2 « plafond fini pour
// Carmin » (Q1) ; Q2 à Q7 portent chacune sur une autre règle livrée : le relais de Carmin, le pouls de 30 tics et son
// réfractaire, la lecture « souche 3 rivale », le chargeur des lieux et l'option carmin de duelMiroir ; MD (contre-r2.md,
// décision 102 i, ajoutée au lot R3) sur l'option carmin de la source duelMiroir de partie.js.
//
// Usage : node tools/sondes/mutations-r2.mjs <copie> [--json] [--seules=Q1,Q2,…]
//         node tools/sondes/mutations-r2.mjs <dépôt> --verifier [--json]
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

const CARMIN = 'src/logique/rivales/carmin.js', COEUR = 'src/logique/coeur.js';
const R2 = ['tests/carmin.test.mjs'];
const MUTATIONS = [
  ['Q1', 'plafond fini pour Carmin (partie 2 § 6.1)', COEUR,
    '  if (estCarmin(org) && (H === undefined || H.provisoire !== 1)) return Infinity;\n', '', R2],
  ['Q2', 'un relais de Carmin sans plafond non plus', COEUR,
    'if (estCarmin(org) && (H === undefined || H.provisoire !== 1)) return Infinity;', 'if (estCarmin(org)) return Infinity;', R2],
  ['Q3', 'Carmin bat toutes les 60 tics', CARMIN, 'const per = DONNEES_RIVALES.carmin.periode;', 'const per = 60;', R2],
  ['Q4', 'le réfractaire de Carmin non posé', CARMIN, '    org.P.refractaire = per / 2;\n', '', R2],
  ['Q5', 'toute souche 3 est Carmin, rivale ou non', CARMIN, 'org.etatJ2.rivale === true && (org.etatJ2.souche', '(org.etatJ2.souche', R2],
  ['Q6', 'le chargeur pose la rivale sans marquerRivale', 'src/logique/lieux/charger.js',
    '  marquerRivale(org, r.souche);\n', '  org.etatJ2.souche = r.souche; org.etatJ2.rivale = true;\n', R2],
  ['Q7', "l'option carmin de duelMiroir sans effet", 'src/logique/scenes.js', '  if (carmin) marquerRivale(b, SOUCHE_CARMIN);\n', '', R2],
  // (décision 102 i du cahier du J3 : la mutation MD de contre-r2.md, prise par l'essai « J3-20 (partie) » du lot R3)
  ['MD', "partie.js ne passe plus l'option carmin à duelMiroir", 'src/jeu/partie.js', ', carmin: source.carmin ?? false', '', R2],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r2.mjs <copie> [--json] [--seules=Q1,Q2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
