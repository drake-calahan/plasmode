// PLASMODE v2 — les mutations du lot L2, tâche 4 du J3 (lot-l2-4.md : Le dédale, politique écran, LU, J3-81, décision
// 115 a, e, g), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3 : chaque mutation dont le rapport cite
// le résultat, sur le modèle de mutations-l23.mjs.
//
// Usage : node tools/sondes/mutations-l24.mjs <copie> [--json] [--seules=A1,E2,…]
//         node tools/sondes/mutations-l24.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint le fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec).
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

const PD = 'src/interface/automates/politique-dedale.js', V = 'tools/verif-dedale.mjs', VO = 'src/interface/automates/vue-observee.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const T_PD15 = essai('politique-dedale \\(15\\)', 'tests/politique-dedale.test.mjs');
const T_V3 = essai('verif-dedale \\(3\\)', 'tests/verif-dedale.test.mjs');
const T_V5 = essai('verif-dedale \\(5\\) :', 'tests/verif-dedale.test.mjs');
const T_V5B = essai('verif-dedale \\(5\\) bis', 'tests/verif-dedale.test.mjs');
const T_V8T = essai('verif-dedale \\(8\\) ter', 'tests/verif-dedale.test.mjs');
const T_LU = essai('J3-81 \\(b\\), dedale|J3-90', 'tests/donnees-lus.test.mjs');
const T_VO = essai('vue observée', 'tests/donnees-lus.test.mjs');
const T_ECRAN = essai('L2-4', 'tests/automate-ecran-acte2.test.mjs');
const T_FR = essai('J3-81 \\(a\\)', 'tests/frontiere.test.mjs');
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // décision 115 (a) : garde et dehors par défaut, l'outil ne les porte plus
  ['A1', 'garde fausse par défaut', PD, 'traine = false, garde = true, dehors = true', 'traine = false, garde = false, dehors = true', T_PD15],
  // (tâche S1-2a1 : l'option route s'ajoute à la signature ; motif d'avant : « garde = true, dehors = true, zone = ZONE »)
  ['A2', 'dehors faux par défaut', PD, 'garde = true, dehors = true, route = false, zone = ZONE', 'garde = true, dehors = false, route = false, zone = ZONE', T_PD15],
  ['A3', 'l\'outil porte encore garde et dehors (forme du lot L2D)', V, "complet: { automate: 'scripte', options: {} },", "complet: { automate: 'scripte', options: { garde: true, dehors: true } },", T_V3],
  // décision 115 (e) : aucun levier sous seuil tenu ; la médiane
  ['E1', 'le seuil 112 (e) ignoré par prochainEssai', V, 'if (dernier.seuil?.tient === true) {', 'if (false) {', T_V5B],
  ['E2', '« sort après 11:00 » lu sur la sortie la plus tardive', V, 'const med = v.detail?.j368?.medianeTv ?? null', 'const med = v.detail?.j368?.maxTv ?? null', T_V5],
  ['E3', '--prochain : « a+b » non joint', V, "f.split('+').flatMap(lireReleve)", 'lireReleve(f)', T_V5B],
  // décision 115 (g) : b1Fin
  ['K1', 'b1Fin jamais posé (b2Fin seul)', V, 'culsDeSac[`${k}Fin`] = t; }', "if (k === 'b2') culsDeSac[`${k}Fin`] = t; }", T_V8T],
  // J3-81 (b), J3-90 : LU et les grandeurs affichées
  ['L1', 'LU sans le tableau de bord', PD, "  Object.freeze({ champ: 29, nom: 'tableauBord', colonnes: Object.freeze(['TB_CURIOSITE', 'TB_PHI_COEUR']) }),\n", '', T_LU],
  ['L2', 'LU : un champ faux (la pioche au champ 31)', PD, "champ: 30, nom: 'pioche'", "champ: 31, nom: 'pioche'", T_LU],
  ['G1', 'GRANDEURS_J2 sans les aperçus (champ 29)', 'src/interface/grandeurs-affichees.js', "  ligne({ id: 'apercus', grandeur: 'aperçus des crans, de la Curiosité, de la Garde et de Rétracter ; réglages', champs: [29], chemin: 'apercus' }),\n", '', T_LU],
  // la vue observée
  ['V1', 'vue observée sans les réglages du tableau de bord', VO, 'if (rg) { TB[TB_CRAN]', 'if (false && rg) { TB[TB_CRAN]', T_VO],
  ['V2', 'vue observée sans le trésor du cœur', VO, 'C[CO_TRESOR] = o.coeur.tresor ?? 0;', 'C[CO_TRESOR] = 0;', T_VO],
  // J3-100, J3-81 (a) : la politique écran, la livraison, la frontière
  ['P1', 'la politique écran du Dédale ôtée de POLITIQUES_ECRAN_ACTE2', 'tools/verifier-ecran.mjs', "  dedale: () => { const p = creerPolitiqueEcran('dedale'); return (o, sortie) => p.decider(o, sortie); },\n", '', T_ECRAN],
  ['P2', 'la ligne de livraison du Dédale ôtée du registre', 'docs/v2/j3/recalages.md', '| dedale | 01e9f05 |', '| dedalx | 01e9f05 |', T_FR],
  ['F1', 'politique-dedale.js importe la logique', PD, "import { LOIN } from '../vue-ecran.js';", "import { LOIN } from '../vue-ecran.js';\nimport { REGLAGES as REGLAGES_LOGIQUE } from '../../logique/parametres.js';", T_FR],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l24.mjs <copie> [--json] [--seules=A1,E2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l24 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
