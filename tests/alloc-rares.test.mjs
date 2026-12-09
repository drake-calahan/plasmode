// Décision 66 du cahier du jalon 2 (§ 0.11), J2-43 b : « aucune fonction d'une fois par seconde ou par passe ne dépend de
// sa compilation (recompterGisement, releverGisements, …) ». Mesuré dans la fenêtre du cahier (tics 2 000 à 7 000, scènes
// contact et duelMiroir nourri, tools/alloc.mjs) : l'étape des gisements (tic ≡ 9) allouait 416 octets à chaque seconde
// jusqu'à ce que le moteur compile recompterGisement, vers le tic 2 700 (scène contact : 29 536 octets en 71 secondes), et
// la croissance allouait à presque chaque naissance (duelMiroir nourri : 507 naissances, 34 576 à 70 576 octets), parce
// que les fonctions appelées une fois par naissance (le gagnant d'une cellule, l'arbitrage de la naissance disputée, la
// révélation autour de la neuve et l'annonce d'un gisement) restent dans l'interpréteur, qui met en boîte chaque décimal
// qu'il lit ou calcule : une naissance est un événement rare, comme une seconde.
// Mesure : l'étape (gisements ou croissance) entourée de trois relevés du tas (le coût du relevé déduit), les compilations
// faites en tâche de fond installées hors de la fenêtre (%DisableOptimizationFinalization) ; on compte les appels de
// l'étape qui allouent sans avoir publié d'événement, après 2 000 tics de chauffe, sur 3 000 tics. L'étape est mesurée
// dès le premier tic, et comptée à partir du 2 001e (refonte du montage, 09/12 : la sonde de b80c38d ne mesurait qu'à
// partir du 2 001e, « if (!actif) return f(mm) » ; le relevé, neuf à ce tic, et le changement de chemin de la sonde
// coûtaient à eux seuls 2 624 octets à chacune des trois premières secondes mesurées, que l'étape soit sans reste ou non :
// voir docs/v2/j2/lot-corps.md, section « Décision 66 (09/12) »). Les drapeaux
// --turbo-filter=-f et --maglev-filter=-f interdisent aux deux compilateurs de compiler f : l'étape ne doit rien allouer
// même alors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const SONDE = (scene, etape) => `
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } = await import('./src/jeu/partie.js');
  const P = creerPartie(${scene === 'duelMiroir' ? "{ scene: 'duelMiroir', nourri: true }" : `{ scene: '${scene}' }`}, { graine: 1 }), m = mondeDe(P), A = { auDela: true };
  const tas = () => process.memoryUsage().heapUsed, T = new Float64Array(3);
  let actif = false, appels = 0, nonNuls = 0, octets = 0, avecEv = 0;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  for (const e of m.etapes) if (e.nom === '${etape}') {
    const f = e.fonction;
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { avecEv++; return; }
      if (x === x) { appels++; if (x > 0) { nonNuls++; octets += x; } }
    };
  }
  const pas = () => { avancerPartie(P, 1, A); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); };
  for (let t = 0; t < 2000; t++) pas();
  actif = true;
  let nees = 0; for (const o of m.organismes) if (o) nees -= o.etat.nees;
  for (let t = 0; t < 3000; t++) pas();
  for (const o of m.organismes) if (o) nees += o.etat.nees;
  console.log(JSON.stringify({ appels, nonNuls, octets, avecEv, nees }));
`;
function sonder(scene, etape, drapeaux = []) {
  const r = spawnSync(process.execPath, ['--allow-natives-syntax', ...drapeaux, '--input-type=module', '-e', SONDE(scene, etape)], { cwd: racine, encoding: 'utf8', timeout: 170000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
const interdire = f => f === null ? [] : [`--turbo-filter=-${f}`, `--maglev-filter=-${f}`];

for (const f of [null, 'recompterGisement', 'releverGisements']) {
  test(`décision 66 : l'étape des gisements n'alloue rien dans la fenêtre de J2-43 b (scène contact, tics 2 000 à 5 000)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const { appels, nonNuls, octets } = sonder('contact', 'gisements', interdire(f));
    assert.ok(appels >= 290, `${appels} secondes sans événement`);
    assert.equal(nonNuls, 0, `${nonNuls} secondes sur ${appels} allouent (${octets} octets en tout)`);
  });
}

for (const f of [null, 'gagnant', 'arbitrageNaissance', 'revelerAutour', 'annoncerGisement']) {
  test(`décision 66 : la croissance n'alloue rien aux naissances dans la fenêtre de J2-43 b (duelMiroir nourri, tics 2 000 à 5 000)${f ? ` même quand aucun compilateur ne compile ${f}` : ''}`, () => {
    const { appels, nonNuls, octets, nees } = sonder('duelMiroir', 'croissance', interdire(f));
    assert.ok(nees >= 200, `${nees} naissances dans la fenêtre`);
    assert.equal(nonNuls, 0, `${nonNuls} tics sur ${appels} allouent dans la croissance (${octets} octets en tout, ${nees} naissances)`);
  });
}
