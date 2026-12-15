// Décision 134 du cahier du J3 (§ 0.27 ; lot R9b) : le calcul du candidat raid de Carmin est réécrit (J3-23 b), « résultats
// de décision identiques sur les graines 1 à 10 (essai d'égalité d'abord) ».
//   (1) Égalité du choix : à chaque appel de candidatRaid, le pont retenu, sa cellule, les gisements de son côté isolé
//       (dans l'ordre) et leur nombre égalent ceux que rend la sélection du lot R9 recopiée à part (tests/aides/
//       raid-cout.mjs, choixReference : la recherche depuis les cœurs, pont ôté, puis toute la liste) ; sur la scène
//       dessinée de perf --rivales --raid (22 Ponts), graines 1 à 10, et sur sceneRaid (de base, tenue, deux ponts),
//       graines 1 à 10, à chaque tic de décision jusqu'au tic 700. (Lot R9c, décision 139 c : la sélection recopiée suit
//       aussi la règle « un cœur dans l'anneau reste du côté relié » ; forme d'avant : le seul calcul du lot R9, qui
//       comptait tout le corps isolé quand le cœur était dans l'anneau, comme à la graine 2 de deux ponts au tic 422.)
//   (2) Égalité des décisions : sur la scène dessinée, graines 1 à 10, les dix premières décisions de Carmin
//       (deciderRivale, état remis comme perf.mjs le fait) égalent celles relevées au code du lot R9 (1a822dd, la tête de
//       j3 avant ce lot) dans tests/donnees/decisions-raid-r9b.json.
//   (3) Coût : sur la scène dessinée, graine 1, un appel de candidatRaid parcourt au plus 25 000 cellules pour les côtés
//       isolés (monde.travail.raid.visites ; le calcul du lot R9 en parcourt plus de 200 000 : deux passes sur les 5 000
//       cellules du joueur par Pont, 22 Ponts).
//   (4) (ajouté après le code de la décision 134, qui passait (1) à (3) en rangeant ses rangs d'arbre dans T.gp, le
//       tableau des gains de la Poussée du raid : la valeur du candidat changeait sans que le choix change) Égalité des
//       sorties : ce que rend candidatRaid (épingle, cellule du pont, prix, gains par nutriment) égale, à chaque appel,
//       le relevé du code du lot R9 (1a822dd) dans tests/donnees/sorties-raid-r9b.json (aide sortiesRaid : scène
//       dessinée au tic 2, sceneRaid de base et à deux ponts à chaque décision jusqu'au tic 700, graines 1 à 10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancer } from '../src/logique/monde.js';
import { sceneRaid } from '../src/logique/scenes.js';
import { candidatRaid } from '../src/logique/rivales/carmin.js';
import { nouveauCandidat, preparerEstimateurs, invaliderEstimateurs } from '../src/logique/rivales/estimateurs.js';
import { sceneRivalesRaid, choixReference, decisionsCarmin, sortiesRaid } from './aides/raid-cout.mjs';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// candidatRaid et la référence sur le même état ; rend [obtenu, attendu]
function comparer(monde, r) {
  const sortie = nouveauCandidat(), g = new Float64Array(5);
  preparerEstimateurs(monde, r);
  let existe, ref;
  try {
    existe = candidatRaid(monde, r, sortie, g, 3);
    ref = choixReference(monde);
  } finally { invaliderEstimateurs(monde); }
  const ch = monde.travail.raid ? monde.travail.raid.choix : null;
  const obtenu = existe ? { pont: ch.pont, cellulePont: ch.cellulePont, nGis: ch.nGis, gis: Array.from(ch.gis).slice(0, ch.nGis) } : null;
  return [obtenu, ref.pont < 0 ? null : ref, existe];
}

test('décision 134 (1) : le choix du candidat raid égale celui du lot R9, scène de perf --rivales --raid, graines 1 à 10', { timeout: 300000 }, () => {
  for (const g of GRAINES) {
    const { monde, carmin } = sceneRivalesRaid({ graine: g });
    monde.tic = 2;
    const [o, a] = comparer(monde, carmin.id);
    assert.ok(a !== null, `graine ${g} : un pont retenu par la référence`);
    // (l'épingle peut manquer : candidatRaid rend faux sans elle ; la référence ne la cherche pas)
    if (o !== null) assert.deepEqual(o, a, `graine ${g}`);
  }
});

