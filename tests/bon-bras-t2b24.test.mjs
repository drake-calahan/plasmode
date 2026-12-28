// Lot T2b-24, la suite de 254 (b) 3 (cahier du J3, § 0.136) : la fiche qui s'ouvre est celle de ce que le doigt touche. À Premier contact, graine 88, à 390 × 844, le doigt en plein sur le bras de droite ouvrait
// la fiche de l'Artère du haut, à trois cellules de là, et [Rétracter] hachurait l'Artère : l'aimant d'une forme (14 px au doigt) passait avant la cellule touchée.
// - une cellule de ton corps touchée en plein passe avant une forme voisine ; tout contre un bras, sous un doigt, aussi ;
// - deux choses sous le doigt (la forme à 4 px, ou à la cellule d'à côté) : si la forme emporte cette cellule, sa fiche est la bonne ; sinon la loupe demande, et dedans la cellule touchée répond ;
// - à la souris, quand la carte est assez grande pour viser, la cellule sous le pointeur répond.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b24.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { formeEmporte } from '../src/interface/branche.js';
import { formesSousLeDoigt } from '../src/interface/dispute.js';

const TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt'], [360, 740, 'doigt'], [412, 915, 'doigt']], DOIGTS = TAILLES.slice(2), ou = (t, c) => `${t[0]}, ${c}`;
// ton cœur (52, 52), un bras vers l'est jusqu'à un flocon ; une Artère part de lui vers le nord-est, comme dans la scène ; un second flocon la nourrit
const BRAS = segment(55, 52, 80, 52), ARTERE = [[57, 51], [58, 50], [59, 49], [60, 48], [61, 47], [62, 46], [63, 45], [64, 44]];
const F0 = { numero: 0, x: 81, y: 52, reste: 200, resteInitial: 200 }, F1 = { numero: 1, x: 64, y: 43, reste: 200, resteInitial: 200 };
const forme = (numero, t, cellules) => ({ numero, t, x: cellules[Math.floor(cellules.length / 2)][0], y: cellules[Math.floor(cellules.length / 2)][1], cellules });
const scene = (plus = {}) => ({ corps: [...goutte(52, 52), ...BRAS, ...ARTERE], etrangers: [], epingles: [], gisements: [F0, F1], structures: [forme(7, 'tronc', ARTERE)], ...plus });
const jouer = ([largeur, hauteur, genre], c, plus = {}) => { const b = bancNu({ largeur, hauteur, genre, notions: TOUT, monde: scene(plus) }); b.clic(c); return b; };
/** La loupe ouverte de `b` : un toucher dedans, sur la cellule c. */
const dedans = (b, c) => { const l = b.etat().loupe, q = b.ecran(c); return b.clicEn({ x: l.cx + (q.x - l.x) * l.facteur, y: l.cy + (q.y - l.y) * l.facteur }); };
const rendre = (b, c, m) => { assert.equal(b.ctl.bouton('retracter'), true, m); assert.deepEqual([b.soumis, b.lances], [[], [{ type: 'rendre', x: c[0], y: c[1] }]], m); };

test('T2b-24 : le doigt en plein sur un bras ouvre la fiche de ce bras, pas celle d\'une forme à l\'aimant ; [Rétracter] part de la cellule touchée ; aux cinq tailles', () => {
  for (const t of TAILLES) for (const x of [60, 61, 63, 66, 70]) { const b = jouer(t, [x, 52]); assert.equal(resume(b), 'feuille branche', ou(t, x)); rendre(b, [x, 52], ou(t, x)); }
  // la forme à l'aimant y est en puce, comme à la fiche d'une forme : le doigt la visait peut-être (J2-55). Sa puce l'ouvre, et [Rétracter] y part du bout le plus proche du doigt
  for (const t of DOIGTS) { const b = jouer(t, [60, 52]); assert.deepEqual(b.etat().feuille.puces.map(p => [p.genre, p.numero]), [['structure', 7]], t[0]); assert.equal(b.ctl.bouton('puce', 0), true); const f = b.etat().feuille; assert.deepEqual([resume(b), f.numero, f.part.x, f.part.y], ['feuille structure', 7, 58, 50], t[0]); }
  assert.deepEqual(jouer(DOIGTS[0], [70, 52]).etat().feuille.puces, [], 'rien à l\'aimant, aucune puce');
  // la forme elle-même s'ouvre toujours du premier toucher
  for (const t of TAILLES) for (const c of ARTERE.slice(2, -2)) { const b = jouer(t, c); assert.equal(resume(b), 'feuille structure', ou(t, c)); assert.deepEqual([b.etat().feuille.numero, b.etat().feuille.part.x, b.etat().feuille.part.y], [7, ...c]); }
});

