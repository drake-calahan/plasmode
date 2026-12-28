// PLASMODE v2 — les mutations du lot A1 du J3 (cahier du J3, § 7.1, rang 7 bis ; preuves du lot, J3-111), versées au
// dépôt selon les décisions 78 (f) et 86 (j) (tout script dont un rapport cite les chiffres va sous tools/sondes/, avec
// son essai de fumée), sur le modèle de tools/sondes/mutations-l1.mjs. Les mutations que nomment les en-têtes des deux
// essais du lot :
//   arène (tests/arene-acte2.test.mjs) : A1a --critere relu par Number ; A1b l'alias --ablation ôté ; A1c l'en-tête sans
//         la notion fermée ; A1d le refus d'un lieu pas encore livré ôté ; A1e le bras muni non joué ; A1f le bras privé
//         qui ne ferme pas la notion ; A1g --agreger qui compte l'en-tête ; A1h et A1i une option inconnue acceptée
//         (tools/arene.mjs, tools/arene-ecran.mjs) ;
//   expert (tests/expert-acte2.test.mjs) : X1a le candidat deplacerCoeur ôté ; X1b le prix des pas ignoré ; X1c les pas
//         non bornés par le trésor ; X1d la cible de plus petit L prise au plus grand ; X1e le gain de la Retenue compté
//         au cran tenu ; X1f gardeImposee non forcée ; X1g retenueImposee qui garde les autres crans.
// Après la contre-épreuve (docs/v2/j3/contre-a1.md) : A1j les places des critères du jalon 2 recopiées (« reference »
// seule, D1) ; A1k l'expert fermé qui ne filtre plus la notion (C5, D2) ; A1l la notion ôtée du lieu malgré la rivale
// (C6, D2) ; A1m le refus d'une notion sans commande connue ôté (D2) ; X1h le gain de la Retenue sous sain ôté (C8, m1).
//
// Usage : node tools/sondes/mutations-a1.mjs <copie> [--json] [--seules=A1a,X1b,…]
//         node tools/sondes/mutations-a1.mjs <dépôt> --verifier [--json]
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

