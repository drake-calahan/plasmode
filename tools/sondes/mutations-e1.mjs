// PLASMODE v2 — les mutations du lot E1 du J3 (lot-e1.md § 8.1 et « Seconde partie (E1b) »), versées au dépôt par la
// décision 86 (j) du cahier du J3 (n1 de la seconde contre-épreuve d'E1, contre-e1-b.md ; décision 78 f), sur le modèle de
// tools/sondes/mutations-i1.mjs : M1 à M6, les mutations du § 8.1 de lot-e1.md (celles de la première contre-épreuve,
// contre-e1.md), réécrites d'après le script jetable de la tâche E1 (muter.sh, hors dépôt), mêmes lignes, mêmes essais ;
// puis celles de la tâche E1b : les restes (C1m1 à C1m3 pour les mineurs de contre-c1e, décision 84 a ; I1m1 pour le
// mineur de contre-i1b, 85 c ; H86h pour 86 h) et une ou plusieurs par règle propre livrée (Autotomie, Quorum, Trésor
// gonflé, Arborescence).
//
// Usage : node tools/sondes/mutations-e1.mjs <copie> [--json] [--seules=M1,C1m1,…]
//         node tools/sondes/mutations-e1.mjs <dépôt> --verifier [--json]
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

const HORLOGE = ['tests/alleles-acte2.test.mjs'];
const MUTATIONS = [
  // lot-e1.md § 8.1 (contre-e1.md : D1, m1, m2)
  ['M1', 'D1 de contre-e1 : la chute de la lampe en octants ne note plus de choc (appel ôté dans laborantin)', 'src/logique/observateur.js',
    '    if (n > 0) chocSubi(monde, org.id, CHOCS.lampe, bx0, by0, bx1, by1);\n', '', HORLOGE],
  ['M2', 'D1 de contre-e1 : la lampe qui brûle ne note plus de choc (appel ôté dans bruler)', 'src/logique/observateur.js',
    '  chocSubi(monde, org.id, CHOCS.lampe, a.cx - R, a.cy - R, a.cx + R, a.cy + R);\n', '', HORLOGE],
  ['M3', 'D1 de contre-e1 : la coupe étrangère ne note plus de choc (appel ôté dans couperEtranger)', 'src/logique/coupe.js',
    '  chocSubi(monde, q, CHOCS.coupe, Math.floor(x0 < x1 ? x0 : x1) - rc,', '  void (monde, q, CHOCS.coupe, Math.floor(x0 < x1 ? x0 : x1) - rc,', HORLOGE],
  ['M4', 'm1 de contre-e1 : un gel de 119 tics', 'src/logique/evolution/regles-propres.js',
    'avance: 60, gel: 120,', 'avance: 60, gel: 119,', HORLOGE],
  ['M5', 'm1 de contre-e1 : un gel de 121 tics', 'src/logique/evolution/regles-propres.js',
    'avance: 60, gel: 120,', 'avance: 60, gel: 121,', HORLOGE],
  ['M6', 'm2 de contre-e1 : l\'horloge gardée quand le génome perd l\'allèle', 'src/logique/evolution/regles-propres.js',
    '  if (porteHorloge(org) === 0) { effacer(H); return; }\n', '', HORLOGE],
  // E1b, restes de C1e (décision 84 a ; contre-c1e.md, m1 à m3)
  ['C1m1', 'm1 de contre-c1e : chaque cellule divisée au fil de la liste par le seuil du Dmax vu jusqu\'à elle', 'src/logique/tissu.js',
    '      qG[i] = dc;\n      if (dc > dmax) dmax = dc;\n    }\n    const rel = dmax / R.diviseurGaine, iD = 1 / (rel > R.dGaine ? rel : R.dGaine);\n    for (let a = 0; a < org.n; a++) qG[liste[a]] *= iD;\n',
    '      if (dc > dmax) dmax = dc;\n      const rel = dmax / R.diviseurGaine; qG[i] = dc / (rel > R.dGaine ? rel : R.dGaine);\n    }\n',
    ['tests/tissus-passifs.test.mjs']],
  ['C1m2', 'm2 de contre-c1e : entrée en gaine à q ≥ 1 (D ≥ seuil)', 'src/logique/tissu.js',
    'else if (versG && qG[i] > 1 &&', 'else if (versG && qG[i] >= 1 &&', ['tests/tissus-passifs.test.mjs']],
  ['C1m3', 'm3 de contre-c1e : l\'indicateur de la gaine part du q du passage d\'avant', 'src/logique/tissu.js',
    '      let dc = 0;\n      for (let d = 0; d < 8; d++) {\n        if (proprio[i + voisin[d]] !== id) continue;\n        const v = D[arete(monde, i, d)];',
    '      let dc = qG[i];\n      for (let d = 0; d < 8; d++) {\n        if (proprio[i + voisin[d]] !== id) continue;\n        const v = D[arete(monde, i, d)];',
    ['tests/tissus-passifs.test.mjs']],
  // E1b, décision 86 h : l'allèle ôté efface aussi les chocs
  ['H86h', 'décision 86 h : les chocs gardés quand le génome perd Mémoire 2', 'src/logique/evolution/regles-propres.js',
    '  if (porteHorloge(org) === 0) { const C = E.chocs; for (let a = 0; a < C.length; a++) C[a] = -1; }\n', '', HORLOGE],
  // E1b, mineur de contre-i1b (décision 85 c ; mutation X3 de contre-i1b)
  ['I1m1', 'm1 de contre-i1b : la clé du cache des boutons de la feuille sans N*', 'src/interface/ecran-j2.js',
    ' poser(cleDecisions, D[k].apercuEquilibre);', '', ['tests/feuilles-acte2.test.mjs']],
  // E1b, règles propres de la seconde partie (décision 86 k) : Autotomie
  ['A1', 'Autotomie : la fonte de Rétracter garde le recyclage sauvage (0,8)', 'src/logique/rendre.js',
    '\n    const mode = modeJeu(monde, org, JEU_FONTE), recyCorps = mode === 0 ? RENDRE.recyclage : JEU_FONTE[PC.recyclage];',
    '\n    const mode = modeJeu(monde, org, JEU_FONTE), recyCorps = RENDRE.recyclage;', HORLOGE],
  ['A2', 'Autotomie : la mort d\'une cellule rendue garde le recyclage sauvage (0,8)', 'src/logique/corps.js',
    'rr * placeJeu(monde, org, i, PC.recyclage);', 'rr * 0.8;', HORLOGE],
  ['A3', 'Autotomie : l\'aperçu de Rétracter annonce 0,8', 'src/logique/rendre.js',
    'sortie[2] = mode === 2 ? f * MR : recyCorps * f * M;', 'sortie[2] = RENDRE.recyclage * f * M;', HORLOGE],
  ['A4', 'Autotomie : la faim d\'une cellule déliée sans le facteur faimDelie', 'src/logique/tissu.js',
    'dm = kFaim * (delie ? fD : 1) * (f > 0 ? f : 0) * mi', 'dm = kFaim * 1 * (f > 0 ? f : 0) * mi', HORLOGE],
  // Quorum
  ['Q1', 'Quorum : plus de cœur provisoire sans gisement', 'src/logique/coeur.js',
    'if (!surGisement(monde, org, lab) && !quorum(monde, org, lab)) continue;', 'if (!surGisement(monde, org, lab)) continue;', HORLOGE],
  ['Q2', 'Quorum : à la fonte, le trésor passe à l\'autre cœur', 'src/logique/coeur.js',
    'if (placeJeu(monde, org, Pc.cellule, PC.quorum) === 1) {', 'if (false) {', HORLOGE],
  ['Q3', 'Quorum : le seuil de 30 cellules à 20', 'src/logique/coeur.js',
    'if (monde.travail.corpsTaille[lab] < 30) return false;', 'if (monde.travail.corpsTaille[lab] < 20) return false;', HORLOGE],
  // Trésor gonflé
  ['T1', 'Trésor gonflé : le plafond sans le facteur plafondTresor', 'src/logique/coeur.js',
    'const base = base0 * placeJeu(monde, org, H !== undefined ? H.cellule : -1, PC.plafondTresor);', 'const base = base0;', HORLOGE],
  ['T2', 'Trésor gonflé : la Poussée fait au plus quinze cellules', 'src/logique/poussee.js',
    // (décision 182 a : la place `poussee` compte des cellules ; forme d'avant de T2, « const qMax = placeJeu(monde, org, H.cellule, PC.poussee); » devenu « … = POUSSEE.quantite; »)
    'const n = Math.floor(POUSSEE.cellules * placeJeu(monde, org, H.cellule, PC.poussee) / POUSSEE.quantite);', 'const n = POUSSEE.cellules;', HORLOGE],
  ['T3', 'Trésor gonflé : 1 % du trésor brûlé par pouls', 'src/logique/coeur.js',
    'const q = 0.02 * H.tresor[k];', 'const q = 0.01 * H.tresor[k];', HORLOGE],
  // (décision 88 c du J3, lot C3 : la brûlure suit le pouls de l'organisme ; forme d'avant de T4, « le trésor brûle aux
  // tics ≡ 0 (mod 60) » : 'if (monde.tic % 60 === 59) brulerTresorsGonfles(monde);' remplacé par '… % 60 === 0 …')
  ['T4', 'Trésor gonflé : le trésor brûle aux tics ≡ 0 (mod periodePouls)', 'src/logique/coeur.js',
    'if (per <= 0 || tic % per !== per - 1) continue;', 'if (per <= 0 || tic % per !== 0) continue;', HORLOGE],
  // Arborescence
  ['R1', 'Arborescence : la règle de la meilleure note n\'exclut plus', 'src/logique/pointes.js',
    '      if (arbo === 1 && arboExclue(monde, id, i, j) === 1) continue;\n      // la prime', '      // la prime', HORLOGE],
  ['R2', 'Arborescence : le cap continu n\'exclut plus', 'src/logique/pointes.js',
    '      if (arbo === 1 && arboExclue(monde, id, i, j) === 1) continue;\n      const revele', '      const revele', HORLOGE],
  ['R3', 'Arborescence : la borne à 21 pas', 'src/logique/pointes.js', 'export const ARBO_PAS = 20;', 'export const ARBO_PAS = 21;', HORLOGE],
  ['R4', 'Arborescence : la borne à 19 pas', 'src/logique/pointes.js', 'export const ARBO_PAS = 20;', 'export const ARBO_PAS = 19;', HORLOGE],
  ['R5', 'Arborescence : la croissance ne revoit plus l\'exclusion au tic de la naissance', 'src/logique/croissance.js',
    '    if (arbo === 1 && arboExclue(monde, id, i, j) === 1) { front[i] = 0; continue; }\n', '', HORLOGE],
  ['R6', 'Arborescence : seules les cellules au corps déjà calculé comptent (corps 0 exclu)', 'src/logique/pointes.js',
    'meme = (ck === ci) | (ck === 0) | (ci === 0)', 'meme = (ck === ci) & (ck !== 0)', HORLOGE],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e1.mjs <copie> [--json] [--seules=M1,C1m1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
