// La sélection du J1 (cahier du J1, § 6.3 ; B1) : les candidats d'un toucher dans l'aimant (épingle > cœur > structure dont
// l'empreinte a une cellule à 1,5 cellule au plus du toucher, les structures dans l'ordre de la Sélection), la cible d'un
// Appel (gisement révélé ou étendue), la loupe de sélection, le départ d'un glisser depuis le corps ; puis J1-18, les
// touchers bruités de ± 12 px sur les cibles d'Éveil au palier × 1, loupe comprise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerAlea } from '../src/logique/alea.js';
import {
  selectionner, cibleAppel, loupeOuverte, surCorps, rayonCoeur, memeCible, sousLeDoigt, RAYON_EPINGLE, PORTEE_STRUCTURE, ECHELLE_LOUPE,
  PUCES, ligneStructure,
} from '../src/interface/selection.js';
import { trameEveil, segment, etatsEveil, ticInstant } from './aides/eveil-trame.mjs';
import { toucherGraine, regleD13, wilson, cameraTouchers, ciblesDe } from './aides/touchers.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const E = 7.07, AIMANT = 14;   // le palier × 1 à 823 × 707, l'aimant du doigt
const lire = o => creerLecteur().lire(trameEveil(o));
const resume = sel => sel.candidats.map(c => c.genre === 'structure' ? `structure ${c.numero}` : c.genre === 'epingle' ? `épingle ${c.numero}` : `cœur ${c.rang}`);
// un monde : la goutte au centre, une épingle sur le sol en (60, 40), le cœur en (52, 52), un Tronc de (52, 52) à (66, 52)
// et un Delta près de F1
const TRONC = { numero: 7, t: 'tronc', cellules: segment(52, 52, 66, 52) };
const DELTA = { numero: 9, t: 'delta', cellules: [[64, 50], [65, 50], [66, 51], [66, 52], [66, 53], [65, 54], [64, 54]] };
const corps = [...segment(52, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53]];
const monde = (o = {}) => lire({ corps: [...corps, [52, 51], [52, 53], [51, 52], [53, 51], [53, 53]], epingles: [{ numero: 3, x: 60, y: 40 }], structures: [TRONC, DELTA], ...o });

test('sélection : les constantes du cahier', () => {
  assert.equal(PORTEE_STRUCTURE, 1.5);
  assert.equal(ECHELLE_LOUPE, 8);
  assert.equal(PUCES, 4);
  assert.ok(RAYON_EPINGLE > 0 && RAYON_EPINGLE <= 12);
});

test('sélection : une épingle est dans l\'aimant jusqu\'à aimant + rayon de son glyphe', () => {
  const v = monde(), portee = (AIMANT + RAYON_EPINGLE) / E;
  assert.deepEqual(resume(selectionner(v, 60.5, 40.5, E, AIMANT)), ['épingle 3']);
  assert.deepEqual(resume(selectionner(v, 60.5 + portee - 0.01, 40.5, E, AIMANT)), ['épingle 3']);
  assert.deepEqual(resume(selectionner(v, 60.5 + portee + 0.01, 40.5, E, AIMANT)), []);
  // à la souris, l'aimant est de 3 px
  assert.deepEqual(resume(selectionner(v, 60.5 + (3 + RAYON_EPINGLE) / E + 0.01, 40.5, E, 3)), []);
  const c = selectionner(v, 61, 40.5, E, AIMANT).candidats[0];
  assert.deepEqual({ genre: c.genre, numero: c.numero, rang: c.rang, x: c.x, y: c.y }, { genre: 'epingle', numero: 3, rang: 0, x: 60, y: 40 });
  assert.ok(Math.abs(c.distance - 0.5 * E) < 1e-9, 'distance au centre de l\'épingle, en px');
});

