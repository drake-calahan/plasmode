// J2-55 Touchers et J2-57 Corpus des gestes (cahier du jalon 2, § 2 G, § 6.1 ; lot I, tâche I2). La sélection du J2 étend
// la priorité dans l'aimant aux cibles neuves : épingle (la tienne, puis celle d'une rivale) > cœur > structure (la tienne,
// dans l'ordre de la Sélection, puis celle d'une autre souche) > cellule d'une rivale ; la loupe s'ouvre comme au J1, et
// choisit sous le doigt parmi toutes. Puis 1 000 touchers bruités de ± 12 px par écran (paysage 823 × 707, portrait
// 369 × 905), palier × 1 et loupe, sur les cibles des lieux 2 à 4 (tests/aides/touchers-j2.mjs), règle D13.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, GENRES_INTENTION, VIDE } from '../src/interface/lecteur-trame.js';
import { creerAlea } from '../src/logique/alea.js';
import { selectionner, selectionnerJ2, sousLeDoigt, memeCible, loupeOuverte } from '../src/interface/selection.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { regleD13 } from './aides/touchers.mjs';
import { toucherGraineJ2, vuesJ2, ciblesJ2, cameraJ2 } from './aides/touchers-j2.mjs';

const AIMANT = 14;
const TRONC = { numero: 7, t: 'tronc', cellules: segment(52, 52, 66, 52) };
const CORPS = [...segment(52, 52, 66, 52), [52, 51], [52, 53], [51, 52], [53, 51], [53, 53]];
const AZUR = [...segment(70, 60, 82, 60), ...segment(70, 61, 82, 61)].map(([x, y]) => [x, y, 2]);
const vueJ2 = (o = {}) => creerLecteur().lire(trameEveil({
  corps: CORPS, etrangers: AZUR, structures: [TRONC], epingles: o.epingles ?? [{ numero: 3, x: 60, y: 40 }],
  j2: {
    souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, -1, 1, AZUR.length, 5000, 2000]],
    structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 60, coderEtat(false, 6), 0, 1000, 0, 5]],
    intentionsAutres: o.rivales ?? [[2, GENRES_INTENTION.appelEtendue, 61, 41, 0, -1]],
    mercisCicatrices: [[VIDE, 0, 0, 0]],
  },
}));
const genres = sel => sel.candidats.map(c => c.genre);

test('sélection J2 : épingle (la tienne, puis celle d\'une rivale) > cœur > structure > structure d\'une autre souche > cellule d\'une rivale', () => {
  const v = vueJ2();
  // entre ton épingle (60, 40) et celle d'Azur (61, 41) : la tienne d'abord, même un peu plus loin
  assert.deepEqual(genres(selectionnerJ2(v, 61.2, 41.2, 7.07, AIMANT)), ['epingle', 'epingleRivale']);
  // l'épingle d'Azur passe avant ton cœur
  const w = vueJ2({ epingles: [], rivales: [[2, GENRES_INTENTION.morsure, 53, 52, 1, 400]] });
  assert.deepEqual(genres(selectionnerJ2(w, 52.9, 52.6, 7.07, AIMANT)).slice(0, 2), ['epingleRivale', 'coeur']);
  // sur le Pont d'Azur, qui est fait de cellules d'Azur : la structure, puis la cellule
  assert.deepEqual(genres(selectionnerJ2(v, 75.5, 60.5, 7.07, AIMANT)), ['structureAutre', 'rivale']);
  const pont = selectionnerJ2(v, 75.5, 60.5, 7.07, AIMANT).candidats[0];
  assert.deepEqual([pont.org, pont.numero, pont.x, pont.y, pont.nx, pont.ny], [2, 9, 75, 60, 0, 1]);
  // une cellule d'Azur loin du pont : la rivale, avec la cellule la plus proche du doigt
  const r = selectionnerJ2(v, 80.6, 61.4, 7.07, AIMANT).candidats;
  assert.deepEqual([r.length, r[0].genre, r[0].org, r[0].x, r[0].y], [1, 'rivale', 2, 80, 61]);
  // le J1 ne voit rien de tout cela
  assert.deepEqual(genres(selectionner(v, 80.6, 61.4, 7.07, AIMANT)), []);
});

test('sélection J2 : une cellule d\'une rivale est dans l\'aimant à 14 px au plus du doigt, quel que soit le palier', () => {
  const v = vueJ2();
  // à 3 cellules sous Azur (y 61) : 11 px au palier × 1 du portrait (3,69 px), dans l'aimant ; 44 px à 14,76 px, dehors
  assert.deepEqual(genres(selectionnerJ2(v, 78.5, 65, 3.69, AIMANT)), ['rivale']);
  assert.deepEqual(genres(selectionnerJ2(v, 78.5, 65, 14.76, AIMANT)), []);
  // à la souris (3 px), il faut être sur la cellule ou à 3 px au plus (0,5 cellule sous Azur : 3,5 px, dehors)
  assert.deepEqual(genres(selectionnerJ2(v, 78.5, 62.5, 7.07, 3)), []);
  assert.deepEqual(genres(selectionnerJ2(v, 78.5, 61.9, 7.07, 3)), ['rivale']);
});

