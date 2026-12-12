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
    if (n !== 1) code = 1;
    const l = { id, nom, fichier, essais, motifs: n };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}`);
    continue;
  }
  writeFileSync(p, avant.replace(motif, () => remplacement));
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const lu = k => { const m = new RegExp(`^# ${k} (\\d+)$`, 'm').exec(r.stdout ?? ''); return m ? Number(m[1]) : -1; };
  const echecs = lu('fail'), l = { id, nom, fichier, essais, motifs: 1, tests: lu('tests'), echecs, prise: echecs > 0, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${l.prise ? 'prise' : 'SURVIT'}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