test('sélection : le cœur, disque de 0,6 cellule (1 cellule gonflé), plus l\'aimant', () => {
  const v = monde();
  assert.equal(rayonCoeur(v, 0), 0.6);
  const portee = (AIMANT + 0.6 * E) / E;
  assert.deepEqual(resume(selectionner(v, 52.5, 52.5 - portee + 0.01, E, AIMANT)), ['cœur 0']);
  assert.deepEqual(resume(selectionner(v, 52.5, 52.5 - portee - 0.01, E, AIMANT)), []);
  // gonflé : trésor S au plafond S
  const g = monde({ coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0] }] });
  assert.equal(rayonCoeur(g, 0), 1);
  assert.deepEqual(resume(selectionner(g, 52.5, 52.5 - (AIMANT + E) / E + 0.01, E, AIMANT)), ['cœur 0']);
  // une ligne de cœur vide n'est jamais candidate
  assert.equal(rayonCoeur(g, 1), 0);
});

test('sélection : une structure est candidate quand une cellule de son empreinte est à 1,5 cellule au plus du toucher', () => {
  const v = monde();
  // la ligne du Tronc occupe y de 52 à 53 : à 1,4 cellule sous son bord, candidat ; à 1,6, non
  assert.deepEqual(resume(selectionner(v, 58.5, 54.4, E, AIMANT)), ['structure 7']);
  assert.deepEqual(resume(selectionner(v, 58.5, 54.6, E, AIMANT)), []);
  // la distance se mesure au carré de la cellule : en diagonale du coin (52, 53) de la première cellule du Tronc
  const d = 1.5 / Math.SQRT2;
  assert.ok(resume(selectionner(v, 52 - d + 0.01, 53 + d - 0.01, E, AIMANT)).includes('structure 7'));
  assert.ok(!resume(selectionner(v, 52 - d - 0.01, 53 + d + 0.01, E, AIMANT)).includes('structure 7'));
  // le champ 4 ne porte que la première structure de chaque cellule : la dernière cellule du Tronc, (66, 52), est aussi au
  // Delta, qui passe avant lui ; elle ne compte que pour le Delta
  assert.deepEqual(resume(selectionner(v, 67 + d - 0.01, 52 - d + 0.01, E, AIMANT)), ['structure 9']);
  const s = selectionner(v, 58.5, 54.4, E, AIMANT).candidats[0];
  assert.deepEqual({ genre: s.genre, numero: s.numero, rang: s.rang, x: s.x, y: s.y }, { genre: 'structure', numero: 7, rang: 1, x: 59, y: 52 });
});

// Contrôle final du lot C (graine 8 de J1-01, tic 2 400) : le Tronc 6 couvre des cellules que le champ 4 donne au Tronc 3,
// qui passe avant lui dans l'ordre de la Sélection ; il n'a plus aucune cellule au champ 4, mais sa puce est dessinée. Le
// toucher sur cette puce doit pouvoir le désigner : la cellule de la puce compte avec l'empreinte.
test('sélection : une structure sans cellule au champ 4 (couverte par une autre) reste candidate par la cellule de sa puce', () => {
  const T3 = { numero: 3, t: 'tronc', cellules: segment(30, 70, 44, 70) }, T6 = { numero: 6, t: 'tronc', cellules: segment(34, 70, 38, 70) };
  const v = lire({ corps: [...segment(30, 70, 44, 70), ...segment(52, 52, 52, 70), ...segment(31, 70, 52, 70)], structures: [T3, T6] });
  const ligne6 = ligneStructure(v, 6, 0);
  assert.ok(ligne6 >= 0, 'le Tronc 6 est au champ 15');
  let a6 = 0;
  for (let i = 0; i < v.N; i++) if (v.structure[i] === ligne6 + 1) a6++;
  assert.equal(a6, 0, 'le Tronc 6 n\'a aucune cellule au champ 4');
  const sel = selectionner(v, 36.5, 70.5, E, AIMANT);
  assert.deepEqual(resume(sel), ['structure 3', 'structure 6']);
  assert.equal(sel.candidats[1].distance, 0, 'sur la cellule de sa puce');
  // à plus de 1,5 cellule de la puce et de toute cellule du Tronc 6, seul le Tronc 3 reste
  assert.deepEqual(resume(selectionner(v, 41.5, 70.5, E, AIMANT)), ['structure 3']);
  // la loupe s'ouvre (deux candidats, cellule de 7 px) ; le doigt sur la puce du Tronc 6 y choisit le Tronc 6 : les deux
  // sont à la même distance (la cellule de la puce est au Tronc 3 au champ 4), et à égalité entre structures, la puce la
  // plus proche du doigt l'emporte sur l'ordre de la Sélection (arbitrages du directeur sur le second contrôle du lot C,
  // point 4 : J1-18, graine 20, un Tronc couvert par une Étoile ne s'ouvrait pas en touchant sa puce dans la loupe)
  assert.equal(loupeOuverte(sel, E), true);
  const E2 = 2 * E, nom = r => r.choisi === null ? null : resume({ candidats: [r.choisi] })[0];
  assert.equal(nom(sousLeDoigt(v, 36.5, 70.5, E2, AIMANT)), 'structure 6');
  // loin de la puce du Tronc 6, sur une cellule du Tronc 3 : le Tronc 3 (il est seul à cette distance)
  assert.equal(nom(sousLeDoigt(v, 42.5, 70.5, E2, AIMANT)), 'structure 3');
});

