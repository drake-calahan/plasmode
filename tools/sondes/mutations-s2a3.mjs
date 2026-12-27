// PLASMODE v2 — les mutations de la tâche S1-2a3 (sprint S1 ; décision 164 f et g du cahier du J3 : Relier tient tant qu'on le tient ; un cœur affamé
// va où on lui dit, gratuitement ; docs/v2/s1/lot-s1-2a3.md), versées au dépôt par les décisions 78 (f) et 86 (j), sur le modèle de mutations-s2a2.mjs.
// T : la jonction et l'ordre qui tient ; B : le bout mort et le chemin refait ; R : le refus de près à une fois ; D : la descente du passage ;
// C : la trame ; G : le pas gratuit ; V : son prix à l'aperçu ; L : l'allocation (S1-13). Corrections après contre-épreuve : P : affamé et pressé, il
// court (décision 165 e) ; Z et Y : les gardes sans essai, sous les noms de contre-s1-2a3.md (m1) et de contre-s1-2a2-b.md (n2) ; N : la copie d'une
// partie dans une jumelle qui a servi (165 g).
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

const RE = 'src/logique/relier.js', IN = 'src/logique/intention.js', TE = 'src/logique/tenir.js', TR = 'src/logique/trame.js', CH = 'src/logique/lieux/charger.js', AP = 'src/interface/relier.js', CE = 'src/logique/coeur.js', FA = 'src/jeu/fantome.js', PO = 'src/logique/poussee.js', MO = 'src/logique/monde.js';
// `tient` : les quatre essais « 164 f » de la règle ; `traces` : le champ 50, les événements et l'état gardé ; `pres` : le refus de près, pour la commande
// et pour l'aperçu ; `corps` : les deux pousses qui se touchent ; `faim` : le pas gratuit ; `prix` : son aperçu ; `alloc` : le Relier tenu ;
// `presse` : le pas gratuit et pressé ; `gardes` : les essais nés des contre-épreuves ; `jumelle` : la copie
const tient = ['--test-name-pattern=^164 f', 'tests/relier-s1.test.mjs'], traces = ['--test-name-pattern=158 d, trame', 'tests/relier-s1.test.mjs'], pres = ['--test-name-pattern=au plus juste|les refus nommés', 'tests/relier-s1.test.mjs'];
const corps = ['--test-name-pattern=X11, X12', 'tests/relier-s1.test.mjs'], faim = ['--test-name-pattern=^164 g', 'tests/deplacer-coeur.test.mjs'], prix = ['--test-name-pattern=^16(4 g|5 e)', 'tests/fantome-acte2.test.mjs'], alloc = ['--test-name-pattern=S1-2a3', 'tests/alloc-s1.test.mjs'];
const presse = ['--test-name-pattern=^165 e', 'tests/deplacer-coeur.test.mjs'], gardes = ['--test-name-pattern=contre-épreuve (n2|m1)', 'tests/relier-s1.test.mjs'], jumelle = ['--test-name-pattern=contre-épreuve n1', 'tests/relier-s1.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; G2, G8, G11, V4 : la même règle dans coeur.js et fantome.js, dont la ligne s'est allongée)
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
  ['G2', 'un cœur affamé marche d\'un pas par seconde', CE, '!coeurPresse(monde, org, h) ? org.P.pasFaim | 0 : TICS_PAS;', '!coeurPresse(monde, org, h) ? TICS_PAS : TICS_PAS;', faim],
  ['G3', 'la faim lue avant son compte du tic', CE, 'faimDuTic(monde, org, H) >= 3; }', 'H.faim >= 3; }', faim],
  ['G4', 'gratuit dès deux pouls de faim', CE, 'faimDuTic(monde, org, H) >= 3; }', 'faimDuTic(monde, org, H) >= 2; }', faim],
  ['G5', 'gratuit à quatre pouls de faim seulement', CE, 'faimDuTic(monde, org, H) >= 3; }', 'faimDuTic(monde, org, H) >= 4; }', faim],
  ['G6', 'gratuit aussi pour une rivale', CE, 'return org.id === 1 && faimDuTic(', 'return faimDuTic(', faim],
  // (lot T2b-1a, décision 191 a : la règle s'est retournée ; forme d'avant : « gratuit aussi où le cœur reste en place », la condition ôtée)
  ['G7', 'payé là où le cœur reste en place', CE, 'org.id === 1 && faimDuTic(', 'org.id === 1 && !coeurFixe(monde, org) && faimDuTic(', faim],
  ['G8', 'un pas ordonné et un pas de faim au même tic', CE, 'if (j === t && !gratuit) { D.actif = 0;', 'if (j === t) { D.actif = 0;', faim],
  ['G9', 'gratuit seulement quand le trésor ne paie pas', CE, 'const gratuit = pasGratuit(monde, org, H), rythme', 'const gratuit = pasGratuit(monde, org, H) && !(H.tresor[0] >= PRIX_PAS_COEUR), rythme', faim],
  ['G10', 'le pouls qui le nourrit ne finit pas la faim', CE, '< P.faimCoeur ? H.faim + 1 : 0;\n}', '< P.faimCoeur ? H.faim + 1 : H.faim;\n}', faim],
  ['G11', 'le rythme d\'un pouls, quel que soit pasFaim', CE, '!coeurPresse(monde, org, h) ? org.P.pasFaim | 0 : TICS_PAS;', '!coeurPresse(monde, org, h) ? org.P.periodePouls | 0 : TICS_PAS;', faim],
  // affamé et pressé, il court (165 e)
  ['P1', 'pressé ou non, un cœur affamé marche', CE, '&& !coeurPresse(monde, org, h) ? org.P.pasFaim', '? org.P.pasFaim', presse],
  ['P2', 'pressé seulement quand la merci est acquise, au sixième pas', CE, '&& M[a].attaquant !== id && (M[a].redescend === 0 || M[a].fin >= 0)) return true;', '&& M[a].attaquant !== id && M[a].fin >= 0) return true;', presse],
  ['P3', 'le sort annoncé ne presse pas', CE, 'if (t[a].genre === GENRES_INTENTION.sort && t[a].cible === id) return true;', 'if (t[a].genre === GENRES_INTENTION.sort && t[a].cible === id) continue;', presse],
  ['P4', 'toute annonce presse', CE, 't[a].genre === GENRES_INTENTION.sort && t[a].cible === id', 't[a].cible === id', presse],
  ['P5', 'le sort annoncé à un autre presse', CE, 't[a].genre === GENRES_INTENTION.sort && t[a].cible === id', 't[a].genre === GENRES_INTENTION.sort', presse],
  ['P6', 'la pression sur un autre cœur presse', CE, 'M[a].org === id && M[a].coeur === h &&', 'M[a].org === id &&', presse],
  ['P7', 'la pression sur un autre organisme presse', CE, 'M[a].org === id && M[a].coeur === h &&', 'M[a].coeur === h &&', presse],
  ['P8', 'pressé sans faim, il ne paie pas', CE, 'if (!gratuit) { H.tresor[0] -=', 'if (!gratuit && !coeurPresse(monde, org, h)) { H.tresor[0] -=', presse],
  ['P9', 'la faim du premier cœur dit le rythme de tous', CE, 'coeurAffame(monde, org, org.etat.coeurs[h]) && !coeurPresse', 'coeurAffame(monde, org, org.etat.coeurs[0]) && !coeurPresse', presse],
  // les gardes du pas gratuit sans essai (contre-s1-2a3.md, m1)
  ['Z7', 'la faim lue au rythme de pasFaim, non du pouls', CE, 'per = P.periodePouls | 0;\n  return monde.tic % per !== per - 1 ? H.faim', 'per = P.pasFaim | 0;\n  return monde.tic % per !== per - 1 ? H.faim', faim],
  ['Z10', 'la gratuité lue sur la cellule d\'arrivée', CE, 'if (!gratuit) { H.tresor[0] -=', 'if (!pasGratuit(monde, org, { faim: H.faim, cellule: j })) { H.tresor[0] -=', faim],
  // son prix à l'aperçu
  ['V1', 'l\'aperçu dit le prix à un cœur affamé', FA, 'F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;', 'F.actePrix = PRIX_PAS_COEUR;', prix],
  ['V2', 'l\'aperçu dit 0 S à tout cœur affamé, en place ou non', FA, 'F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;', 'F.actePrix = H.faim >= 3 ? 0 : PRIX_PAS_COEUR;', prix],
  // (V3 et V4 suivent la décision 186 a : le champ 45 dit la durée jusqu'à l'arrivée, non plus le rythme d'un pas ; formes d'avant : « a[5] = F.acteY; »
  // ôté, et « rythmePas(m, org, c.coeur) » lu pour le cœur 0)
  ['V3', 'l\'aperçu ne dit pas la durée', FA, 'a[4] = F.refus !== 0 ? 0 : F.acteK2; a[5] = F.fini ? F.marche : 0;', 'a[4] = F.refus !== 0 ? 0 : F.acteK2;', prix],
  ['V4', 'l\'aperçu suit le premier cœur', FA, 'H = org.etat.coeurs[F.commande.coeur];\n  if (H !== undefined && (H.cellule === F.acteCible', 'H = org.etat.coeurs[0];\n  if (H !== undefined && (H.cellule === F.acteCible', prix],
  ['Z11', 'l\'aperçu lit la faim du premier cœur', FA, 'F.actePrix = pasGratuit(m, org, H) ? 0 : PRIX_PAS_COEUR;', 'F.actePrix = pasGratuit(m, org, org.etat.coeurs[0]) ? 0 : PRIX_PAS_COEUR;', prix],
  // les gardes de Relier sans essai (contre-s1-2a3.md, m1 ; contre-s1-2a2-b.md, n2)
  ['Z5', 'le second bout mort d\'un passage tenu n\'est jamais regardé', RE, 'for (let k = 0; k < n; k += n - 1) if (proprio', 'for (let k = 0; k < n; k += n) if (proprio', gardes],
  ['Z6', 'relie se redit quand un passage tenu se referme par le corps', IN, 'if (tenu === 0) publier(monde, \'relie\'', 'if (true) publier(monde, \'relie\'', gardes],
  ['Z8', 'un passage tenu refait trop long est gardé', RE, 'return { cause: long > monde.travail.reglesRelier.max ? CAUSES_RELIER.loin : 0, n: long, chemin, joint: true };', 'return { cause: 0, n: long, chemin, joint: true };', gardes],
  ['Y1', 'le second bout de la Poussée pris en (x, y2)', PO, 'chanfrein(e.x2 - x, e.y2 - y)', 'chanfrein(e.x - x, e.y2 - y)', gardes],
  ['Y4', 'la Poussée ne vise que le second bout', PO, 'if (d2 < d) d = d2; }', 'd = d2; }', gardes],
  ['Y6', 'boucle dite fermée quand le second bout est mort', RE, '|| proprio[c[0]] !== id || proprio[c[n - 1]] !== id)', '|| proprio[c[0]] !== id)', gardes],
  ['Y7', 'un second bout mort repris près du premier', RE, 'c[b] : presDe(monde, org, c[n - 1], c);', 'c[b] : presDe(monde, org, c[0], c);', gardes],
  ['Y10', 'le compte des Relier ne lit que la première épingle', IN, 'for (let r = 0; r < liste.length; r++) n += liste[r].type === TYPE_RELIER ? 1 : 0;', 'for (let r = 0; r < Math.min(1, liste.length); r++) n += liste[r].type === TYPE_RELIER ? 1 : 0;', gardes],
  // la copie (contre-s1-2a2-b.md, n1)
  ['N1', 'une copie garde les champs que sa source n\'a pas', MO, '  for (const cle in dst) if (!(cle in src)) return copie(src);\n', '', jumelle],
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
