// PLASMODE v2 — les mutations du lot I1 du J3 (lot-i1.md § 2 et ses corrections après contre-épreuve ; contre-i1.md § 4),
// versées au dépôt par la décision 78 (f) du cahier du J3 (mineur m6 de la contre-épreuve) : réécrites d'après le script
// jetable de la tâche I1 (mutations-i1.py, hors dépôt), mêmes motifs, mêmes essais, plus les mutations C3 et C5 de la
// contre-épreuve (qui survivaient) et celle du défaut D1 ; puis celles de la seconde partie (I1b, décision 82 c, d, f, h,
// et K1 à K7 pour la dette du premier lot d'interface, 82 k).
//
// Usage : node tools/sondes/mutations-i1.mjs <copie> [--json] [--seules=M1,C3,…]
//         node tools/sondes/mutations-i1.mjs <dépôt> --verifier [--json]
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

const MUTATIONS = [
  ['M1', 'J3-85 : celluleActe2 lit CP_STOCK pour la satisfaction', 'src/interface/vue-ecran.js',
    's.sat = c[CP_LARGEUR * i + CP_SAT];', 's.sat = c[CP_LARGEUR * i + CP_STOCK];', ['tests/lecteur-trame-acte2.test.mjs']],
  ['M2', 'J3-86 : ton du surplus inversé', 'src/interface/textes/acte2.js',
    "return r > 0 ? 'hausse' : r < 0 ? 'baisse' : 'neutre';", "return r > 0 ? 'baisse' : r < 0 ? 'hausse' : 'neutre';", ['tests/hud-acte2.test.mjs']],
  ['M3', 'J3-86 : nutriment accepté à k = K (borne)', 'src/interface/controle.js',
    'k >= nutrimentsEnJeu(vue)) return false;', 'k > nutrimentsEnJeu(vue)) return false;', ['tests/hud-acte2.test.mjs']],
  ['M4', 'J3-87 : cran de Besoins par Math.floor', 'src/interface/lentilles.js',
    'export const cranBesoins = sat => Math.round(', 'export const cranBesoins = sat => Math.floor(', ['tests/lentilles-acte2.test.mjs']],
  ['M5', 'J3-87 : Besoins toujours dans la rotation', 'src/interface/controle.js',
    '(k === LENTILLE_BESOINS && j2 && besoins)', '(k === LENTILLE_BESOINS && j2)', ['tests/lentilles-acte2.test.mjs']],
  ['M6', 'J3-88 : aperçu « prévu » lu à RE_EQUILIBRE', 'src/interface/hud.js',
    'apercu: { cran: l.cran, prevu: l.prevu, equilibre: l.equilibre }', 'apercu: { cran: l.cran, prevu: l.equilibre, equilibre: l.equilibre }', ['tests/feuilles-acte2.test.mjs']],
  ['M7', 'J3-88 : boutons de la Retenue sans la notion', 'src/interface/hud.js',
    "const decisions = ouverte('retenue') ? CRANS_RETENUE", 'const decisions = true ? CRANS_RETENUE', ['tests/feuilles-acte2.test.mjs']],
  ['M8', 'J3-88 : tout gisement candidat, colonie ou non', 'src/interface/selection.js',
    'if (numero < 0 || !(R38[r * RE_LARGEUR + RE_CRAN] >= 0)) continue;', 'if (numero < 0) continue;', ['tests/feuilles-acte2.test.mjs']],
  ['M9', 'J3-88 : feuille gardée quand la colonie disparaît (oubli d\'état)', 'src/interface/controle.js',
    "else if (feuille.genre === 'gisement' && colonieDe(v, feuille.numero) < 0) feuille = null;", 'else if (false) feuille = null;', ['tests/feuilles-acte2.test.mjs']],
  ['M10', 'J3-91 : cran décalé d\'un rang', 'src/interface/controle.js',
    'cran: CRANS_RETENUE.indexOf(nom) });', 'cran: CRANS_RETENUE.indexOf(nom) + 1 });', ['tests/gestes-acte2.test.mjs']],
  ['M11', 'J3-91 : Retenue sans la notion', 'src/interface/controle.js',
    "if (fantome || !vue || !ouverte('retenue') || !feuille || feuille.genre !== 'gisement'", "if (fantome || !vue || !feuille || feuille.genre !== 'gisement'", ['tests/gestes-acte2.test.mjs']],
  ['C3', 'm1 de contre-i1 : gisements à colonie poussés après les structures', 'src/interface/selection.js',
    "  k = 0;\n  while (k < C.length && C[k].genre !== 'structure') k++;\n  C.splice(k, 0, ...colonies);", '  C.push(...colonies);',
    ['tests/feuilles-acte2.test.mjs', 'tests/gestes-acte2.test.mjs', 'tests/selection-j2.test.mjs', 'tests/controle-j2.test.mjs']],
  ['C5', 'm2 de contre-i1 : nutriment choisi jamais remis à S quand il sort du jeu', 'src/interface/controle.js',
    '    if (nutriment > 0 && nutriment >= nutrimentsEnJeu(v)) nutriment = 0;   // (J3) un nutriment sorti du jeu : retour à S\n', '',
    ['tests/hud-acte2.test.mjs', 'tests/controle-j2.test.mjs']],
  ['D1', 'D1 de contre-i1 : au portrait du J2, la forme de 1adc282 (puces à l\'étage 2, icônes à leur suite sans borne)', 'src/interface/hud.js',
    'sousMenace = portrait && M !== null;', 'sousMenace = false;', ['tests/hud-acte2.test.mjs']],
  // la seconde partie (I1b, décision 82 du cahier du J3)
  ['B82c', 'décision 82 (c) : la commande retenue ne recalcule plus l\'aperçu de sa ligne', 'src/logique/retenue.js',
    '  apercuLigne(monde, org, numero + 1);\n', '', ['tests/trame-j3.test.mjs']],
  ['B82d', 'décision 82 (d) : RE_EQ_k au plafond du cran, sans la demande du dernier pouls', 'src/logique/retenue.js',
    'c = demande < pk ? demande : pk,', 'c = pk,', ['tests/trame-j3.test.mjs']],
  ['B82f', 'décision 82 (f) : [Appel] ne ferme plus la feuille', 'src/interface/controle.js',
    "        feuille = null;\n        appel({ x, y, typeAppel: 'gisement' });", "        appel({ x, y, typeAppel: 'gisement' });", ['tests/feuilles-acte2.test.mjs']],
  ['B82h', 'décision 82 (h) : au portrait du J2 à K = 2, la forme de 5f7609c (icônes à l\'alternance, puce sous la menace)', 'src/interface/hud.js',
    'const iconesSousMenace = sousMenace && K === 2;', 'const iconesSousMenace = false;', ['tests/hud-acte2.test.mjs']],
  // la dette du premier lot d'interface (décision 82 k du J3 ; 93 a et c du J2 ; dette.md § 3)
  ['K1', 'dette 93 a : [Gestes] n\'est plus posé sur la carte de titre', 'src/interface/ecran-j2.js',
    "bouton(null, 'gestes', boutons,", "void (null, 'gestes', boutons,", ['tests/ecran-j2.test.mjs']],
  ['K2', 'dette 93 c : la carte en grand reprend son fond translucide', 'src/interface/ecran-j2.js',
    'background:rgb(24,20,15);', 'background:rgba(24,20,15,0.98);', ['tests/ecran-j2.test.mjs']],
  ['K3', 'dette 93 c : la rangée des cartes centrée sur 4 cartes', 'src/interface/hud.js',
    'const x0 = (d.largeur - m * l - (m - 1) * ECART) / 2,', 'const x0 = (d.largeur - 4 * l - 3 * ECART) / 2,', ['tests/ecran-j2.test.mjs']],
  ['K4', 'dette 93 c : les planches rendues avec les croix des intentions', 'tools/pioche-cartes.mjs',
    'legendeCalibres: false, intentions: false };', 'legendeCalibres: false };', ['tests/pioche-chiffres.test.mjs']],
  ['K5', 'dette 93 c : [Fantôme 10 pouls] ferme avant de mettre la carte au focus', 'src/jeu/page.js',
    "controle.bouton('carte', k); controle.bouton('fermer');", "controle.bouton('fermer'); controle.bouton('carte', k);", ['tests/page-j2.test.mjs']],
  ['K6', 'dette 93 c : « 80 S » à espace ordinaire sur la carte de fin', 'src/interface/textes/acte1.js',
    '80\\u00a0S au trésor', '80 S au trésor', ['tests/ecran-j2.test.mjs', 'tests/hud-j2.test.mjs']],
  ['K7', 'dette 93 c : les vignettes suivent la planche du contrôle (A d\'abord)', 'src/interface/hud.js',
    // (lot I3 : contenuCarte prend aussi les allèles visibles du joueur ; motif suivi, forme d'avant :
    //   "const k = contenuCarte(p, c.k, 'B', chiffres)", 'const k = contenuCarte(p, c.k, planche, chiffres)')
    "const k = contenuCarte(p, c.k, 'B', chiffres, alleles)", 'const k = contenuCarte(p, c.k, planche, chiffres, alleles)', ['tests/hud-j2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i1.mjs <copie> [--json] [--seules=M1,C3,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 600000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