test('sélection J2 : la loupe choisit sous le doigt parmi les cibles neuves', () => {
  const v = vueJ2(), E3 = 3 * 3.69;
  assert.equal(loupeOuverte(selectionnerJ2(v, 75.5, 60.5, 3.69, AIMANT), 3.69), true, 'Pont et cellule d\'Azur : deux candidats sous 8 px');
  const sur = (x, y) => sousLeDoigt(v, x, y, E3, AIMANT, { j2: true }).choisi;
  assert.equal(sur(75.5, 60.5).genre, 'structureAutre', 'le doigt sur la puce');
  assert.deepEqual([sur(78.5, 61.5).genre, sur(78.5, 61.5).x], ['rivale', 78], 'le doigt sur une cellule d\'Azur à 3 cellules de la puce');
  assert.equal(sur(61.5, 41.5).genre, 'epingleRivale');
  assert.equal(sousLeDoigt(v, 80.5, 70.5, E3, AIMANT, { j2: true }).choisi, null, 'le sol');
});

test('sélection J2 : memeCible compare les cibles neuves par leur souche et leur identité', () => {
  assert.equal(memeCible({ genre: 'rivale', org: 2, x: 1, y: 1 }, { genre: 'rivale', org: 2, x: 5, y: 5 }), true);
  assert.equal(memeCible({ genre: 'rivale', org: 2 }, { genre: 'rivale', org: 3 }), false);
  assert.equal(memeCible({ genre: 'structureAutre', org: 2, numero: 9 }, { genre: 'structureAutre', org: 2, numero: 9, rang: 4 }), true);
  assert.equal(memeCible({ genre: 'structureAutre', org: 2, numero: 9 }, { genre: 'structureAutre', org: 3, numero: 9 }), false);
  assert.equal(memeCible({ genre: 'epingleRivale', org: 2, rang: 0 }, { genre: 'epingleRivale', org: 2, rang: 0 }), true);
  assert.equal(memeCible({ genre: 'epingleRivale', org: 2, rang: 0 }, { genre: 'epingle', numero: 0 }), false);
});

test('J2-55 : les états fabriqués — des cibles de chaque genre, aux deux écrans', () => {
  for (const ecran of ['paysage', 'portrait']) {
    const { camera, d } = cameraJ2(ecran), vus = new Set();
    assert.ok(Math.abs(camera.echelle - (ecran === 'paysage' ? 7.07 : 3.69)) < 0.01, `${ecran} : palier × 1`);
    for (const e of vuesJ2(1)) for (const c of ciblesJ2(e.etat, d)) vus.add(c.genre === 'lame' ? `lame ${c.sur}` : c.genre);
    for (const g of ['epingle', 'epingleRivale', 'structure', 'structureAutre', 'rivale', 'lame structure', 'lame pont', 'carte', 'cran']) assert.ok(vus.has(g), `${ecran} : ${g}`);
  }
});

const SEUIL = 0.95, pc = x => `${(100 * x).toFixed(1)} %`;
const mesures = {};
function mesurer(ecran) {
  if (mesures[ecran]) return mesures[ecran];
  const total = { n: 0, ouvre: 0, atteint: 0, loupes: 0, mauvaisType: 0, parGenre: {}, nonAtteints: [] };
  const r = regleD13(g => {
    const b = toucherGraineJ2(g, creerAlea(1000 + g), ecran);
    for (const k of ['n', 'ouvre', 'atteint', 'loupes', 'mauvaisType']) total[k] += b[k];
    for (const [genre, v] of Object.entries(b.parGenre)) { const t = total.parGenre[genre] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 }; for (const k in v) t[k] += v[k]; }
    total.nonAtteints.push(...b.echecs.filter(e => !e.atteint).map(e => ({ graine: g, ...e })));
    return { n: b.n, s: b.ouvre };
  }, SEUIL);
  return (mesures[ecran] = { r, total });
}

for (const ecran of ['paysage', 'portrait']) {
  test(`J2-55 : 1 000 touchers bruités de ± 12 px en ${ecran}, palier × 1 et loupe — au moins 95 % ouvrent la cible (D13), 100 % par la puce ou la loupe`, t => {
    const { r, total } = mesurer(ecran);
    t.diagnostic(`${ecran} : touchers ${r.n} (graines 1 à ${r.graines}) : ouvrent ${r.s} (${pc(r.part)}), Wilson [${r.intervalle.map(x => x.toFixed(4)).join(', ')}], ${r.verdict} ; atteintes ${total.atteint} ; loupes ${total.loupes}`);
    for (const [genre, v] of Object.entries(total.parGenre)) t.diagnostic(`  ${genre} : ${v.ouvre}/${v.n} ouvrent, ${v.atteint}/${v.n} atteintes, ${v.loupes} loupes`);
    for (const e of total.nonAtteints.slice(0, 20)) t.diagnostic(`  non atteinte : graine ${e.graine}, instant ${e.instant}, ${e.cible.genre}, bruit (${e.bx.toFixed(1)}, ${e.by.toFixed(1)}), obtenu ${e.type}`);
    assert.equal(r.verdict, 'passe', `part ${r.part}`);
    assert.equal(total.atteint, total.n, '100 % par la puce ou la loupe');
    if (ecran === 'portrait') assert.ok(total.loupes > 0, 'la loupe a servi');
  });
}

test('J2-57 : moins de 2 % des gestes de J2-55 donnent un résultat d\'un autre type que le voulu (D13 sur la part juste, seuil 0,98)', t => {
  for (const ecran of ['paysage', 'portrait']) {
    const r = regleD13(g => { const b = toucherGraineJ2(g, creerAlea(2000 + g), ecran); return { n: b.n, s: b.n - b.mauvaisType }; }, 0.98);
    t.diagnostic(`${ecran} : ${r.n - r.s} gestes d'un autre type sur ${r.n} (${pc(1 - r.part)}), ${r.verdict}`);
    assert.equal(r.verdict, 'passe', `${ecran} : part juste ${r.part}`);
  }
});
