// PLASMODE v2 — les mutations du lot L3, tâche 3 du J3 (lot-l3-3.md § 5), versées au dépôt par les décisions 78 (f) et 86
// (j) du cahier du J3 : chaque mutation dont le rapport cite le résultat — la variante pillerPartout de
// tools/verif-carmin.mjs (essais tests/verif-carmin.test.mjs) et la sonde tools/sondes/carmin-l33.mjs (son essai de fumée,
// tests/outils-diagnostic.test.mjs), sur le modèle de mutations-l32.mjs. S5 à S9 sont les mutations X1 à X5 de la
// contre-épreuve (contre-l3-3.md § 2), versées au m1 : elles survivaient à la seule fumée de la graine 1 ; les essais de
// la graine 10, de l'aléatoire de la graine 15 et du repu d'un tic les prennent.
//
// Usage : node tools/sondes/mutations-l33.mjs <copie> [--json] [--seules=X1,Y2,…]
//         node tools/sondes/mutations-l33.mjs <dépôt> --verifier [--json]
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

const V = 'tools/verif-carmin.mjs', S = 'tools/sondes/carmin-l33.mjs';
const TV = ['tests/verif-carmin.test.mjs'], TS = ['--test-name-pattern=carmin-l33', 'tests/outils-diagnostic.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // l'outil (verif-carmin.mjs)
  ['Q1', 'pillerPartout au cran 1 (Récolter, le cran du Scripté complet)', V, "pillerPartout: { automate: 'scripte', options: { cran: 2 } },", "pillerPartout: { automate: 'scripte', options: { cran: 1 } },", TV],
  // la sonde (carmin-l33.mjs)
  ['S1', 'la vérification du raid une ronde trop tard', S, 'ticRaid = (desRonde - 1) * 1800;', 'ticRaid = desRonde * 1800;', TS],
  ['S2', 'la vérification hors du tic de décision des rivales (≡ 3 mod 10)', S, 'if (monde.tic % 10 === 2 && monde.tic >= ticRaid', 'if (monde.tic % 10 === 3 && monde.tic >= ticRaid', TS],
  ['S3', 'la vérification dès la ronde 1', S, 'if (monde.tic % 10 === 2 && monde.tic >= ticRaid', 'if (monde.tic % 10 === 2 && monde.tic >= 0', TS],
  ['S4', 'le repu compté sur les cœurs provisoires aussi', S, 'if (H[c].provisoire !== 1 && H[c].repu[k] === 1) return 1;', 'if (H[c].repu[k] === 1) return 1;', TS],
  ['S5', 'un télégraphe en attente compté comme un jeton de plus (X1 de contre-l3-3)', S, 'if (g === G.morsure || g === G.poussee || g === G.coupeEtrangere) n--;', 'if (g === G.morsure || g === G.poussee || g === G.coupeEtrangere) n++;', TS],
  ['S6', "la pioche passable prise avant l'automate (X2 de contre-l3-3)", S, '      if (A.apres) A.apres(P, ev);\n      prendrePiochePassable(P);', '      prendrePiochePassable(P);\n      if (A.apres) A.apres(P, ev);', TS],
  ['S7', 'la session des distances de Carmin non refermée (X3 de contre-l3-3)', S, '} finally { invaliderEstimateurs(monde); }', '} finally { }', TS],
  ['S8', 'les jetons du raid lus <= au lieu de < (X4 de contre-l3-3)', S, 'if (jetonsDisponibles(org) < RD.jetons)', 'if (jetonsDisponibles(org) <= RD.jetons)', TS],
  ['S9', 'le pacte lu avant les jetons (X5 de contre-l3-3)', S, "  if (jetonsDisponibles(org) < RD.jetons) return { raison: 'jetons' };\n  if (sousPacte(monde, r)) return { raison: 'pacte' };", "  if (sousPacte(monde, r)) return { raison: 'pacte' };\n  if (jetonsDisponibles(org) < RD.jetons) return { raison: 'jetons' };", TS],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l33.mjs <copie> [--json] [--seules=X1,Y2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l33 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
