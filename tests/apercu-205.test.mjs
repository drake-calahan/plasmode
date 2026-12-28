// Décision 205 (c) du cahier du J3 (§ 0.87, lot T2b-1c) : l'aperçu d'un Appel dit vrai. Avant de cliquer, l'écran tirait un trait droit de la cellule attrapée au doigt, même par-dessus un mur ;
// le bras allait ailleurs (199 b). Il montre maintenant le passage que la pose tracera : le même, au bit près, à monde égal (critère 205-1), et du bras qui servira.
// - La trame n'avait pas de quoi le dire : une cellule du joueur qui ne sert aucun Appel (déliée, décision 155 f ; ou d'un bras qui se rétracte) y ressemblait à une autre. PL_SANS_APPEL, champ 53.
// - Le trait du glisser, celui d'un ordre armé et celui de la croix : le même passage, simplifié comme après la pose (droit à deux cases près).
// Le critère 205-1, mille points dans les quatre lieux et le coût de l'image : tools/sondes/apercu-205.mjs (sa fumée : tests/sondes-t2b1c.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composerCorps } from '../src/logique/coeur.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as PASSAGE from '../src/interface/passage-appel.js';
import { scene as toile, creerLentilles } from '../src/interface/lentilles.js';
import { tracerOrdres } from '../src/interface/trace-ordres.js';
import { petiteScene, poser, coeurEn } from './aides/s1.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, CORPS, DEPART, FLOCON, NU, EPINGLE, CORPS_NU, MUR } from './aides/ordres-s2c1.mjs';

const L = 90, H = 70, i = ([x, y]) => y * L + x;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
/** Un corps, son cœur sur sa première cellule, dans un lieu où l'Appel va droit (sauf `droit` 0) ; aucune cellule ne pousse d'elle-même. `voir` : la trame, lue. */
function scene(corps, { droit = 1, murs = [], autres = [] } = {}) {
  const s = petiteScene({ L, H, murs }), { monde: m, org } = s;
  m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1, ...(droit ? { appelDroit: 1 } : {}) };
  poser(m, org, corps); coeurEn(m, org, ...corps[0]); composerCorps(m); org.revele.fill(1);
  for (const [x, y] of autres) m.proprio[i([x, y])] = 2;
  INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  const tampon = new ArrayBuffer(F.tailleTrame(L, H)), E = creerEcrivain(m, [tampon]), l = creerLecteur();
  s.voir = () => { ecrireTrame(E, 0); return l.lire(tampon); };
  // l'aperçu de l'Appel à (x, y), puis le passage que la pose trace dans le même monde
  s.comparer = (x, y) => {
    const S = new Int32Array(2 * F.PS_SOMMETS).fill(7), n = PASSAGE.apercuAppel(s.voir(), x, y, S);
    INTENTION.appelerEpingle(m, org, x, y, INTENTION.TYPE_ETENDUE); const e = org.etat.intentions.at(-1), pose = [...e.passage];
    INTENTION.leverEpingle(m, org, e.n); for (const j of org.etat.jetons) Object.assign(j, { etat: 0, fin: -1 });   // (le jeton levé se verrouille : l'essai le rend)
    assert.deepEqual([...S], pose, `l'Appel à (${x}, ${y})`); assert.equal(n, pose.includes(-1) ? pose.indexOf(-1) : pose.length);
    return pose.slice(0, n);
  };
  return s;
}
const TRONC = segment(10, 34, 60, 34), NORD = segment(30, 20, 30, 33), SUD = segment(50, 35, 50, 48);

test('205 (c) : l\'aperçu est le passage que la pose trace — droit sans rien devant, le long d\'un mur ses coins compris, d\'un bras ou d\'un autre, jusqu\'au bord du sol', () => {
  const s = scene([...TRONC, ...NORD, ...SUD], { murs: [...rect(64, 24, 66, 46), ...rect(20, 10, 40, 12)] });
  assert.deepEqual(s.comparer(30, 16), [30, 20, 30, 16]);
  assert.ok(s.comparer(80, 36).length > 4, 'derrière le mur, une ligne brisée'); assert.ok(s.comparer(30, 5).length > 4);
  for (let y = 2; y < H - 2; y += 5) for (let x = 2; x < L - 2; x += 7) if (s.monde.mur[i([x, y])] === 0 && s.monde.proprio[i([x, y])] === 0) s.comparer(x, y);
});

