// PLASMODE v2 — les mutations du lot L2, tâche 3 du J3 (lot-l2-3.md), versées au dépôt par les décisions 78 (f) et 86 (j)
// du cahier du J3 : chaque mutation dont le rapport cite le résultat (suivi des culs-de-sac, atteint et rendu, et
// publication de la vérification de tools/verif-dedale.mjs ; m-a de contre-l2d.md, « C3 », b1Fin et b2Fin jamais remis à
// faux), sur le modèle de mutations-l2d.mjs.
//
// Usage : node tools/sondes/mutations-l23.mjs <copie> [--json] [--seules=S1,P2,…]
//         node tools/sondes/mutations-l23.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint le fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant (src/logique/coeur.js aussi, comme mutations-l2d.mjs) ; chaque ligne nomme les fichiers rendus (`rendus`).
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

const V = 'tools/verif-dedale.mjs';
const T8 = ['--test-name-pattern=verif-dedale \\(8\\) bis', 'tests/verif-dedale.test.mjs'];
const T4 = ['--test-name-pattern=verif-dedale \\(4\\) quater', 'tests/verif-dedale.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // suivi des culs-de-sac (jouerDedale)
  ['S1', 'atteint lu sur le gisement d\'à côté (numéro du monde, g + 1)', V, 'if (e.numero === g && suiviCulsDeSac', 'if (e.numero === g + 1 && suiviCulsDeSac', T8],
  ['S2', 'rendu à l\'envers (le corps encore sur le gisement)', V, '=== null && !surGisement(monde, org, g + 1)', '=== null && surGisement(monde, org, g + 1)', T8],
  ['S3', 'rendu sans atteinte', V, 'if (suiviCulsDeSac[`${k}Atteint`] !== null && suiviCulsDeSac[`${k}Rendu`] === null', 'if (suiviCulsDeSac[`${k}Rendu`] === null', T8],
  ['S4', 'tenu à la fin jamais remis à faux (C3 de contre-l2d.md, m-a)', V, 'culsDeSac[`${k}Fin`] = t; }', 'if (t) culsDeSac[`${k}Fin`] = t; }', T8],
  // publication (publicationDedale, --verdict)
  ['P1', 'parties : un cul-de-sac rendu ou tenu sans atteinte compte', V, 'k => suivi(l)?.[`${k}Atteint`] != null && (suivi(l)[`${k}Rendu`]', 'k => (suivi(l)?.[`${k}Rendu`]', T4],
  ['P2', 'rendre non sommé', V, 's + (l.commandes?.rendre ?? 0)', 's + 0', T4],
  ['P3', 'publication absente de --verdict', V, ', publication: publicationDedale(lignes) }', ' }', T4],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l23.mjs <copie> [--json] [--seules=S1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l23 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