test('sélection : priorité épingle > cœur > structures, et entre structures l\'ordre de la Sélection', () => {
  const v = monde({ epingles: [{ numero: 3, x: 60, y: 40 }, { numero: 5, x: 53, y: 52 }, { numero: 4, x: 52, y: 53 }] });
  // sur le cœur : les deux épingles proches (la plus proche d'abord), le cœur, puis le Tronc
  assert.deepEqual(resume(selectionner(v, 52.9, 52.6, E, AIMANT)), ['épingle 5', 'épingle 4', 'cœur 0', 'structure 7']);
  // au bout du Tronc, près du Delta : Delta (rang 2) avant Tronc (rang 4)
  assert.deepEqual(resume(selectionner(v, 65.5, 52.5, E, AIMANT)), ['structure 9', 'structure 7']);
  // le champ 15 est déjà dans l'ordre de la Sélection : le Delta y est au rang 0
  assert.equal(selectionner(v, 65.5, 52.5, E, AIMANT).candidats[0].rang, 0);
});

test('sélection : ce qui est sous le toucher (cellule, propriétaire, gisement, tache)', () => {
  const v = monde();
  const sol = selectionner(v, 80.5, 40.5, E, AIMANT);
  assert.deepEqual([sol.cellule, sol.proprio, sol.gisement, sol.tache], [40 * 104 + 80, 0, -1, -1]);
  const f1 = selectionner(v, 69.5, 52.5, E, 3);
  assert.equal(f1.gisement, 1); assert.equal(v.gisements[7 * f1.gisement], 1, 'la ligne de F1 au champ 7');
  assert.equal(selectionner(v, 72.5, 30.5, E, AIMANT).tache, 0);
  assert.deepEqual([selectionner(v, 1.5, 1.5, E, AIMANT).proprio, selectionner(v, -2, 50, E, AIMANT).cellule], [255, -1]);
  assert.equal(selectionner(v, 52.5, 51.5, E, 0).proprio, 1);
});

