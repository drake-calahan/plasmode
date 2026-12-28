// PLASMODE v2 — les mutations du lot L1 du J3 (cahier du J3, partie 4 : J3-61, J3-62 et J3-83), versées au dépôt selon
// les décisions 78 (f) et 86 (j) (tout script dont un rapport cite les chiffres va sous tools/sondes/, avec son essai de
// fumée), sur le modèle de tools/sondes/mutations-e1.mjs. Une mutation par ligne « Mutations » des trois critères :
//   J3-61 (a) hab non hérité ; (b) autodigestion rendue au stock ; (c) habituation à chaque tic ; (d) antibiotique sur le
//         gisement le plus extrait au lieu de la colonie ; (e) sel du lieu effacé à la fin de l'intervention ;
//   J3-62 (a) compter le corps délié ; (b) lire coeurs[0] au lieu du drapeau ; (c) oublier le plancher ; (d) ne pas
//         remettre rive à 0 ; (e) compter un gisement de exclus ;
//   J3-83 (a) prix rendu au stock ; (b) pas fait sous 2 S ; (c) cible hors du corps acceptée ; (d) deux pas par seconde.
// Après la contre-épreuve (docs/v2/j3/contre-l1.md), cinq de plus : S61f (repose d'un sel encore actif ôtée, sa C8) ; S61g
// (perte d'autodigestion hors des Pertes, sa C11) ; O62f (sortie : un chemin introuvable lu comme une victoire, D1) ; O62g
// (sortie : L par ouverte(), les cases d'un organisme barrent le chemin, D1) ; D83e (prix pris avant de savoir la case
// suivante libre, sa C4).
//
// Usage : node tools/sondes/mutations-l1.mjs <copie> [--json] [--seules=S61a,O62b,…]
//         node tools/sondes/mutations-l1.mjs <dépôt> --verifier [--json]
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