const ARENE = ['tests/arene-acte2.test.mjs'];
const EXPERT = ['tests/expert-acte2.test.mjs'];
const MUTATIONS = [
  ['A1a', 'arène : --critere relu par Number (« 73c » devient NaN)', 'tools/arene.mjs',
    'o.critereTexte = c; o.critere = /^\\d+$/.test(c) ? Number(c) : c;', 'o.critereTexte = c; o.critere = Number(c);', ARENE],
  ['A1b', 'arène : l\'alias --ablation ôté', 'tools/arene.mjs',
    "else if (v === '--fermer' || v === '--ablation') {", "else if (v === '--fermer') {", ARENE],
  ['A1c', 'arène : l\'en-tête sans la notion fermée', 'tools/arene-acte2.mjs',
    'fermer: o.fermer ?? null,\n      bras:', 'fermer: null,\n      bras:', ARENE],
  ['A1d', 'arène : le refus d\'un lieu pas encore livré ôté', 'tools/arene-acte2.mjs',
    '  if (!lieuChargeable(nom)) throw new RefusArene(', '  if (false) throw new RefusArene(', ARENE],
  ['A1e', 'arène : le bras muni non joué sous --fermer', 'tools/arene-acte2.mjs',
    "for (const bras of o.fermer ? BRAS : ['muni'])", "for (const bras of o.fermer ? ['prive'] : ['muni'])", ARENE],
  ['A1f', 'arène : le bras privé qui ne ferme pas la notion', 'tools/arene-acte2.mjs',
    "if (fermer !== null && bras === 'prive') ({ source: d, auJoueur } = fermerNotion(source, fermer));", 'if (false) ({ source: d, auJoueur } = fermerNotion(source, fermer));', ARENE],
  ['A1g', 'arène : --agreger qui compte l\'en-tête', 'tools/arene.mjs',
    'if (l.resume || l.entete || ', 'if (l.resume || ', ARENE],
  ['A1h', 'arène : une option inconnue acceptée (tools/arene.mjs)', 'tools/arene.mjs',
    'else throw new RefusArene(`arène : option inconnue ${v}`);', 'else { /* acceptée */ }', ARENE],
  ['A1i', 'arène : une option inconnue acceptée (tools/arene-ecran.mjs)', 'tools/arene-ecran.mjs',
    'else throw new RefusArene(`arene-ecran : option inconnue ${v}`);', 'else { /* acceptée */ }', ARENE],
  ['A1j', 'arène : les places des critères du jalon 2 recopiées (« reference » seule ; contre-épreuve, D1)', 'tools/arene.mjs',
    'const admis = [...new Set([...LIEUX_CAMPAGNE, ...placesJ2()])];', "const admis = [...LIEUX_CAMPAGNE, 'reference'];", ARENE],
  ['A1k', 'arène : l\'expert fermé ne filtre plus les commandes de la notion (contre-épreuve, C5)', 'tools/arene-acte2.mjs',
    '.filter(c => !interdite(notion, c.commande));', '.filter(c => true);', ARENE],
  ['A1l', 'arène : la notion ôtée du lieu même quand une rivale s\'en sert (contre-épreuve, C6)', 'tools/arene-acte2.mjs',
    'if (!auJoueur) d.notions = d.notions.filter(n => n !== notion);', 'd.notions = d.notions.filter(n => n !== notion);', ARENE],
  ['A1m', 'arène : le refus d\'une notion sans commande connue, fermée au joueur seul, ôté (contre-épreuve, D2)', 'tools/arene-acte2.mjs',
    '  if (auJoueur && !NOTIONS_FERMABLES_AU_JOUEUR.includes(notion)) throw', '  if (false) throw', ARENE],
  ['X1a', 'expert : le candidat deplacerCoeur ôté', 'src/jeu/automates/expert.js',
    "  if (notionOuverte(monde, 'deplacerCoeur')) liste.push(...candidatsDeplacer(monde, org, opt));\n", '', EXPERT],
  ['X1b', 'expert : le prix des pas ignoré', 'src/jeu/automates/expert.js',
    'fixe = PRIX_PAS_COEUR * pasDeplacement(c.pasD, H, Hc.tresor[0]);', 'fixe = 0 * Hc.tresor[0];', EXPERT],
  ['X1c', 'expert : les pas non bornés par le trésor', 'src/logique/lieux/objectifs-acte2.js',
    'Math.min(d, PAS_PAR_POULS * H, Math.floor(tresor / PRIX_PAS_COEUR))', 'Math.min(d, PAS_PAR_POULS * H)', EXPERT],
  ['X1d', 'expert : la cible de plus petit L prise au plus grand', 'src/jeu/automates/expert.js',
    'if (l < bl || (l === bl && b >= 0 && i < b)) { bl = l; b = i; }', 'if (b < 0 || l > bl) { bl = l; b = i; }', EXPERT],
  ['X1e', 'expert : le gain de la Retenue compté au cran tenu', 'src/logique/lieux/objectifs-acte2.js',
    'const neuf = prevoirColonie(monde, org, n, c.cran, H)', 'const neuf = prevoirColonie(monde, org, n, tenu, H)', EXPERT],
  ['X1f', 'expert : gardeImposee non forcée', 'src/jeu/automates/expert.js',
    "const bloque = p === 'cran' ? opt.cranBloque : p === 'garde' ? opt.gardeImposee : null;", "const bloque = p === 'cran' ? opt.cranBloque : null;", EXPERT],
  ['X1g', 'expert : retenueImposee qui garde les autres crans', 'src/jeu/automates/expert.js',
    'if (cran === tenu || (opt.retenueImposee !== null && cran !== opt.retenueImposee)) continue;', 'if (cran === tenu) continue;', EXPERT],
  ['X1h', 'expert : le gain de la Retenue sous sain ôté (contre-épreuve, C8)', 'src/logique/lieux/objectifs-acte2.js',
    "if (commande.type === 'retenue' && (ob.type === 'stock' || ob.type === 'sain'))", "if (commande.type === 'retenue' && (ob.type === 'stock'))", EXPERT],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-a1.mjs <copie> [--json] [--seules=A1a,X1b,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-a1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