test('sélection : la cible d\'un Appel (gisement révélé, étendue ailleurs ; l\'aimant attire vers un gisement révélé)', () => {
  const v = monde();
  assert.deepEqual(cibleAppel(v, 80.5, 40.5, E, AIMANT), { x: 80, y: 40, typeAppel: 'etendue' });
  assert.deepEqual(cibleAppel(v, 68.5, 53.5, E, AIMANT), { x: 68, y: 53, typeAppel: 'gisement' });
  // juste hors du disque de F1 (rayon 2) mais dans l'aimant : la cellule du gisement la plus proche
  assert.deepEqual(cibleAppel(v, 71.5, 52.5, E, AIMANT), { x: 70, y: 52, typeAppel: 'gisement' });
  // à la souris (3 px), pas d'attraction
  assert.deepEqual(cibleAppel(v, 71.5, 52.5, E, 3), { x: 71, y: 52, typeAppel: 'etendue' });
  // dans une tache : étendue, sur la cellule touchée
  assert.deepEqual(cibleAppel(v, 72.5, 30.5, E, AIMANT), { x: 72, y: 30, typeAppel: 'etendue' });
  // un mur, hors de la maille, une valeur illisible : pas de cible
  for (const [x, y] of [[1.5, 1.5], [-3, 50], [50, 200], [NaN, 3]]) assert.equal(cibleAppel(v, x, y, E, AIMANT), null, `(${x}, ${y})`);
});

test('sélection : la loupe s\'ouvre sur deux candidats au moins quand la cellule fait moins de 8 px', () => {
  const v = monde();
  const deux = selectionner(v, 65.5, 52.5, E, AIMANT), une = selectionner(v, 58.5, 54.4, E, AIMANT), rien = selectionner(v, 80.5, 40.5, E, AIMANT);
  assert.equal(loupeOuverte(deux, E), true);
  assert.equal(loupeOuverte(deux, 8), false);
  assert.equal(loupeOuverte(deux, 10.6), false, 'en paysage, dès le palier × 1,5');
  assert.equal(loupeOuverte(une, E), false);
  assert.equal(loupeOuverte(rien, E), false, 'jamais sur le sol libre');
  assert.equal(loupeOuverte(selectionner(v, 60.5, 40.5, E, AIMANT), E), false, 'jamais sur une épingle seule');
});

test('sélection : dans la loupe, le choix sous le doigt — la forme la plus proche dans l\'aimant, sinon le sol', () => {
  const v = monde(), E2 = 2 * E, nom = r => r.choisi === null ? null : resume({ candidats: [r.choisi] })[0];
  // sur une cellule du Tronc, à 1,5 cellule du Delta : le Delta passe avant dans l'aimant, mais le doigt est sur le Tronc
  assert.deepEqual(resume(selectionner(v, 64.5, 52.5, E2, AIMANT)), ['structure 9', 'structure 7']);
  assert.equal(nom(sousLeDoigt(v, 64.5, 52.5, E2, AIMANT)), 'structure 7');
  // à une cellule du cœur, sur le Tronc : le Tronc (à 0 px) plutôt que le disque du cœur (à 14,1 − 8,5 px)
  assert.equal(nom(sousLeDoigt(v, 53.5, 52.5, E2, AIMANT)), 'structure 7');
  // sur le centre du cœur, que le Tronc couvre aussi : égalité à 0 px, la priorité départage
  assert.equal(nom(sousLeDoigt(v, 52.5, 52.5, E2, AIMANT)), 'cœur 0');
  // à 1,5 cellule sous le Tronc : candidat de l'aimant (≤ 1,5 cellule), mais à 21 px du doigt dans la loupe : le sol
  assert.deepEqual(resume(selectionner(v, 58.5, 54.5, E2, AIMANT)), ['structure 7']);
  const sol = sousLeDoigt(v, 58.5, 54.5, E2, AIMANT);
  assert.equal(sol.choisi, null);
  assert.deepEqual(resume(sol.selection), ['structure 7'], 'la sélection de la loupe est rendue avec le choix');
  // une épingle à 1,1 cellule (15,6 px) de son centre : son glyphe de 8 px est à 7,6 px du doigt
  assert.equal(nom(sousLeDoigt(v, 60.5, 41.6, E2, AIMANT)), 'épingle 3');
  // hors de la maille, une valeur illisible : rien
  assert.equal(sousLeDoigt(v, NaN, 3, E2, AIMANT).choisi, null);
});

