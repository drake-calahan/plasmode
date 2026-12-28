// PLASMODE v2 — les mutations du lot T2b-27, « un flocon que ton corps tient n'attire plus l'Appel » (docs/v2/s1/lot-t2b-20.md, § 18 ; décision 272), sur le modèle de mutations-t2b26.mjs.
// A : l'aimant de l'Appel (selection.js). C : le compte des cases tenues, celui de la règle (vue-ecran.js). T : [Tenir] garde sa cible (ordres.js, selection.js). E : l'[Appel] d'une colonie (appel-ici.js, controle.js, ecran-j2.js).
// Relevé : docs/v2/s1/releves/t2b27-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b27.mjs <copie> [--json] [--seules=A1,C2…]
//         node tools/sondes/mutations-t2b27.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SE = 'src/interface/selection.js', VE = 'src/interface/vue-ecran.js', OR = 'src/interface/ordres.js', AI = 'src/interface/appel-ici.js', CT = 'src/interface/controle.js', EJ = 'src/interface/ecran-j2.js', ici = ['tests/flocon-tenu-t2b27.test.mjs'], regles = ['tests/regles-t2b27.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : l'aimant
  ['A1', 'un flocon tenu attire encore à l\'aimant', SE, 'if (corpsTient(vue, g)) { tenu = g; continue; } admis = g;', 'admis = g;', ici],
  ['A2', 'le bord de son cercle attire encore', SE, 'dessine !== null && (tenir || !corpsTient(vue, gisementDe(vue, dessine.y * W + dessine.x)))', 'dessine !== null', ici],
  ['A3', 'aucun flocon n\'attire plus', SE, 'if (corpsTient(vue, g)) { tenu = g; continue; } admis = g;', 'tenu = g; continue;', ici],
  ['A4', 'un flocon touché en partie attire vers ta case', SE, '(p === JOUEUR && (tenir || i === celluleSous(vue, x, y) || bordARecoudre(vue, i) >= 0))', 'p === JOUEUR', ici],
  ['A5', 'la part détachée n\'est plus la cible de l\'Appel qui la recoud', SE, ' || bordARecoudre(vue, i) >= 0))', '))', regles],
  ['A6', 'le doigt sur ta case du flocon vise une autre case', SE, '(tenir || i === celluleSous(vue, x, y) || ', '(tenir || ', ici],
  ['A7', 'le bord du cercle d\'un flocon libre n\'attire plus', SE, 'dessine !== null && (tenir || !corpsTient(vue, gisementDe(vue, dessine.y * W + dessine.x)))', 'dessine !== null && tenir', ici],
  // C : le compte
  ['C1', 'sept cases suffisent', VE, 'const seuil = Math.min(TENU_MIN, n);', 'const seuil = Math.min(TENU_MIN - 1, n);', ici],
  ['C2', 'un petit flocon n\'est jamais tenu', VE, 'const seuil = Math.min(TENU_MIN, n);', 'const seuil = TENU_MIN;', ici],
  ['C3', 'une part détachée le tient', VE, 'if (!(vue.delieN >= 1) && !coeurProvisoire(vue)) return true;', 'return true;', ici],
  ['C4', 'une part qui vit de son cœur provisoire le tient', VE, 'if (!(vue.delieN >= 1) && !coeurProvisoire(vue)) return true;', 'if (!(vue.delieN >= 1)) return true;', ici],
  ['C5', 'les cœurs provisoires comptent', VE, 'const g0 = marquerRelies(vue, false); if (g0 === 0) return false;', 'const g0 = marquerRelies(vue); if (g0 === 0) return false;', ici],
  ['C6', 'une case d\'un seul flocon suffit', VE, 'if (toi === 0 || toi < seuil) return false;', 'if (toi === 0) return false;', ici],
  // T : [Tenir]
  ['T1', '[Tenir] perd le flocon tenu', OR, 'const a = cibleAppel(vue, w.x, w.y, echelle, aimant, w, true);', 'const a = cibleAppel(vue, w.x, w.y, echelle, aimant, w);', ici],
  // E : l'[Appel] d'une colonie
  ['E1', 'il va à son centre, même sous ton corps', AI, '(vue.proprio[y * vue.W + x] === JOUEUR ? celluleLibreDu(vue, G[g + GI_NUMERO]) : null) ?? { x, y', '{ x, y', ici],
  ['E2', 'il ne va jamais à son centre', AI, '(vue.proprio[y * vue.W + x] === JOUEUR ? celluleLibreDu(vue, G[g + GI_NUMERO]) : null)', '(vue.proprio[y * vue.W + x] === JOUEUR ? celluleLibreDu(vue, G[g + GI_NUMERO]) : { x: x + 1, y, typeAppel: \'gisement\' })', regles],
  ['E3', 'refusé, il reste en clair', AI, 'appel: { ...m.appel, inactif: true } }', 'appel: m.appel }', ici],
  ['E4', 'gris, la fiche ne dit pas pourquoi', AI, 'pourquoi: [causeDe(nomme ? texteBouton(\'appelFlocon\') : m.appel.texte, refusElle), ...[m.pourquoi].flat()]', 'pourquoi: m.pourquoi', ici],
  ['E5', 'gris et pressé, la fiche se ferme', CT, 'const c = cibleColonie(vue, r), non = refusElle(); if (non !== null) return direNon(non);', 'const c = cibleColonie(vue, r);', ici],
  ['E6', 'la page ne voit pas le bouton griser', EJ, ' poser(cleDecisions, ap !== null && ap.inactif === true);', '', ici],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b27.mjs <copie> [--json] [--seules=S1,S2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b27 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