test('décision 134 (1) : le choix du candidat raid égale celui du lot R9 à chaque décision de sceneRaid (de base, tenue, deux ponts), graines 1 à 10', { timeout: 600000 }, () => {
  let n = 0;
  for (const g of GRAINES) for (const o of [{}, { tenu: true }, { deuxPonts: true }]) {
    const { monde, carmin } = sceneRaid({ graine: g, ...o });
    while (monde.tic < 700) {
      if (monde.tic % 10 === 2 && carmin.etatJ2.raid.phase === 0) {
        const [ob, at] = comparer(monde, carmin.id);
        if (ob !== null || at !== null) { n++; if (ob !== null) assert.deepEqual(ob, at, `graine ${g} ${JSON.stringify(o)} tic ${monde.tic}`); }
      }
      avancer(monde); monde.evenements.length = 0;
    }
  }
  assert.ok(n >= 300, `${n} choix comparés`);
});

test('décision 134 (2) : les décisions de Carmin égalent celles du code du lot R9 (scène de perf --rivales --raid, graines 1 à 10)', { timeout: 300000 }, () => {
  const attendu = JSON.parse(readFileSync(new URL('./donnees/decisions-raid-r9b.json', import.meta.url), 'utf8'));
  for (const g of GRAINES) assert.deepEqual(decisionsCarmin(g), attendu[String(g)], `graine ${g}`);
});

test('décision 134 (3) : un appel de candidatRaid parcourt au plus 25 000 cellules pour les côtés isolés (scène de perf, 22 Ponts)', { timeout: 120000 }, () => {
  const { monde, carmin } = sceneRivalesRaid({ graine: 1 });
  monde.tic = 2;
  const [o] = comparer(monde, carmin.id);
  assert.ok(o !== null, 'un candidat raid');
  const v = monde.travail.raid.visites;
  assert.ok(Number.isInteger(v) && v > 0 && v <= 25000, `cellules parcourues : ${v}`);
});

test('décision 134 (4) : ce que rend candidatRaid (épingle, prix, gains) égale le relevé du code du lot R9 (scène dessinée, sceneRaid de base et à deux ponts, graines 1 à 10)', { timeout: 300000 }, () => {
  const attendu = JSON.parse(readFileSync(new URL('./donnees/sorties-raid-r9b.json', import.meta.url), 'utf8'));
  let n = 0;
  for (const g of GRAINES) {
    const l = sortiesRaid(g);
    assert.deepEqual(l, attendu[String(g)], `graine ${g}`);
    n += l.filter(x => x !== null).length;
  }
  assert.ok(n >= 100, `${n} sorties comparées`);
});


// (5) (ajouté après la mutation B3 de tools/sondes/mutations-r9b.mjs, qui survivait aux essais (1) à (4) : aucune scène
//     n'y avait de cellule du joueur hors de l'arbre des cœurs) Une région du joueur coupée de ses cœurs avant tout pont
//     ôté (les cellules d'un Pont retirées du corps, sur la scène dessinée) : ses cellules sur un gisement comptent dans
//     le côté isolé de chaque autre pont, comme au lot R9 ; le choix et ses gisements égalent ceux de la référence.
test('décision 134 (5) : une région coupée des cœurs (un Pont retiré) compte dans le côté isolé des autres ponts, comme la référence (scène dessinée, graines 1 à 10)', async () => {
  const { retirer } = await import('../src/logique/monde.js');
  const { lireStructures } = await import('../src/logique/structures/index.js');
  let n = 0;
  for (const g of GRAINES) {
    const { monde, carmin, joueur } = sceneRivalesRaid({ graine: g });
    monde.tic = 2;
    const S = [], ns = lireStructures(monde, joueur, S);
    const P = S.slice(0, ns).find(p => p.type === 'pont' && p.a.isole >= 1 && p.nCellules > 0);
    for (const c of Array.from(P.cellules.subarray ? P.cellules.subarray(0, P.nCellules) : P.cellules.slice(0, P.nCellules))) if (monde.proprio[c] === joueur.id) retirer(monde, c);
    const [o, a] = comparer(monde, carmin.id);
    assert.ok(a !== null, `graine ${g} : un pont retenu par la référence`);
    if (o === null) continue;
    assert.deepEqual(o, a, `graine ${g}`);
    assert.ok(monde.travail.raid.nhors > 0, `graine ${g} : des cellules sur un gisement hors de l'arbre (${monde.travail.raid.nhors})`);
    n++;
  }
  assert.ok(n >= 5, `${n} graines comparées`);
});