test('sélection : un glisser part du corps à 14 px au plus d\'une cellule vivante du joueur', () => {
  const v = lire({});   // la goutte de 40 cellules au centre : sa cellule la plus à droite est (55, 52)
  assert.equal(surCorps(v, 55.5, 52.5, AIMANT / E), true);
  assert.equal(surCorps(v, 56 + AIMANT / E - 0.01, 52.5, AIMANT / E), true);
  assert.equal(surCorps(v, 56 + AIMANT / E + 0.01, 52.5, AIMANT / E), false);
  assert.equal(surCorps(v, 56.5, 52.5, 3 / E), false, 'à la souris, 3 px');
  assert.equal(surCorps(v, 56.4, 52.5, 3 / E), true);
  assert.equal(surCorps(v, 40, 40, AIMANT / E), false);
  assert.equal(surCorps(v, NaN, 40, AIMANT / E), false);
});

test('sélection : memeCible compare le genre et l\'identité', () => {
  assert.equal(memeCible({ genre: 'epingle', numero: 3, rang: 0 }, { genre: 'epingle', numero: 3, rang: 2 }), true);
  assert.equal(memeCible({ genre: 'epingle', numero: 3 }, { genre: 'structure', numero: 3 }), false);
  assert.equal(memeCible({ genre: 'coeur', rang: 0 }, { genre: 'coeur', rang: 0 }), true);
  assert.equal(memeCible({ genre: 'structure', numero: 7, rang: 1 }, { genre: 'structure', numero: 7, rang: 0 }), true);
  assert.equal(memeCible(null, { genre: 'coeur', rang: 0 }), false);
});

// ---------------------------------------------------------------- J1-18 Touchers
// Les touchers sont joués par le contrôle (gestes compris : appui de 50 ms, puis levé), au palier × 1 d'une caméra de
// 823 × 707 (densité 2, aimant du doigt 14 px), loupe de sélection comprise ; chacun vise une cible tirée au hasard parmi
// celles de l'instant (tests/aides/touchers.mjs : épingles, cœur, structures visibles, flocons révélés et taches libres).
// Tant que les trames de J1-01 (lot A) n'existent pas, les états sont fabriqués : 10 instants par graine
// (tests/aides/eveil-trame.mjs, etatsEveil), 100 touchers par graine, règle D13 : graines 1 à 10, portées à 24 si
// l'intervalle de Wilson contient 0,95.

const vuesFabriquees = graine => etatsEveil(graine).map(o => creerLecteur().lire(trameEveil(o)));
const SEUIL = 0.95;

function mesurerD13(bruit) {
  const camera = cameraTouchers(), total = { n: 0, ouvre: 0, atteint: 0, loupes: 0, parGenre: {}, nonAtteints: [] };
  const r = regleD13(g => {
    const b = toucherGraine(vuesFabriquees(g), creerAlea(g), { camera, bruit });
    total.n += b.n; total.ouvre += b.ouvre; total.atteint += b.atteint; total.loupes += b.loupes;
    for (const [genre, v] of Object.entries(b.parGenre)) { const t = total.parGenre[genre] ??= { n: 0, ouvre: 0, atteint: 0 }; t.n += v.n; t.ouvre += v.ouvre; t.atteint += v.atteint; }
    total.nonAtteints.push(...b.echecs.filter(e => !e.atteint).map(e => ({ graine: g, ...e })));
    return { n: b.n, s: b.ouvre };
  }, SEUIL);
  return { r, total };
}
const pc = x => `${(100 * x).toFixed(1)} %`;
function publier(t, { r, total }) {
  t.diagnostic(`touchers ${r.n} (graines 1 à ${r.graines}${r.etendu ? ', plan étendu' : ''}) : ouvrent la cible ${r.s} (${pc(r.part)}), ` +
    `Wilson à 95 % [${r.intervalle.map(x => x.toFixed(4)).join(', ')}], ${r.verdict} ; atteintes ${total.atteint} (${pc(total.atteint / total.n)}) ; loupes ${total.loupes}`);
  for (const [genre, v] of Object.entries(total.parGenre)) t.diagnostic(`  ${genre} : ${v.ouvre}/${v.n} ouvrent, ${v.atteint}/${v.n} atteintes`);
  for (const e of total.nonAtteints) t.diagnostic(`  non atteinte : graine ${e.graine}, instant ${e.instant}, ${e.cible.genre} ${e.cible.numero ?? e.cible.rang}, bruit (${e.bx.toFixed(1)}, ${e.by.toFixed(1)}) px`);
}

