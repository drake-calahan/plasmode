// PLASMODE v2 — les mutations du lot L3, tâche 2 du J3 (lot-l3-2.md § 5), versées au dépôt par les décisions 78 (f) et 86
// (j) du cahier du J3 : chaque mutation dont le rapport cite le résultat — le Scripté de Carmin
// (src/interface/automates/politique-carmin.js, essais tests/politique-carmin.test.mjs) et les six mutations M1 à M5 et
// m1 de contre-l3-1.md sur tools/verif-carmin.mjs (essais tests/verif-carmin.test.mjs), sur le modèle de mutations-l31.mjs.
//
// Usage : node tools/sondes/mutations-l32.mjs <copie> [--json] [--seules=X1,Y2,…]
//         node tools/sondes/mutations-l32.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant ; chaque ligne nomme les fichiers rendus
//   (`rendus`). Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un échec).
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et lit le texte muté ; code 1 si un
//   motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const P = 'src/interface/automates/politique-carmin.js', V = 'tools/verif-carmin.mjs';
const TP = ['tests/politique-carmin.test.mjs'], TV = ['tests/verif-carmin.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // le Scripté (politique-carmin.js)
  ['P1', 'l\'antibiotique lu sur le numéro du lieu (AN_CIBLE sans − 1)', P, 'const n = A[b + AN_CIBLE] - 1;', 'const n = A[b + AN_CIBLE];', TP],
  ['P2', 'C2 et G3 Appelées avant que C1 soit tenue', P, 'if (tenuN(vue, C1)) voulus.push(C2, G3);', 'voulus.push(C2, G3);', TP],
  ['P3', 'le seuil de la Citerne loin d\'une colonie à 6:00', P, 'TIC_CITERNE = 3000,', 'TIC_CITERNE = 3600,', TP],
  ['P4', 'la distance de colonie à 15 cellules', P, 'DIST_COLONIE = 12,', 'DIST_COLONIE = 15,', TP],
  // P5 refondu par L3-5 (145 e, option secondeCiterne) : citerne() compte désormais les Citernes vivantes ; le motif
  // était « if (S[b + SG_VOCATION] === VOCATIONS_SITE.citerne && S[b + SG_ETAT] !== ETATS_SITE.etiole) return; », muté
  // en « if (S[b + SG_VOCATION] === VOCATIONS_SITE.citerne) return; » ; même mutation sur la ligne qui compte.
  ['P5', 'une Citerne étiolée comptée vivante', P, 'if (S[b + SG_VOCATION] === VOCATIONS_SITE.citerne && S[b + SG_ETAT] !== ETATS_SITE.etiole) vivantes++;', 'if (S[b + SG_VOCATION] === VOCATIONS_SITE.citerne) vivantes++;', TP],
  ['P6', 'le pousser à t_A + 120', P, 'DELAI_POUSSER = 180,', 'DELAI_POUSSER = 120,', TP],
  ['P7', 'la Morsure sur la cellule de Carmin la plus loin', P, 'if (d < bd) { bd = d; best = i; }', 'if (d > bd || bd === Infinity) { bd = d; best = i; }', TP],
  ['P8', 'le détour du pont du côté de Carmin', P, 'const x = Math.round(px + (DETOUR_PONT * dx) / l), y = Math.round(py + (DETOUR_PONT * dy) / l);', 'const x = Math.round(px - (DETOUR_PONT * dx) / l), y = Math.round(py - (DETOUR_PONT * dy) / l);', TP],
  ['P9', 'le rendre avant 9:00', P, 'if (vue.tic >= TIC_RENDRE) rendre(vue, sortie, m);', 'rendre(vue, sortie, m);', TP],
  ['P10', 'la pioche ignorée hors des fins de pouls', P, 'if (pe === PI_OUVERTE || pe === PI_PASSABLE) {', 'if ((pe === PI_OUVERTE || pe === PI_PASSABLE) && decide(vue.tic)) {', TP],
  ['P11', 'la Retenue posée sur une colonie révélée non tenue', P, 'if (g < 0 || !tenu(vue, g)) continue;', 'if (g < 0) continue;', TP],
  ['P12', 'le jardinier qui pare', P, 'parade: parade && !jardinier,', 'parade: parade,', TP],
  // l'outil (verif-carmin.mjs) : M1 à M5 et m1 de contre-l3-1.md
  ['M1', 'le signe du revenu de P par pouls', V, 'pouls.revenuP.push(xP - eP);', 'pouls.revenuP.push(eP - xP);', TV],
  ['M2', 'le levier 3 avant le 2', V, 'if (D.antibiotique > SEUIL_ANTIBIOTIQUE + 1e-12 && d.plafond === DONNEES_BASE.plafond) {', 'if (D.antibiotique > SEUIL_ANTIBIOTIQUE + 1e-12 && d.plafond === DONNEES_BASE.plafond && !(D.c2Prise > SEUIL_C2_PRISE + 1e-12)) {', TV],
  ['M3', 'porteeAvant non mis à jour à la fin de ronde', V, 'porteeAvant = p; rP = xP; rS = xS;', 'rP = xP; rS = xS;', TV],
  ['M3b', 'rP et rS non mis à jour à la fin de ronde', V, 'porteeAvant = p; rP = xP; rS = xS;', 'porteeAvant = p;', TV],
  ['M4', 'c1Atteint lu sur C1 + 1', V, "if (e.numero === C1) premier('c1Atteint', e.tic);", "if (e.numero === C1 + 1) premier('c1Atteint', e.tic);", TV],
  ['M5', 'c2Tenu lu sur C1', V, 'R.c2Tenu = org.n > 0 && gisementTenu(monde, org, C2 + 1);', 'R.c2Tenu = org.n > 0 && gisementTenu(monde, org, C1 + 1);', TV],
  ['m1', 'c2Revele lu sur C2 + 1 (la forme d\'avant)', V, 'e.gisement === C2 && c2Revele === null', 'e.gisement === C2 + 1 && c2Revele === null', TV],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l32.mjs <copie> [--json] [--seules=X1,Y2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l32 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
