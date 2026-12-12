// PLASMODE v2 — sonde de l'aperçu de la Retenue (J3-06 ; lot-c2.md § 5). Versée au dépôt par la décision 78 (f) du
// cahier du J3 : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée
// (tests/outils-diagnostic.test.mjs). Réécrite d'après la sonde d'origine de la tâche C2 (proto-apercu.mjs, hors
// dépôt) : mêmes scènes, même mesure.
//
// Usage : node tools/sondes/retenue-apercu.mjs [<dépôt>] [--delta=6] [--chauffe=300] [--graines=20] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). Pour chaque cran (0, 1, 2) et chaque
//   graine de 1 à --graines : sceneColonie (Delta de --delta cellules, Piller) chauffée --chauffe tics, puis la Retenue
//   posée au cran par la commande `retenue` ; un tic ; l'aperçu (apercuRetenue : P extrait par pouls, N dans dix pouls)
//   comparé à l'effet mesuré sur les 600 tics suivants (P extrait par pouls, moyenne des 10 pouls ; N au bout). Rend,
//   par cran, l'écart relatif moyen et le plus grand, pour P (pMoy, pMax) et pour N (nMoy, nMax), et l'exemple de la
//   graine 1 (aperçu P, mesuré P, aperçu N, mesuré N). --json : une ligne JSON par cran.
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = { delta: '6', chauffe: '300', graines: '20' };
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') { opts.json = true; continue; }
  const m = /^--(delta|chauffe|graines)=(\d+)$/.exec(a);
  if (m) opts[m[1]] = m[2]; else ok = false;
}
const delta = Number(opts.delta), chauffe = Number(opts.chauffe), nGraines = Number(opts.graines);
if (!ok || !(delta >= 1 && delta <= 13) || !(chauffe >= 0) || !(nGraines >= 1)) {
  console.error('usage : node tools/sondes/retenue-apercu.mjs [<dépôt>] [--delta=6] [--chauffe=300] [--graines=20] [--json]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const { sceneColonie } = await import(src('logique/scenes.js'));
const { avancer, soumettre } = await import(src('logique/monde.js'));
const { apercuRetenue, populationColonie } = await import(src('logique/retenue.js'));

const res = [];
for (const cran of [0, 1, 2]) for (let graine = 1; graine <= nGraines; graine++) {
  const { monde, org, colonie } = sceneColonie({ graine, cran: 2, delta });
  for (let t = 0; t < chauffe; t++) avancer(monde);
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran });
  avancer(monde);
  const a = apercuRetenue(monde, org, colonie - 1, cran);
  let ext = 0;
  for (let t = 0; t < 600; t++) {
    const n0 = populationColonie(monde, colonie), a0 = monde.apporte[1];
    avancer(monde);
    ext += n0 + monde.apporte[1] - a0 - populationColonie(monde, colonie);
  }
  const pp = ext / 10, N = populationColonie(monde, colonie);
  res.push({ cran, graine, eP: Math.abs(pp - a.parPouls) / a.parPouls, eN: Math.abs(N - a.dixPouls) / a.dixPouls, apercuP: a.parPouls, mesureP: pp, apercuN: a.dixPouls, mesureN: N });
}
for (const cran of [0, 1, 2]) {
  const r = res.filter(x => x.cran === cran), moy = c => r.reduce((s, x) => s + x[c], 0) / r.length, max = c => Math.max(...r.map(x => x[c]));
  const e = r[0], l = { cran, graines: r.length, delta, chauffe, pMoy: moy('eP'), pMax: max('eP'), nMoy: moy('eN'), nMax: max('eN'), exemple: { graine: e.graine, apercuP: e.apercuP, mesureP: e.mesureP, apercuN: e.apercuN, mesureN: e.mesureN } };
  if (opts.json) console.log(JSON.stringify(l));
  else console.log(`cran ${cran} : P moy ${l.pMoy.toFixed(4)} max ${l.pMax.toFixed(4)} | N moy ${l.nMoy.toFixed(4)} max ${l.nMax.toFixed(4)} | ex ${[e.apercuP, e.mesureP, e.apercuN, e.mesureN].map(v => v.toFixed(3)).join(' ')}`);
}