test('J1-18 : la règle D13 et l\'intervalle de Wilson', () => {
  const [bas, haut] = wilson(950, 1000);
  assert.ok(bas < SEUIL && SEUIL < haut);
  assert.ok(Math.abs(bas - 0.9346) < 1e-4 && Math.abs(haut - 0.9619) < 1e-4, `${bas} ${haut}`);
  // tout au-dessus : passe au plan fixe ; tout au-dessous : échoue au plan fixe ; sinon le plan s'étend et l'estimation décide
  const fixe = p => g => ({ n: 100, s: Math.round(100 * p) });
  assert.deepEqual([regleD13(fixe(0.99), SEUIL).verdict, regleD13(fixe(0.99), SEUIL).graines], ['passe', 10]);
  assert.deepEqual([regleD13(fixe(0.9), SEUIL).verdict, regleD13(fixe(0.9), SEUIL).graines], ['echoue', 10]);
  const limite = regleD13(fixe(0.95), SEUIL);
  assert.deepEqual([limite.verdict, limite.graines, limite.n, limite.etendu], ['passe', 24, 2400, true]);
  assert.equal(regleD13(fixe(0.94), SEUIL).verdict, 'echoue');
});

test('J1-18 : les états fabriqués d\'Éveil — 10 instants, des cibles de chaque genre', () => {
  const etats = etatsEveil(1), camera = cameraTouchers();
  assert.equal(etats.length, 10);
  assert.deepEqual(etats.map(e => e.tic), Array.from({ length: 10 }, (_, k) => ticInstant(k)));
  assert.ok(Math.abs(camera.echelle - 7.07) < 0.01, 'le palier × 1 à 823 × 707');
  const genres = new Set();
  for (const vue of vuesFabriquees(1)) for (const c of ciblesDe(vue, camera.echelle)) genres.add(c.genre === 'structure' ? `structure ${c.numero >= 40 ? 'étoile' : ['tronc', 'delta', 'avancée'][Math.floor(c.numero / 10) - 1]}` : c.genre);
  for (const g of ['epingle', 'coeur', 'flocon', 'tache', 'structure tronc', 'structure delta', 'structure avancée', 'structure étoile']) assert.ok(genres.has(g), g);
  // la même graine rend les mêmes états, une autre graine d'autres coudes
  assert.deepEqual(etatsEveil(1).map(e => e.corps.length), etats.map(e => e.corps.length));
  assert.notDeepEqual(etatsEveil(2).map(e => JSON.stringify(e.structures)), etats.map(e => JSON.stringify(e.structures)));
});

test('J1-18 : touchers bruités dans un disque de 12 px, palier × 1, loupe comprise — au moins 95 % ouvrent la cible (D13), 100 % par la puce ou la loupe', t => {
  const m = mesurerD13('disque');
  publier(t, m);
  assert.equal(m.r.verdict, 'passe', `part ${m.r.part}, intervalle ${m.r.intervalle}`);
  assert.equal(m.total.atteint, m.total.n, '100 % par la puce ou la loupe');
  assert.ok(m.total.loupes > 0, 'la loupe de sélection a servi');
});

