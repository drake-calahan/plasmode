// PLASMODE v2 — les mutations de la tâche S1-2a3 (sprint S1 ; décision 164 f et g du cahier du J3 : Relier tient tant qu'on le tient ; un cœur affamé
// va où on lui dit, gratuitement ; docs/v2/s1/lot-s1-2a3.md), versées au dépôt par les décisions 78 (f) et 86 (j), sur le modèle de mutations-s2a2.mjs.
// T : la jonction et l'ordre qui tient ; B : le bout mort et le chemin refait ; R : le refus de près à une fois ; D : la descente du passage ;
// C : la trame ; G : le pas gratuit ; V : son prix à l'aperçu ; L : l'allocation (S1-13).
//
// Usage : node tools/sondes/mutations-s2a3.mjs <copie> [--json] [--seules=T1,G1,…]
//         node tools/sondes/mutations-s2a3.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-skip-pattern et --test-name-pattern restreignent le fichier à ses essais) ; le fichier est rendu à
//   son texte d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un essai nommé en échec, juger-
//   mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte
//   muté se lit ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RE = 'src/logique/relier.js', IN = 'src/logique/intention.js', TE = 'src/logique/tenir.js', TR = 'src/logique/trame.js', CH = 'src/logique/lieux/charger.js', AP = 'src/interface/relier.js', CE = 'src/logique/coeur.js', FA = 'src/jeu/fantome.js';
// `tient` : les quatre essais « 164 f » de la règle ; `traces` : le champ 50, les événements et l'état gardé ; `pres` : le refus de près, pour la commande
// et pour l'aperçu ; `corps` : les deux pousses qui se touchent ; `faim` : le pas gratuit ; `prix` : son aperçu ; `alloc` : le Relier tenu
const tient = ['--test-name-pattern=^164 f', 'tests/relier-s1.test.mjs'], traces = ['--test-name-pattern=158 d, trame', 'tests/relier-s1.test.mjs'], pres = ['--test-name-pattern=au plus juste|les refus nommés', 'tests/relier-s1.test.mjs'];
const corps = ['--test-name-pattern=X11, X12', 'tests/relier-s1.test.mjs'], faim = ['--test-name-pattern=^164 g', 'tests/deplacer-coeur.test.mjs'], prix = ['--test-name-pattern=^164 g', 'tests/fantome-acte2.test.mjs'], alloc = ['--test-name-pattern=S1-2a3', 'tests/alloc-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // la jonction faite, l'ordre tient
  ['T1', 'à la jonction, l\'ordre rend son jeton (la règle nue)', IN, '  t.tenu = 1;\n  const c = t.chemin;', '  t.tenu = 1; leverEpingle(monde, org, t.n);\n  const c = t.chemin;', tient],
  ['T2', 'la jonction ne tient rien', IN, '  t.tenu = 1;\n  const c = t.chemin;', '  const c = t.chemin;', tient],
  ['T3', 'un passage tenu s\'use', IN, 'if (t.tenu === 0) progresserRelier(', 'progresserRelier(', tient],
  ['T4', 'un passage refait se dit encore tenu', IN, 't.chemin = chemin; t.tenu = 0;', 't.chemin = chemin;', tient],
  // un bout mort, un chemin refait
  ['B1', 'un bout mort du passage tenu refait le chemin', RE, '(t.tenu === 0 || presDe(monde, org, c[k], c) < 0)) return COUPE;', 'true) return COUPE;', tient],
  ['B2', 'un bout mort sans son bras tient quand même', RE, '(t.tenu === 0 || presDe(monde, org, c[k], c) < 0)) return COUPE;', 't.tenu === 0) return COUPE;', tient],
  ['B3', 'le passage par le corps repasse par ses cellules', RE, 'if (k >= 0) chemin.length = k; chemin.push(i);', 'chemin.push(i);', corps],
  ['B4', 'le passage par le corps garde le chemin d\'avant', RE, 'const chemin = parLeCorps(monde, org, c, a, b), long', 'const chemin = c, long', corps],
  // « déjà reliés de près » : le corps n'est pas plus long
  ['R1', 'un corps aussi long que le passage accepté', RE, '[fin] <= detour * long)', '[fin] < detour * long)', pres],
  ['R2', 'l\'aperçu accepte un corps aussi long que le passage', AP, '[fin] <= DETOUR_MIN * de[fin]', '[fin] < DETOUR_MIN * de[fin]', pres],
  // la descente
  ['D1', 'les veines du passage tenu descendent comme les autres', TE, '    if (e.type === TYPE_RELIER && e.tenu === 1) masquerPassage(proprio, o, e.chemin, facteur);\n', '', tient],
  ['D2', 'un passage encore poussé descend déjà moins vite', TE, 'e.type === TYPE_RELIER && e.tenu === 1)', 'e.type === TYPE_RELIER)', tient],
  ['D3', 'la descente freinée sur une cellule qui n\'est plus au corps', TE, '    if (proprio[chemin[k]] !== o) continue;\n', '', tient],
  ['D4', 'la descente posée seulement où Tenir est ouvert', CH, "if (ouvertes.includes('tenir') || ouvertes.includes('relier')) appels.", "if (ouvertes.includes('tenir')) appels.", tient],
  // la trame
  ['C1', 'le champ 50 ne dit pas le passage tenu', TR, ' t[b + OR_TENU] = e.tenu;', '', traces],
  ['C2', 'l\'événement relie sans l\'état tenu', TR, 'ranger(E, T, e.epingle | 0, e.tenu | 0, e.milieu | 0)', 'ranger(E, T, e.epingle | 0, 0, e.milieu | 0)', traces],
  ['C3', 'un passage tenu garde un compte à rebours d\'usure', TR, 'appel && !(type === TYPE_RELIER && e.tenu === 1) ?', 'appel ?', traces],
  // le pas gratuit
  ['G1', 'un cœur affamé paie encore', CE, 'if (!gratuit) { H.tresor[0] -=', 'if (true) { H.tresor[0] -=', faim],
  ['G2', 'un cœur affamé marche d\'un pas par seconde', CE, 'if (gratuit ? monde.tic % pasFaim !== pasFaim - 1 :', 'if (gratuit ? false :', faim],
  ['G3', 'la faim lue avant son compte du tic', CE, 'faimDuTic(monde, org, H) >= 3; }', 'H.faim >= 3; }', faim],
  ['G4', 'gratuit dès deux pouls de faim', CE, 'faimDuTic(monde, org, H) >= 3; }', 'faimDuTic(monde, org, H) >= 2; }', faim],
  ['G5', 'gratuit à quatre pouls de faim seulement', CE, 'faimDuTic(monde, org, H) >= 3; }', 'faimDuTic(monde, org, H) >= 4; }', faim],
  ['G6', 'gratuit aussi pour une rivale', CE, 'return org.id === 1 && !coeurFixe(monde, org) && faimDuTic(', 'return !coeurFixe(monde, org) && faimDuTic(', faim],
  ['G7', 'gratuit aussi où le cœur reste en place', CE, 'org.id === 1 && !coeurFixe(monde, org) && faimDuTic(', 'org.id === 1 && faimDuTic(', faim],
  ['G8', 'un pas ordonné et un pas de faim au même tic', CE, 'if (j === t && !gratuit) D.actif = 0;', 'if (j === t) D.actif = 0;', faim],
  ['G9', 'gratuit seulement quand le trésor ne paie pas', CE, 'const gratuit = pasGratuit(monde, org, H), pasFaim', 'const gratuit = pasGratuit(monde, org, H) && !(H.tresor[0] >= PRIX_PAS_COEUR), pasFaim', faim],
  ['G10', 'le pouls qui le nourrit ne finit pas la faim', CE, '< P.faimCoeur ? H.faim + 1 : 0;\n}', '< P.faimCoeur ? H.faim + 1 : H.faim;\n}', faim],
  ['G11', 'le rythme d\'un pouls, quel que soit pasFaim', CE, 'pasFaim = org.P.pasFaim | 0;\n', 'pasFaim = org.P.periodePouls | 0;\n', faim],
  // son prix à l'aperçu
  ['V1', 'l\'aperçu dit le prix à un cœur affamé', FA, 'F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;', 'F.actePrix = PRIX_PAS_COEUR;', prix],
  ['V2', 'l\'aperçu dit 0 S à tout cœur affamé, en place ou non', FA, 'F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;', 'F.actePrix = H.faim >= 3 ? 0 : PRIX_PAS_COEUR;', prix],
  // S1-13
  ['L1', 'le passage tenu recopié à chaque tic', TE, 'function masquerPassage(proprio, o, chemin, facteur) {\n', 'function masquerPassage(proprio, o, passage, facteur) {\n  const chemin = passage.slice();\n', alloc],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2a3.mjs <copie> [--json] [--seules=T1,G1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2a3 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
