// J3-38 Matière exacte et déterminisme des actes des rivales (cahier du J3, partie 2 § 4 ; § 17 du modèle, « Test »).
// (a) Matière exacte, à la tolérance de J3-10 (écart relatif ≤ 1e-12 à chaque tic, pour chaque k), pendant un Troc, un
// Troc proposé accepté, un Tribut, une fusion, un raid entier, 600 tics de Phage avec morts, et 600 tics de sucre du
// Lichen ; graines 1 à 10. Le critère suit chaque lot (R4, R6, R7, R8), et R9 les rejoue tous.
// Lot R4 : le cas « 600 tics de Phage avec morts » (scenePhage, avec et sans Sphincter fermé). Les autres cas viennent avec
// leurs lots ; le sucre du Lichen a son essai au lot R3 (tests/lichen.test.mjs, J3-21 (2), une graine, 300 tics) et sera
// rejoué ici par R9.
// Lot R9 (rejeu de R4 à R8 ; décision 131 b) : le Troc, le Troc proposé accepté, le Tribut (sur la scène de J3-29 (5),
// sceneTroc), la fusion (la scène de tests/fusion.test.mjs, refaite ici), le raid entier (sceneRaid, tests/aides/raid.mjs)
// et 600 tics de sucre du Lichen (sceneLichen, lumière 1), graines 1 à 10. Chaque cas vérifie que l'acte a lieu (son
// événement), puis la matière à chaque tic sur 120 tics après lui (600 pour le sucre, le raid entier pour le raid).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, soumettre } from '../src/logique/monde.js';
import { scenePhage, sceneLichen } from '../src/logique/scenes.js';
import { naitre } from '../src/logique/corps.js';
import { trocRendu } from '../src/logique/troc.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { sceneTroc, poserTresor, troc, NOTIONS_TROC } from './aides/troc.mjs';
import { jouerRaid } from './aides/raid.mjs';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// joue n tics ; rend le pire écart relatif de matière (par nutriment) à m0, et les événements vus
function suivre(monde, m0, n) {
  let pire = 0; const evs = [];
  for (let t = 0; t < n; t++) {
    const a = monde.evenements.length;
    avancer(monde);
    for (let b = a; b < monde.evenements.length; b++) evs.push(monde.evenements[b]);
    for (let k = 0; k < m0.length; k++) pire = Math.max(pire, Math.abs(matiere(monde, k) - m0[k]) / m0[k]);
  }
  return { pire, evs };
}
const mat = monde => Array.from({ length: monde.K }, (_, k) => matiere(monde, k));

test('J3-38 (a, Phage) : 600 tics de Phage avec morts, matière exacte à 1e-12 en relatif à chaque tic et pour chaque k (graines 1 à 10, avec et sans Sphincter)', () => {
  for (let g = 1; g <= 10; g++) for (const sphincter of [false, true]) {
    const { monde } = scenePhage({ graine: g, sphincter });
    const depart = [matiere(monde, 0), matiere(monde, 1)];
    let pire = 0, morts = 0;
    for (let t = 0; t < 600; t++) {
      avancer(monde);
      for (let k = 0; k < 2; k++) pire = Math.max(pire, Math.abs(matiere(monde, k) - depart[k]) / depart[k]);
      for (const e of monde.evenements) if (e.type === 'mortPhage') morts += e.cellules;
      monde.evenements.length = 0;
    }
    assert.ok(morts >= 3, `graine ${g}, Sphincter ${sphincter} : des morts du Phage (${morts})`);
    assert.ok(pire <= 1e-12, `graine ${g}, Sphincter ${sphincter} : écart relatif de matière ${pire}`);
    // (ajout après contre-r4.md, m3 : avec 1e7 S par case de gisement, la matière de S au départ valait 30 000 086,4 et
    // l'écart relatif de 1e-12 laissait passer 3e-5 S, et une fuite de 1e-9 S par tic ; l'écart se rapporte à une
    // matière à l'échelle de la scène)
    for (let k = 0; k < 2; k++) assert.ok(depart[k] <= 1000, `graine ${g}, Sphincter ${sphincter}, k ${k} : matière de départ ${depart[k]} (au plus 1 000, sinon l'écart relatif est dilué)`);
  }
});

test('J3-38 (a, Troc, lot R9) : un Troc du joueur, puis 120 tics, matière exacte à chaque tic (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const { monde, joueur, lichen } = sceneTroc({ graine: g });
    for (let t = 0; t < 20; t++) avancer(monde);
    poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
    const y = trocRendu(monde, 2, 1, 20, 0), m0 = mat(monde);
    assert.ok(y >= 1, `graine ${g} : y ${y}`);
    soumettre(monde, troc(1, 20, 0, y));
    const r = suivre(monde, m0, 120);
    assert.equal(r.evs.filter(e => e.type === 'troc').length, 1, `graine ${g} : un Troc`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
});

