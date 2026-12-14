// PLASMODE v2 — les mutations du lot R1 du J3 (lot-r1.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de tools/sondes/mutations-e2.mjs. La partie 2 § 6.1 ne nomme aucune mutation pour R1 ; N1 à N13
// portent chacune sur une règle livrée : les poids à trois souches, adversairesDe, l'Humeur nulle entre rivales, le sort
// d'un cœur d'une autre rivale, les candidats de Morsure et de coupe sur chaque adversaire, et vigilance ; N14 (après la
// contre-épreuve, contre-r1.md m1) sur l'ordre du sort quand la rivale tient des cœurs de plusieurs adversaires.
//
// Usage : node tools/sondes/mutations-r1.mjs <copie> [--json] [--seules=N1,N2,…]
//         node tools/sondes/mutations-r1.mjs <dépôt> --verifier [--json]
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

const RIV = 'src/logique/rivales/rivale.js', OBS = 'src/logique/observateur.js';
const R1 = ['tests/rivale.test.mjs'], VIG = ['tests/vigilance.test.mjs'];
const POIDS = 'if (SOUCHES[a].souche === s) {';
const MUTATIONS = [
  ['N1', 'Carmin (souche 3) prend les poids de la souche sauvage', RIV, POIDS, 'if (SOUCHES[a].souche === s && s !== 3) {', R1],
  ['N2', 'le Lichen (souche 4) prend les poids de la souche sauvage', RIV, POIDS, 'if (SOUCHES[a].souche === s && s !== 4) {', R1],
  ['N3', 'adversairesDe : le joueur seul', RIV,
    'if (q === 1 || estRivale(monde, q)) sortie[n++] = q;', 'if (q === 1) sortie[n++] = q;', R1],
  ['N4', 'adversairesDe : une rivale morte comptée', RIV,
    'if (q === r || O[q].n === 0) continue;', 'if (q === r) continue;', R1],
  ['N5', 'adversairesDe : la rivale comptée parmi ses propres adversaires', RIV,
    'if (q === r || O[q].n === 0) continue;', 'if (O[q].n === 0) continue;', R1],
  ['N6', "l'Humeur envers le joueur vaut aussi envers les rivales (restriction des cibles, sort)", RIV,
    'const humeurEnvers = (org, q) => (q === 1 && org.humeur ? org.humeur[0] : 0);', 'const humeurEnvers = (org, q) => (org.humeur ? org.humeur[0] : 0);', R1],
  ['N7', "sortDuCoeur : g_P lit l'Humeur envers le joueur pour une rivale", RIV,
    '  const H = humeurEnvers(org, q);', '  const H = org.humeur ? org.humeur[0] : 0;', R1],
  ['N8', 'le sort ne regarde que la merci du premier adversaire', RIV,
    'for (let b = 0; b < nAdv && m === null; b++)', 'for (let b = 0; b < 1 && m === null; b++)', R1],
  ['N9', 'Morsure : candidats sur le premier adversaire seulement', RIV,
    "!enAttente(org, G.morsure)) for (let b = 0; b < nAdv; b++) {", "!enAttente(org, G.morsure)) for (let b = 0; b < 1; b++) {", R1],
  ['N10', 'coupe étrangère : candidats sur le premier adversaire seulement', RIV,
    "!enAttente(org, G.coupeEtrangere)) for (let b = 0; b < nAdv; b++) {", "!enAttente(org, G.coupeEtrangere)) for (let b = 0; b < 1; b++) {", R1],
  ['N11', 'la fin de ronde ne lit pas la vigilance', OBS,
    'const vig = monde.etatJ2.vigilanceAPorter;', 'const vig = 0;', VIG],
  ['N12', 'la vigilance non remise à 0 à la fin de ronde', OBS,
    'O.devoresAPorter = 0; monde.etatJ2.vigilanceAPorter = 0;', 'O.devoresAPorter = 0;', VIG],
  ['N13', 'le lysat sans son +2', 'src/logique/retenue.js', '    vigilance(monde, 2);\n', '', VIG],
  // après la contre-épreuve (contre-r1.md, m1 : sa mutation MD survivait, 0 échec sur 33)
  ['N14', 'le sort porte sur le dernier adversaire à merci (boucle décroissante)', RIV,
    'for (let b = 0; b < nAdv && m === null; b++)', 'for (let b = nAdv - 1; b >= 0 && m === null; b--)', R1],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r1.mjs <copie> [--json] [--seules=N1,N2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
