// PLASMODE v2 — sonde du test du § 4 de J3-08 (point 3, variantes b et c ; lot C3 du J3, lot-c3.md), versée au dépôt
// par la décision 78 (f) : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée
// (tests/outils-diagnostic.test.mjs). Le disque nourri de J1-27 (sceneDisqueNourri), plafond 60 S (la ligne de l'acte
// de la table vaut 60 le temps de la partie, comme dans tests/tresor.test.mjs), joué à l'acte II quand --nutriments=2
// (le disque est alors nourri aussi en P) ; avec --coeurs=2, un second cœur non provisoire, au même battement, sur la
// cellule à `décalage` cellules à l'est du centre. Rend, par cœur, le tic où le trésor de S atteint 60 et le tic où le cœur
// devient repu de S, et leur écart (−1 si l'un manque avant --tics).
//
// Usage : node tools/sondes/deux-coeurs-c3.mjs [<dépôt>] [--cellules=200,400] [--decalages=4,5,6,7] [--graines=1-5]
//         [--tics=3000] [--coeurs=2] [--nutriments=1] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). --graines : une liste (1,2,3) ou un
//   intervalle (1-5). --coeurs=1 : le seul cœur de départ (le décalage est alors ignoré et vaut 0 dans la sortie).
//   --json : une ligne JSON par partie ({ cellules, nutriments, decalage, graine, plein, repu, ecart }).
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = { cellules: '200,400', decalages: '4,5,6,7', graines: '1-5', tics: '3000', coeurs: '2', nutriments: '1' };
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') { opts.json = true; continue; }
  const m = /^--(cellules|decalages|graines|tics|coeurs|nutriments)=(.+)$/.exec(a);
  if (m) opts[m[1]] = m[2]; else ok = false;
}
const liste = s => {
  const m = /^(\d+)-(\d+)$/.exec(s);
  if (m) { const r = []; for (let g = +m[1]; g <= +m[2]; g++) r.push(g); return r; }
  return s.split(',').map(Number);
};
const cellules = liste(opts.cellules), decalages = liste(opts.decalages), graines = liste(opts.graines);
const tics = Number(opts.tics), nC = Number(opts.coeurs), K = Number(opts.nutriments);
const entiers = (l, min, max) => l.length > 0 && l.every(v => Number.isInteger(v) && v >= min && v <= max);
if (!ok || !entiers(cellules, 13, 500) || !entiers(decalages, 1, 11) || !entiers(graines, 1, 1e6) || !(Number.isInteger(tics) && tics >= 1)
  || ![1, 2].includes(nC) || ![1, 2].includes(K)) {
  console.error('usage : node tools/sondes/deux-coeurs-c3.mjs [<dépôt>] [--cellules=200,400] [--decalages=4,5,6,7] [--graines=1-5] [--tics=3000] [--coeurs=2] [--nutriments=1] [--json]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const { avancer } = await import(src('logique/monde.js'));
const { sceneDisqueNourri } = await import(src('logique/scenes.js'));
const { nouveauCoeur } = await import(src('logique/corps.js'));
const { PLAFONDS } = await import(src('logique/coeur.js'));

const acte = K === 2 ? 2 : 1, garde = PLAFONDS[acte][0];
PLAFONDS[acte][0] = 60;
let code = 0;
try {
  for (const n of cellules) for (const off of nC === 2 ? decalages : [0]) for (const graine of graines) {
    const s = sceneDisqueNourri({ graine, cellules: n, acte, nutriments: K }), m = s.monde, E = s.org.etat;
    if (nC === 2) {
      const c1 = E.coeurs[0].cellule + off;
      if (m.proprio[c1] !== s.org.id) { console.error(`deux-coeurs-c3 : ${n} cellules, décalage ${off} : la cellule n'est pas au disque`); code = 1; continue; }
      E.coeurs.push(nouveauCoeur(m.K, c1, E.coeurs[0].prochain, 0, E.coeurs[0].phase)); m.tissu[c1] = 1;
    }
    const plein = new Array(nC).fill(-1), repu = new Array(nC).fill(-1);
    for (let t = 0; t < tics; t++) {
      avancer(m);
      for (let h = 0; h < nC; h++) {
        const H = E.coeurs[h];
        if (plein[h] < 0 && H.tresor[0] >= 60) plein[h] = m.tic;
        if (repu[h] < 0 && H.repu[0] === 1) repu[h] = m.tic;
      }
    }
    const l = { cellules: n, nutriments: K, decalage: off, graine, plein, repu, ecart: repu.map((t, h) => t < 0 || plein[h] < 0 ? -1 : t - plein[h]) };
    console.log(opts.json ? JSON.stringify(l) : `${n} cellules, K ${K}, décalage ${off}, graine ${graine} : plein ${plein}, repu ${repu}, écarts ${l.ecart}`);
  }
} finally { PLAFONDS[acte][0] = garde; }
process.exit(code);
