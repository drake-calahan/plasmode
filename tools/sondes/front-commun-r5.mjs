// PLASMODE v2 — la sonde de jeu du lot R5 du J3 (le Front commun, J3-24 ; lot-r5.md cite ses chiffres), versée au dépôt
// par les décisions 78 (f) et 86 (j) du cahier du J3. Pour chaque graine, la scène à trois souches de J3-23 (a)
// (tests/aides/trois-souches.mjs, sceneTroisSouches : le joueur scripté, Azur et la vraie Carmin, décision 102 h), T tics,
// deux fois : avec le Front commun, et sans (la sonde remet monde.etatJ2.frontCommun.actif à 0 après chaque tic : aucune
// décision ne le voit actif ; rien d'autre ne change). Par partie : les décisions des rivales, les entrées et sorties du
// Front commun publiées et le premier tic d'entrée, les décisions prises sous le Front commun actif, la part du joueur et
// le seuil à la fin, les actions télégraphiées (Morsure, coupe étrangère, sort) sur le joueur et sur une autre rivale, les
// cellules des trois souches à la fin, le temps (ms, sous charge).
//
// (lot R9, décisions 116 a et 101 a) `--raids` : le lieu donne raids (desRonde 1 ; tests/aides/trois-souches.mjs, option
// raids) et la ligne compte les raids annoncés ; `--inerte` : le joueur n'est pas joué (son script ne soumet rien) : la scène
// où sa part reste sous le seuil, pour que le combat entre rivales s'éprouve encore (décision 116 a).
//
// Usage : node tools/sondes/front-commun-r5.mjs [--graines a-b] [--tics T] [--raids] [--inerte] [--json]
//   → une ligne par graine et par partie (front : true, puis false), puis une ligne de bilan. Code 2 sur un usage faux.
import { avancer } from '../../src/logique/monde.js';
import { GENRES_INTENTION as G } from '../../src/logique/trame-format.js';
import { PHASE_RIVALES } from '../../src/logique/rivales/rivale.js';
import { sceneTroisSouches } from '../../tests/aides/trois-souches.mjs';

const args = process.argv.slice(2);
const opts = { a: 1, b: 10, tics: 6000, json: false, raids: false, inerte: false };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.json = true;
  else if (a === '--raids') opts.raids = true;
  else if (a === '--inerte') opts.inerte = true;
  else if (a === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) { [opts.a, opts.b] = args[++k].split('-').map(Number); }
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else ok = false;
}
if (!ok || opts.a < 1 || opts.b < opts.a || opts.tics < 1) {
  console.error('usage : node tools/sondes/front-commun-r5.mjs [--graines a-b] [--tics T] [--raids] [--inerte] [--json]');
  process.exit(2);
}

const VISANT = new Set([G.morsure, G.coupeEtrangere, G.sort]);
function jouer(graine, front) {
  const t0 = performance.now();
  const { monde, script } = sceneTroisSouches({ graine, raids: opts.raids });
  const l = { graine, front, tics: opts.tics, decisions: 0, entrees: 0, sorties: 0, premiereEntree: -1, decisionsActif: 0, part: 0, seuil: 0,
    surJoueur: 0, surRivale: 0, morsuresSurRivale: 0, raids: 0, partMin: Infinity, partMax: -Infinity, cellules: null, ms: 0 };
  for (let t = 0; t < opts.tics; t++) {
    if (!opts.inerte) script.tic();
    const decide = monde.tic % 10 === PHASE_RIVALES;
    if (decide) {
      for (let o = 2; o <= 3; o++) if (monde.organismes[o].n > 0) { l.decisions++; if (monde.etatJ2.frontCommun.actif === 1) l.decisionsActif++; }
    }
    avancer(monde);
    for (const e of monde.evenements) {
      if (e.type === 'raidAnnonce') l.raids++;
      else if (e.type === 'frontCommun') { if (e.actif === 1) { l.entrees++; if (l.premiereEntree < 0) l.premiereEntree = e.tic; } else l.sorties++; }
      else if (e.type === 'telegraphe' && e.org >= 2 && VISANT.has(e.genre)) {
        if (e.cible === 1) l.surJoueur++;
        else if (e.cible >= 2) { l.surRivale++; if (e.genre === G.morsure) l.morsuresSurRivale++; }
      }
    }
    monde.evenements.length = 0;
    if (monde.etatJ2.frontCommun.seuil > 0) { const pt = monde.etatJ2.frontCommun.part; if (pt < l.partMin) l.partMin = pt; if (pt > l.partMax) l.partMax = pt; }
    if (!front) monde.etatJ2.frontCommun.actif = 0;
  }
  l.part = monde.etatJ2.frontCommun.part; l.seuil = monde.etatJ2.frontCommun.seuil;
  l.cellules = [1, 2, 3].map(o => monde.organismes[o].n);
  l.ms = Math.round(performance.now() - t0);
  return l;
}

const lignes = [];
for (let g = opts.a; g <= opts.b; g++) for (const front of [true, false]) {
  const l = jouer(g, front); lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `graine ${g}, ${front ? 'avec' : 'sans'} le Front commun : ${l.decisions} décisions, entrées ${l.entrees} (tic ${l.premiereEntree}), sorties ${l.sorties}, ${l.decisionsActif} sous le Front ; part ${l.part.toFixed(3)} / seuil ${l.seuil.toFixed(3)} ; sur le joueur ${l.surJoueur}, sur une rivale ${l.surRivale} (Morsures ${l.morsuresSurRivale}) ; cellules ${l.cellules} ; ${l.ms} ms`);
}
const somme = (f, c) => lignes.filter(l => l.front === f).reduce((t, l) => t + l[c], 0);
const b = {
  bilan: true, graines: opts.b - opts.a + 1, tics: opts.tics,
  grainesEntrees: lignes.filter(l => l.front && l.entrees > 0).length, raids: opts.raids, inerte: opts.inerte,
  raidsAvec: somme(true, 'raids'), partMaxAvec: Math.max(...lignes.filter(l => l.front).map(l => l.partMax)),
  decisionsActif: somme(true, 'decisionsActif'), decisions: somme(true, 'decisions'),
  surRivaleAvec: somme(true, 'surRivale'), surRivaleSans: somme(false, 'surRivale'),
  surJoueurAvec: somme(true, 'surJoueur'), surJoueurSans: somme(false, 'surJoueur'),
  morsuresSurRivaleAvec: somme(true, 'morsuresSurRivale'), morsuresSurRivaleSans: somme(false, 'morsuresSurRivale'),
  ms: lignes.reduce((t, l) => t + l.ms, 0),
};
console.log(opts.json ? JSON.stringify(b) : `bilan : ${JSON.stringify(b)}`);
