// PLASMODE v2 — les mutations de la tâche 1a du lot L11 du J4 (docs/v2/j4/lot-l11-1a.md, « Mesures »), sur le modèle de
// mutations-l25.mjs et jugées par le juge commun (décision 120 h du J3) : les mutations nommées dans les en-têtes des
// essais écrits à cette tâche — le troisième nutriment M sur les arêtes de D ≥ 100 et la calcite (J4-01 a à e,
// tests/j4-mineraux.test.mjs), la matière exacte à K = 3 (J4-11, tests/j4-matiere.test.mjs), siteMur en base 16
// (décision 2, tests/j4-site-mur.test.mjs), le champ 60 (tests/j4-trame.test.mjs) ; M1 et M10 aussi sur le recalcul des
// lignes à K = 3 (tests/lignes.test.mjs) ; M14 à M17, les corrections après contre-épreuve (docs/v2/j4/contre-l11-1a.md).
//
// Usage : node tools/sondes/mutations-l11-1a.mjs <copie> [--json] [--seules=M1,M2,…]
//         node tools/sondes/mutations-l11-1a.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint un fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et le verdict du juge commun (prise, SURVIT, MUTATION
//   INVALIDE) ; code 1 si une mutation n'est pas prise.
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte muté se lit ;
//   code 1 sinon.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const essais = (fichier, motif) => [`--test-name-pattern=${motif}`, fichier];
// plusieurs essais en un : les motifs, puis les fichiers (node --test applique chaque motif à chaque fichier)
const et = (...e) => [...e.flatMap(x => x.filter(a => a.startsWith('--'))), ...e.flatMap(x => x.filter(a => !a.startsWith('--')))];
// (correction après contre-épreuve, docs/v2/j4/contre-l11-1a.md, D1) le recalcul des lignes à K = 3, refondu avant le code de
// la tâche (791f26e) : il voit la répartition de M dans chaque corps de E_M, et prend M1 et M10 (« org 2 : sorties
// réduites », « phi … recalculé … » au tic 872) ; forme d'avant : M1 jugée sur A seul, M10 sur J4-11 seul, toutes deux
// données pour survivantes
const LIGNES_K3 = essais('tests/lignes.test.mjs', 'J1-04a : 600 s, 3 organismes, K = 3');
const MINERAUX = m => essais('tests/j4-mineraux.test.mjs', m);
const A = MINERAUX('J4-01 \\(a\\) : une arête de D < 100'), A_SEUIL = MINERAUX('J4-01 \\(a\\) : le seuil est compris');
const B = MINERAUX('J4-01 \\(b\\)'), C = MINERAUX('J4-01 \\(c\\)'), D = MINERAUX('J4-01 \\(d\\)'), E = MINERAUX('J4-01 \\(e\\) : verifierLieu');
const SITE_MUR = essais('tests/j4-site-mur.test.mjs', 'codeur et décodeur');
const CHAMP_60 = essais('tests/j4-trame.test.mjs', 'champ 60');
const MINERAUX_JS = 'src/logique/mineraux.js';
const M10_ESSAIS = et(essais('tests/j4-matiere.test.mjs', 'J4-11'), LIGNES_K3);
const DEUX = MINERAUX('J4-01 \\(b\\), deux organismes'), UN_TIC = MINERAUX('J4-01, état : un instantané pris un tic avant');
const ARETE = MINERAUX('J4-01 \\(a\\), masque'), ACTE2 = MINERAUX('J4-01 \\(e\\), acte II');
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['M1', 'le masque de M retiré du transport (toute arête conduit M)', MINERAUX_JS,
    'gM = porte ? g : 0;', 'gM = g;', et(A, LIGNES_K3)],
  ['M2', 'le masque de M retiré des veines (le flux de M de toute arête)', 'src/logique/veines.js',
    'fr = (c === 2 && D[e] < SEUIL_D_M ? 0 : g) * (pf[i] - pf[j])', 'fr = g * (pf[i] - pf[j])', A],
  ['M3', 'le seuil de M pris strict (D > 100)', MINERAUX_JS,
    'const porte = D[4 * i + d] >= SEUIL_D_M', 'const porte = D[4 * i + d] > SEUIL_D_M', A_SEUIL],
  ['M4', 'le plafond de la calcite retiré', MINERAUX_JS,
    'fR[g] = plafonne ? q : 1;', 'fR[g] = 1;', B],
  ['M5', 'l\'absorption de M permise hors de V_M', 'src/logique/transport.js',
    '        xa *= k === 2 ? T.facteurM[a] : 1;', '', C],
  ['M6', 'PLAFONDS[4] absent', 'src/logique/coeur.js',
    '[200, 80, 45], [200, 80, 45]];', '[200, 80, 45]];', D],
  ['M7', 'le plafond du lieu lu seulement à l\'acte II', 'src/logique/coeur.js',
    'const PL = acte >= 2 && monde.etatJ2', 'const PL = acte === 2 && monde.etatJ2', D],
  ['M8', 'nutriments 3 admis avant l\'acte III', 'src/logique/lieux/charger-actes34.js',
    'if (nutriments === 3 && !(acte >= 3))', 'if (false)', et(E, ACTE2)],
  ['M9', 'une calcite admise à deux nutriments', 'src/logique/lieux/charger-actes34.js',
    'if (nutriments !== 3 || g.k !== 2', 'if (nutriments < 2 || g.k !== 2', E],
  ['M10', 'les corps du tic pris sur le graphe entier au lieu de E_M (les racines du masque oubliées)', MINERAUX_JS,
    'racS[a] = rac[a]; sg[a] = 0; vM[a] = 0; rac[a] = a; }', 'racS[a] = rac[a]; sg[a] = 0; vM[a] = 0; }', M10_ESSAIS],
  ['M11', 'le codeur de siteMur rendu à la base 8', 'src/logique/trame-format.js',
    'return c1 + 16 * c2 + 256 * c3;', 'return c1 + 8 * c2 + 64 * c3;', SITE_MUR],
  ['M12', 'le décodeur de siteMur rendu à la base 8', 'src/logique/trame-format.js',
    '[a2 & 15, (a2 >> 4) & 15, (a2 >> 8) & 15]', '[a2 & 7, (a2 >> 3) & 7, (a2 >> 6) & 7]', SITE_MUR],
  ['M13', 'le stock de M du champ 60 sans la réserve', 'src/logique/trame-j4.js',
    'cm[j + 2] = (cap * mi + capV * vol[i]) * phi[i] + prov[i];', 'cm[j + 2] = (cap * mi + capV * vol[i]) * phi[i];', CHAMP_60],
  // corrections après contre-épreuve (contre-l11-1a.md, m1 à m3 et D2 ; X3, X4 et X1 de la contre-épreuve pour M14 à M16)
  ['M14', 'le tic du prélevé de la calcite non retenu (le prélevé remis à 0 à chaque organisme)', MINERAUX_JS,
    'pris[g] = 0; S.ticPris = monde.tic; }', 'pris[g] = 0; }', DEUX],
  ['M15', 'la remise du prélevé de la calcite après une restauration ôtée', MINERAUX_JS,
    'apresRestauration(monde, m => { if (m.travail.mineraux !== undefined) m.travail.mineraux.ticPris = -1; });', '', UN_TIC],
  ['M16', 'l\'assertion de masquerM ôtée (une arête retournée lue en silence)', MINERAUX_JS,
    'if (d === 4) throw new Error(', 'if (false) throw new Error(', ARETE],
  ['M17', 'verifierLieuActes34 appelé à tous les actes (le bloc du lot C2 du J3 sauté)', 'src/logique/lieux/charger.js',
    'if (relevesActes34(d)) verifierLieuActes34(d); else {', 'verifierLieuActes34(d); if (false) {', ACTE2],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l11-1a.mjs <copie> [--json] [--seules=M1,M2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l11-1a : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essaisDe] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais: essaisDe, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essaisDe], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais: essaisDe, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: j.lignes.map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
