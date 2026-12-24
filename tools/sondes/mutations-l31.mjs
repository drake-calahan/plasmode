// PLASMODE v2 — les mutations du lot L3, tâche 1 du J3 (lot-l3-1.md § 5), versées au dépôt par les décisions 78 (f) et 86
// (j) du cahier du J3 : chaque mutation dont le rapport cite le résultat (tools/verif-carmin.mjs, stockCompte de
// src/logique/lieux/objectifs-acte2.js, src/logique/lieux/carmin.json, la ligne de Carmin de notions.json), sur le modèle de
// mutations-l2d.mjs.
//
// Usage : node tools/sondes/mutations-l31.mjs <copie> [--json] [--seules=X1,Y2,…]
//         node tools/sondes/mutations-l31.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint un fichier long à ses essais) ; le fichier est rendu à son texte
//   d'avant ; chaque ligne nomme les fichiers rendus (`rendus`). Rend, par mutation, le nombre d'essais et d'échecs, et
//   `prise` (au moins un échec).
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et lit le texte muté ; code 1 si un
//   motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const V = 'tools/verif-carmin.mjs', O = 'src/logique/lieux/objectifs-acte2.js', C = 'src/logique/lieux/carmin.json', N = 'src/logique/lieux/notions.json';
const TV = ['tests/verif-carmin.test.mjs'], TL = ['--test-name-pattern=Carmin', 'tests/lieux-acte2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // l'outil (verif-carmin.mjs)
  ['V1', 'la borne du levier 1 lue « au moins 89 P »', V, 'export const QUANTITE_MIN = 90,', 'export const QUANTITE_MIN = 89,', TV],
  ['V2', '0,9 × S* lu « au plus » (le seuil peut valoir 0,9 × S*)', V, 'const v = Math.ceil(FRACTION_S_ETOILE * sEtoile - 1e-9) - 1;', 'const v = Math.floor(FRACTION_S_ETOILE * sEtoile + 1e-9);', TV],
  ['V3', 'le pas de C2 à 4 cellules', V, 'export const PAS_C2 = 5,', 'export const PAS_C2 = 4,', TV],
  ['V4', 'les colonies lues au numéro du lieu (C1 au lieu de C1 + 1)', V, 'pouls.c1.push(populationColonie(monde, C1 + 1));', 'pouls.c1.push(populationColonie(monde, C1));', TV],
  ['V5', 'la vitesse du front lue sur la portée entière (sans la portée d\'avant)', V, 'vitesse: (p - porteeAvant) / 3,', 'vitesse: p / 3,', TV],
  ['V6', 'l\'ordre des leviers 1 et 2 inversé (le levier 2 d\'abord quand l\'antibiotique tombe)', V, "if ((D.causes.stockInsuffisant ?? 0) > 0) {", "if ((D.causes.stockInsuffisant ?? 0) > 0 && !(D.antibiotique > SEUIL_ANTIBIOTIQUE)) {", TV],
  ['V7', 'le levier 4 rendu comme un essai de données', V, "return { action: 'directeur', levier: '4 (directeur)',", "return { action: 'essai', levier: '4 (directeur)',", TV],
  ['V8', 'le seuil de l\'antibiotique lu à 50 %', V, 'export const PLAFOND_LEVIER_2 = 2, SEUIL_ANTIBIOTIQUE = 0.3;', 'export const PLAFOND_LEVIER_2 = 2, SEUIL_ANTIBIOTIQUE = 0.5;', TV],
  ['V9', 'J3-71 sansCiterne sans la borne de 85 P', V, 'tient.j371sansCiterne = perd >= 18 && stockMoyen <= STOCK_SANS_CITERNE_MAX + 1e-12;', 'tient.j371sansCiterne = perd >= 18;', TV],
  ['V10', 'trois leviers sans succès ne vont pas au directeur', V, 'if (faits.length >= LEVIERS_MAX) return', 'if (faits.length > LEVIERS_MAX) return', TV],
  // le stock compté (objectifs-acte2.js)
  ['O1', 'la part en Citerne comptée sur toute cellule (facteurC > 0)', O, 'if (fC[i] === FACTEUR_C_CITERNE) s += pv[i]', 'if (fC[i] > 0) s += pv[i]', TV],
  // les données (carmin.json, notions.json)
  ['D1', 'C2 déplacée d\'une cellule', C, '{ "numero": 8, "x": 46, "y": 92,', '{ "numero": 8, "x": 47, "y": 92,', TL],
  ['D2', 'le laborantin au plafond 2 (le levier 2 appliqué sans essai)', C, '"plafond": 3,', '"plafond": 2,', TL],
  ['D3', 'Carmin à Piller (cran de la rivale 2)', C, '"genome": "sauvage", "retenue": 1,', '"genome": "sauvage", "retenue": 2,', TL],
  ['D4', 'une ambition hors de la liste du § 3.1 (8 au lieu de 7)', C, '"ambitions": [1, 3, 4, 5, 6, 7],', '"ambitions": [1, 3, 4, 5, 6, 8],', TL],
  ['D5', 'la phrase de nécessité de la Citerne qui n\'est pas celle de la conception', N, 'sous les 100 P de la métrique', 'sous les 90 P de la métrique', TL],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l31.mjs <copie> [--json] [--seules=X1,Y2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l31 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
