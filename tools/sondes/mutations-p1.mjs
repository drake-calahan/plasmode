// PLASMODE v2 — les mutations du lot P1 du J3 (lot-p1.md, « Mesures »), versées au dépôt par les décisions 78 (f) et
// 86 (j) du cahier du J3, sur le modèle de mutations-l25.mjs et jugées par le juge commun (décisions 120 h et 123 d) :
// les mutations nommées dans les en-têtes des essais écrits à P1 — les murs à l'écran (122 a : le masque pur, l'appel
// dans principal.js, la texture et la composition de la peau) ; la pioche et la carte de fin (122 c) ; la cible de
// Déplacer le cœur (122 d) ; le raccord du Scripté du Dédale, n1 et n2 (123 a : Y3, Y4 de contre-l2-5-b.md) ; f68eda0
// dans la table d'exceptions (123 c) ; « mutation invalide » dans les sondes (123 d).
//
// Usage : node tools/sondes/mutations-p1.mjs <copie> [--json] [--seules=M1,M2,…]
//         node tools/sondes/mutations-p1.mjs <dépôt> --verifier [--json]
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
const MURS = m => essais('tests/murs-peau.test.mjs', `P1 \\((${m})\\)`);
const FIN = essais('tests/ecran-j2.test.mjs', 'décision 122 \\(c\\)');
const CIBLE = essais('tests/gestes-acte2.test.mjs', 'décision 122 \\(d\\)');
const RACCORD = essais('tests/politique-dedale.test.mjs', 'politique-dedale \\((17|18|19)\\)');
const TABLE = essais('tests/verif-j3.test.mjs', 'J3-111, décision (74 \\(a\\)|123 \\(c\\))');
const SONDES = essais('tests/juger-mutation.test.mjs', '123 \\(d\\)');
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; M10 : cibleCoeur passe par celluleDuCoeur, qui prend celluleCorpsAimantee d'abord)
  // [id, nom, fichier, motif, remplacement, essais]
  ['M1', 'masqueMurs : le bord de la boîte compté comme mur intérieur', 'src/peau/murs.js',
    'for (let i = 0; i < N; i++) if (sortie[i] === 1) sortie[i] = 0;', 'for (let i = 0; i < N; i++) if (sortie[i] === 1) sortie[i] = MUR_INTERIEUR;', MURS('1|2')],
  ['M2', 'masqueMurs : les cellules d\'un autre organisme comptées comme murs', 'src/peau/murs.js',
    'if (pr[i] === PROPRIO_MUR) sortie[i] = MUR_INTERIEUR;', 'if (pr[i] === PROPRIO_MUR || pr[i] > 1) sortie[i] = MUR_INTERIEUR;', MURS('1|2|4')],
  ['M3', 'creerMoteur sans les murs', 'src/jeu/principal.js',
    'if (murs !== null) sim.setMurs(murs);', 'if (false) sim.setMurs(murs);', MURS('3')],
  ['M4', 'remplacer() sans les murs de la partie reprise', 'src/jeu/principal.js',
    'M.sim.setMurs(masqueMurs(vue, masque));   // (lot P1, décision 122 a) les murs de la partie reprise',
    'void 0;   // (lot P1, décision 122 a) les murs de la partie reprise', MURS('3')],
  ['M5', 'la composition lit les murs au point d\'écran (w), pas au point logique (p)', 'src/render.js',
    'float mr = texture(uMur, clamp(p/uSim, 0.0, 1.0)).r;', 'float mr = texture(uMur, clamp(w/uSim, 0.0, 1.0)).r;', MURS('3')],
  ['M6', 'drawPeau lie une autre texture à uMur', 'src/render.js',
    'bindTex(gl, 5, sim.murs, pr.u.uMur);', 'bindTex(gl, 5, sim.forme, pr.u.uMur);', MURS('3')],
  ['M7', 'la pioche remontrée sous une carte pleine', 'src/interface/ecran-j2.js',
    'montrer(pioche, !!m.pioche && montree === null);', 'montrer(pioche, !!m.pioche);', FIN],
  ['M8', 'cacher() laisse la pioche', 'src/interface/ecran-j2.js',
    // (S1-1e : la ligne des refus aussi ; motif suivi, forme d'avant : « …, pageCarnet, pioche]) montrer(e, false); »)
    'for (const e of [titre, fin, acte, aide, pageCarnet, pioche, refusLigne]) montrer(e, false);', 'for (const e of [titre, fin, acte, aide, pageCarnet, refusLigne]) montrer(e, false);', FIN],
  ['M9', 'lirePause ne relit pas la trame après le choix du Scripté', 'src/jeu/principal.js',
    "if (conseil !== null && seance.pause() === 'pioche') { decider(); prendre(); }", "if (conseil !== null && seance.pause() === 'pioche') { decider(); }", FIN],
  // (lot S1-2c3, 163 a : cibleCoeur lit l'aimant de ton corps, `aimantCorps` ; motif d'avant : « camera.echelle, aimant() »)
  ['M10', 'cibleCoeur sans la cellule du cœur (toute cellule du joueur)', 'src/interface/controle.js',
    'celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis)', 'celluleCorpsAimantee(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()))', CIBLE],
  ['M11', 'les cellules atteintes passent les coins de mur en diagonale', 'src/interface/selection.js',
    'if (dx !== 0 && dy !== 0 && (pr[iy * W + nx] > JOUEUR || pr[ny * W + ix] > JOUEUR)) continue;', 'if (false) continue;', CIBLE],
  ['M12', 'la cellule du joueur sous le doigt gardée même hors d\'atteinte', 'src/interface/selection.js',
    'if (i >= 0 && valide(i)) return i;', 'if (i >= 0 && vue.proprio[i] === JOUEUR) return i;', CIBLE],
  ['Y3', 'le raccord en queue des Appels voulus (push)', 'src/interface/automates/politique-dedale.js',
    'if (r >= 0) voulus.unshift(', 'if (r >= 0) voulus.push(', RACCORD],
  ['Y4', 'la garde de portée du raccord ôtée', 'src/interface/automates/politique-dedale.js',
    'if (!(Lg[i] > best && Lg[i] < Lg[a]) || distances[i] < DISTANCE_MIN_APPEL || !(distances[i] < PORTEE_APPEL)) continue;',
    'if (!(Lg[i] > best && Lg[i] < Lg[a]) || distances[i] < DISTANCE_MIN_APPEL) continue;', RACCORD],
  ['X1', 'f68eda0 inscrite sous une autre règle', 'tools/verif-j3.mjs',
    "Object.freeze({ commit: 'f68eda0', regle: 'essais avant le code',", "Object.freeze({ commit: 'f68eda0', regle: 'contre-épreuve tardive',", TABLE],
  ['X2', 'l\'entrée de 123 (c) pour un autre commit', 'tools/verif-j3.mjs',
    "commit: 'f68eda0'", "commit: 'f68eda1'", TABLE],
  ['Z1', 'une sonde qui compte la prise sur les échecs, sans le jugement lu', 'tools/sondes/mutations-l25.mjs',
    // (les deux textes coupés après « prise » : l'essai 123 (d) lit les champs de prise de chaque sonde, ceux-ci n'en sont pas)
    'prise' + ': j.prise, invalide: j.invalide', 'prise' + ': j.echecs > 0, invalide: j.invalide', SONDES],
  ['Z2', 'une sonde dont un motif ne se trouve plus', 'tools/sondes/mutations-l25.mjs',
    "'if (FICHIER_ESSAIS.test(nom)) fichiers.push(nom); else nommes.push(nom);', 'nommes.push(nom);', JUGE],",
    "'if (FICHIER_ESSAIS.test(nom)) fichiers.push(nom); else nommes.push(nom); ', 'nommes.push(nom);', JUGE],", SONDES],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-p1.mjs <copie> [--json] [--seules=M1,M2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-p1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
