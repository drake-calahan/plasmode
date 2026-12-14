// PLASMODE v2 — les mutations du lot L2R du J3 (lot-l2r.md § 3), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (marche économe du Scripté du Dédale, m1 et m3 de
// contre-l2-2.md, sonde dedale-l2.mjs, levier 5 et D5 de verif-dedale.mjs), sur le modèle de mutations-i3.mjs.
//
// Usage : node tools/sondes/mutations-l2r.mjs <copie> [--json] [--seules=A4,O2,…]
//         node tools/sondes/mutations-l2r.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; une option --test-name-pattern restreint un fichier long à son essai) ; le fichier est rendu
//   à son texte d'avant, et src/logique/coeur.js aussi (lot L2D, m1 de contre-l2r.md : sous F8, l'essai qui attend le
//   refus du dépôt faisait écrire le prix 1 dans la copie, qui restait au prix 1 pour les mutations suivantes) ; chaque
//   ligne nomme les fichiers rendus (`rendus`). Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec).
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

const P = 'src/interface/automates/politique-dedale.js', S = 'tools/sondes/dedale-l2.mjs', V = 'tools/verif-dedale.mjs';
const TP = ['tests/politique-dedale.test.mjs'], TV = ['tests/verif-dedale.test.mjs'];
const TF = ['--test-name-pattern=dedale-l2\\.mjs \\(lot L2R\\)', 'tests/outils-diagnostic.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // m1 et m3 de contre-l2-2.md
  ['A4', 'seuil de l\'étape 4 lu « l0 − L > 100 »', P,
    'if (!(memoire.l0 - Lg[a] >= SEUIL_DEPLACER ||', 'if (!(memoire.l0 - Lg[a] > SEUIL_DEPLACER ||', TP],
  ['A4b', 'le déclencheur des 100 pas ôté (seul le tic 1 800 reste)', P,
    'if (!(memoire.l0 - Lg[a] >= SEUIL_DEPLACER || vue.tic + 1 >= TIC_DEPLACER)) return;', 'if (!(vue.tic + 1 >= TIC_DEPLACER)) return;', TP],
  ['O2', 'étape 2 : l\'épingle la plus récente relevée au lieu de la plus ancienne', P,
    'E[b + EP_T0] < t0 || (E[b + EP_T0] === t0 && n < nM)', 'E[b + EP_T0] > t0 || (E[b + EP_T0] === t0 && n > nM)', TP],
  ['M3', 'étape 2 : la même épingle relevée pour deux points (le code de c322358)', P,
    "if (n === VIDE || sortie.some(c => (c.type === 'remplacer' || c.type === 'rappeler') && c.epingle === n)) continue;", 'if (n === VIDE) continue;', TP],
  // marche économe (décision 108 a)
  ['T1', 'traîne : la marge « longueur + 2 » ôtée', P, '!(ls - lc > longueur + 2)', '!(ls - lc > 0)', TP],
  ['T2', 'traîne : un gisement tenu derrière la structure ignoré', P, '|| porteGisementTenu(G, Lg, W, ls)) continue;', ') continue;', TP],
  ['R1', 'remplir : PART_REMPLIR lu 0,5', P, 't < PART_REMPLIR * p', 't < 0.5 * p', TP],
  ['R2', 'remplir : DUREE_REMPLIR doublée', P, 'vue.tic - memoire.debutRemplir < DUREE_REMPLIR', 'vue.tic - memoire.debutRemplir < 2 * DUREE_REMPLIR', TP],
  ['R3', 'remplir : la Curiosité d\'avant non rendue', P, 'if (memoire.curiositeAvant > 0) sortie.push', 'if (false) sortie.push', TP],
  ['G1', 'garde : le regler ôté', P, 'if (memoire.garde && tb[TB_PHI_COEUR] > GARDE_BASSE + 1e-9) sortie.push', 'if (false) sortie.push', TP],
  ['G2', 'garde : vers 0,6 au lieu du φC le plus bas', P, 'valeur: GARDE_BASSE });', 'valeur: 0.6 });', TP],
  ['S1', 'sansGrandir ôté', P, 'if (memoire.sansGrandir && memoire.deplacements > 0 && best <= 0)', 'if (false)', TP],
  // sonde (F5 de contre-l2-2.md, options neuves)
  ['F5', 'sonde : le rayon du cœur lu au carré', S, '+Math.sqrt(l.coeurDepart.rayon2Max).toFixed(1)', '+(l.coeurDepart.rayon2Max).toFixed(1)', TF],
  // (décision 115 a, lot L2, tâche 4 : la sonde pose faux les morceaux non nommés. Forme d'avant : motif
  // "A = creerScripteLieu('dedale', { ...options, ...scripte });" remplacé par "… { ...options });")
  ['F6', 'sonde : --scripte sans effet', S, "A = creerScripteLieu('dedale', { ...SANS_MORCEAU, ...options, ...scripte });", "A = creerScripteLieu('dedale', { ...SANS_MORCEAU, ...options });", TF],
  ['F7', 'sonde : le prix non écrit dans la copie', S, 'if (prixAvant !== prix) writeFileSync', 'if (false) writeFileSync', TF],
  ['F8', 'sonde : le dépôt accepté comme copie', S, 'if (racine === depot) throw', 'if (false) throw', TF],
  // verif-dedale (D5, levier 5)
  ['D5', 'durée de la fenêtre de r : la forme d\'avant', V, 'secondes = (finLecture - premierPas - 1) / 10', 'secondes = (finT - premierPas) / 10', TV],
  ['V1', 'levier 5 jamais proposé', V, '  const q = RELAIS_LEVIER_5.find(x => x > d.relais);', '  const q = undefined;', TV],
  // (lot L2D : les relais au lieu, aux pas 41, 76, 109 ; forme d'avant : 'relais 9 hors du pas 140, en (92, 63)', motif
  // 'Object.freeze([9, 92, 61])', remplacement 'Object.freeze([9, 92, 63])')
  ['V2', 'relais 9 hors du pas 109, en (71, 34)', V, 'Object.freeze([9, 71, 32])', 'Object.freeze([9, 71, 34])', TV],
  ['V3', 'memesDonnees sans relais', V, '&& a.relais === b.relais', '', TV],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l2r.mjs <copie> [--json] [--seules=S1,P1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l2r : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
const GARDES = ['src/logique/coeur.js'];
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
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 600000 }); }
  finally { for (const [f, t] of textes) writeFileSync(join(R, f), t); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, rendus, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
