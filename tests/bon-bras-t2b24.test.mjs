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
  }
  const s = jouer(TAILLES[0], [58, 52]); assert.equal(resume(s), 'feuille branche'); rendre(s, [58, 52], 'souris');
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
  const pres = { structures: [forme(7, 'tronc', ARTERE), forme(9, 'delta', segment(58, 52, 70, 52))] }; for (const t of DOIGTS) assert.equal(resume(jouer(t, [58, 52], pres)), 'loupe', t[0]);
});

test('T2b-24 : tout contre un bras, sur le sol, sous un doigt : ce bras, avec [Appel ici], et non une forme à trois cellules de là ; l\'appui long choisit pareil', () => {
  for (const t of DOIGTS) {
    const b = jouer(t, [66, 53]); assert.equal(resume(b), 'feuille branche', t[0]); assert.deepEqual([b.etat().feuille.x, b.etat().feuille.y, b.etat().feuille.sol !== undefined], [66, 52, true]);
    const l = bancNu({ largeur: t[0], hauteur: t[1], genre: 'doigt', notions: TOUT, monde: scene() }); l.p('bas', l.ecran([61, 52])); for (let k = 0; k < 8; k++) l.attendre(100); assert.equal(resume(l), 'feuille branche', `${t[0]}, appui long`); assert.deepEqual([l.etat().feuille.x, l.etat().feuille.y], [61, 52]); l.p('haut', l.ecran([61, 52]));
  }
});

test('T2b-24 : ce qui passait avant passe encore : un flocon montré sous la cellule touchée appelle ; ton cœur, une épingle à l\'aimant gardent leur fiche', () => {
  for (const t of DOIGTS) {
    const g = jouer(t, [61, 52], { gisements: [F0, F1, { numero: 2, x: 61, y: 52, reste: 200, resteInitial: 200 }] }); assert.deepEqual(g.soumis.map(c => [c.type, c.typeAppel]), [['appeler', 'gisement']], t[0]);
    assert.equal(resume(jouer(t, [55, 52])), 'feuille coeur', t[0]); assert.equal(resume(jouer(t, [66, 52], { epingles: [{ numero: 3, x: 66, y: 50, t0: 100 }] })), 'feuille epingle', t[0]);
  }
});
