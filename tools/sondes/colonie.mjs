// PLASMODE v2 — sonde de la colonie sous la Retenue (J3-05 point 3 ; décision 78 a du cahier du J3 ; lot-c2.md § 5).
// Versée au dépôt par la décision 78 (f) : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de
// fumée (tests/outils-diagnostic.test.mjs). Réécrite d'après la sonde d'origine de la tâche C2 (proto.mjs, hors dépôt)
// et celle de la contre-épreuve contre-c2-b (sonde-mort.mjs, hors dépôt) : sceneColonie, cran donné, un Delta de `delta`
// cellules tenues sur la colonie ; le tic du lysat et le P extrait par pouls. Les variantes de proto.mjs (rayon du corps,
// pont élargi, réserves vides : paramètres rc, psiP, phiP, pont d'une scène de travail) ne sont pas reprises : la scène du
// dépôt ne les a pas.
//
// Usage : node tools/sondes/colonie.mjs [<dépôt>] [--deltas=6,7,8,9,13] [--graines=1] [--cran=2] [--tics=6000] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). --deltas : les nombres de cellules tenues
//   sur la colonie (1 à 13) ; --graines : une liste (1,2,3) ou un intervalle (1-10) ; --cran : 0 Cueillir, 1 Récolter,
//   2 Piller ; --tics : la durée au plus de chaque partie (elle s'arrête au lysat). --json : une ligne JSON par partie.
// Rend, pour chaque delta puis chaque graine : les cellules du joueur sur la colonie (cellules), le tic du lysat (lysat :
// le premier tic après lequel la colonie est stérile ; −1 : pas avant --tics), et le P extrait par pouls (parPouls :
// moyenne de chaque bloc de 600 tics, en P par pouls ; extrait = baisse de N plus la repousse comptée dans apporte[1]).
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = { deltas: '6,7,8,9,13', graines: '1', cran: '2', tics: '6000' };
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') { opts.json = true; continue; }
  const m = /^--(deltas|graines|cran|tics)=(.+)$/.exec(a);
  if (m) opts[m[1]] = m[2]; else ok = false;
}
const liste = s => {
  const m = /^(\d+)-(\d+)$/.exec(s);
  if (m) { const r = []; for (let g = +m[1]; g <= +m[2]; g++) r.push(g); return r; }
  return s.split(',').map(Number);
};
const deltas = liste(opts.deltas), graines = liste(opts.graines), cran = Number(opts.cran), tics = Number(opts.tics);
if (!ok || !deltas.length || !deltas.every(d => Number.isInteger(d) && d >= 1 && d <= 13) || !graines.length
  || !graines.every(g => Number.isInteger(g) && g >= 1) || ![0, 1, 2].includes(cran) || !(Number.isInteger(tics) && tics >= 1)) {
  console.error('usage : node tools/sondes/colonie.mjs [<dépôt>] [--deltas=6,7,8,9,13] [--graines=1|1-10|1,2] [--cran=2] [--tics=6000] [--json]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const { sceneColonie } = await import(src('logique/scenes.js'));
const { avancer } = await import(src('logique/monde.js'));
const { populationColonie } = await import(src('logique/retenue.js'));

for (const delta of deltas) for (const graine of graines) {
  const { monde, org, colonie } = sceneColonie({ graine, cran, delta });
  let cellules = 0;
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === colonie && monde.proprio[i] === org.id) cellules++;
  let lysat = -1, ext = 0;
  const parPouls = [];
  for (let t = 0; t < tics && lysat < 0; t++) {
    const n0 = populationColonie(monde, colonie), a0 = monde.apporte[1];
    avancer(monde);
    ext += n0 + (monde.apporte[1] - a0) - populationColonie(monde, colonie);
    if ((t + 1) % 600 === 0) { parPouls.push(ext / 10); ext = 0; }
    if (monde.etatJ2.sterile[colonie] === 1) lysat = monde.tic;
  }
  const l = { delta, graine, cran, cellules, lysat, parPouls };
  if (opts.json) console.log(JSON.stringify(l));
  else console.log(`delta ${delta} graine ${graine} cran ${cran} : ${cellules} cellules sur la colonie ; lysat au tic ${lysat} ; P extrait par pouls ${parPouls.map(x => x.toFixed(2)).join(' ') || '-'}`);
}
