// PLASMODE v2 — les mutations du lot E4c du J3 (lot-e4c.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de tools/sondes/mutations-e4.mjs. CB2, CB3 et CB6 sont les mutations de contre-e4b.md que les
// deux essais manquants (décision 100 g) prennent ; C1 à C10, la Citerne C × 4 (décision 100 c) : facteurC partout où le
// contenu mobile se lit, et les passages φ ← φ/4, φ ← 4·φ de refaireOrganes. X4 à X8 (m1 de contre-e4c.md, mêmes noms
// que la contre-épreuve) : les lectures de facteurC qu'aucun essai ne gardait (trésor rendu, partage de la naissance,
// stockMarque, champ 36, σ du Phage), prises par les deux essais « m1 de contre-e4c » de tests/organes-e4c.test.mjs.
//
// Usage : node tools/sondes/mutations-e4c.mjs <copie> [--json] [--seules=C1,C2,…]
//         node tools/sondes/mutations-e4c.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const E4C = ['tests/organes-e4c.test.mjs'];
const SITES = 'src/logique/organes/sites-organe.js', CORPS = 'src/logique/corps.js';
const MUTATIONS = [
  // les deux essais manquants de contre-e4b (décision 100 g)
  ['CB2', '100 g, m2 : le point d\'appel tauxPerte (antibiotique) avant la Citerne', 'src/logique/tissu.js',
    "  const O = monde.travail.organes, t = O !== undefined && O.nCiterne > 0 ? tauxPerteCiterne(monde, k, i, taux) : taux;\n  return monde.appels === null || estNeutre(monde, 'tauxPerte') ? t : monde.appels.tauxPerte(monde, k, i, t);",
    "  const O = monde.travail.organes, t = monde.appels === null || estNeutre(monde, 'tauxPerte') ? taux : monde.appels.tauxPerte(monde, k, i, taux);\n  return O !== undefined && O.nCiterne > 0 ? tauxPerteCiterne(monde, k, i, t) : t;", E4C],
  ['CB3', '100 g, m1 : fu non remis à 1 au refaire des organes', SITES,
    'pl[i] = 0; fu[i] = 1; fa[i] = 1;', 'pl[i] = 0; fa[i] = 1;', E4C],
  ['CB6', '100 g, m1 : absorption non remise à 1 au refaire des organes', SITES,
    'fu[i] = 1; fa[i] = 1; fp[i] = 1;', 'fu[i] = 1; fp[i] = 1;', E4C],
  // décision 100 (c) : Citerne C × 4
  ['C1', '100 c : le transport ignore facteurC (C du solveur et contenu)', 'src/logique/transport.js',
    'Cm = (cap * mi + capV * vi) * facC[i], Ct', 'Cm = cap * mi + capV * vi, Ct', E4C],
  ['C2', '100 c : à l\'activation, φ n\'est pas divisé par 4', SITES,
    '    for (let k = 0; k < K; k++) phi[k][i] /= FACTEUR_C_CITERNE;\n', '', E4C],
  ['C3', '100 c : quand l\'organe cesse, φ n\'est pas multiplié par 4', SITES,
    '    if (proprio[i] !== 0) for (let k = 0; k < K; k++) phi[k][i] *= FACTEUR_C_CITERNE;\n', '', E4C],
  ['C4', '100 c : quand l\'organe cesse, facteurC reste à 4', SITES,
    '    if (proprio[i] !== 0) for (let k = 0; k < K; k++) phi[k][i] *= FACTEUR_C_CITERNE;\n    fC[i] = 1;\n', '    if (proprio[i] !== 0) for (let k = 0; k < K; k++) phi[k][i] *= FACTEUR_C_CITERNE;\n', E4C],
  ['C5', '100 c : une restauration refait les passages au lieu de relire facteurC', SITES,
    '  apresRestauration(monde, refaireOrganesRepris);', '  apresRestauration(monde, refaireOrganes);', E4C],
  ['C6', '100 c : la mort au sol compte le stock sans facteurC', CORPS,
    'monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];\n    // (point d\'appel solDe', 'monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];\n    // (point d\'appel solDe', E4C],
  ['C7', '100 c : le compte de matière du monde ignore facteurC', CORPS,
    's += (cap * m.m[i] + capV * m.vol[i]) * fC[i] * phi[i];', 's += (cap * m.m[i] + capV * m.vol[i]) * phi[i];', E4C],
  ['C8', '100 c : la matière de l\'organisme (bilan) ignore facteurC', 'src/logique/bilan.js',
    'mobile += (cap * m[i] + capV * vol[i]) * fC[i] * phi[i];', 'mobile += (cap * m[i] + capV * vol[i]) * phi[i];', E4C],
  ['C9', '100 c : facteurC n\'est pas un champ vivant (une cellule morte le garde)', CORPS,
    "champ(monde, 'facteurC', { type: Uint8Array, defaut: 1, j3: true });", "champ(monde, 'facteurC', { type: Uint8Array, defaut: 1, vivant: false, j3: true });", E4C],
  ['C10', '100 c : la Citerne mordue perd la moitié d\'un stock compté sans facteurC', 'src/logique/contact.js',
    '* monde.facteurC[j] * monde.phi[k][j];', '* monde.phi[k][j];', ['tests/organes-e4c.test.mjs', 'tests/organes.test.mjs']],
  // m1 de contre-e4c.md : les lectures de facteurC qu'aucun essai ne gardait (X4 à X8 de la contre-épreuve, mêmes noms)
  ['X4', 'm1 de contre-e4c : le trésor rendu au cœur (rendreTresor) compte C sans facteurC', 'src/logique/coeur.js',
    'cap = (P.capacite[k] * m + P.capaciteVeine[k] * vol) * monde.facteurC[c];', 'cap = (P.capacite[k] * m + P.capaciteVeine[k] * vol);', E4C],
  ['X5', 'm1 de contre-e4c : le partage de la croissance (Ci de la cellule qui donne) sans facteurC', 'src/logique/croissance.js',
    'Ci = (cap * m[i] + P.capaciteVeine[k] * vol[i]) * monde.facteurC[i]', 'Ci = (cap * m[i] + P.capaciteVeine[k] * vol[i])', E4C],
  ['X6', 'm1 de contre-e4c : le stock du corps compté (stockMarque) sans facteurC', 'src/logique/lieux/objectifs-acte2.js',
    's += pv[i] + (cap * m[i] + capV * vol[i]) * monde.facteurC[i] * phi[i] + ch[i];', 's += pv[i] + (cap * m[i] + capV * vol[i]) * phi[i] + ch[i];', E4C],
  ['X7', 'm1 de contre-e4c : le stock de P du champ 36 de la trame sans facteurC', 'src/logique/trame.js',
    'cp[j + 2] = (cap * mi + capV * vol[i]) * monde.facteurC[i] * phi[i] + prov[i];', 'cp[j + 2] = (cap * mi + capV * vol[i]) * phi[i] + prov[i];', E4C],
  ['X8', 'm1 de contre-e4c : les stocks σ du Phage sans facteurC', 'src/logique/rivales/phage.js',
    't += (P.capacite[k] * m[i] + P.capaciteVeine[k] * vol[i]) * monde.facteurC[i] * monde.phi[k][i];', 't += (P.capacite[k] * m[i] + P.capaciteVeine[k] * vol[i]) * monde.phi[k][i];', E4C],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e4c.mjs <copie> [--json] [--seules=C1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e4c : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