test('J1-18 : l\'autre lecture du bruit (chaque axe uniforme sur ± 12 px, jusqu\'à 17 px) — au moins 95 % ouvrent la cible (D13) ; la part atteinte est publiée', t => {
  const m = mesurerD13('carre');
  publier(t, m);
  assert.equal(m.r.verdict, 'passe', `part ${m.r.part}, intervalle ${m.r.intervalle}`);
  // les touchers non atteints de cette lecture tombent tous à plus de 1,5 cellule de toute empreinte (coin du carré) : la
  // règle des 100 % n'y tient que si la portée des structures dépasse 1,5 cellule au palier × 1 (rapport du lot B)
  for (const e of m.total.nonAtteints) assert.ok(Math.hypot(e.bx, e.by) > 12, `non atteinte à ${Math.hypot(e.bx, e.by).toFixed(1)} px`);
});

// La graine 1 de J1-01, depuis son journal (§ 2.1) : 10 instants (tics 240 à 2 400), 100 touchers. Elle attend les fichiers
// du lot A ; sans eux, le test est sauté et le dit.
const FICHIERS_A = ['../src/jeu/partie.js', '../src/logique/lieux/eveil.json', process.env.J1_JOURNAL || './donnees/j1-01-g1.json'].map(f => new URL(f, import.meta.url));
// (l'arène des passages finaux, tools/arene-ecran.mjs, rejoue ces essais sur d'autres graines : J1_GRAINE et J1_JOURNAL)
const GRAINE_J1 = Number(process.env.J1_GRAINE || 1);
const manquant = FICHIERS_A.find(u => !existsSync(u));
test('J1-18 : graine 1 de J1-01, depuis son journal (trames réelles du lot A)', { skip: manquant ? `les trames de J1-01 ne sont pas encore là (${manquant.pathname.split('/').slice(-2).join('/')} manque, lot A)` : false }, async t => {
  const partie = await import(FICHIERS_A[0]);
  // (S1 § 0.4 : le journal gelé du dépôt se rejoue sans les données S1 du lieu, un journal neuf de l'arène (J1_JOURNAL) sur le lieu
  // livré ; ancienne forme : le lieu livré dans les deux cas)
  const livre = JSON.parse(readFileSync(FICHIERS_A[1], 'utf8')), lieu = process.env.J1_JOURNAL ? livre : sansS1(livre), donnees = JSON.parse(readFileSync(FICHIERS_A[2], 'utf8'));
  const journal = Array.isArray(donnees) ? donnees : donnees.journal;
  assert.ok(Array.isArray(journal), 'le journal de la graine 1 : [{ tic, commande }]');
  const p = partie.creerPartie(lieu, { graine: GRAINE_J1, journal }), vues = [];
  let joue = -1;
  for (let k = 0; k < 10; k++) {
    partie.avancerPartie(p, ticInstant(k) - joue, { auDela: true }); joue = ticInstant(k);
    const pris = partie.prendreTrame(p);
    assert.ok(pris, `une trame au tic ${ticInstant(k)}`);
    vues.push(creerLecteur().lire(pris.buffer.slice(0)));   // une copie : le tampon est rendu aussitôt
    partie.rendreTrame(p, pris.buffer);
  }
  // les deux lectures du bruit : chaque axe sur ± 12 px (la lecture arrêtée par le directeur le 06/12, la plus dure) et le
  // disque de 12 px (publiée aussi, arbitrage du lot B) ; chacune doit tenir le seuil
  for (const bruit of ['carre', 'disque']) {
    const b = toucherGraine(vues, creerAlea(1), { bruit });
    t.diagnostic(`graine 1, bruit ${bruit} : ${b.ouvre}/${b.n} ouvrent la cible, ${b.atteint}/${b.n} atteintes, loupes ${b.loupes}`);
    assert.ok(b.ouvre / b.n >= SEUIL, `${bruit} : ${b.ouvre}/${b.n}`);
    assert.equal(b.atteint, b.n, `${bruit} : 100 % par la puce ou la loupe`);
  }
});
