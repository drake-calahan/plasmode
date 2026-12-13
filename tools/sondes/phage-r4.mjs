// PLASMODE v2 — la sonde de jeu du lot R4 du J3 (le Phage ; lot-r4.md cite ses chiffres), versée au dépôt par les
// décisions 78 (f) et 86 (j) du cahier du J3. Pour chaque graine, scenePhage (src/logique/scenes.js) avec et sans le
// Sphincter fermé à la cellule 20, T tics ; par partie : ι maximal en aval (cellules 21 à 40 tenues) à partir du tic 180,
// le premier tic où il passe 0,05, ι maximal et minimal sur la maille, le nombre de tics où une cellule sort de [0 ; 1],
// les morts du Phage (cellules, ligne « Mort par Phage » en S et en P, événements mortPhage), l'écart relatif de matière
// le pire, les cellules tenues à la fin, le flux moyen de l'arête 20 → 21 (Σ_k max(0 ; F), en matière par tic) et le
// temps (ms, sous charge). Les lectures se choisissent (LECTURE_PHAGE de rivales/phage.js) : --litterale (le dénominateur
// σ_j,nouveau seul, la lettre du § 2.4) et --sans-facteur (l'étiquette suit le flux seul, sans le facteur de conductance
// du Sphincter : la lecture du transport seul).
//
// Usage : node tools/sondes/phage-r4.mjs [--graines a-b] [--tics T] [--litterale] [--sans-facteur] [--json]
//   → une ligne par graine et par partie, puis une ligne de bilan.
import { scenePhage } from '../../src/logique/scenes.js';
import { avancer, matiere } from '../../src/logique/monde.js';
import { LECTURE_PHAGE, PHAGE } from '../../src/logique/rivales/phage.js';

const args = process.argv.slice(2);
const opts = { a: 1, b: 10, tics: 1200, litterale: false, sansFacteur: false, json: false };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.json = true;
  else if (a === '--litterale') opts.litterale = true;
  else if (a === '--sans-facteur') opts.sansFacteur = true;
  else if (a === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) { [opts.a, opts.b] = args[++k].split('-').map(Number); }
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else ok = false;
}
if (!ok || opts.a < 1 || opts.b < opts.a || opts.tics < 1) {
  console.error('usage : node tools/sondes/phage-r4.mjs [--graines a-b] [--tics T] [--litterale] [--sans-facteur] [--json]');
  process.exit(2);
}
LECTURE_PHAGE.litterale = opts.litterale ? 1 : 0;
LECTURE_PHAGE.facteurG = opts.sansFacteur ? 0 : 1;

function jouer(graine, sphincter) {
  const t0 = performance.now();
  const { monde, org, cellules } = scenePhage({ graine, sphincter });
  const K = monde.K, depart = [];
  for (let k = 0; k < K; k++) depart.push(matiere(monde, k));
  let aval = 0, avalTic = -1, max = 0, min = 1, ticsHors = 0, pireMatiere = 0, evenements = 0, cellulesEvenement = 0, flux = 0;
  const i20 = cellules[19], d = monde.voisin.indexOf(cellules[20] - i20);
  for (let t = 1; t <= opts.tics; t++) {
    avancer(monde);
    const io = monde.iota;
    let hors = 0;
    for (let i = 0; i < monde.N; i++) { const v = io[i]; if (v > max) max = v; if (v < min) min = v; if (!(v >= 0 && v <= 1)) hors = 1; }
    ticsHors += hors;
    if (t >= 180) {
      for (let n = 20; n < 40; n++) { const i = cellules[n]; if (monde.proprio[i] === org.id && io[i] > aval) aval = io[i]; }
      if (avalTic < 0 && aval >= 0.05) avalTic = t;
    }
    flux += monde.travail.fluxSortant[8 * i20 + d];
    for (let k = 0; k < K; k++) pireMatiere = Math.max(pireMatiere, Math.abs(matiere(monde, k) - depart[k]) / depart[k]);
    for (const e of monde.evenements) if (e.type === 'mortPhage') { evenements++; cellulesEvenement += e.cellules; }
    monde.evenements.length = 0;
  }
  const mp = org.etatJ2.mortPhage;
  return {
    graine, sphincter, tics: opts.tics, litterale: LECTURE_PHAGE.litterale, facteurG: LECTURE_PHAGE.facteurG,
    aval, avalTic, max, min, ticsHors, mortsPhage: cellulesEvenement, evenements, mortPhageS: mp[0], mortPhageP: mp[1],
    pireMatiere, cellules: org.n, flux20: flux / opts.tics, ms: Math.round(performance.now() - t0),
  };
}

const lignes = [];
for (let g = opts.a; g <= opts.b; g++) for (const s of [false, true]) {
  const l = jouer(g, s); lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : Object.entries(l).map(([k, v]) => `${k} ${typeof v === 'number' && !Number.isInteger(v) ? v.toPrecision(4) : v}`).join(' ; '));
}
const S = lignes.filter(l => l.sphincter), T = lignes.filter(l => !l.sphincter);
const bilan = {
  bilan: true, graines: opts.b - opts.a + 1, tics: opts.tics, litterale: LECTURE_PHAGE.litterale, facteurG: LECTURE_PHAGE.facteurG,
  point5: S.filter(l => l.aval < 0.05).length, avalMaxSphincter: Math.max(...S.map(l => l.aval)), temoinAuDessus: T.filter(l => l.aval >= 0.05).length,
  ticsHors: lignes.reduce((a, l) => a + l.ticsHors, 0), maxIota: Math.max(...lignes.map(l => l.max)), minIota: Math.min(...lignes.map(l => l.min)),
  mortsPhage: lignes.reduce((a, l) => a + l.mortsPhage, 0), pireMatiere: Math.max(...lignes.map(l => l.pireMatiere)),
  flux20Temoin: T.reduce((a, l) => a + l.flux20, 0) / T.length, flux20Sphincter: S.reduce((a, l) => a + l.flux20, 0) / S.length,
  ms: lignes.reduce((a, l) => a + l.ms, 0), seuil: PHAGE.seuil,
};
console.log(opts.json ? JSON.stringify(bilan) : Object.entries(bilan).map(([k, v]) => `${k} ${v}`).join(' ; '));
