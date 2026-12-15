// PLASMODE v2 — les mutations du lot R9b du J3 (décisions 134 et 135 ; lot-r9b.md), versées au dépôt par les décisions 78
// (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r9.mjs.
// B1 à B5 : le côté isolé réécrit de candidatRaid (décision 134 ; essais de tests/raid-cout.test.mjs) ; G1 : le travail
// gardé du contact (décision 135 a) ; F1 à F4 : les mutations E1, E2, E4 et S2 de contre-r8.md (m1 à m4), refaites sur
// fusion.js ; D3 et D7 : celles de tools/sondes/mutations-r9.mjs que m2 et m3 de contre-r9.md nomment ; P1 : m1 de
// contre-a2.md (la garde des deux cœurs remise devant le Pacte et Fusionner) ; S1, O1, E1, E2 : les survivantes de
// contre-r9.md § 3.2 (m1), contre l'essai « J3-34 (a), m1 » de tests/raid.test.mjs.
//
// Usage : node tools/sondes/mutations-r9b.mjs <copie> [--json] [--seules=B1,F1,…]
//         node tools/sondes/mutations-r9b.mjs <dépôt> --verifier [--json]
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

const CA = 'src/logique/rivales/carmin.js', FU = 'src/logique/fusion.js', CO = 'src/logique/contact.js', EX = 'src/jeu/automates/expert.js';
const T_COUT = ['tests/raid-cout.test.mjs'], T_RAID = ['tests/raid.test.mjs'], T_FUS = ['tests/fusion.test.mjs'];
const T_INST = ['tests/rivales-instantane.test.mjs'], T_EXP = ['tests/expert-a2.test.mjs'];
// [id, nom, fichier, motif, remplacement, essais, motif de nom des essais (ou null : tous)]
const MUTATIONS = [
  ['B1', 'côté isolé : aucune cellule salie (tout chemin d\'arbre tenu pour propre)', CA,
    'return lo > 0 && v < me[lo - 1];', 'return false;', T_COUT, null],
  ['B2', 'côté isolé : l\'intervalle d\'une cellule ôtée réduit à elle-même (ses descendants oubliés)', CA,
    'ms[nm] = s; me[nm] = s + taille[noeud[s]]; nm++;', 'ms[nm] = s; me[nm] = s + 1; nm++;', T_COUT, null],
  ['B3', 'côté isolé : les cellules sur un gisement hors de l\'arbre oubliées', CA,
    'for (let h = 0; h < T.nhors; h++) sales[ns++] = T.hors[h];', '', T_COUT, null],
  ['B4', 'côté isolé : la composante d\'une recherche locale épuisée notée atteinte', CA,
    'const code = trouve ? A1 : A2;', 'const code = A1;', T_COUT, null],
  ['B5', 'la clé gp des gains reprise par un tableau d\'entiers (la faute de db68a92)', CA,
    'gen: 0, m: 0, b: 0, ngc: 0,', 'gp: new Int32Array(N), gen: 0, m: 0, b: 0, ngc: 0,', T_COUT, null],
  ['G1', 'contactTenue et contactPression non gardés (décision 135 a)', CO,
    'travailGarde(monde, \'contactTenue\'); travailGarde(monde, \'contactPression\');', '', T_INST, '135'],
  ['F1', 'E1 de contre-r8.md : pos des cellules reçues non tenu', FU,
    'proprio[i] = 1; pos[i] = J.n; J.liste[J.n++] = i; J.revele[i] = 1;', 'proprio[i] = 1; J.liste[J.n++] = i; J.revele[i] = 1;', T_FUS, 'contre-r8'],
  ['F2', 'E2 de contre-r8.md : la liste des cœurs de la rivale gardée', FU,
    '  coeurs.length = 0;\n', '', T_FUS, 'contre-r8'],
  ['F3', 'E4 de contre-r8.md : le reste d\'une Poussée de la rivale non versé au joueur', FU,
    'tresor[0] += p.reste; Tj[0] += p.reste;', '', T_FUS, 'contre-r8'],
  ['F4', 'S2 de contre-r8.md : l\'écart des paramètres soustrait de mtEcart', FU,
    'monde.mtEcart[k][i] += dc * monde.m[i] + dm * monde.phi[k][i];', 'monde.mtEcart[k][i] -= dc * monde.m[i] + dm * monde.phi[k][i];', T_FUS, 'contre-r8'],
  ['D3', 'la Morsure non retirée à t_A + 360 (mutations-r9.mjs)', CA,
    'if (R.morsure > 0) { const a = rangEpingle(org, R.morsure); if (a >= 0 && org.etat.intentions[a].type === TYPE_MORSURE) leverEpingle(monde, org, R.morsure); }', '', T_RAID, 'D3|D7'],
  ['D7', 'la cible : le premier pont, pas celui qui isole le plus de matière (mutations-r9.mjs)', CA,
    'if (m > bm || (m === bm && P.numero < S[best].numero)) {', 'if (best < 0) {', T_RAID, 'D3|D7'],
  ['P1', 'm1 de contre-a2.md : la garde des deux cœurs devant le Pacte et Fusionner', EX,
    '    // Pacte : Humeur ≥ PACTE.seuil, pas déjà sous Pacte ;', '    if (hj < 0 || hr < 0) continue;\n    // Pacte : Humeur ≥ PACTE.seuil, pas déjà sous Pacte ;', T_EXP, 'A2 \\(9\\)'],
  // m1 de contre-r9.md : les quatre survivantes de contre-r9.md § 3.2, refaites ici contre l'essai m1 de raid.test.mjs
  ['S1', 'S1 de contre-r9.md : les pertes comptées sur les cellules restées au joueur', CA,
    'if (proprio[Y * L + X] !== 1) n++;', 'if (proprio[Y * L + X] === 1) n++;', T_RAID, 'm1 :'],
  ['O1', 'O1 de contre-r9.md : viderRaid avant pontSauve et la publication de raidFini', CA,
    'const sauve = pontSauve(monde, R);', 'viderRaid(R); const sauve = pontSauve(monde, R);', T_RAID, 'm1 :'],
  ['E1', 'E1 de contre-r9.md : les cœurs du joueur à t_A non notés', CA,
    'R.coeurs = J.etat.coeurs.length; R.masque0 = 0;', 'R.masque0 = 0;', T_RAID, 'm1 :'],
  ['E2', 'E2 de contre-r9.md : les gisements servis non notés', CA,
    'R.nGisements = ch.nGis; for', 'R.nGisements = 0; for', T_RAID, 'm1 :'],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r9b.mjs <copie> [--json] [--seules=B1,F1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r9b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais, filtre] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, () => remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, filtre, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, () => remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...(filtre ? [`--test-name-pattern=${filtre}`] : []), ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, filtre, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
