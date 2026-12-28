// Décision 220 (cahier du J3, § 0.102). Un ordre posé sur le cœur d'Azur le suit (212) : ton épingle est donc toujours sur lui, et le toucher n'ouvrait plus sa feuille. Relevé sur la vraie
// page (contact, graine 15, tic 2405) : une loupe, puis « Charnière d'Azur, elle relie 0 gisement ». Son cœur répond au premier toucher ; la tête de l'épingle, dessinée au-dessus, à l'épingle.
// Forme d'avant (212 a) : l'épingle gagnait partout, et la charnière d'à côté gagnait dans la loupe.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs (groupe 220).
import test from 'node:test';
import assert from 'node:assert/strict';
import { doigt, effet, vueDe } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import * as F from '../src/logique/trame-format.js';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], COEUR = [76, 60], AZUR = 2;
const ELLE = goutte(76, 60, 20).map(([x, y]) => [x, y, 2]);
const charniere = (x, y, numero = 9) => [AZUR, numero, F.coderStructure(F.TYPES_STRUCTURE.charniere, 0), x, y, F.coderEtat(false, 1), 0, 1000, 0, 0];
const ep = (numero, type, [x, y] = COEUR) => ({ numero, x, y, t0: 100, type });
function vue({ siennes = [], epingles = [ep(3, 2)], structures = [charniere(...COEUR), charniere(77, 61, 10)], merci = false, voile = false, libres = 1 } = {}) {
  const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: ELLE, gisements: [], taches: [], epingles, coeurs: [{ x: 40, y: 52 }], jetons: { libres }, tic: 300,
    j2: { ...codeAzur(CORPS.length, ELLE.length, { merci }), voies: [merci ? 6 : 0, 6, ELLE.length, 0], structuresAutres: structures, ...(siennes.length > 0 ? { intentionsAutres: siennes } : {}) }, s1: { vivres: voile ? [-1, -1, 200, 1, 0, 0] : [...COEUR, 200, 1, 0, 0] } }));
  v.revele.fill(1); return v;
}
const banc = (o, b = {}) => { const v = vue(o), d = doigt(v, { camera: { cx: 68, cy: 56, echelle: 6.5, palier: 1 }, ...b }), c = d.ecran(...COEUR); return { ...d, v, c, pres: (dx, dy) => [c[0] + dx, c[1] + dy] }; };
const boutons = r => r.hud().feuille.decisions.map(d => d.nom), ici = m => [m.x, m.y];
const GENRES = ['souris', 'doigt'], COEUR_VISE = [[0, 0], [0, -2], [9, 3], [-10, 6], [4, 12]], TETE = [[0, -13], [0, -7], [3, -17]];

test('220 (a) : le premier toucher dans l\'anneau de son cœur ouvre sa feuille avec [Appel au cœur], quels que soient tes ordres dessus ; pas de loupe ; tes épingles restent en puces', () => {
  for (const genre of GENRES) for (const graine of [0, 4]) for (const epingles of [[ep(3, 2)], [ep(3, 5)], [ep(3, 2), ep(4, 5)]]) {
    const b = banc({ epingles }, { genre, graine });
    for (const [dx, dy] of COEUR_VISE) {
      const t = b.toucher(b.pres(dx, dy)), ou = `${genre}, graine ${graine}, ${epingles.length} épingle(s), ${dx} ${dy}`;
      assert.equal(t.etat.loupe, null, ou); assert.equal(effet(t), 'azur', ou); assert.deepEqual(ici(t.etat.feuille), COEUR, ou); assert.deepEqual(boutons(t), ['morsure', 'appelCoeur'], ou);
      const puces = t.hud().puces.map(p => p.texte); assert.equal(puces.filter(p => p === 'Épingle').length, epingles.length, `${ou} : ${puces}`);
    }
  }
});

test('220 (b) : la tête de ton épingle, au-dessus de l\'anneau, ouvre ton épingle au premier toucher ; son cœur n\'est plus sous le doigt', () => {
  for (const genre of GENRES) for (const echelle of [6.5, 9.5]) for (const structures of [[], undefined]) { const b = banc({ structures }, { genre, camera: { cx: 68, cy: 56, echelle, palier: 1 } });
    for (const [dx, dy] of TETE) { const t = b.toucher(b.pres(dx, dy)), ou = `${genre}, ${echelle}, ${dx} ${dy}`; assert.equal(t.etat.loupe, null, ou); assert.deepEqual([t.etat.feuille?.genre, t.etat.feuille?.numero], ['epingle', 3], ou); } }
});