test('T2b-24 : au bout d\'une forme, plus loin sur le même bras, [Rétracter] part de l\'endroit touché, et non de la forme entière', () => {
  const plus = { structures: [forme(7, 'tronc', segment(57, 52, 64, 52))] };
  for (const t of TAILLES) for (const x of [67, 69, 72]) { const b = jouer(t, [x, 52], plus); assert.equal(resume(b), 'feuille branche', ou(t, x)); rendre(b, [x, 52], ou(t, x)); }
});

test('T2b-24 : deux choses sous le doigt, une cellule de ton bras et une forme tout contre elle : la loupe demande ; dedans, chacune répond pour elle ; à la souris, carte assez grande, la cellule répond', () => {
  for (const t of DOIGTS) {
    const b = jouer(t, [58, 52]); assert.equal(resume(b), 'loupe', ou(t, 58)); assert.deepEqual([b.soumis, b.lances], [[], []]);
    dedans(b, [58, 52]); assert.equal(resume(b), 'feuille branche', `${t[0]}, le bras dans la loupe`); rendre(b, [58, 52], t[0]);
    const f = jouer(t, [58, 52]); dedans(f, [58, 50]); assert.equal(resume(f), 'feuille structure', `${t[0]}, la forme dans la loupe`);
    // une part détachée n'est sur aucun bras : dans la loupe aussi, la forme d'à côté répond, comme avant
    const d = jouer(t, [58, 52], { corps: [...goutte(52, 52), ...BRAS, ...ARTERE, [62, 49]] }); dedans(d, [62.04, 49.04]); assert.equal(resume(d), 'feuille structure', `${t[0]}, une part détachée dans la loupe`);
  }
  const s = jouer(TAILLES[0], [58, 52]); assert.equal(resume(s), 'feuille branche'); rendre(s, [58, 52], 'souris');
  // la croix vise une cellule, sans loupe (161 e)
  const c = jouer([823, 707, 'croix'], [58, 52]); assert.equal(resume(c), 'feuille branche', 'croix'); rendre(c, [58, 52], 'croix');
});

test('T2b-24 : dans la loupe, la cellule touchée d\'un bras ouvre sa fiche, la forme d\'à côté en puce, même sur un flocon montré : ni un Appel, ni la fiche de l\'épingle qui l\'appelle déjà', () => {
  // graine 509, plan vivres, à 390 : le doigt visait ton cœur, la loupe demandait, et le second toucher ouvrait la fiche d'une épingle, sans puce pour ton cœur
  for (const t of DOIGTS) for (const reste of [200, 0]) {
    const b = jouer(t, [56, 52], { epingles: [{ numero: 1, type: 1, x: 60, y: 52 }], gisements: [F0, F1, { numero: 2, x: 58, y: 52, reste, resteInitial: 200 }] }); assert.equal(resume(b), 'loupe', ou(t, reste));
    dedans(b, [57, 52]); assert.equal(resume(b), 'feuille branche', ou(t, reste)); assert.deepEqual([b.soumis, b.lances], [[], []], ou(t, reste)); assert.ok(b.etat().feuille.puces.some(p => p.genre === 'structure' && p.numero === 7), ou(t, reste));
  }
  // Azur en puce : sa feuille garde la cellule touchée dans la loupe, et non le flocon qui serait à l'aimant sur la carte
  const azur = [53, 54, 55].map(y => [57, y, 2]), b = jouer(DOIGTS[0], [56, 52], { epingles: [{ numero: 1, type: 1, x: 60, y: 52 }], etrangers: azur, gisements: [F0, F1, { numero: 2, x: 60, y: 55, reste: 200, resteInitial: 200 }] });
  assert.equal(resume(b), 'loupe'); dedans(b, [57, 52]); assert.equal(resume(b), 'feuille branche'); const k = b.etat().feuille.puces.findIndex(p => p.genre === 'rivale'); assert.ok(k >= 0, 'Azur est en puce'); b.ctl.bouton('puce', k);
  const { x, y, cible } = b.etat().feuille.sol; assert.deepEqual([x, y, cible], [57, 52, { x: 57, y: 52, typeAppel: 'etendue' }]);
});