test('205 (c) : dans un semis de murs, où un pas en diagonale peut avoir la bonne distance et couper un coin, l\'aperçu prend les mêmes pas que la pose', () => {
  for (let g = 1; g <= 4; g++) {
    // un semis fixe : un mur sur trois ou quatre cellules, jamais sur le corps ni à côté de lui
    const murs = []; let a = 7919 * g; for (let y = 2; y < H - 2; y++) for (let x = 2; x < L - 2; x++) { a = (a * 48271) % 2147483647; if (a % 100 < 22 + 2 * g && (y < 33 || y > 35 || x > 26)) murs.push([x, y]); }
    const s = scene(segment(10, 34, 24, 34), { murs });
    for (let y = 14; y < 56; y += 2) for (let x = 28; x < 52; x += 2) if (s.monde.mur[i([x, y])] === 0) s.comparer(x, y);
  }
});

test('205 (c) : une autre qui se montre ferme le passage de l\'aperçu comme celui de la pose ; dans l\'ombre, ni l\'un ni l\'autre ne la contourne ; tout fermé, tous deux passent par les murs seuls', () => {
  const autres = segment(70, 20, 70, 50), vue = scene(TRONC, { autres }), ombre = scene(TRONC, { autres }), cage = scene(TRONC, { autres: [...segment(72, 30, 80, 30), ...segment(72, 38, 80, 38), ...segment(72, 30, 72, 38), ...segment(80, 30, 80, 38)] });
  assert.ok(vue.comparer(78, 34).length > 4, 'elle se contourne');
  for (const [x, y] of autres) ombre.org.revele[i([x, y])] = 0;
  assert.deepEqual(ombre.comparer(78, 34), [60, 34, 78, 34], 'cachée, elle ne ferme rien, sinon le trait dirait qu\'elle est là');
  assert.deepEqual(cage.comparer(76, 34), [60, 34, 76, 34]);
});

test('205 (c) : l\'aperçu ne part ni d\'un morceau délié ni d\'un bras qui se rétracte — PL_SANS_APPEL (champ 53) est sur ces cellules du joueur, et sur elles seules ; là où l\'Appel ne va pas droit, nulle part', () => {
  const s = scene([...TRONC, ...NORD, ...SUD]), m = s.monde, dites = v => [...v.porteeLame.keys()].filter(c => (v.porteeLame[c] & F.PL_SANS_APPEL) !== 0);
  assert.ok(F.PL_SANS_APPEL > 0 && (F.PL_SANS_APPEL & (F.PL_TRAIT | F.PL_BOUT | F.PL_BRAS | F.PL_PLAIE)) === 0);
  assert.deepEqual(dites(s.voir()), []); assert.deepEqual(s.comparer(30, 8), [30, 20, 30, 8]);
  for (const [x, y] of NORD.slice(0, 6)) m.tDelie[i([x, y])] = 5;
  for (const [x, y] of SUD) m.rendue[i([x, y])] = 1 + (y - 35);
  const attendues = [...NORD.slice(0, 6), ...SUD].map(i).sort((a, b) => a - b);
  assert.deepEqual(dites(s.voir()), attendues);
  assert.deepEqual(s.comparer(30, 8), [30, 26, 30, 8]); assert.equal(i(s.comparer(50, 60)) >= 0, true); assert.ok(!attendues.includes(i(s.comparer(50, 60).slice(0, 2))));
  const t = scene([...TRONC, ...NORD], { droit: 0 }); t.monde.tDelie[i(NORD[0])] = 5; t.monde.rendue[i(NORD[1])] = 3; assert.deepEqual(dites(t.voir()), []);
  // là où un morceau délié pousse de lui-même, la règle s'en sert, et l'aperçu aussi (aucun des quatre lieux ; Azur, elle, est toujours dans ce cas)
  const u = scene([...TRONC, ...NORD]), w = u.monde; w.etatJ2.lieu.pousseChoisie = 0; w.tDelie[i(NORD[0])] = 5; w.rendue[i(NORD[8])] = 3; assert.deepEqual(dites(u.voir()), [i(NORD[8])]); assert.deepEqual(u.comparer(30, 8), [30, 20, 30, 8]);
});