const SEL = ['tests/sel-habituation.test.mjs', 'tests/laborantin-acte2.test.mjs'];
const OBJ = ['tests/objectifs-acte2.test.mjs'];
const DEP = ['tests/deplacer-coeur.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; D83c : la cible d'un ordre du cœur se juge par butDuCoeur, plus par distanceDansCorps)
  ['S61a', 'J3-61 (a) : hab non hérité à la naissance', 'src/logique/croissance.js', '    hab[j] = hab[i];\n', '', SEL],
  ['S61b', 'J3-61 (b) : autodigestion rendue au stock (la provision de la cellule) au lieu du brûlé', 'src/logique/sel.js',
    'brule[k] += q; cu.pertes[k] += q;', 'monde.provision[k][i] += q; cu.pertes[k] += q;', SEL],
  ['S61c', 'J3-61 (c) : habituation à chaque tic (en plus de la fin du pouls)', 'src/logique/regles.js',
    '  autodigerer(monde);\n', '  autodigerer(monde);\n  habituer(monde);\n', SEL],
  ['S61d', 'J3-61 (d) : antibiotique sur le gisement le plus extrait au lieu de la colonie', 'src/logique/observateur.js',
    'g = plusExtrait(monde, A, true);', 'g = plusExtrait(monde, A, false);', SEL],
  ['S61e', 'J3-61 (e) : sel du lieu effacé à la fin de l\'intervention', 'src/logique/observateur.js',
    'const sel = monde.sel, masque = ~SEL.pose & 0xff;', 'const sel = monde.sel, masque = 0;', SEL],
  ['S61f', 'J3-61 : repose d\'un sel encore actif ôtée de retirerSelPose (contre-épreuve, C8)', 'src/logique/observateur.js',
    'if (An[r].genre === GENRE_SEL && An[r].etat === 1) poserSel(monde, An[r]);', 'if (false) poserSel(monde, An[r]);', SEL],
  ['S61g', 'J3-61 : perte d\'autodigestion hors des Pertes de l\'organisme (contre-épreuve, C11)', 'src/logique/sel.js',
    'brule[k] += q; cu.pertes[k] += q;', 'brule[k] += q;', SEL],
  ['O62a', 'J3-62 (a) : compter le corps délié (toutes les cellules de l\'organisme semées)', 'src/logique/lieux/objectifs-acte2.js',
    '    vu[c] = gen; dist[c] = 0; file[fin++] = c;\n  }\n',
    '    vu[c] = gen; dist[c] = 0; file[fin++] = c;\n  }\n  for (let a = 0; a < org.n; a++) { const c = org.liste[a]; if (vu[c] !== gen) { vu[c] = gen; dist[c] = 0; file[fin++] = c; } }\n', OBJ],
  ['O62b', 'J3-62 (b) : lire coeurs[0] au lieu du drapeau du cœur de départ', 'src/logique/lieux/objectifs-acte2.js',
    "case 'sain': {\n      const H = coeurDeDepart(org);", "case 'sain': {\n      const H = org.etat.coeurs[0];", OBJ],
  ['O62c', 'J3-62 (c) : oublier le plancher du revenu', 'src/logique/lieux/objectifs-acte2.js',
    'Math.max(millieme(E.revenus[o.rondeRef - 1]), 100 * o.plancher10)', 'millieme(E.revenus[o.rondeRef - 1])', OBJ],
  ['O62d', 'J3-62 (d) : ne pas remettre rive (le compteur de suite) à 0', 'src/logique/lieux/objectifs-acte2.js',
    '  else { E.debut = -1; E.tenus = 0; }', '  else { /* (mutation) */ }', OBJ],
  ['O62e', 'J3-62 (e) : compter un gisement de exclus', 'src/logique/lieux/objectifs-acte2.js',
    ' && !ob.exclus.includes(g - 1)', '', OBJ],
  ['O62f', 'J3-62 : sortie, un chemin introuvable lu comme une victoire (contre-épreuve, D1)', 'src/logique/lieux/objectifs-acte2.js',
    "if (horsDisque(H.cellule, monde.L, o.zone)) { issue = 1; break; }\n      const l = longueurSortie(monde, H.cellule, o.zone);",
    "const l = longueurSortie(monde, H.cellule, o.zone);\n      if (l <= 0) { issue = 1; break; }", OBJ],
  ['O62g', 'J3-62 : sortie, L par ouverte() (les cases d\'un organisme barrent le chemin) (contre-épreuve, D1)', 'src/logique/lieux/objectifs-acte2.js',
    '(mur[j] | mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0', '!ouverte(monde, i, d)', OBJ],
  ['D83a', 'J3-83 (a) : prix du pas rendu au stock (la provision de la cellule) au lieu du brûlé', 'src/logique/coeur.js',
    'monde.brule[0] += PRIX_PAS_COEUR;', 'monde.provision[0][H.cellule] += PRIX_PAS_COEUR;', DEP],
  ['D83b', 'J3-83 (b) : pas fait sous 2 S', 'src/logique/coeur.js',
    'rythme - 1 || (!gratuit && !(H.tresor[0] >= PRIX_PAS_COEUR))) continue;', 'rythme - 1) continue;', DEP],
  ['D83c', 'J3-83 (c) : cible hors du corps acceptée', 'src/logique/commandes.js',
    "  if (butDuCoeur(monde, org, cs[h].cellule, i) < 0) { refuser(monde, c, org.id, 'cible invalide'); return; }\n", '', DEP],
  // (forme d'avant : appelé aussi au tic ≡ 4 ; depuis la décision 165 e, avancerDeplacements vérifie lui-même son rythme (rythmePas) et cet appel n'y fait plus rien)
  ['D83d', 'J3-83 (d) : deux pas par seconde (deux passages au tic ≡ 9)', 'src/logique/coeur.js',
    '  if (neuf) avancerDeplacements(monde);', '  if (neuf) { avancerDeplacements(monde); avancerDeplacements(monde); }', DEP],
  ['D83e', 'J3-83 : prix pris avant de savoir la case suivante libre d\'un autre cœur (contre-épreuve, C4)', 'src/logique/coeur.js',
    '      if (occupe) continue;\n      if (!gratuit) { H.tresor[0] -= PRIX_PAS_COEUR; monde.brule[0] += PRIX_PAS_COEUR; org.etat.cumul.pertes[0] += PRIX_PAS_COEUR; org.etatJ2.comptes[CG_COEUR] += PRIX_PAS_COEUR; }\n',
    '      if (!gratuit) { H.tresor[0] -= PRIX_PAS_COEUR; monde.brule[0] += PRIX_PAS_COEUR; org.etat.cumul.pertes[0] += PRIX_PAS_COEUR; org.etatJ2.comptes[CG_COEUR] += PRIX_PAS_COEUR; }\n      if (occupe) continue;\n', DEP],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l1.mjs <copie> [--json] [--seules=S61a,O62b,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