// (Écart du lot R9, lot-r9.md : la partie épinglée de troc-propose.test.mjs ne donne une proposition en 1 800 tics qu'aux
// graines 1, 2, 3, 4, 6 et 9 ; aux graines 5, 7, 8 et 10, aucune en 5 400 tics, mesuré. Le cas est joué sur chaque graine
// qui en donne une, et l'essai exige les six.)
test('J3-38 (a, Troc proposé accepté, lot R9) : la proposition d\'Azur acceptée, puis 120 tics, matière exacte à chaque tic (graines 1 à 10 qui en donnent une)', () => {
  let vues = 0;
  for (const g of GRAINES) {
    // la partie épinglée de troc-propose.test.mjs (joueur [50 ; 60,5], rivale [110 ; 0]) jusqu'à la proposition ; puis plus
    // rien n'est épinglé (l'épinglage pose de la matière) et accepter est soumis au tic suivant
    const { monde, joueur, lichen } = sceneTroc({ souche: 2, graine: g });
    let prop = null;
    while (prop === null && monde.tic < 1800) {
      poserTresor(joueur, 0, [50, 60.5]); poserTresor(lichen, 0, [110, 0]);
      const a = monde.evenements.length; avancer(monde);
      prop = monde.evenements.slice(a).find(e => e.type === 'trocPropose') ?? null;
    }
    if (prop === null) continue;
    vues++;
    const m0 = mat(monde);
    soumettre(monde, { type: 'accepter', org: 1, rivale: 2 });
    const r = suivre(monde, m0, 120);
    assert.equal(r.evs.filter(e => e.type === 'troc').length, 1, `graine ${g} : un Troc accepté (${JSON.stringify(r.evs.filter(e => e.type === 'refus'))})`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
  assert.ok(vues >= 6, `${vues} graines avec une proposition (6 attendues : 1, 2, 3, 4, 6, 9)`);
});

// Décision 135 (b) du cahier du J3 (lot R9c) : une scène qui donne un Troc proposé à chaque graine (sceneTrocPropose,
// tests/aides/troc.mjs : les réserves de P d'Azur vidées avant le premier tic). L'essai ci-dessus reste tel quel (6 graines
// sur 10, la partie épinglée de troc-propose.test.mjs) ; celui-ci exige les 10.
test('J3-38 (a, Troc proposé accepté), décision 135 (b) : sur sceneTrocPropose, une proposition d\'Azur à chaque graine 1 à 10, acceptée, puis 120 tics, matière exacte à chaque tic', async () => {
  const A = await import('./aides/troc.mjs');
  assert.equal(typeof A.sceneTrocPropose, 'function', 'sceneTrocPropose (tests/aides/troc.mjs)');
  let vues = 0;
  for (const g of GRAINES) {
    const { monde, joueur, lichen } = A.sceneTrocPropose({ graine: g });
    let prop = null;
    while (prop === null && monde.tic < 1800) {
      poserTresor(joueur, 0, [50, 60.5]); poserTresor(lichen, 0, [110, 0]);
      const a = monde.evenements.length; avancer(monde);
      prop = monde.evenements.slice(a).find(e => e.type === 'trocPropose') ?? null;
    }
    assert.ok(prop !== null, `graine ${g} : une proposition en 1 800 tics`);
    vues++;
    const m0 = mat(monde);
    soumettre(monde, { type: 'accepter', org: 1, rivale: 2 });
    const r = suivre(monde, m0, 120);
    assert.equal(r.evs.filter(e => e.type === 'troc').length, 1, `graine ${g} : un Troc accepté (${JSON.stringify(r.evs.filter(e => e.type === 'refus'))})`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
  assert.equal(vues, 10);
});

test('J3-38 (a, Tribut, lot R9 ; décision 131 b) : deux Tributs sur la scène de J3-29 (5), puis 120 tics, matière exacte à chaque tic (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const { monde, joueur, lichen } = sceneTroc({ graine: g, notions: [...NOTIONS_TROC, 'tribut', 'pacte'] });
    for (let t = 0; t < 20; t++) avancer(monde);
    poserTresor(lichen, 0, [0, 0]); poserTresor(joueur, 0, [40, 30]);
    const m0 = mat(monde);
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 20 });
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 0, x: 40 });
    const r = suivre(monde, m0, 120);
    assert.equal(r.evs.filter(e => e.type === 'tribut').length, 2, `graine ${g} : deux Tributs`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
});

test('J3-38 (a, fusion, lot R9) : la fusion du joueur avec le Lichen, puis 120 tics, matière exacte à chaque tic (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    // la scène de tests/fusion.test.mjs (sceneTroc, notion fusionner, les deux cellules du lien (47, 14) et (47, 16) nées
    // au joueur), conditions posées comme son « pret » : Humeur +5, contactAmi au seuil
    const { monde, joueur, lichen } = sceneTroc({ graine: g, notions: [...NOTIONS_TROC, 'fusionner'] }), L = monde.L;
    for (const [x, y] of [[47, 14], [47, 16]]) assert.ok(naitre(monde, joueur, y * L + x, 0.6));
    lichen.humeur[0] = 5; lichen.etatJ2.contactAmi = DONNEES_RIVALES.fusion.contactAmi;
    const m0 = mat(monde);
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'fusionner' });
    const r = suivre(monde, m0, 120);
    assert.equal(r.evs.filter(e => e.type === 'fusion').length, 1, `graine ${g} : une fusion (${JSON.stringify(r.evs.filter(e => e.type === 'refus'))})`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
});

test('J3-38 (a, raid, lot R9) : un raid entier (t_A à t_A + 420), matière exacte à chaque tic (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const R = jouerRaid({ graine: g, sonde: false });
    assert.ok(R.tA >= 0 && R.fini === R.tA + 420, `graine ${g} : un raid entier`);
    let pire = 0;
    for (let t = 0; t <= R.fini; t++) for (let k = 0; k < 2; k++) pire = Math.max(pire, Math.abs(R.mat[k][t] - R.depart[k]) / R.depart[k]);
    assert.ok(pire <= 1e-12, `graine ${g} : écart relatif ${pire}`);
  }
});

test('J3-38 (a, sucre du Lichen, lot R9) : 600 tics de sucre de lumière, matière exacte à chaque tic (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const { monde } = sceneLichen({ graine: g, lumiere: 1 });
    const m0 = mat(monde), r = suivre(monde, m0, 600);
    assert.ok(monde.apporte[0] > 0, `graine ${g} : du sucre apporté (${monde.apporte[0]})`);
    assert.ok(r.pire <= 1e-12, `graine ${g} : écart relatif ${r.pire}`);
  }
});
