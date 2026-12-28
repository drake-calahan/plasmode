// PLASMODE v2 — les mutations du lot I2b du J3 (lot-i2b.md), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (feuille et geste du cœur, fiche d'objectif, observer()
// de l'acte II, automate à l'écran, champ 46, voile de Traces, filIndisponible), sur le modèle de mutations-i2.mjs ; puis
// celles des corrections après la contre-épreuve (D1 à T1 : verifier-ecran, table des grandeurs, tools/grandeurs.mjs,
// observer() de l'automate, trame.md).
//
// Usage : node tools/sondes/mutations-i2b.mjs <copie> [--json] [--seules=C1,C2,…]
//         node tools/sondes/mutations-i2b.mjs <dépôt> --verifier [--json]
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
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; C2 : cibleCoeur passe par celluleDuCoeur, qui prend celluleCorpsAimantee d'abord ; H1 : le prix se dit aussi à moitié)
  // [id, nom, fichier, motif, remplacement, essais]
  ['C1', '[Déplacer le cœur] accepté sans la notion', 'src/interface/controle.js',
    "if (fantome || !vue || !ouverte('deplacerCoeur') || !feuille || feuille.genre !== 'coeur') return false;",
    "if (fantome || !vue || !feuille || feuille.genre !== 'coeur') return false;", ['tests/gestes-acte2.test.mjs']],
  // (lot I3b, décision 96 g : cibleCoeur passe par celluleCorpsAimantee ; motif suivi, forme d'avant :
  //   'if (proprioSous(cx, cy) === JOUEUR) { feuille = f;' → 'if (proprioSous(cx, cy) >= 0) { feuille = f;')
  // (lot L2-5, décision 120 h ; m1 de contre-i3b.md) réécrite pour compiler : la forme d'I3b laissait le `else` de la ligne
  // suivante orphelin (SyntaxError), et la sonde la comptait prise sur l'échec du fichier entier. Forme d'avant :
  //   "if (i >= 0) { feuille = f; lancer({ type: 'deplacerCoeur', coeur: f.rang, x: i % vue.W, y: (i - (i % vue.W)) / vue.W }); }"
  //   → "{ const j = i >= 0 ? i : Math.floor(w.y) * vue.W + Math.floor(w.x); feuille = f; lancer({ … x: j % vue.W, … }); }"
  // (lot P1, 122 d : cibleCoeur passe la cellule du cœur, `depuis`) motif d'avant :
  // 'i = celluleCorpsAimantee(vue, w.x, w.y, camera.echelle, aimant()), f = sansCible(feuille);' →
  // 'i = (k => (k >= 0 ? k : Math.floor(w.y) * vue.W + Math.floor(w.x)))(celluleCorpsAimantee(vue, w.x, w.y, camera.echelle, aimant())), f = sansCible(feuille);'
  // (lot S1-2c3, 163 a : cibleCoeur lit l'aimant de ton corps, `aimantCorps` ; motif d'avant : « camera.echelle, aimant() »)
  ['C2', 'cible hors du corps acceptée', 'src/interface/controle.js',
    'i = celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis);',
    'i = (k => (k >= 0 ? k : Math.floor(w.y) * vue.W + Math.floor(w.x)))(celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis));', ['tests/gestes-acte2.test.mjs']],
  // (C3 : survivait au premier passage, l'essai ne regardait que l'attente annulée ; le geste ordinaire qui suit ferme la
  // feuille sans poser d'Appel. L'essai garde maintenant la feuille du cœur ouverte, Choix du § 3.3)
  // (décision 155 b : le glisser pose l'Appel, tout fermé ; forme d'avant : « if (attenteCible()) { feuille = sansCible(feuille);
  // consomme = true; return true; } », le glisser annulait l'attente et se perdait)
  ['C3', 'le glisser pendant l\'attente est perdu (la feuille du cœur fermée)', 'src/interface/controle.js',
    'consomme = false; if (ouvert()) fermerTout();', 'consomme = ouvert(); if (ouvert()) fermerTout();', ['tests/gestes-acte2.test.mjs']],
  ['H1', 'aperçu du cœur : coût lu en S (sans /1000)', 'src/interface/textes/acte2.js',
    // (S1-2c2, 169 b : le prix se dit avec la durée ; forme d'avant : « coût ${entier(apercu.cout / 1000)} S »)
    // (T3-1, 230 c : il se dit aussi à moitié, « 24 S pour 12 » ; motif d'avant, sans « cout > 0 »)
    'cout > 0 ? `${entier(cout / 1000)} S', 'cout > 0 ? `${entier(cout)} S', ['tests/feuilles-acte2.test.mjs']],
  ['H2', 'fiche de la sortie : seuil ignoré', 'src/interface/textes/acte2.js',
    'Mener le cœur de départ hors de la zone : ${entier(seuil)} pas au départ.', 'Mener le cœur de départ hors de la zone.', ['tests/feuilles-acte2.test.mjs']],
  ['H3', 'ligne d\'autodigestion montrée à 0', 'src/interface/hud.js',
    'if (a !== 0) f.vu.splice(LIGNE_AUTODIGESTION_RANG, 0, ligneAutodigestion(a));', 'f.vu.splice(LIGNE_AUTODIGESTION_RANG, 0, ligneAutodigestion(a));', ['tests/autodigestion-acte2.test.mjs']],
  ['O1', 'lentille Besoins rendue sans condition', 'src/interface/observer.js',
    'if (lentille === LENTILLE_BESOINS) {', 'if (true) {', ['tests/observer-acte2.test.mjs']],
  ['O2', 'nutriment choisi ignoré (toujours S)', 'src/interface/observer.js',
    'const choisi = ecran.nutriment >= 0 && ecran.nutriment < K ? ecran.nutriment | 0 : 0,', 'const choisi = 0,', ['tests/observer-acte2.test.mjs']],
  // (lot I3b : le voile du Phage porte la même instruction ; motif allongé au voile des Traces, forme d'avant :
  //   'ctx.globalAlpha = c.opacite;' → 'ctx.globalAlpha = 0.6 * c.opacite;')
  ['V1', 'voile de Traces dessiné à 0,6·hab (n1)', 'src/interface/ecran-j2.js',
    'ctx.globalAlpha = c.opacite; ctx.fillStyle = COULEURS.voileTraces;', 'ctx.globalAlpha = 0.6 * c.opacite; ctx.fillStyle = COULEURS.voileTraces;', ['tests/lentille-traces-dessin.test.mjs']],
  ['E1', 'NOTIONS_COMMANDES sans deplacerCoeur', 'src/interface/automates/ecran.js',
    " deplacerCoeur: 'deplacerCoeur',\n", '\n', ['tests/automate-ecran-acte2.test.mjs']],
  ['E2', 'cible hors du corps non refaite (1 essai)', 'src/interface/automates/ecran.js',
    'for (let k = 0; k < ESSAIS; k++) {\n          const e = controle.etat();', 'for (let k = 0; k < 1; k++) {\n          const e = controle.etat();', ['tests/automate-ecran-acte2.test.mjs']],
  ['E3', 'une commande soumise hors du contrôle non comptée', 'tools/verifier-ecran.mjs',
    'soumises[c.type] = (soumises[c.type] ?? 0) + 1; parControle++;', 'soumises[c.type] = (soumises[c.type] ?? 0) + 1;', ['tests/automate-ecran-acte2.test.mjs']],
  ['F1', 'filIndisponible : tout événement accepté au carnet', 'src/interface/carnet.js',
    "if (!e || e.type !== 'filIndisponible') return false;", 'if (!e) return false;', ['tests/carnet-fil.test.mjs']],
  // corrections après la contre-épreuve d'I2b (contre-i2b.md ; lot-i2b.md § 7)
  ['D1', 'verifier-ecran : les seuils d\'un lieu livré non appliqués', 'tools/verifier-ecran.mjs',
    '    for (const x of m) manquements.push(`${nom} : ${x}`);\n', '', ['tests/verifier-ecran.test.mjs']],
  ['D2', 'verifier-ecran : le couloir joué alors qu\'un lieu est livré', 'tools/verifier-ecran.mjs',
    'if (livres === 0 && substitut !== null) {', 'if (substitut !== null) {', ['tests/verifier-ecran.test.mjs']],
  ['N3', 'chemin d\'une ligne présent mais faux (acte2.traces.hab → acte2.traces.sel)', 'src/interface/grandeurs-affichees.js',
    "chemin: 'acte2.traces.hab'", "chemin: 'acte2.traces.sel'", ['tests/observer-acte2.test.mjs']],
  ['N5', 'verifier-ecran : le refus « notion fermée » compté parmi les autres', 'tools/verifier-ecran.mjs',
    'if (E[b + 2] === RAISONS.notionFermee) refus.notion++; else refus.autres++;', 'refus.autres++;', ['tests/verifier-ecran.test.mjs']],
  ['P1', 'COMMANDES_ACTE2 : Passer rangé sous la notion du Troc', 'tools/verifier-ecran.mjs',
    "ambition: 'ambition', passer: null });", "ambition: 'ambition', passer: 'troc' });", ['tests/verifier-ecran.test.mjs']],
  ['G1', 'champ 44 : seuil de la sortie écrit à 0 (l\'écrivain de la trame)', 'src/logique/lieux/objectifs-acte2.js',
    "case 'sortie': sortie[o0 + 3] = E.l0;", "case 'sortie': sortie[o0 + 3] = 0;", ['tests/observer-acte2.test.mjs']],
  ['G2', 'comparerActe2 : des traces null d\'un seul côté ignorées', 'tools/grandeurs.mjs',
    "  voir('traces', a.traces === null, g.traces === null);\n", '', ['tests/grandeurs-acte2.test.mjs']],
  ['A1', 'automate : observer() sans le fantôme ni le nutriment choisi', 'src/interface/automates/ecran.js',
    'fantome: e.fantome, notions, nutriment: e.nutriment });', 'notions });', ['tests/automate-ecran-acte2.test.mjs']],
  ['T1', 'trame.md : l\'ancien libellé de l\'autodigestion', 'docs/v2/trame.md',
    '« · autodigestion du sel n S » (`ligneAutodigestion`', '« · Autodigestion n S » (`ligneAutodigestion`', ['tests/autodigestion-acte2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i2b.mjs <copie> [--json] [--seules=G1,J1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i2b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