test('T2b-24 : une cellule que la forme emporte ouvre la fiche de la forme, comme avant : la loupe ne prend pas la place d\'une réponse juste', () => {
  // un bras épais : la forme en est l'âme, la cellule d'à côté tombe avec elle
  const epais = { corps: [...goutte(52, 52), ...BRAS, ...segment(60, 53, 70, 53)], structures: [forme(7, 'tronc', segment(57, 52, 78, 52))] };
  for (const t of TAILLES) for (const x of [62, 66, 70]) { const b = jouer(t, [x, 53], epais); assert.equal(resume(b), 'feuille structure', ou(t, x)); }
});

test('T2b-24 : le doigt en plein sur une forme ouvre la sienne ; une autre, à l\'aimant seulement, reste en puce ; toutes deux sous le doigt, la loupe demande', () => {
  const deux = { structures: [forme(7, 'tronc', ARTERE), forme(9, 'delta', segment(60, 52, 70, 52))] };
  for (const t of TAILLES) for (const [c, n] of [[[61, 52], 9], [[59, 49], 7]]) {
    const b = jouer(t, c, deux), e = b.etat(); assert.equal(resume(b), 'feuille structure', ou(t, c)); assert.equal(e.feuille.numero, n, ou(t, c));
    if (t[2] === 'doigt') assert.deepEqual(e.feuille.puces.map(p => p.numero).sort(), [7, 9], `${ou(t, c)} : l'autre reste en puce`);
  }
  // à la souris, sans loupe : celle qui est sous le pointeur, même si l'autre, plus près de ton cœur, l'emporterait
  const suite = { structures: [forme(7, 'tronc', segment(57, 52, 64, 52)), forme(9, 'delta', segment(65, 52, 74, 52))] }; for (const [x, n] of [[65, 9], [64, 7]]) assert.equal(jouer(TAILLES[0], [x, 52], suite).etat().feuille.numero, n, `souris, ${x}`);
  const pres = { structures: [forme(7, 'tronc', ARTERE), forme(9, 'delta', segment(58, 52, 70, 52))] }; for (const t of DOIGTS) assert.equal(resume(jouer(t, [58, 52], pres)), 'loupe', t[0]);
});

test('T2b-24 : tout contre un bras, sur le sol, sous un doigt : ce bras, avec [Appel ici], et non une forme à trois cellules de là ; l\'appui long, le geste des formes (91 a), ouvre toujours la forme', () => {
  for (const t of DOIGTS) {
    const b = jouer(t, [66, 53]); assert.equal(resume(b), 'feuille branche', t[0]); assert.deepEqual([b.etat().feuille.x, b.etat().feuille.y, b.etat().feuille.sol !== undefined], [66, 52, true]);
    // un flocon à l'aimant n'y change rien : il se demande par [Appel ici]
    const f = jouer(t, [60, 53], { gisements: [F0, F1, { numero: 2, x: 61, y: 55, reste: 200, resteInitial: 200 }] }); assert.equal(resume(f), 'feuille branche', `${t[0]}, flocon`); assert.equal(f.etat().feuille.sol.cible.typeAppel, 'gisement'); assert.deepEqual(f.soumis, []);
    // plus loin de ton corps, la forme à l'aimant prend encore le doigt, et une rivale y reste en puce : rien n'y change
    const z = jouer(t, [63, 49], { etrangers: [[66, 50, 2]] }); assert.deepEqual([resume(z), z.etat().feuille.puces.map(p => p.genre)], ['feuille structure', ['structure', 'rivale']], `${t[0]}, le sol`);
    const l = bancNu({ largeur: t[0], hauteur: t[1], genre: 'doigt', notions: TOUT, monde: scene() }); l.p('bas', l.ecran([61, 52])); for (let k = 0; k < 8; k++) l.attendre(100); assert.equal(resume(l), 'feuille structure', `${t[0]}, appui long`); l.p('haut', l.ecran([61, 52]));
  }
});

test('T2b-24 : ce qui passait avant passe encore : un flocon montré sous la cellule touchée appelle ; ton cœur, une épingle à l\'aimant gardent leur fiche ; dans la loupe, ce qui est à l\'aimant reste en puce', () => {
  for (const t of DOIGTS) {
    const g = jouer(t, [61, 52], { gisements: [F0, F1, { numero: 2, x: 61, y: 52, reste: 200, resteInitial: 200 }] }); assert.deepEqual(g.soumis.map(c => [c.type, c.typeAppel]), [['appeler', 'gisement']], t[0]);
    assert.equal(resume(jouer(t, [55, 52])), 'feuille coeur', t[0]); assert.equal(resume(jouer(t, [61, 52], { epingles: [{ numero: 3, x: 61, y: 51, t0: 100 }] })), 'feuille epingle', t[0]);
    // dans la loupe, la forme et une rivale à l'aimant restent en puce, à la fiche du bras
    const r = jouer(t, [58, 52], { etrangers: [[57, 53, 2]] }); assert.equal(resume(r), 'loupe', t[0]); dedans(r, [58.4, 52.02]); assert.deepEqual([resume(r), r.etat().feuille.puces.map(p => p.genre)], ['feuille branche', ['structure', 'rivale']], t[0]);
  }
});

