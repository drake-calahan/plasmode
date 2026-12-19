// PLASMODE v2 — les mutations du lot L2-5 du J3 (lot-l2-5.md, « Mesures »), versées au dépôt par les décisions 78 (f) et
// 86 (j) du cahier du J3, sur le modèle de mutations-i5d.mjs et jugées par le juge commun (décision 120 h) : les mutations
// nommées dans les en-têtes des essais écrits à L2-5 — l'égalité de l'aimant (120 b) ; l'ancrage du site mûr et ses
// cartes (119 b) ; la marque « page neuve » et la page du carnet (119 c) ; le refus de sauver() à l'acte II et les deux
// lectures de sauverLieu dans principal.js (119 e) ; l'aide du soin (119 g) ; la règle « portée » de verifier-ecran
// (118 a) ; le juge commun lui-même (120 h).
//
// Usage : node tools/sondes/mutations-l25.mjs <copie> [--json] [--seules=N1,N2,…]
//         node tools/sondes/mutations-l25.mjs <dépôt> --verifier [--json]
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
const CARNET = m => essais('tests/carnet-acte2.test.mjs', `I5-dédale \\((${m})\\)`);
const PAGE = m => essais('tests/page-acte2.test.mjs', `I5-dédale \\((${m})\\)`);
const AIMANT = essais('tests/gestes-acte2.test.mjs', 'décision 120 b');
const ECRAN = essais('tests/verifier-ecran.test.mjs', '118 a');
const JUGE = essais('tests/juger-mutation.test.mjs', '120 \\(h\\) \\(1\\)');
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // (lot P1, 122 d : l'aimant ne garde que les cellules valides, `valide(c)`) motif d'avant : 'if (vue.proprio[c] !==
  // JOUEUR) continue;\n    const d = …' (le reste inchangé)
  ['N1', 'l\'aimant de Déplacer le cœur garde, à égalité, la cellule de plus grand indice', 'src/interface/selection.js',
    'if (!valide(c)) continue;\n    const d = distanceCellule(x, y, k, j);\n    if (d <= portee && (d < dMin || (d === dMin && c < meilleure)))',
    'if (!valide(c)) continue;\n    const d = distanceCellule(x, y, k, j);\n    if (d <= portee && (d < dMin || (d === dMin && c > meilleure)))', AIMANT],
  ['N2', 'le conseil du site mûr sans regarder les notions de ses cartes', 'src/interface/carnet.js',
    'a3 === JOUEUR && cartesSiteMur(a2).some(n => (ctx?.notions ?? []).includes(n));', 'a3 === JOUEUR;', CARNET('4')],
  // (lot L11 du J4, tâche 1a, décision 2 : les cartes en base 16, décodées par decoderCartesSiteMur de trame-format.js)
  // motif d'avant : 'src/interface/carnet.js', '[a2 & 7, (a2 >> 3) & 7, (a2 >> 6) & 7]' → '[a2 & 7]'
  ['N3', 'les cartes d\'un siteMur réduites à la première', 'src/logique/trame-format.js',
    '[a2 & 15, (a2 >> 4) & 15, (a2 >> 8) & 15]', '[a2 & 15]', CARNET('4')],
  ['N4', 'la marque « page neuve » posée sans page', 'src/interface/ecran-j2.js',
    '(montre && page !== null && !lue ?', '(montre && !lue ?', CARNET('9')],
  ['N5', 'la marque qui ouvre la page sur une carte', 'src/interface/ecran-j2.js',
    "if (marque) carnetPage.setAttribute('data-marque', marque);", "if (marque) { carnetPage.setAttribute('data-marque', marque); ouvrirPage(fermerPage); }", CARNET('9')],
  ['N6', '[Carnet] absent de la carte de fin', 'src/interface/ecran-j2.js',
    'if (etatCarnet.page !== null && etatCarnet.rang === carte.rang) bouton(', 'if (false) bouton(', CARNET('9')],
  ['N7', 'refusSauver sans le refus de l\'acte II', 'src/jeu/page.js',
    'if (j2 && !sauvegardeLieu(rang)) return', 'if (false) return', PAGE('5 b')],
  ['N8', 'sauver() de principal.js qui ne lit pas le refus', 'src/jeu/principal.js',
    'return refus ? Promise.reject(new Error(refus)) :', 'return false ? Promise.reject(new Error(refus)) :', PAGE('5 b')],
  ['N9', 'la sauvegarde périodique sans sauverLieu', 'src/jeu/principal.js',
    'if (sauverLieu) enreg.apresTic(P);', 'enreg.apresTic(P);', PAGE('5')],
  ['N10', 'la sauvegarde d\'entrée sans sauverLieu', 'src/jeu/principal.js',
    'if (J2 && sauverLieu) enreg.sauver(P).catch(() => {});', 'if (J2) enreg.sauver(P).catch(() => {});', PAGE('5')],
  ['N11', 'l\'aide du soin sans son jeton', 'src/interface/textes/acte2.js',
    "[Nourrir d\\'abord] y pose un jeton", "[Nourrir d\\'abord] y pose une marque", CARNET('7')],
  ['N12', 'verifier-ecran : une commande ouverte compte au lieu même si son Scripté ne la porte pas', 'tools/verifier-ecran.mjs',
    '(z1 || !Array.isArray(r.portees) || r.portees.includes(libelle))', '(z1 || true)', ECRAN],
  ['N13', 'le juge commun compte l\'échec d\'un fichier comme une prise', 'tools/sondes/juger-mutation.mjs',
    'if (FICHIER_ESSAIS.test(nom)) fichiers.push(nom); else nommes.push(nom);', 'nommes.push(nom);', JUGE],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l25.mjs <copie> [--json] [--seules=N1,N2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l25 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
