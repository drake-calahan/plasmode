// PLASMODE v2 — les mutations du lot R9 du J3 (le raid de Carmin, J3-34 ; décision 130 d ; lot-r9.md), versées au dépôt
// par les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r8.mjs.
// D1 : « coupe 2 ôtée », la mutation que nomme la partie 2 § 6.1 pour R9 ; D2 à D10 le raid (calendrier, cadence, jetons,
// cible, aucune autre action, verdict) ; T1 et T2 la trame (champ 24, champ 39) ; C1 et C2 le chargeur (raids, Lichen à
// Récolter par défaut).
//
// Usage : node tools/sondes/mutations-r9.mjs <copie> [--json] [--seules=D1,D2,…]
//         node tools/sondes/mutations-r9.mjs <dépôt> --verifier [--json]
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

const CA = 'src/logique/rivales/carmin.js', RI = 'src/logique/rivales/rivale.js', TRAME = 'src/logique/trame.js', CH = 'src/logique/lieux/charger.js';
const T_RAID = ['tests/raid.test.mjs'], T_LIEUX = ['tests/lieux-acte2.test.mjs'];
const MUTATIONS = [
  ['D1', 'coupe 2 ôtée (partie 2 § 6.1)', CA,
    '    if (annoncer === null) couperRaid(monde, r, R, T, sousPacte(monde, r));\n    R.phase = 4;', '    R.phase = 4;', T_RAID],
  ['D2', 'la Poussée du raid de 40 S (la place du jeu) au lieu de min(120 ; trésor S)', CA,
    'else pousser(monde, c, RD.poussee);', 'else pousser(monde, c);', T_RAID],
  ['D3', 'la Morsure non retirée à t_A + 360', CA,
    'if (R.morsure > 0) { const a = rangEpingle(org, R.morsure); if (a >= 0 && org.etat.intentions[a].type === TYPE_MORSURE) leverEpingle(monde, org, R.morsure); }', '', T_RAID],
  ['D4', 'raidFini publié à t_A + 360 au lieu de t_A + 420', CA,
    'R.phase === 5 && t >= RD.duree + 60', 'R.phase === 5 && t >= RD.duree', T_RAID],
  ['D5', 'plus d\'un raid par ronde', CA,
    'E.dernierRaidRonde >= ronde || ', '', T_RAID],
  ['D6', 'le raid sans 3 jetons libres', CA,
    'if (disponibles < RD.jetons || sousPacte(monde, r)) return false;', 'if (sousPacte(monde, r)) return false;', T_RAID],
  ['D7', 'la cible : le premier pont, pas celui qui isole le plus de matière', CA,
    'if (m > bm || (m === bm && P.numero < S[best].numero)) {', 'if (best < 0) {', T_RAID],
  ['D8', 'avant la ronde desRonde', CA,
    'if (ronde < (lieu.raids.desRonde | 0) || ', 'if (', T_RAID],
  ['D9', 'pendant le raid, la décision de Carmin joue aussi ses autres candidats', RI,
    'if (enRaid(org, monde.tic)) {', 'if (false && enRaid(org, monde.tic)) {', T_RAID],
  ['D10', 'pontSauve ne compte pas les cœurs perdus', CA,
    'if (J === undefined || J.n === 0 || J.etat.coeurs.length < raid.coeurs) return false;', 'if (J === undefined || J.n === 0) return false;', T_RAID],
  ['T1', 'champ 24 : le genre 10 tenu jusqu\'à t_A + 359 seulement', TRAME,
    'monde.tic - 1 > R.tA + 360 ||', 'monde.tic - 1 > R.tA + 359 ||', T_RAID],
  ['T2', 'champ 39 : la colonne 13 (cellule du pont) à 0', 'src/logique/troc.js',
    'rel[b + 13] = enRaid ? R.cellulePont : 0;', 'rel[b + 13] = 0;', T_RAID],
  ['C1', 'le chargeur ne pose pas raids', CH,
    'if (d.raids !== undefined) L.raids = { desRonde: d.raids.desRonde };', '', T_LIEUX],
  ['C2', 'le Lichen sans son cran Récolter par défaut (décision 130 d)', CH,
    'else if (r.souche === DONNEES_RIVALES.lichen.souche) org.retenue.fill(1);', '', T_LIEUX],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r9.mjs <copie> [--json] [--seules=D1,D2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r9 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
