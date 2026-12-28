// PLASMODE v2 — les mutations du lot E3b du J3 (décision 140 c, d ; lot-e3b.md), versées au dépôt par les décisions 78 (f)
// et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r9c.mjs.
// E3 (la mutation nommée du lot E3, partie 5 § 7 : « marquesDepuisPioche remis à 0 au changement de lieu ») et E3b (le
// compte porté non relu par la partie) ; P1 à P6 : J3-43 et 120 (g) (pioche.js, marques.js, regles.js, regle.js,
// partie.js) ; O1 : 140 (c), la boucle des outils ; F18 à F23 : J3-59 (a), les faits 18 à 23 (marques.js, carmin.js,
// troc.js, fusion.js).
//
// Usage : node tools/sondes/mutations-e3b.mjs <copie> [--json] [--seules=E3,P1,…]
//         node tools/sondes/mutations-e3b.mjs <dépôt> --verifier [--json]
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

const CP = 'src/jeu/campagne.js', PA = 'src/jeu/partie.js', PI = 'src/logique/evolution/pioche.js', MA = 'src/logique/evolution/marques.js';
const RG = 'src/logique/regles.js', RL = 'src/logique/lieux/regle.js', PP = 'tools/automates/pioche-passable.mjs';
const CA = 'src/logique/rivales/carmin.js', TR = 'src/logique/troc.js', FU = 'src/logique/fusion.js';
const T_CAMP = ['tests/campagne-acte2.test.mjs'], T_PIO = ['tests/pioche-acte2.test.mjs'], T_MAR = ['tests/marques-acte2.test.mjs'];
// [id, nom, fichier, motif, remplacement, essais, motif de nom des essais (ou null : tous)]
const MUTATIONS = [
  ['E3', 'mutation nommée E3 : marquesDepuisPioche remis à 0 au changement de lieu (porterActeII)', CP,
    'p.marquesDepuisPioche = m.etatJ2.pioches.marquesDepuisPioche;', 'p.marquesDepuisPioche = 0;', T_CAMP, 'J3-43 \\(7\\)'],
  ['E3b', 'J3-43 (7) : le compte porté non relu à l\'entrée du lieu (appliquerPorte)', PA,
    'monde.etatJ2.pioches.marquesDepuisPioche = porte.marquesDepuisPioche;', '', T_CAMP, 'J3-43 \\(7\\)'],
  ['P1', '120 (g) : Passer accepté à la première pioche (état 1)', PI,
    'if (Pi.etat !== PASSABLE) { refuser(', 'if (false) { refuser(', T_PIO, 'J3-43 \\(3\\)'],
  ['P2', 'J3-43 (1) : le compte non diminué de 6 à l\'ouverture', PI,
    'S.marquesDepuisPioche -= MARQUES_PAR_PIOCHE;', '', T_PIO, 'J3-43 \\(1\\)'],
  ['P3', 'J3-43 (1) : une pioche toutes les 5 marques', PI,
    'export const MARQUES_PAR_PIOCHE = 6;', 'export const MARQUES_PAR_PIOCHE = 5;', T_PIO, 'J3-43 \\(1\\)'],
  ['P4', 'J3-43 : les marques du joueur non comptées (compterMarque non appelée)', MA,
    'if (org.id === 1) compterMarque(monde);', '', T_MAR, 'pioche'],
  ['P5', 'J3-43 (1) : la pioche due non ouverte à la fin du pouls (regles.js)', RG,
    "monde.etat.lieu.issue.etat === 'enCours') ouvrirPiocheDue(monde);", "monde.etat.lieu.issue.etat === 'enCours') void 0;", T_PIO, 'J3-43 \\(1\\)'],
  ['P6', '140 (c) : à la victoire de l\'acte II, la pioche du J2 ouverte sans condition (regle.js)', RL,
    'if ((monde.etat.acte | 0) >= 2) ouvrirPiocheDue(monde); else ouvrirPioche(monde);', 'ouvrirPioche(monde);', T_PIO, '140 \\(c\\)'],
  ['O1', '140 (c) : la boucle des outils ne prend pas la pioche passable', PP,
    'if (J === undefined || J.pioche.etat !== PI_PASSABLE) return false;', 'return false;', T_PIO, '140 \\(c\\)'],
  ['F18', 'fait 18 : la ronde des organes jamais remise à 1', MA,
    'if (tic % RONDE === POULS - 1) F.organesRonde = 1;', '', T_MAR, 'fait 18'],
  ['F19', 'fait 19 : deux vocations suffisent', MA,
    'if (n >= VOCATIONS_FAIT) V[19] = 1;', 'if (n >= VOCATIONS_FAIT - 1) V[19] = 1;', T_MAR, 'fait 19'],
  ['F20', 'fait 20 : 19 cellules suffisent', MA,
    'if (h >= CELLULES_HAB) V[20] = 1;', 'if (h >= CELLULES_HAB - 1) V[20] = 1;', T_MAR, 'fait 20'],
  ['F21', 'fait 21 : noterRaidFini non appelée (carmin.js)', CA,
    'noterRaidFini(monde, r, sauve, R.pertes);', '', T_MAR, 'fait 21'],
  ['F21b', 'fait 21 : 5 pertes admises', MA,
    'if (sauve && pertes < PERTES_RAID) {', 'if (sauve && pertes <= PERTES_RAID) {', T_MAR, 'fait 21'],
  ['F22', 'fait 22 : le Tribut non compté (troc.js)', TR,
    'noterDon(monde, v * x);', '', T_MAR, 'fait 22'],
  ['F22b', 'fait 22 : le seuil à 40 S', MA,
    'if (FII.donNet >= DON_NET) V[22] = 1;', 'if (FII.donNet >= 40) V[22] = 1;', T_MAR, 'fait 22'],
  ['F23', 'fait 23 : noterFusion non appelée (fusion.js)', FU,
    'noterFusion(monde);', '', T_MAR, 'fait 23'],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e3b.mjs <copie> [--json] [--seules=E3,P1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e3b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
