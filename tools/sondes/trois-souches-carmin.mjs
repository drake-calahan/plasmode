// PLASMODE v2 — sonde du lot R2 du J3 (lot-r2.md § 4), versée au dépôt par les décisions 78 (f) et 86 (j) du cahier du
// J3. La scène à trois souches de J3-23 (a) (tests/aides/trois-souches.mjs, sceneTroisSouches, lot R1) pose Carmin par
// le seul drapeau etatJ2 (souche 3, rivale) : depuis le lot R2, elle y a le trésor sans plafond mais bat à 60 tics.
// Cette sonde joue la même scène avec la vraie Carmin (marquerRivale, pouls de 30 tics, posé au tic 0 : le premier
// battement de son cœur est au tic 0 quelle que soit la période, placerCoeur) et compte, par position de la goutte de
// Carmin et par graine, ce que l'assertion de l'essai « 6 000 tics à trois souches » demande : au moins une Morsure d'une
// rivale sur l'autre, et les trois souches vivantes à la fin.
//
// Usage : node tools/sondes/trois-souches-carmin.mjs [--tics T] [--graines a-b] [--positions x,y;x,y;…] [--json]
//   Défauts : 6 000 tics, graine 1, la position de l'essai (87, 68). Une ligne par (position, graine), puis un bilan.
//   Code 2 sur un usage faux.
import { avancer } from '../../src/logique/monde.js';
import { GENRES_INTENTION as G } from '../../src/logique/trame-format.js';
import { PHASE_RIVALES } from '../../src/logique/rivales/rivale.js';
import { marquerRivale, SOUCHE_CARMIN } from '../../src/logique/rivales/carmin.js';
import { sceneTroisSouches } from '../../tests/aides/trois-souches.mjs';

const args = process.argv.slice(2);
const opts = { tics: 6000, graines: [1, 1], positions: [[87, 68]], json: false };
const usage = m => { console.error(`trois-souches-carmin : ${m}\nusage : node tools/sondes/trois-souches-carmin.mjs [--tics T] [--graines a-b] [--positions x,y;x,y;…] [--json]`); process.exit(2); };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--json') opts.json = true;
  else if (v === '--tics') { const t = Number(args[++a]); if (!(Number.isInteger(t) && t >= 1)) usage('tics : un entier ≥ 1'); opts.tics = t; }
  else if (v === '--graines') { const m = /^(\d+)-(\d+)$/.exec(args[++a] ?? ''); if (!m || +m[1] < 1 || +m[2] < +m[1]) usage('graines a-b (1 ≤ a ≤ b)'); opts.graines = [+m[1], +m[2]]; }
  else if (v === '--positions') {
    const p = (args[++a] ?? '').split(';').map(s => s.split(',').map(Number));
    if (p.length === 0 || !p.every(q => q.length === 2 && q.every(n => Number.isInteger(n) && n > 0 && n < 119))) usage('positions x,y;x,y (entiers de 1 à 118)');
    opts.positions = p;
  } else usage(`option inconnue ${v}`);
}

function jouer(graine, cx, cy) {
  const { monde, carmin, script } = sceneTroisSouches({ graine, cx, cy });
  marquerRivale(carmin, SOUCHE_CARMIN);
  const l = { graine, cx, cy, periodeCarmin: carmin.P.periodePouls, decisions: 0, morsuresSurRivale: 0, sortsSurRivale: 0, coupesSurRivale: 0, cellules: null };
  for (let t = 0; t < opts.tics; t++) {
    script.tic();
    const decide = monde.tic % 10 === PHASE_RIVALES;
    avancer(monde);
    if (!decide) continue;
    const s = monde.travail.decisionRivale;
    for (let o = 2; o <= 3; o++) {
      const org = monde.organismes[o];
      if (!org || org.n === 0) continue;
      l.decisions++;
      const b = 8 * o, genre = s[b], cible = s[b + 3];
      if (cible === 1 || cible <= 0) continue;
      if (genre === G.morsure) l.morsuresSurRivale++;
      else if (genre === G.sort) l.sortsSurRivale++;
      else if (genre === G.coupeEtrangere) l.coupesSurRivale++;
    }
  }
  l.cellules = [1, 2, 3].map(o => monde.organismes[o].n);
  l.assertion = l.morsuresSurRivale >= 1 && l.cellules.every(n => n > 0);
  return l;
}

const lignes = [];
for (const [cx, cy] of opts.positions) for (let g = opts.graines[0]; g <= opts.graines[1]; g++) {
  const l = jouer(g, cx, cy); lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `(${cx}, ${cy}) graine ${g} : ${l.decisions} décisions, Morsures ${l.morsuresSurRivale}, sorts ${l.sortsSurRivale}, coupes ${l.coupesSurRivale} sur une rivale ; cellules ${l.cellules.join(', ')} ; assertion ${l.assertion ? 'tenue' : 'non tenue'}`);
}
const bilan = { bilan: true, parties: lignes.length, tics: opts.tics, assertionTenue: lignes.filter(l => l.assertion).length, avecMorsureSurRivale: lignes.filter(l => l.morsuresSurRivale > 0).length, carminMorte: lignes.filter(l => l.cellules[2] === 0).length };
console.log(opts.json ? JSON.stringify(bilan) : `bilan : ${JSON.stringify(bilan)}`);
