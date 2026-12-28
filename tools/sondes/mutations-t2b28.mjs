// PLASMODE v2 — les mutations de la tâche T2b-28 (décisions 278 a, b, d, e et 276 d du cahier du J3 ; docs/v2/s1/lot-t2b-28.md), sur le modèle de mutations-t2b3b.mjs.
// R : la règle, qui attend son tour et derrière qui ; T : la marque dans la trame ; E : l'écran la répète, et dit le reste à temps ; L : les phrases ; P : la plaie devant la Poussée.
// Relevé : docs/v2/s1/releves/t2b-28-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b28.mjs <copie> [--json] [--seules=R1,E2,…]
//         node tools/sondes/mutations-t2b28.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const IN = 'src/logique/intention.js', TR = 'src/logique/trame.js', TF = 'src/logique/trame-format.js', AR = 'src/interface/arret.js', EB = 'src/interface/etat-bras.js', RE = 'src/interface/ressenti.js', TX = 'src/interface/textes/ressenti.js', OF = 'src/interface/offre.js', HU = 'src/interface/hud.js', CT = 'src/interface/controle.js';
const regle = ['tests/attendre-278.test.mjs'], ecran = ['tests/ecran-278.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['R1', 'une épingle cent fois moins servie n\'attend pas son tour', IN, 'export const ATTENTE_FOIS = 10;', 'export const ATTENTE_FOIS = 100000;', regle],
  ['R2', 'le compte d\'un Appel court pendant qu\'il attend', IN, 'org.sansProgres, r, pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) || A[r] !== 0 ? 0 : 10', 'org.sansProgres, r, pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) ? 0 : 10', regle],
  ['R3', 'le compte d\'un Relier court pendant qu\'il attend', IN, 'suspendue(org, t.n) || A[r] !== 0 || plaieDevant', 'suspendue(org, t.n) || plaieDevant', ['tests/relier-s1.test.mjs']],
  ['R4', 'une épingle levée, les marques ne suivent pas les rangs', IN, 'A[b - 1] = A[b]; A[EPINGLES_MAX - 1] = 0;', ';', regle],
  ['R5', 'elle attend encore une épingle qui n\'est plus posée', IN, ' || rangEpingle(org, qui) < 0 ? 0 : qui;', ' ? 0 : qui;', regle],
  ['R6', 'celle qui porte « d\'abord » ne passe avant personne', IN, 'qui = dabord !== 0 ? dabord : org.etatJ2.attentes[r];', 'qui = org.etatJ2.attentes[r];', regle],
  ['R7', 'celle qui passe d\'abord attend derrière elle-même', IN, 'qui === org.etat.intentions[r].n || ', '', regle],
  ['R8', 'l\'Appel arrivé par une part qui vit seule attend son tour, sans fin', IN, ' || arrivee || ATTENTE_FOIS', ' || ATTENTE_FOIS', regle],
  ['R9', 'toutes attendent, la mieux servie comprise', IN, 'ATTENTE_FOIS * servieDe(org, r) >= plus ? 0 : qui;', 'false ? 0 : qui;', regle],
  ['R10', 'une Morsure attend son tour', IN, 'A[r] = !attire(monde, t) || ', 'A[r] = ', regle],
  ['R11', 'l\'Appel d\'Azur attend aussi', IN, 'if (org.id === 1) releverAttentes', 'releverAttentes', regle],
  ['R12', 'arrivé et tenu, il n\'attend plus jamais', IN, 'E.tete[s] === t.y * monde.L + t.x && org.tenuesEpingles[r] === 0', 'E.tete[s] === t.y * monde.L + t.x', regle],
  ['T1', 'la trame ne dit pas qui attend', TR, '-passeAvant(org, r) | 0', '0', regle],
  ['T2', 'la marque ne nomme pas la bonne épingle', TF, '(d < 0 ? -d : 0)', '(d < 0 ? 1 : 0)', ecran],
  ['E1', 'la marque partie, la souris dit encore « passe d\'abord »', AR, 'p.rang = apres >= 0 ? rangDe(vue, l.qui) : 0;', 'p.rang = rangDe(vue, l.qui);', ecran],
  ['E2', 'la marque partie, la phrase forte la dit encore', AR, 'd.rang = apres >= 0 ? rangDe(vue, l.apres) : 0;', 'd.rang = rangDe(vue, l.apres);', ecran],
  ['E3', 'la marque partie, le mot de la carte reste trois secondes', EB, 'if (m.etat === DABORD && apres < 0) m.etat = RIEN;', '', ecran],
  ['E4', 'arrivé par une part qui vit seule, il se tait', AR, 'if (S.cause === \'seule\' || d.cause === \'seule\') {', 'if (false) {', ecran],
  ['E5', 'recousue, elle vit encore seule', AR, 'd.cause = S.cause === \'seule\' ? \'seule\' : null;', 'd.cause = \'seule\';', ecran],
  ['E6', 'à la moitié de ses trente secondes, un bras muet le reste', AR, 'if (d.cause === null && S.cause !== null && sans >= ARRET_PRESSE)', 'if (false)', ecran],
  ['E7', 'dès le premier tic, un bras dit sa cause', AR, 'S.cause !== null && sans >= ARRET_PRESSE)', 'S.cause !== null)', ecran],
  ['E8', 'elle attend son tour, et l\'écran annonce qu\'elle s\'éteint', RE, 'court = attendDe(O[b + OR_DABORD]) === 0', 'court = true', ecran],
  ['E9', 'la fiche nomme une épingle qui ne passe pas avant', HU, 'qui === 0 ? 0 : ligneEpingle(vue, qui) + 1;', 'qui === 0 ? 2 : ligneEpingle(vue, qui) + 1;', ecran],
  ['L1', 'éteint, « rien n\'y mène » d\'un bras qui y était', TX, 'return \'cette part de ton corps vivait seule\';', 'return \'rien n\\\'y mène\';', ecran],
  ['L2', 'à l\'arrivée, la ligne ne dit pas quoi faire', TX, 'if (arret.cause === \'seule\') return LIGNE_SEULE; ', '', ecran],
  ['P1', 'devant une plaie, « ton bras y arrive »', OF, '(finDevant(vue, b) > vue.tic ? RAISONS.plaieFraiche : RAISONS.brasDejaLa)', 'RAISONS.brasDejaLa', ecran],
  ['P2', 'une plaie déjà fermée l\'arrête encore', OF, 'finDevant(vue, b) > vue.tic ?', 'finDevant(vue, b) > 0 ?', ecran],
  ['P3', 'une pointe qui bute sur la plaie ne compte pas', OF, '(vue.proprio[i] === JOUEUR && (d & PL_PLAIE) !== 0) || ', '', ecran],
  ['P4', 'l\'épingle sur le sol fermé ne compte pas', OF, ' || (x === x0 && y === y0 && vue.proprio[i] === 0 && (d & PL_SOL_EN_PLAIE) !== 0)', '', ecran],
  ['P5', 'la fiche dit la plaie sans son temps', HU, '{ detail: plaieDevant(vue, feuille.numero), tic: vue.tic }', 'null', ecran],
  ['P6', 'au toucher, le refus oublie quand la plaie se ferme', CT, 'raison === RAISONS.plaieFraiche ? plaieDevant(vue, feuille.numero) : 0', '0', ecran],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b28.mjs <copie> [--json] [--seules=A1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b3b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
