// PLASMODE v2 — la mesure du levier 3 du Dédale (cahier du J3, partie 4 § 3.5 : « le prix de 2 S par pas baisse à 1,5
// (règle : directeur) » ; § 8.2 : une règle va au directeur avec l'essai mesuré qui la justifie). Lot L2, tâche 1. Versée
// au dépôt selon les décisions 78 (f) et 86 (j) du J3 (tout script dont un rapport cite les chiffres va sous tools/sondes/,
// avec son essai de fumée : tests/outils-diagnostic.test.mjs).
//
// La règle n'est pas changée au dépôt : la sonde réécrit PRIX_PAS_COEUR dans src/logique/coeur.js d'une copie jetable
// (git worktree add --detach <copie>), jamais du dépôt lui-même, puis joue, dans la copie, tools/verif-dedale.mjs (les
// variantes données, l'expert par défaut) sur les graines données et rend une ligne par partie, puis un résumé.
//
// Usage : node tools/sondes/prix-pas-l2.mjs <copie> <prix> [--variante expert] [--graines 1-10] [--duree t] [--json]
//   <prix> : le prix d'un pas en S (1,5 pour le levier 3 ; 2, la règle du dépôt, laisse la copie inchangée). Codes : 0 ; 1,
//   le texte attendu (`export const PRIX_PAS_COEUR = <n>;`) est absent ou répété dans la copie ; 2, usage, ou la copie
//   est le dépôt de la sonde. La copie garde le prix écrit (une copie jetable) ; un second appel la relit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const usage = m => { console.error(`${m}\nusage : node tools/sondes/prix-pas-l2.mjs <copie> <prix> [--variante expert] [--graines 1-10] [--duree t] [--json]`); process.exit(2); };
const [copie, prixTexte] = args;
const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
for (let k = 2; k < args.length; k++) {
  if (args[k] === '--json') continue;
  if (['--variante', '--graines', '--duree'].includes(args[k]) && args[k + 1] !== undefined) { k++; continue; }
  usage(`option inconnue ${args[k]}`);
}
const prix = Number(String(prixTexte ?? '').replace(',', '.'));
if (!copie || !(prix > 0 && Number.isFinite(prix))) usage('arguments');
const depot = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
let racine;
try { racine = realpathSync(copie); } catch { usage(`copie introuvable : ${copie}`); }
if (racine === depot) usage('refusé : la copie est le dépôt de la sonde (une copie jetable seulement)');
const fichier = join(racine, 'src/logique/coeur.js');
if (!existsSync(fichier) || !existsSync(join(racine, 'tools/verif-dedale.mjs'))) usage(`copie sans src/logique/coeur.js ou tools/verif-dedale.mjs : ${racine}`);

const s = readFileSync(fichier, 'utf8');
const motif = /^export const PRIX_PAS_COEUR = ([0-9.]+);$/gm;
const vus = [...s.matchAll(motif)];
if (vus.length !== 1) { console.error(`texte attendu trouvé ${vus.length} fois dans ${fichier} : export const PRIX_PAS_COEUR = <n>;`); process.exit(1); }
const avant = Number(vus[0][1]);
if (avant !== prix) writeFileSync(fichier, s.replace(motif, `export const PRIX_PAS_COEUR = ${prix};`));

const variantes = val('--variante', 'expert'), graines = val('--graines', '1-10'), duree = val('--duree', null);
const r = spawnSync(process.execPath, [join(racine, 'tools/verif-dedale.mjs'), '--variante', variantes, '--graines', graines, ...(duree === null ? [] : ['--duree', duree])],
  { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 28 });
if (r.status !== 0) { console.error(r.stderr); process.exit(r.status ?? 1); }
const lignes = r.stdout.split('\n').filter(Boolean).map(l => JSON.parse(l));
const json = args.includes('--json');
const parties = lignes.map(l => ({
  prix, variante: l.variante, graine: l.graine, issue: l.issue.etat, cause: l.issue.cause, tic: l.ticGagne ?? l.issue.tic, ticSortie: l.ticSortie,
  avance: l.avance.max, l0: l.l0, pas: l.deplacer.pas, commandes: l.deplacer.commandes, r: l.traversee ? l.traversee.r : null,
  exact: l.traversee ? l.traversee.exact : null, rayon2Max: l.coeurDepart.rayon2Max, cellulesFin: l.cellulesFin, secondes: l.secondes,
}));
const moyenne = v => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const resume = {
  prix, prixAvant: avant, variantes, graines, parties: parties.length,
  gagnees: parties.filter(p => p.issue === 'gagne').length,
  pasMoyen: moyenne(parties.map(p => p.pas)), rMoyen: moyenne(parties.map(p => p.r ?? 0)),
  avanceMoyenne: moyenne(parties.map(p => p.avance)), rayon2Max: Math.max(0, ...parties.map(p => p.rayon2Max)),
  causes: parties.reduce((o, p) => ({ ...o, [p.cause ?? p.issue]: (o[p.cause ?? p.issue] ?? 0) + 1 }), {}),
};
if (json) { for (const p of parties) console.log(JSON.stringify(p)); console.log(JSON.stringify({ resume })); }
else {
  for (const p of parties) console.log(`prix ${prix} ${p.variante} graine ${p.graine} : ${p.issue} (${p.cause ?? '-'}) tic ${p.tic} ; avance ${p.avance}/${p.l0} ; pas ${p.pas} ; r ${p.r === null ? '-' : p.r.toFixed(3)} ; ${p.secondes} s (sous charge)`);
  console.log(`résumé : ${JSON.stringify(resume)}`);
}
