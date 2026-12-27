// PLASMODE v2 — les mutations du lot T2b-2, la durée du cœur d'Azur (décision 207-2 du cahier du J3, § 0.89 ; docs/v2/s1/lot-t2b-2.md), sur le modèle de mutations-t2b6.mjs.
// E : l'estimation (le débit mesuré, le reliquat) ; S : les deux états et l'arrondi ; P : les phrases, au panneau et au portrait. Relevé : docs/v2/s1/releves/t2b2-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b2.mjs <copie> [--json] [--seules=E1,S1…]
//         node tools/sondes/mutations-t2b2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const VA = 'src/interface/vivres-azur.js', A1 = 'src/interface/textes/acte1.js', HU = 'src/interface/hud.js';
const duree = ['tests/duree-207.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // E : l'estimation
  ['E1', 'le débit supposé, jamais mesuré', VA, 's.debit = v > DEBIT_MIN ? v : 0;', 's.debit = 0;', duree],
  ['E2', 'la moyenne depuis le début, pas les vingt dernières secondes', VA, 'FENETRE = 4,', 'FENETRE = 400,', duree],
  ['E3', 'elle couvre peu à peu plus de sucre : la mesure le mélange', VA, 'if (d > MONTE * pas || d < -CHUTE * pas) m.n = 0;', 'if (d < -CHUTE * pas) m.n = 0;', duree],
  ['E4', 'elle en perd peu à peu : la mesure le mélange', VA, 'if (d > MONTE * pas || d < -CHUTE * pas) m.n = 0;', 'if (d > MONTE * pas) m.n = 0;', duree],
  ['E5', 'un autre cœur continue la mesure du premier', VA, 'tic < m.tic || coeur !== m.coeur || reste', 'tic < m.tic || reste', duree],
  ['E6', 'une partie recommencée garde la mesure', VA, 'tic < m.tic || coeur !== m.coeur || reste', 'coeur !== m.coeur || reste', duree],
  ['E7', 'rien de mangé : une durée sans fin', VA, 'v > DEBIT_MIN ? v : 0', 'm.n > 2 ? Math.max(1e-9, v) : 0', duree],
  ['E8', 'deux relevés suffisent : cinq secondes', VA, 'm.n > 2 ? 10 *', 'm.n > 1 ? 10 *', duree],
  ['E9', 'le reliquat oublié', VA, 'RELIQUAT + reste / (debit', 'reste / (debit', duree],
  ['E10', 'le panneau ne lit pas le débit mesuré', VA, 's.dite = arrondirDuree(dureeVivres(reste, s.debit), dite);', 's.dite = arrondirDuree(dureeVivres(reste), dite);', duree],
  ['E11', 'un flocon de plus ne se voit qu\'au relevé d\'après', VA, ' || reste - m.vu > MONTE || reste - m.vu < -CHUTE) m.n', ') m.n', duree],
  ['E12', 'avant la mesure, le même débit pour tous', VA, '1.3 + reste / 600', '1.5', duree],
  // S : les états
  ['S1', 'jamais « attendre ne suffira pas »', VA, 'duree <= restant ? 0 : 1', 'duree <= restant ? 0 : 0', duree],
  ['S2', '« 110 s », plus précis que l\'écran ne sait', VA, 'duree >= 55 ? 30 * Math.round(duree / 30) : ', '', duree],
  ['S3', 'un lieu sans fin datée se dit trop tard', VA, 'restant < 0 || duree <= restant', 'duree <= restant', duree],
  ['S4', 'le temps restant lu en tics', VA, 'vue.objectif[OB_FIN] - vue.tic) / 10', 'vue.objectif[OB_FIN] - vue.tic)', duree],
  ['S5', 'la seconde au lieu de la dizaine', VA, '10 * Math.round(duree / 10)', 'Math.round(duree)', duree],
  ['S6', '« 0 s à manger » à un cœur qui mange encore', VA, 'Math.max(10, 10 *', 'Math.max(0, 10 *', duree],
  ['S7', 'la minute dite va et vient', VA, 'RETENUE = 0.8;', 'RETENUE = 0;', duree],
  ['S8', 'une minute dite ne redescend qu\'à 36 s', VA, 'dite < 60 || (dite === 60 && duree < 60) ?', 'dite < 60 ?', duree],
  ['S9', 'deux minutes dites ne redescendent qu\'à 72 s', VA, 'dite < 120 || (dite === 120 && duree < 120) ?', 'dite < 120 ?', duree],
  // P : les phrases
  ['P1', 'la durée sans sa condition', A1, "}, si elle ne prend rien d'autre.`", '}.`', duree],
  ['P2', '« attendre ne suffira pas » ne nomme pas l\'autre voie', A1, '${pas} s de suite, ou presse son cœur ${pas} s. Il a', '${pas} s de suite. Son cœur a', duree],
  ['P3', '« attendre ne suffira pas » oublié', A1, ' : attendre ne suffira pas.`', '.`', duree],
  ['P5', 'le portrait ne prévient pas', A1, "etat === 1 ? `Azur a ${dureeEnMots(sec)} de sucre : n'attends pas`", "etat === 9 ? `Azur a ${dureeEnMots(sec)} de sucre : n'attends pas`", duree],
  ['P6', 'le flocon de plus dit des S', A1, '`Un flocon de plus : ${dureeEnMots(sec)} à manger`', '`Un flocon de plus : encore ${sec}\\u00a0S`', duree],
  ['P7', 'une trame sans suivi ne dit plus la durée', HU, 'mange ? arrondirDuree(duree) : -1', '-1', duree],
  ['P8', 'une trame sans suivi ne sait pas le temps restant', HU, 'etatVivres(duree, reste < 0 ? -1 : reste / 10)', '0', duree],
  ['P9', 'un cœur assiégé dit sa durée', VA, 'if ((V[VO_SIEGE] & VO_ASSIEGEE) === 0) p.condition', 'p.condition', duree],
  ['P10', 'la faim ne se dit plus', VA, 'M[VI_FAIM] === 1 ? 1 : 0);', '0);', duree],
  ['P11', 'le sucre de plus s\'explique quand la durée dite n\'a pas bougé', VA, ' && s.dite > dite) {', ') {', ['tests/dit-vrai-203.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b2.mjs <copie> [--json] [--seules=E1,S1…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