test('T2b-24 : ce qu\'une forme emporte, lu à l\'écran : ses cellules du côté touché et ce qui ne tient que par elles ; un bras qui longe une forme par-dessus ton cœur n\'en est pas ; assez petite, la carte met la forme sous le doigt à 4 px', () => {
  const vueDe = plus => bancNu({ notions: TOUT, monde: scene(plus) }).vue, i = ([x, y]) => y * 104 + x, part = (x, y, loin) => ({ x, y, loin, ailleurs: true });
  // la forme traverse ton cœur ; un bras à lui la longe, d'une cellule à l'autre
  const long = segment(40, 52, 70, 52), v = vueDe({ corps: [...goutte(52, 52), ...long, ...segment(55, 53, 70, 53), ...segment(66, 51, 66, 46), [30, 30]], structures: [forme(7, 'tronc', long)] });
  assert.equal(formeEmporte(v, 0, part(60, 52, true), i([60, 52])), true); assert.equal(formeEmporte(v, 0, part(60, 52, true), i([42, 52])), false, 'l\'autre côté de ton cœur');
  assert.equal(formeEmporte(v, 0, part(60, 52, true), i([60, 53])), false, 'le bras qui la longe'); assert.equal(formeEmporte(v, 0, part(60, 52, true), i([66, 47])), true, 'ce qui ne tient que par elle');
  assert.equal(formeEmporte(v, 0, part(60, 52, true), i([30, 30])), false, 'une part détachée');
  assert.equal(formeEmporte(v, 0, part(53, 52, false), i([60, 52])), false, 'contre ton cœur, elle ne se rend pas');
  const s = vueDe({}), C = [{ genre: 'structure', rang: 0, distance: 1.5 }]; assert.deepEqual(formesSousLeDoigt(s, { x: 61.5, y: 52.5 }, 2, C, i([61, 52])), { candidats: C, loupe: true }); assert.deepEqual(formesSousLeDoigt(s, { x: 61.5, y: 52.5 }, 4, C, i([61, 52])), { candidats: [], loupe: false });
  // le doigt sur la forme même, contre ton cœur : elle ne se rend pas, sa fiche s'ouvre sans loupe
  const D = [{ genre: 'structure', rang: 0, distance: 0 }]; assert.deepEqual(formesSousLeDoigt(v, { x: 53.5, y: 52.5 }, 4, D, i([53, 52])), { candidats: D, loupe: false });
});

test('T2b-24 : une forme dont chaque cellule est aussi à une autre : l\'écran ne sait pas ce qu\'elle emporte ; le toucher répond quand même, la loupe demande, ou le bras s\'ouvre quand la carte est assez grande', () => {
  // une cellule de deux formes n'en porte qu'une au champ 4 : la seconde n'a plus aucune cellule à elle, et sa puce se touche encore. Graines 510 et 516, plan vivres : le toucher s'arrêtait sur une erreur, sans rien ouvrir
  const plus = { structures: [forme(7, 'tronc', ARTERE), forme(8, 'tronc', ARTERE.slice(0, 1))] };
  for (const t of TAILLES) for (const c of [[58, 52], [60, 52], [63, 52]]) { const b = jouer(t, c, plus); assert.equal(resume(b), t[0] < 1400 && c[0] === 58 ? 'loupe' : 'feuille branche', ou(t, c)); assert.deepEqual([b.soumis, b.lances], [[], []]); }
});

test('T2b-24 : une part détachée, à côté d\'une forme : le toucher et l\'appui long ouvrent toujours la forme, elle n\'est sur aucun bras', () => {
  const part = { corps: [...goutte(52, 52), ...BRAS, ...ARTERE, [61, 44], [60, 44]] }; for (const t of DOIGTS) assert.equal(resume(jouer(t, [61, 44], part)), 'feuille structure', t[0]);
  for (const t of DOIGTS) { const l = bancNu({ largeur: t[0], hauteur: t[1], genre: 'doigt', notions: TOUT, monde: scene(part) }); l.p('bas', l.ecran([61, 44])); for (let k = 0; k < 8; k++) l.attendre(100); assert.equal(resume(l), 'feuille structure', t[0]); l.p('haut', l.ecran([61, 44])); }
});