test('220 (b) : une épingle d\'Azur près de la tête de la tienne, plus loin du doigt qu\'elle, n\'ouvre pas la loupe ici non plus', () => {
  const b = banc({ structures: [], siennes: [[AZUR, F.GENRES_INTENTION.appelEtendue, 75, 57, 0, -1]] }, { genre: 'doigt' });
  for (const [dx, dy] of [[0, -5], [0, -6], [-4, -5]]) { const t = b.toucher(b.pres(dx, dy)); assert.deepEqual([t.etat.loupe, t.etat.feuille?.genre, t.etat.feuille?.numero], [null, 'epingle', 3], `${dx} ${dy}`); }
});

test('220 (c) : à ta merci, le toucher sur son cœur rouvre le choix, ton épingle dessus ou non', () => {
  for (const genre of GENRES) for (const epingles of [[], [ep(3, 2)], [ep(3, 2), ep(4, 5)]]) {
    const b = banc({ epingles, merci: true }, { genre }), t = b.toucher(b.c), ou = `${genre}, ${epingles.length}`;
    assert.equal(effet(t), 'azur', ou); assert.ok(boutons(t).includes('traiter'), `${ou} : ${boutons(t)}`);
  }
});

test('220 (d) : dans la loupe, la même règle ; et la charnière d\'une autre souche ne prend pas le doigt à ton épingle', () => {
  for (const genre of GENRES) {
    // la loupe ouverte à côté de son cœur, sur deux de tes épingles et une charnière d'elle, puis le doigt sur son cœur. (refondu, lot T2b-17, décision 240 c : une charnière d'elle sous ton épingle n'ouvre plus la
    // loupe, une autre épingle à toi l'ouvre. Forme d'avant : « sur ton épingle et une charnière d'elle », sans l'épingle 6)
    const loin = [80, 60], b = banc({ epingles: [ep(3, 2), ep(5, 2, loin), ep(6, 2, [80, 59])], structures: [charniere(...loin), charniere(...COEUR, 10)] }, { genre }), p = b.ecran(...loin), t = b.toucher(p), l = t.etat.loupe;
    assert.notEqual(l, null, genre);
    const dedans = ([x, y]) => [l.cx + (x - l.x) * l.facteur, l.cy + (y - l.y) * l.facteur], tape = q => { for (const phase of ['bas', 'haut']) t.ctl.gestes.pointeur({ phase, id: 2, x: q[0], y: q[1], t: 5000, genre, bouton: 0 }); t.ctl.image(5100, 0); return t.ctl.etat().feuille; };
    const f = tape(dedans(b.c)); assert.deepEqual([f?.genre, f && ici(f)], ['rivale', COEUR], `${genre}, son cœur dans la loupe`);
    // la même loupe, le doigt sur ton autre épingle, un peu à côté de sa pointe
    const u = b.toucher(p), m = u.etat.loupe; for (const phase of ['bas', 'haut']) u.ctl.gestes.pointeur({ phase, id: 2, x: m.cx + (p[0] - m.x) * m.facteur + 10, y: m.cy + (p[1] - m.y) * m.facteur, t: 5000, genre, bouton: 0 }); u.ctl.image(5100, 0);
    assert.deepEqual([u.ctl.etat().feuille?.genre, u.ctl.etat().feuille?.numero], ['epingle', 5], `${genre}, ton épingle dans la loupe`);
  }
});

test('220 (e) : son cœur caché, ton épingle répond comme ailleurs, et rien ne le trahit', () => {
  for (const genre of GENRES) { const b = banc({ voile: true, structures: [] }, { genre, camera: { cx: 68, cy: 56, echelle: 9.5, palier: 1 } }), t = b.toucher(b.c); assert.deepEqual([t.etat.feuille?.genre, t.etat.feuille?.numero], ['epingle', 3], genre); }
});

test('220 : une autre de tes épingles, plus près du doigt que son cœur, garde sa feuille', () => {
  for (const genre of GENRES) { const b = banc({ epingles: [ep(3, 2), ep(5, 2, [77, 61])], structures: [] }, { genre, camera: { cx: 68, cy: 56, echelle: 9.5, palier: 1 } }), t = b.toucher(b.ecran(77, 61)); assert.deepEqual([t.etat.feuille?.genre, t.etat.feuille?.numero], ['epingle', 5], genre); }
});
