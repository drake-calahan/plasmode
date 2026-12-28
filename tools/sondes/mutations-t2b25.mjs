// PLASMODE v2 — les mutations du lot T2b-25, « un Appel visé sur le sol ne se perd plus dans une fiche » (docs/v2/s1/lot-t2b-20.md, § 16), sur le modèle de mutations-t2b24.mjs.
// S : le doigt est-il sur le sol, à côté de ce que nomme la fiche (appel-ici.js, visee.js) ? B : son bouton, premier, grisé, et sa cause (appel-ici.js, hud.js). C : le contrôle le garde et le joue (controle.js).
// G : la goutte marquée sur la carte (trace-ordres.js), que la fiche ne couvre pas (vue-feuille.js).
// Relevé : docs/v2/s1/releves/t2b25-mutations.jsonl. Douze motifs remis à T2b-26 (décision 271 c) : le bouton n'est plus grisé sans Appel libre, mais là où le sol nu refuse.
//
// Usage : node tools/sondes/mutations-t2b25.mjs <copie> [--json] [--seules=S1,S2…]
//         node tools/sondes/mutations-t2b25.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const AI = 'src/interface/appel-ici.js', VI = 'src/interface/visee.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', TO = 'src/interface/trace-ordres.js', VF = 'src/interface/vue-feuille.js', ici = ['tests/appel-ici-t2b25.test.mjs'], nu = ['tests/appel-ici-t2b26.test.mjs'], douteux = ['tests/douteux-164.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // S : sur le sol, à côté de la chose
  ['S1', 'un toucher sur ton corps compte pour le sol', AI, " || vue.proprio[y * vue.W + x] !== PROPRIO_LIBRE) return false;", ') return false;', ici],
  ['S2', 'la peau d\'Azur compte pour le sol', AI, 'return !surUnePeau(vue, w);', 'return true;', ici],
  ['S3', 'près d\'Azur, le sol n\'en est jamais', AI, 'return !surUnePeau(vue, w);', 'return false;', ici],
  ['S4', 'le disque d\'une colonie compte pour le sol', AI, "return gisementDe(vue, y * vue.W + x) < 0 && floconDessine(vue, w.x, w.y, w) === null;", 'return true;', ici],
  ['S5', 'à côté d\'une colonie, le sol n\'en est jamais', AI, "return gisementDe(vue, y * vue.W + x) < 0 && floconDessine(vue, w.x, w.y, w) === null;", 'return false;', ici],
  ['S6', 'une épingle en route, touchée dessus, compte pour le sol', AI, "if (f.genre === 'attendue') return !", "if (f.genre === 'attendue') return true || !", ici],
  ['S7', 'à côté d\'une épingle en route, le sol n\'en est jamais', AI, "if (f.genre === 'attendue') return !", "if (f.genre === 'attendue') return false && !", ici],
  ['S8', 'une épingle, touchée dessus, compte pour le sol', AI, "if (f.genre !== 'epingle' && f.genre !== 'epingleRivale') return true;", "if (f.genre !== 'epingleRivale') return true;", ici],
  ['S9', 'l\'épingle d\'une rivale, touchée dessus, compte pour le sol', AI, "if (f.genre !== 'epingle' && f.genre !== 'epingleRivale') return true;", "if (f.genre !== 'epingle') return true;", ici],
  ['S10', 'à côté de l\'épingle d\'une rivale, le sol n\'en est jamais', AI, "(f.genre === 'epingle' ? c.bord : c.distance - RAYON_EPINGLE) > DESSUS", "(f.genre === 'epingle' ? c.bord : -1) > DESSUS", ici],
  ['S11', 'un second Appel vers le flocon qu\'une épingle appelle déjà', AI, "=== gisementDe(vue, f.y * vue.W + f.x)) return null;", "=== -2) return null;", ici],
  ['S12', 'la peau d\'une rivale ne se voit qu\'à sa cellule', VI, 'if (etrangere(vue.proprio[y * W + x]) && ecart(w, x + 0.5, y + 0.5) <= PORTEE_PEAU) return true;', 'if (etrangere(vue.proprio[y * W + x]) && ecart(w, x + 0.5, y + 0.5) <= 0.5) return true;', ici],
  // B : le bouton
  ['B1', 'le bouton vient après les autres', AI, 'decisions: [b, ...autres.filter(d => d.nom !== a.nom)]', 'decisions: [...autres.filter(d => d.nom !== a.nom), b]', ici],
  ['B2', 'là où le sol nu refuse, il n\'est pas grisé (271 c ; avant : sans Appel libre)', AI, 'refusIci !== null ? { nom: a.nom, texte, inactif: true } : { nom: a.nom, texte }', '{ nom: a.nom, texte }', nu],
  ['B3', 'la fiche ne dit pas pourquoi', AI, 'const cause = refusIci === null ? null', 'const cause = true ? null', nu],
  ['B4', 'la cause vient après le reste', AI, 'cause === null ? pourquoi : [cause, ...pourquoi]', 'cause === null ? pourquoi : [...pourquoi, cause]', nu],
  ['B5', 'à côté d\'une colonie, son bouton s\'en va', AI, 'return { ...reste, ...elle, pourquoi:', 'return { ...reste, pourquoi:', ici],
  ['B15', 'à côté de [Appel ici], le bouton d\'une colonie ne dit pas où il va', AI, "appel ? { appel: { ...appel, nom: 'appelFlocon', texte: texteBouton('appelFlocon') } } : null", 'appel ? { appel } : null', ici],
  ['B16', 'à côté d\'une colonie, [Appel ici] part à l\'aimant, dans son disque', AI, 'f.genre === \'gisement\' || ouvreSaColonie(', 'ouvreSaColonie(', ici],
  ['B6', 'le bouton d\'avant reste aussi, en double', AI, '[b, ...autres.filter(d => d.nom !== a.nom)]', '[b, ...autres]', ici],
  ['B7', 'l\'écran n\'apprend pas que le sol nu refuserait', HU, 'options.refusIci = e.refusIci ?? null;', 'options.refusIci = null;', nu],
  ['B8', 'la fiche ne porte pas le bouton', HU, 'return avecAppelIci(vue, feuille, feuilleJ2(vue, feuille, options), options);', 'return feuilleJ2(vue, feuille, options);', ici],
  ['B9', 'pendant qu\'elle attend une destination, la fiche du cœur garde l\'Appel', AI, "(f.cible === 'attente' ? null : appelDuSol(vue, f.sol ?? null))", 'appelDuSol(vue, f.sol ?? null)', ici],
  ['B10', 'un site n\'a pas [Appel ici]', AI, "'coeur', 'site', 'organe', 'gisement'", "'coeur', 'organe', 'gisement'", ici],
  ['B11', 'un organe n\'a pas [Appel ici]', AI, "'coeur', 'site', 'organe', 'gisement'", "'coeur', 'site', 'gisement'", ici],
  ['B12', 'une colonie n\'a pas [Appel ici]', AI, "'coeur', 'site', 'organe', 'gisement'", "'coeur', 'site', 'organe'", ici],
  ['B13', 'ton cœur n\'a pas [Appel ici]', AI, "'structure', 'coeur', 'site'", "'structure', 'site'", ici],
  ['B14', 'une forme n\'a pas [Appel ici], comme avant', AI, "['structure', 'coeur', 'site'", "['coeur', 'site'", ici],
  // C : le contrôle
  ['C1', 'le doigt d\'avant reste, d\'une fiche à l\'autre', CT, 'solTouche = null; doigtSol = null;', 'solTouche = null;', ici],
  ['C2', 'sans la notion Appel, le sol est gardé', CT, 'doigtSol !== null && (!j2 || ouverte(\'appel\'));', 'doigtSol !== null;', ici],
  ['C3', 'un toucher douteux est grisé aussi', CT, 'touche && solTouche.dabord !== true && surLeSol(', 'touche && surLeSol(', douteux],
  ['C4', 'le sol à côté d\'Azur ne passe pas devant', CT, '? { ...solTouche, premier: true } : solTouche;', '? solTouche : solTouche;', ici],
  ['C5', 'tout contre un bras, [Appel ici] reste derrière', CT, 'cible: c, flocon: -1, proche: true, premier }', 'cible: c, flocon: -1, proche: true }', ici],
  ['C6', 'sur la croix même, [Appel ici] passe devant [Relier]', CT, 'premier: aCote && surLeSol(', 'premier: surLeSol(', ici],
  ['C7', 'à côté de la croix, [Appel ici] reste derrière', CT, 'premier: aCote && surLeSol(', 'premier: false && surLeSol(', ici],
  ['C8', 'à côté d\'une épingle en route, le sol n\'est pas gardé', CT, 'return effet(() => { ouvrirAttendue(due); garderSol(w, camera.echelle); });', 'return effet(() => ouvrirAttendue(due));', ici],
  ['C9', 'le bouton d\'une fiche de ton corps ne répond pas', CT, "(feuille.sol?.premier === true && (feuille.genre !== 'gisement'", "(false && (feuille.genre !== 'gisement'", ici],
  ['C10', 'grisé, il répond quand même', CT, 'const non = refusIci(); if (non !== null) return direNon(non);', 'const non = refusIci();', nu],
  ['C11', 'toute fiche est grisée quand le sol nu refuserait', CT, 'vue === null || feuille?.sol?.premier !== true ? null : appelDeFiche(vue, feuille), c =', 'vue === null || !feuille?.sol ? null : appelDeFiche(vue, feuille), c =', ici],
  ['C12', 'un Appel qui revient grise le bouton', CT, 'return sort === null && !appelsQuiRestent() ? SANS_APPEL : null;', 'return libres() <= 0 ? SANS_APPEL : null;', ici],
  ['C13', 'le presser pendant l\'attente d\'une destination envoie l\'Appel', CT, 'const s = vue === null || feuille === null ? null : appelDeFiche(vue, feuille); if (s === null || s.nom !== nom) return false;', 'const s = vue === null || feuille === null ? null : appelDeFiche(vue, { sol: feuille.sol }); if (s === null || s.nom !== nom) return false;', ici],
  ['C14', 'à côté d\'une colonie, son bouton ne répond plus', CT, "(feuille.sol?.premier === true && (feuille.genre !== 'gisement' || nom === 'appel'))", 'feuille.sol?.premier === true', ici],
  ['C15', 'la colonie touchée sur son disque perd son [Appel]', CT, "nom !== (feuille?.sol?.premier === true ? 'appelFlocon' : 'appel')", "nom !== 'appelFlocon'", ici],
  // G : la goutte
  ['G1', 'la carte ne marque rien', TO, 'o.ici = t.ici;', '', ici],
  ['G2', 'la goutte reste sous un aperçu', TO, "q === null && (etat.fantome ?? null) === null && (etat.feuille ?? null) !== null ? appelDeFiche", "q === null && (etat.feuille ?? null) !== null ? appelDeFiche", ici],
  ['G3', 'la goutte est à la case touchée, non là où l\'Appel ira', TO, 'placerGoutte(camera, ici.cible.x, ici.cible.y, centreDans(camera, ici.cible.x, ici.cible.y, p));', 'placerGoutte(camera, etat.feuille.sol.x, etat.feuille.sol.y, centreDans(camera, etat.feuille.sol.x, etat.feuille.sol.y, p));', ici],
  ['G4', 'la goutte est pleine, comme un Appel donné', TO, " || j.genre === 'ici' ? TIRETS_JALON", ' ? TIRETS_JALON', ici],
  ['G5', 'la goutte n\'est pas tracée', TO, 'if ((o.ici ?? null) !== null) tracerJalon(ctx, o.ici, M, police, grasse);', '', ici],
  ['G6', 'la fiche peut couvrir l\'endroit', VF, 'cles.push([ici.x, ici.y], [ici.x - r, ici.y - h]', 'cles.push([ici.x - r, ici.y - h]', ici],
  ['G7', 'la fiche peut couvrir la tête de la goutte', VF, 'cles.push([ici.x, ici.y], [ici.x - r, ici.y - h], [ici.x + r, ici.y - h]);', 'cles.push([ici.x, ici.y]);', ici],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b25.mjs <copie> [--json] [--seules=S1,S2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b25 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
