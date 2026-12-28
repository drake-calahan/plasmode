// PLASMODE v2 — les mutations du lot T2b-2 (le nouveau lieu de Premier contact, décision 253 ; docs/v2/s1/lot-t2b-2.md), sur le modèle de mutations-t2b11.mjs.
// P : les phrases de l'état d'Azur ; S : ce que la page retient de ses flocons, et « Elle a de quoi manger jusqu'à 0:00. » ; B : la barre, les secondes tenues sur 6 ; J : le Scripté, qui force au dernier flocon (J2-38) ;
// L : les deux nombres du lieu, et le lieu d'avant où se rejouent les parties d'avant.
// Relevé : docs/v2/s1/releves/t2b2-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b2.mjs <copie> [--json] [--seules=P1,S2,…]
//         node tools/sondes/mutations-t2b2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TX = 'src/interface/textes/acte1.js', VI = 'src/interface/vivres-azur.js', HU = 'src/interface/hud.js', PC = 'src/interface/automates/politique-contact.js', LC = 'src/logique/lieux/contact.json', LS = 'tools/moteurs/lieux-s1.js',
  etat = ['tests/etat-azur-253.test.mjs'], etatEtFlocon = ['tests/etat-azur-253.test.mjs', 'tests/vivres-azur-163.test.mjs'], scripte = ['tests/scriptes.test.mjs'], lieu = ['tests/donnees-lieux.test.mjs'], rejeu = ['tests/rejeu-neuf.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // P : les phrases
  ['P1', '« il ne lui reste » dès le départ', TX, ': n === 1 ? (avant ? \'Il ne lui', ': n === 1 ? (true ? \'Il ne lui', etat],   // (motif refondu, décisions 260 d et 265)
  ['P2', 'hors de vue, le panneau ne le dit plus', 'src/interface/vivres-azur.js', 'if (coeurCache(vue)) return PRESSER(1);', '', etat],   // (motif refondu, décision 260 d)
  ['P3', 'au téléphone, 0:00 ne se dit pas', TX, ': table ? (flocons === 1', ': false ? (flocons === 1', etat],   // (motif refondu, décisions 260 d et 265)
  ['P4', 'le flocon de plus sans le compte', TX, 'export const FLOCON_DE_PLUS = n => `Son cœur a un flocon de plus : ${n} en tout`,', "export const FLOCON_DE_PLUS = n => 'Son cœur a un flocon de plus',", etat],
  ['P5', 'au téléphone, le flocon de plus ne nomme pas Azur', VI, 'o.alerte ? p.bref :', 'o.alerte ? p.condition :', etat],
  ['P6', 'au téléphone, « Il ne lui reste » : à qui ?', TX, "'Azur n\\'a plus qu\\'un flocon'", "'Il ne lui reste qu\\'un flocon'", etat],
  ['P7', 'caché, il en a perdu et la barre ne le dit pas', TX, "${avant ? 'plus qu\\'un' : 'un seul'} flocon`", 'un seul flocon`', etat],
  ['P8', 'un seul flocon : la forme longue, une ligne de plus à 823', TX, "'Un seul flocon nourrit son cœur.'", "'Son cœur mange sur un seul flocon.'", etat],
  ['P9', 'caché : la forme longue, une ligne de plus à 1400', TX, "{ cache: ' : il est caché.'", "{ cache: ' : il n\\'est pas en vue.'", etat],   // (motif refondu, décision 260 d : l'état passe à l'autre voie)
  // S : le suivi
  ['S1', 'le compte des flocons à l\'instant, il clignote', VI, 'tic - s.nourri[g] <= PERTE_SURE) montres |=', 'false) montres |=', etat],
  ['S2', 'un flocon perdu compte encore dix secondes', VI, 'export const PERTE_SURE = 30;', 'export const PERTE_SURE = 100;', etat],
  ['S3', 'une seule lecture suffit pour 0:00', VI, 'DITES = 2,', 'DITES = 1,', etat],
  ['S4', '0:00 dit avant deux minutes', VI, 'DEBUT = 1200,', 'DEBUT = 600,', etat],
  ['S5', 'le débit le plus fort au lieu de la médiane', VI, 'const debit2 = B[b >> 1] + B[(b - 1) >> 1];', 'const debit2 = 2 * B[b - 1];', etat],
  ['S6', '0:00 reste dit quand elle perd un flocon', VI, 'if ((avant & ~montres) !== 0) { s.vraies = 0; s.table = false; }', '', etat],
  ['S7', '0:00 se tait quand le calcul change d\'avis', VI, 'if (s.vraies >= DITES && tic >= DEBUT) s.table = true;', 's.table = s.vraies >= DITES && tic >= DEBUT;', etat],
  ['S8', '0:00 garde les lectures d\'un autre cœur', VI, 'if (!meme) oublierTable(s, tic);', '', etat],
  ['S9', '0:00 dit sous le compte', VI, 'if (compte > 0 || s.flocons === 0) {', 'if (false) {', etat],   // (motif refondu, décision 260 d)
  ['S10', 'elle ne mange rien, elle tient', VI, 'if (b === 0) return false;', 'if (b === 0) return true;', etat],
  ['S11', 'un flocon qui clignote est un flocon de plus', VI, 'const neufs = f & ~avant;', 'const neufs = f & ~s.flocons;', etatEtFlocon],
  ['S12', 'une partie recommencée garde ses flocons', VI, 's.flocons = 0; s.vus = 0; s.deplus = 0;', 's.flocons = 0; s.deplus = 0;', etat],
  ['S13', '« un flocon de plus » clignote', VI, '(s.montres & s.deplus) !== 0', '(s.flocons & s.deplus) !== 0', etat],
  // B : la barre
  ['B1', 'la barre reste vide', HU, 'Math.round(1000 * V[VO_PRESSION] / pas)', '0', etat],
  ['B2', 'la barre se remplit de ce qui lui reste', HU, 'Math.round(1000 * V[VO_PRESSION] / pas)', 'Math.round(1000 - vue.vivres[1])', etat],
  // J : le Scripté
  ['J1', 'son premier flocon pris pour le dernier', PC, '(flocons === 1 && memoire.plusieurs)', '(flocons === 1)', scripte],
  ['J2', 'au dernier flocon, il va aux autres', PC, '(flocons === 1 && memoire.plusieurs)', 'false', scripte],
  ['J3', 'sans un trait, il attend', PC, ' || vue.tic - memoire.trait >= SANS_TRAIT)', ')', scripte],
  ['J4', 'aucune Morsure sur la route', PC, 'if (i >= 0 && libres > 0) { memoire.mordF2[i] = vue.tic; sortie.push(', 'if (false) { memoire.mordF2[i] = vue.tic; sortie.push(', scripte],
  ['J5', 'la Morsure loin de son cœur', PC, 'if (P[j] === AZUR && d > 0 && d < dm && auContact', 'if (P[j] === AZUR && d > 0 && (d > dm || dm === Infinity) && auContact', scripte],
  ['J6', 'la Poussée redonnée aussitôt', PC, ' || vue.tic - memoire.poussee < DELAI_POUSSEE) continue;', ') continue;', scripte],
  ['J7', 'aucune Poussée', PC, "sortie.push({ type: 'pousser', epingle: E[b + EP_NUMERO] }); libres--;", '', scripte],
  ['J8', 'la Morsure à vingt cases au plus', PC, 'MORD_DE_LOIN = 32,', 'MORD_DE_LOIN = 20,', scripte],
  ['J9', 'la Morsure de partout', PC, 'MORD_DE_LOIN = 32,', 'MORD_DE_LOIN = 99,', scripte],
  // L : le lieu
  ['L1', 'le centre garde ses 1 404 S', LC, '"x": 49, "y": 57, "rayon": 2, "parCellule": 24', '"x": 49, "y": 57, "rayon": 2, "parCellule": 108', lieu],
  ['L2', 'le flocon d\'Azur garde ses 520 S', LC, '"x": 92, "y": 57, "rayon": 2, "parCellule": 65', '"x": 92, "y": 57, "rayon": 2, "parCellule": 40', lieu],
  ['L3', 'les parties d\'avant rejouées sur le lieu neuf', LS, 'if (parCellule[g.numero] !== undefined) g.parCellule = parCellule[g.numero];', '', rejeu],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b2.mjs <copie> [--json] [--seules=P1,S2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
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