test('205 (c) : le trait de l\'aperçu est celui d\'après la pose — droit tant que le passage l\'est à deux cases près, sinon par ses coins', () => {
  const trait = l => { const S = new Int32Array(2 * F.PS_SOMMETS).fill(-1); S.set(l); return PASSAGE.traitDePassage(S, l.length); };
  assert.deepEqual(trait([60, 52, 80, 52]), [60, 52, 80, 52]);
  assert.deepEqual(trait([60, 52, 70, 54, 80, 52]), [60, 52, 80, 52], 'deux cases');
  assert.deepEqual(trait([60, 52, 70, 55, 80, 52]), [60, 52, 70, 55, 80, 52], 'trois');
  assert.deepEqual(trait([60, 52, 60, 52]), [], 'l\'Appel sur le corps même : rien à tracer');
});

// ---------------------------------------------------------------- à l'écran

const VERS = [80, 40];
/** L'aperçu de la trame du banc, pour comparer. */
const attendu = (b, [x, y]) => { const S = new Int32Array(2 * F.PS_SOMMETS), n = PASSAGE.apercuAppel(b.vue, x, y, S); return PASSAGE.traitDePassage(S, n); };
const vise = b => b.etat().visee?.trait ?? null;
/** Le glisser commencé, le doigt encore posé. */
function tirer(b, de, a) { const d = b.ecran(de), f = b.ecran(a); b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); } return b.attendre(20); }
const peindre = b => toile(b.vue, b.etat(), b.camera, { mesurer: t => 6 * t.length, u1: true });
const aPx = (b, l) => { const r = []; for (let k = 0; k < l.length; k += 2) { const p = b.ecran([l[k], l[k + 1]]); r.push([Math.round(p.x), Math.round(p.y)]); } return r; };
const lignePx = c => Array.from({ length: c.n }, (_, k) => [Math.round(c.xs[k]), Math.round(c.ys[k])]);

test('205 (c) : un glisser montre le bras qui servira et le passage, pas la cellule attrapée — le ruban va du bras à la cible, son mot reste au doigt ; il se refait quand le corps change', () => {
  const b = tirer(banc({ appelDroit: true }), DEPART, VERS), t = vise(b);
  assert.deepEqual(t, attendu(b, VERS)); assert.notDeepEqual(t.slice(0, 2), DEPART);
  const r = peindre(b).ruban, doigt = b.ecran(VERS);
  assert.deepEqual(lignePx(r), aPx(b, t)); assert.deepEqual([Math.round(r.x1), Math.round(r.y1)], [Math.round(doigt.x), Math.round(doigt.y)]); assert.equal(r.valide, true);
  assert.equal(peindre(b).ordres.chemins.length, 0, 'une seule fois');
  // le doigt immobile, un bras de plus au tic suivant : le trait part de lui
  b.trame({ corps: [...CORPS, ...segment(67, 51, 72, 46)] }); b.attendre(20);
  assert.deepEqual(vise(b).slice(0, 2), [72, 46]); assert.deepEqual(vise(b), attendu(b, VERS));
  // relâché, l'ordre part et l'aperçu s'en va
  b.p('haut', doigt); b.attendre(20); assert.equal(vise(b), null); assert.deepEqual([b.soumis[0].x, b.soumis[0].y], VERS);
});

