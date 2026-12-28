// PLASMODE v2 — les mutations du lot I5-dédale du J3 (lot-i5-dedale.md, « Mesures »), versées au dépôt par les décisions
// 78 (f) et 86 (j) du cahier du J3 : les mutations nommées dans l'en-tête de tests/carnet-acte2.test.mjs et de
// tests/page-acte2.test.mjs, et celle du titre de coeurDepartMort, sur le modèle de mutations-l2d.mjs. Reprise après la
// contre-épreuve (contre-i5-dedale.md) : M10, la page du jour 13 jamais retenue (sa mutation C3, D2) ; M11, le conseil du
// site mûr ancré sur un siteMur qui n'est pas du joueur (D1) ; M12, la sauvegarde gardée à l'acte II (m1).
//
// Usage : node tools/sondes/mutations-i5d.mjs <copie> [--json] [--seules=M1,M2,…]
//         node tools/sondes/mutations-i5d.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint un fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant (`rendus`). Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec).
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) ; code 1 si un motif manque ou se
//   répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// (lot L2-5, décision 120 h) le juge commun : une mutation est prise si un essai nommé échoue ; un fichier d'essais qui ne
// se charge pas la dit invalide (code 1) ; --verifier dit si le texte muté se lit. Forme d'avant : la prise lue sur le
// seul « # fail » de node --test, qui compte aussi l'échec d'un fichier.
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const C = 'src/interface/carnet.js', T = 'src/interface/textes/acte2.js', G = 'src/jeu/page.js', E = 'src/interface/ecran-j2.js';
const essais = (fichier, n) => [`--test-name-pattern=I5-dédale \\((${n})\\)`, fichier];
const TC = n => essais('tests/carnet-acte2.test.mjs', n), TG = n => essais('tests/page-acte2.test.mjs', n);
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['M1', 'le cul-de-sac ancré sur G3 au lieu de b2', C, 'a2 === JOUEUR && CULS_DE_SAC_DEDALE.includes(a1);', 'a2 === JOUEUR && (a1 === 1 || a1 === 3);', TC('2|4')],
  ['M2', 'une ligne déclenchée non retenue (elle sort deux fois)', C, 'if (vu) { declenchees.add(l.id); attente.push(l); }', 'if (vu) { attente.push(l); }', TC('4|5')],
  // (S1-1d : le motif suit le texte du § 3.4 ; forme d'avant : « Ton cœur de départ est mort. » pour les deux causes)
  ['M3', 'la cause coeurDepartMort sans sa ligne', T, "plusDeCoeur: 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.', coeurDepartMort: 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.',", "plusDeCoeur: 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.',", TC('6')],
  ['M4', 'Déplacer le cœur dans l\'aide sans la notion', T, '...Object.entries(AIDE_GESTES_ACTE_II).filter(([cle]) => n.includes(cle))', '...Object.entries(AIDE_GESTES_ACTE_II)', TC('7')],
  ['M5', 'la page du jour 13 sans « nulle part »', T, 'ces couloirs ne mènent nulle part.', 'ces couloirs sont fermés.', TC('2')],
  ['M6', '[Continuer] offert après Le dédale', G, "boutons: victoire && suite ? ['continuer', 'rejouer'] : ['rejouer']", "boutons: victoire ? ['continuer', 'rejouer'] : ['rejouer']", TG('3')],
  // (lot L3, tâche 4 ; décision 144 d) le bloc suit les lieux livrés de la séance (`livres`) ; motif d'avant :
  // 'if (acteIIEcran(c.rang)) {' → 'if (false) {'
  ['M7', 'le bloc du J2 au rang du Dédale', G, 'if (ecranII(c.rang)) {', 'if (false) {', TG('4')],
  ['M8', 'la carte de titre lue au rang de LIEUX_ACTE_I', G, 'd = lieux[LIEUX_CAMPAGNE[r]] ?? {};', 'd = lieux[LIEUX_ACTE_I[r]] ?? {};', TG('2')],
  ['M9', 'le titre de coeurDepartMort oublié (« Fin datée »)', E, '?? ISSUES_J2[carte.cause] ?? ISSUES_ACTE_II[carte.cause] ??', '?? ISSUES_J2[carte.cause] ??', TC('6')],
  // (lot L2-5, après contre-épreuve : m3 de contre-l2-5.md, b6617a4) la page ouverte est figée ; motif d'avant :
  // 'pageOuverte = { jour: Number(jour), temps };' → 'void ({ jour: Number(jour), temps });'
  ['M10', 'la page du jour 13 jamais retenue (pageOuverte reste null)', C, 'pageOuverte = Object.freeze({ jour: Number(jour), temps });', 'void Object.freeze({ jour: Number(jour), temps });', TC('4|5')],
  // (lot L2-5, 119 b) forme d'avant du motif : "'dedale.siteMur': evenement(E.siteMur, (a1, a2, a3) => a3 === JOUEUR)," ;
  // l'ancrage lit désormais siteMurOuvert, dont le premier terme reste « du joueur ».
  ['M11', 'le conseil du site mûr ancré sur un siteMur qui n\'est pas du joueur', C, "const siteMurOuvert = (a1, a2, a3, ctx) => a3 === JOUEUR &&", "const siteMurOuvert = (a1, a2, a3, ctx) => a3 !== JOUEUR &&", TC('4|5')],
  ['M12', 'la sauvegarde gardée à l\'acte II', G, 'export const sauvegardeLieu = r => r < LIEUX_ACTE_I.length;', 'export const sauvegardeLieu = r => r >= 0;', TG('5')],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i5d.mjs <copie> [--json] [--seules=X1,Y2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i5d : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
const GARDES = [];
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  const rendus = [...new Set([fichier, ...GARDES])], textes = new Map(rendus.map(f => [f, readFileSync(join(R, f), 'utf8')]));
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, rendus, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { for (const [f, t] of textes) writeFileSync(join(R, f), t); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, rendus, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