test('205 (c) : un mur entre le bras et la cible — le trait d\'avant le clic le contourne ; avant, il passait droit par-dessus', () => {
  // la boîte ronde : de son bord nord à son bord ouest, le long du mur
  const corps = segment(52, 10, 70, 10).concat(segment(70, 11, 70, 13)), b = banc({ appelDroit: true, monde: { corps, coeurs: [{ x: 60, y: 10, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: segment(80, 5, 80, 60).map(([x, y]) => [x, y, 2]) } });
  tirer(b, [60, 10], [90, 40]); const t = vise(b); assert.deepEqual(t, attendu(b, [90, 40])); assert.ok(t.length > 4, `${t}`);
  assert.deepEqual(lignePx(peindre(b).ruban), aPx(b, t));
});

test('205 (c) : l\'ordre armé et la croix montrent le même passage avant le clic — [D\'abord] vers un nouvel Appel, [Tenir] sur un flocon libre, la croix au repos ; en pointillés, ses coins gardés', () => {
  const b = banc({ appelDroit: true }); b.ordre('dabord'); b.survol(VERS); assert.deepEqual(vise(b), attendu(b, VERS));
  const c = peindre(b).ordres.chemins; assert.equal(c.length, 1); assert.equal(c[0].genre, 'appel'); assert.deepEqual(lignePx(c[0]), aPx(b, vise(b)));
  b.survol(EPINGLE); assert.equal(vise(b), null, 'une épingle posée : aucun nouveau bras'); b.survol(MUR); assert.equal(vise(b), null, 'un mur');
  const t = banc({ appelDroit: true }); t.ordre('tenir'); t.survol([69, 53]); assert.ok(vise(t) !== null); assert.deepEqual(vise(t), attendu(t, [t.etat().visee.x, t.etat().visee.y]));
  const k = banc({ appelDroit: true }); k.touche('KeyC'); for (let n = 0; n < 4; n++) k.touche('Shift+ArrowUp'); for (let n = 0; n < 3; n++) k.touche('Shift+ArrowRight');
  const v = k.etat().visee; assert.notEqual(v, null); assert.deepEqual(vise(k), attendu(k, [v.x, v.y])); assert.equal(peindre(k).ordres.chemins[0].genre, 'appel');
  // un tracé par ses coins : des droites, aucune courbe
  const pas = [], ctx = new Proxy({}, { get: (_, n) => (...a) => { if (n === 'lineTo' || n === 'quadraticCurveTo') pas.push(n); return { addColorStop() {} }; }, set: () => true });
  tracerOrdres(ctx, { ...peindre(k).ordres, croix: null, bulle: null, jalons: [], chemins: [{ n: 3, genre: 'appel', xs: [0, 10, 20], ys: [0, 10, 0] }] }, 1); assert.deepEqual(pas, ['lineTo', 'lineTo', 'lineTo', 'lineTo']);
});

test('205 (c) : rien ne se promet de faux — ni trait sur un refus, une feuille à ouvrir ou une Morsure ; là où l\'Appel ne va pas droit (Le dédale, Carmin), l\'écran d\'avant', () => {
  const b = tirer(banc({ appelDroit: true }), DEPART, [52, 1.5]); assert.equal(vise(b), null); const r = peindre(b).ruban; assert.equal(r.n, 0); assert.equal(r.valide, false);
  const m = tirer(banc({ appelDroit: true }), DEPART, [78, 70]); assert.equal(m.etat().ruban.genre, 'morsure'); assert.equal(vise(m), null);
  const d = tirer(banc(), DEPART, VERS); assert.equal(vise(d), null); const q = peindre(d).ruban; assert.equal(q.n, 0); assert.equal(q.valide, true);
  const a = banc(); a.ordre('dabord'); a.survol(VERS); assert.equal(vise(a), null); assert.equal(peindre(a).ordres.chemins.length, 0);
});

test('205-1, l\'image : le passage ne se refait qu\'à un nouveau tic ou une autre cellule visée — la souris qui tremble dans sa cellule garde le même trait, la caméra qui bouge aussi', () => {
  const b = banc({ appelDroit: true }); b.ordre('dabord'); b.survol(VERS); const t = vise(b);
  b.survol([VERS[0] + 0.2, VERS[1] + 0.3]); assert.equal(vise(b), t); b.trame(); b.attendre(20); assert.equal(vise(b), t, 'un tic de plus, le même passage : le même trait');
  b.survol([VERS[0] + 3, VERS[1]]); assert.notDeepEqual(vise(b), t);
});

test('205-1, l\'image : sur la même cellule et au même tic, la recherche ne se refait pas ; au tic suivant, une fois', () => {
  const b = banc({ appelDroit: true }); b.ordre('dabord');
  let lus = 0; const suivre = () => { const P = b.vue.porteeLame; lus = 0; Object.defineProperty(b.vue, 'porteeLame', { configurable: true, get() { lus++; return P; } }); };
  suivre(); b.survol(VERS); assert.ok(lus >= 1, 'la première fois, elle lit d\'où part un Appel'); lus = 0;
  for (const d of [0.1, 0.2, 0.3]) b.survol([VERS[0] + d, VERS[1] + d]); assert.equal(lus, 0, 'la souris tremble dans sa cellule');
  b.trame(); suivre(); b.attendre(20); const un = lus; assert.ok(un >= 1); b.attendre(20); b.attendre(20); assert.equal(lus, un, 'trois images, un tic : une recherche');
});

test('205 (c), le doigt immobile : un bras pousse loin de l\'ancien corps, le trait part de lui ; trop loin, puis un bras assez près : le refus s\'en va', () => {
  const b = tirer(banc({ appelDroit: true }), DEPART, VERS); assert.notEqual(vise(b), null);
  // plus près de la cible, et plus loin qu'elle du corps d'avant
  b.trame({ corps: [...CORPS, ...segment(88, 44, 88, 48)] }); b.attendre(20); assert.deepEqual(vise(b).slice(0, 2), [88, 44]); assert.deepEqual(vise(b), attendu(b, VERS));
  const monde = { corps: segment(10, 45, 14, 45), coeurs: [{ x: 12, y: 45, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: [] }, LOIN = [90, 45], c = tirer(banc({ appelDroit: true, monde }), [14, 45], LOIN);
  assert.deepEqual([c.etat().visee.refus, c.etat().visee.mot, vise(c)], [true, 'Trop loin', null]);
  c.trame({ ...monde, corps: segment(10, 45, 40, 45) }); c.attendre(20); const v = c.etat().visee; assert.equal(v.refus, false); assert.notEqual(v.mot, 'Trop loin'); assert.deepEqual(vise(c), [40, 45, 90, 45]);
});

test('205 (c) : la toile peint le ruban le long du passage, ses coins compris ; là où l\'Appel ne va pas droit, d\'un trait, de la cellule attrapée', () => {
  const corps = segment(52, 10, 70, 10).concat(segment(70, 11, 70, 13)), monde = { corps, coeurs: [{ x: 60, y: 10, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: segment(80, 5, 80, 60).map(([x, y]) => [x, y, 2]) };
  const peint = b => {
    let largeur = 0, ligne = []; const lignes = [], ctx = new Proxy({}, { get: (_, n) => (n === 'measureText' ? () => ({ width: 6 }) : (...a) => { if (n === 'beginPath') ligne = []; if (n === 'moveTo' || n === 'lineTo') ligne.push(a.map(Math.round)); if (n === 'stroke' && largeur === 6) lignes.push(ligne); return { addColorStop() {} }; }), set: (_, n, v) => { if (n === 'lineWidth') largeur = v; return true; } });
    creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(b.vue, b.etat(), b.camera, { largeur: 823, hauteur: 707, u1: true }); return lignes;
  };
  const b = tirer(banc({ appelDroit: true, monde }), [60, 10], [90, 40]), t = aPx(b, vise(b)); assert.ok(t.length > 2); assert.ok(peint(b).some(l => JSON.stringify(l) === JSON.stringify(t)), JSON.stringify([t, peint(b)]));
  const d = tirer(banc({ monde }), [60, 10], [90, 40]); assert.ok(peint(d).some(l => JSON.stringify(l) === JSON.stringify(aPx(d, [60, 10, 90, 40]))));
});

test('205 (c), près d\'Azur : le doigt entre son bras et sa peau, le ruban dit un Appel — son trait va à la cellule que [Appel ici] posera, pas à une autre', () => {
  // un bras qui longe Azur (ligne 70, colonnes 72 à 84) à trois lignes d'elle ; relâché là, l'écran demande lequel des deux ordres (172 b)
  const monde = { corps: [...CORPS, ...segment(66, 53, 66, 67), ...segment(66, 67, 80, 67)], epingles: [], gisements: [] };
  let demandes = 0;
  for (const x of [73.2, 76.5, 79.8]) for (const y of [68.1, 68.6, 69, 69.9]) {
    const b = tirer(banc({ appelDroit: true, monde }), DEPART, [x, y]), genre = b.etat().ruban.genre, t = vise(b);
    if (genre !== 'appel') { assert.equal(t, null, `(${x}, ${y}) ${genre}`); continue; }
    const v = b.vue; b.p('haut', b.ecran([x, y])); b.attendre(20); if (b.soumis.length === 0) { assert.equal(b.ctl.bouton('appel'), true); demandes++; }
    const c = b.soumis[0]; assert.equal(c.type, 'appeler'); assert.deepEqual(t.slice(-2), [c.x, c.y], `(${x}, ${y})`); assert.deepEqual(t, attendu({ vue: v }, [c.x, c.y]));
  }
  assert.ok(demandes >= 3, `${demandes}`);
  // un petit flocon qu'elle couvre en entier attire le doigt : l'Appel ne se pose pas dans son corps, mais à la cellule libre la plus proche ; le trait va là
  const couvert = { corps: monde.corps, epingles: [], etrangers: [[78, 70, 2], [77, 70, 2], [79, 70, 2], [78, 69, 2], [78, 71, 2]], gisements: [{ numero: 5, x: 78, y: 70, reste: 200, resteInitial: 250, rayon: 1 }] };
  const b = tirer(banc({ appelDroit: true, monde: couvert, genre: 'doigt' }), DEPART, [77.2, 68.6]), t = vise(b); assert.equal(b.etat().ruban.genre, 'appel'); b.p('haut', b.ecran([77.2, 68.6])); b.attendre(20);
  assert.equal(b.ctl.bouton('appel'), true); const c = b.soumis[0]; assert.deepEqual([c.type, c.x, c.y], ['appeler', 78, 68]); assert.deepEqual(t.slice(-2), [78, 68]);
});

test('205 (c), 157 (m) : tiré sur la part d\'un second cœur, l\'Appel se pose au milieu du passage qui la recoud — le trait va là, pas sous le doigt', () => {
  const coeurs = [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }, { x: 76, y: 52, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }], SUR = [72.5, 52.5];
  const b = tirer(banc({ appelDroit: true, notions: ['appel', 'cran', 'poussee', 'coupe'], monde: { corps: [...segment(50, 52, 62, 52), ...segment(69, 52, 80, 52)], coeurs, etrangers: [], epingles: [], gisements: [], structures: [] } }), [60.5, 52.5], SUR), t = vise(b), v = b.vue;
  b.p('haut', b.ecran(SUR)); b.attendre(20); const c = b.soumis[0]; assert.deepEqual([c.type, c.y, c.x > 62 && c.x < 69], ['appeler', 52, true]);
  assert.deepEqual(t.slice(-2), [c.x, c.y]); assert.deepEqual(t, attendu({ vue: v }, [c.x, c.y]));
});

test('205 (c) : la croix au repos sur un flocon déjà appelé — Entrée ouvre sa feuille, aucun bras de plus : pas de trait ; un flocon qu\'aucun Appel ne vise, si', () => {
  const vers = (b, [x, y]) => { b.touche('KeyC'); const dx = x - 52, dy = y - 52; for (let n = 0; n < Math.abs(dx); n++) b.touche(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); for (let n = 0; n < Math.abs(dy); n++) b.touche(dy > 0 ? 'ArrowDown' : 'ArrowUp'); return b; };
  const flocon = { numero: 5, x: 40, y: 34, reste: 200, resteInitial: 250, rayon: 5 }, but = [42, 36], monde = epingles => ({ gisements: [flocon], epingles });
  const libre = vers(banc({ appelDroit: true, monde: monde([]) }), but); assert.deepEqual([libre.etat().croix.x, libre.etat().croix.y], but); assert.deepEqual(vise(libre), attendu(libre, but));
  const pris = vers(banc({ appelDroit: true, monde: monde([{ numero: 3, x: 40, y: 34, t0: 100, type: F.TYPES_EPINGLE.gisement }]) }), but); assert.notEqual(pris.etat().visee, null); assert.equal(vise(pris), null);
});

test('205 (c) : la page donne `appelDroit` du lieu au contrôle', () => {
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /appelDroit: lieu\.appelDroit === 1,/);
});

test('205 (c) : trop loin — la pose serait refusée, aucun passage ne se tracera : l\'aperçu le dit avant le clic, « Trop loin », et ne tire aucun trait plein ; avant, il promettait un Appel', () => {
  // la règle compte 60 cases avec le grain du sol, que la trame ne porte pas : l'aperçu ne refuse qu'à 66 cases nominales, où la règle refuse toujours (docs/v2/s1/lot-t2b-1c.md)
  const s = scene(segment(4, 34, 10, 34)), S = new Int32Array(2 * F.PS_SOMMETS), n = (x, y) => PASSAGE.apercuAppel(s.voir(), x, y, S);
  // (205 c, demandé à la réception du lot : entre 61 et 66 cases, l'aperçu ne promet plus, il dit « à la limite » : ses coordonnées comptées en négatif. Forme d'avant : `n(75, 34)` valait 4, une promesse)
  assert.equal(n(70, 34), 4, 'à 60 cases'); assert.equal(n(71, 34), -4, 'à 61'); assert.equal(n(75, 34), -4, 'à 65'); assert.deepEqual([...S].slice(0, 5), [10, 34, 75, 34, -1]); assert.equal(n(76, 34), 0, 'à 66'); assert.ok([...S].every(v => v === -1));
  // le détour autour d'une autre ne compte pas : la règle ne juge la portée que par les murs
  const d = scene(segment(4, 34, 10, 34), { autres: segment(40, 4, 40, 64) }); assert.ok(d.comparer(62, 34).length > 4);
  { const m = PASSAGE.apercuAppel(d.voir(), 73, 34, S); assert.ok(m < -4, `${m} : à 63 cases par les murs, la limite, le passage la contourne toujours`); }
  // près de la cible, une cellule d'où ne part aucun Appel : d'un bras qui se rétracte, la règle la compte dans la portée ; d'un morceau délié, non. La trame ne dit pas lequel des deux : la limite
  for (const [bras, permis] of [['rendue', true], ['tDelie', false]]) {
    const e = scene([...segment(4, 34, 10, 34), [50, 34]]), m = e.monde; m.tDelie[i([50, 34])] = -1; m[bras][i([50, 34])] = 5; const S = new Int32Array(2 * F.PS_SOMMETS);
    assert.equal(INTENTION.aPortee(m, e.org, 80, 34), permis, bras); assert.equal(PASSAGE.apercuAppel(e.voir(), 80, 34, S), -4, bras); assert.deepEqual([...S].slice(0, 4), [10, 34, 80, 34]);
  }
  const b = banc({ appelDroit: true, monde: { corps: segment(10, 45, 14, 45), coeurs: [{ x: 12, y: 45, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: [] } }), LOIN = [90, 45];
  tirer(b, [14, 45], LOIN); assert.equal(vise(b), null); assert.deepEqual([b.etat().visee.refus, b.etat().visee.mot], [true, 'Trop loin']);
  const r = peindre(b).ruban; assert.deepEqual([r.n, r.valide, r.texte], [0, false, 'Trop loin']);
  b.p('bouge', b.ecran([60, 45])); b.attendre(20); assert.deepEqual([b.etat().visee.refus, peindre(b).ruban.valide], [false, true]); assert.deepEqual(vise(b), [14, 45, 60, 45]);
  const manques = relever('Trop loin'); assert.deepEqual(manques, [], decrireManques('Trop loin', manques));
});

test('205 (c), à la limite de ta portée : entre 61 et 66 cases, la règle accepte ou refuse selon le grain du sol, que la trame ne porte pas — le trait montre le passage, gris et pointillé, et ne promet rien ; relâché, l\'Appel part et la règle tranche', () => {
  const LIMITE = 'À la limite de ta portée', monde = { corps: segment(10, 45, 14, 45), coeurs: [{ x: 12, y: 45, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: [] }, b = tirer(banc({ appelDroit: true, monde }), [14, 45], [77, 45]);
  assert.deepEqual([b.etat().visee.mot, b.etat().visee.refus, b.etat().visee.limite], [LIMITE, false, true]); assert.deepEqual(vise(b), [14, 45, 77, 45]);
  const r = peindre(b).ruban; assert.deepEqual([r.n, r.valide, r.texte], [2, false, LIMITE]); assert.deepEqual(lignePx(r), aPx(b, vise(b)));
  // plus près, il promet ; plus loin, il refuse ; revenu, la limite de nouveau
  b.p('bouge', b.ecran([70, 45])); b.attendre(20); assert.deepEqual([b.etat().visee.limite, b.etat().visee.refus, peindre(b).ruban.valide], [false, false, true]); assert.notEqual(b.etat().visee.mot, LIMITE);
  b.p('bouge', b.ecran([90, 45])); b.attendre(20); assert.deepEqual([b.etat().visee.mot, b.etat().visee.limite, b.etat().visee.refus, vise(b)], ['Trop loin', false, true, null]);
  b.p('bouge', b.ecran([77, 45])); b.attendre(20); assert.deepEqual([b.etat().visee.mot, vise(b)], [LIMITE, [14, 45, 77, 45]]);
  // le doigt immobile, le corps pousse d'assez : la promesse revient ; il recule : elle s'en va
  b.trame({ ...monde, corps: segment(10, 45, 20, 45) }); b.attendre(20); assert.deepEqual([b.etat().visee.limite, peindre(b).ruban.valide], [false, true]); assert.notEqual(b.etat().visee.mot, LIMITE);
  b.trame(monde); b.attendre(20); assert.deepEqual([b.etat().visee.limite, b.etat().visee.mot], [true, LIMITE]);
  // une cellule du joueur cernée par une autre : plus près par les murs, elle porte l'Appel ; aucun passage n'en part. La promesse vient sans que le trait bouge d'un sommet
  { const cerne = { ...monde, etrangers: [...segment(22, 43, 26, 43), ...segment(22, 47, 26, 47), ...segment(22, 44, 22, 46), ...segment(26, 44, 26, 46)].map(([x, y]) => [x, y, 2]) }, c = tirer(banc({ appelDroit: true, monde: cerne }), [14, 45], [77, 45]), t = vise(c);
    assert.deepEqual([c.etat().visee.limite, t.length > 4], [true, true]); c.trame({ ...cerne, corps: [...monde.corps, [24, 45]] }); c.attendre(20);
    assert.deepEqual([c.etat().visee.limite, c.etat().visee.refus, vise(c)], [false, false, t]); assert.notEqual(c.etat().visee.mot, LIMITE); }
  b.p('haut', b.ecran([77, 45])); b.attendre(20); assert.deepEqual([b.soumis[0].type, b.soumis[0].x, b.soumis[0].y], ['appeler', 77, 45]);
  // [D'abord] armé à la souris : le chemin au sol, gris lui aussi ; sa bulle n'est pas celle d'un refus
  const d = banc({ appelDroit: true, monde }); d.ordre('dabord'); d.survol([77, 45]); assert.deepEqual([d.etat().visee.mot, vise(d)], [LIMITE, [14, 45, 77, 45]]);
  const o = peindre(d).ordres; assert.deepEqual([o.chemins.length, o.chemins[0].genre, o.bulle.texte, o.bulle.refus], [1, 'limite', LIMITE, false]); d.survol([60, 45]); assert.equal(peindre(d).ordres.chemins[0].genre, 'appel');
  // sur la toile : le gris du ruban sans promesse, en pointillés, d'un coin à l'autre par des droites
  const traits = []; let couleur = '', tirets = [], pas = []; const ctx = new Proxy({}, { get: (_, n) => (...a) => { if (n === 'setLineDash') tirets = a[0]; if (n === 'beginPath') pas = []; if (n === 'lineTo' || n === 'quadraticCurveTo') pas.push(n); if (n === 'stroke') traits.push([couleur, tirets.length > 0, pas.join(' ')]); }, set: (_, n, v) => { if (n === 'strokeStyle') couleur = v; return true; } });
  tracerOrdres(ctx, { ...o, croix: null, bulle: null, jalons: [], chemins: [{ n: 3, genre: 'limite', xs: [0, 10, 20], ys: [0, 10, 0] }] }, 1); assert.deepEqual(traits.map(x => x.slice(1)), [[false, 'lineTo lineTo'], [true, 'lineTo lineTo']]); assert.match(traits[1][0], /^rgba\(240, 232, 205, /);
  const manques = relever(LIMITE); assert.deepEqual(manques, [], decrireManques(LIMITE, manques));
});
