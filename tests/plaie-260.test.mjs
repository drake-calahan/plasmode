// Décision 260 (d) du cahier du J3 (lot T2b-23) : la plaie d'une coupe se dessine sur la carte, avec sa durée vraie. Le joueur neuf a a attendu dix-sept secondes que la sienne guérisse : « rien ne montre
// sur l'image où est la plaie ni quand elle finit ». Le sol que la règle ferme (champ 53, PL_SOL_EN_PLAIE), haché ; et, à côté, le temps qui reste (champ 28).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { COULEURS_SIGNES, creerSignes } from '../src/interface/signes.js';
import { creerPlaies, finPlaie } from '../src/interface/plaies.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { LEGENDE_SIGNES, motPlaie, motPlaieCourt, phrasePlaie } from '../src/interface/textes/signes.js';
import { DUREE_PLAIE } from '../src/interface/textes/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { lire, pageDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ')), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); }, TAILLES = [[1400, 966], [823, 412], [390, 844]];
/** Le sol à `r` cases au plus de (x, y). */
const rond = (x, y, r = 2.5) => { const c = []; for (let v = Math.ceil(y - r); v <= y + r; v++) for (let u = Math.ceil(x - r); u <= x + r; u++) if ((u - x) ** 2 + (v - y) ** 2 <= r * r) c.push([u, v]); return c; };
/** Une trame, et ses plaies : `[x, y, fin]`, chacune son rond de sol fermé (ou `cases`). */
function vue(plaies, { tic = 300, cases = null, ...o } = {}) {
  const v = lire([], { tic, taches: [], gisements: [], ...o }); v.revele.fill(1); for (let r = 0; r < F.CI_LIGNES; r++) v.mercisCicatrices[(F.CI_PREMIERE + r) * F.MC_LARGEUR] = F.VIDE;
  plaies.forEach(([x, y, fin], r) => v.mercisCicatrices.set([x, y, 3, fin], (F.CI_PREMIERE + r) * F.MC_LARGEUR));
  for (const [x, y] of cases ?? plaies.flatMap(([x, y]) => rond(x, y))) v.porteeLame[y * v.W + x] |= F.PL_SOL_EN_PLAIE; return v;
}
const mots = q => q.signes.pose.filter(o => o.genre === 'plaie'), dits = q => mots(q).map(o => net(o.texte)).sort(), HACHE = COULEURS_SIGNES.plaie, hachures = q => q.N.traits.filter(t => t.couleur === HACHE);
const PLEINE = [{ texte: 'a', x: 20, y: 20, l: 10, h: 10 }, { texte: 'b', x: 20, y: 40, l: 10, h: 10 }, { texte: 'c', x: 20, y: 60, l: 10, h: 10 }];

test('260 d : le sol en plaie est haché, case par case, et rien d\'autre ; sans plaie, rien', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue([[80, 30, 540]]), { l, h }), T = hachures(q); assert.equal(T.length, 1, `${l}`); assert.equal(hachures(pageDe(vue([]), { l, h })).length, 0);
    // chaque hachure reste dans le rond fermé, à une case près, et elles le couvrent
    const c = versEcran(q.camera, 80.5, 30.5), P = T[0].chemins.flat(), R = 3.6 * q.camera.echelle; assert.ok(P.length >= 12, `${P.length}`);
    for (const [x, y] of P) assert.ok(Math.hypot(x - c.x, y - c.y) <= R, `${l} : ${x}, ${y}`);
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) assert.ok(P.some(([x, y]) => sx * (x - c.x) + sy * (y - c.y) > q.camera.echelle), `${l}, vers ${sx}, ${sy}`);
  }
});

test('260 d : une case où vit une cellule n\'est pas hachée, ni un sol que tu ne vois pas : la plaie est ce que la règle ferme', () => {
  const S = creerPlaies(), v = vue([[80, 30, 540]], { corps: [[52, 52], [80, 30]] }), n = rond(80, 30).length; S.lire(v); assert.equal(S.cases.n, n - 1, 'ta cellule en (80, 30)');
  const w = vue([[80, 30, 540]]); w.revele[30 * w.W + 81] = 0; S.lire(w); assert.equal(S.cases.n, n - 1);
  // finie, il n'en reste rien ; et une partie recommencée oublie les siennes
  S.lire(vue([[80, 30, 540]], { tic: 310 })); assert.equal(S.cases.n, n); S.lire(vue([], { tic: 540 })); assert.equal(S.cases.n, 0); assert.equal(S.n, 0); S.lire(vue([[80, 30, 370]], { tic: 10 })); assert.equal(S.n, 1);
});

test('260 d : à côté, dans combien elle se ferme, à la seconde ; à l\'étroit, la forme courte ; deux plaies, deux temps', () => {
  assert.deepEqual(dits(pageDe(vue([[80, 30, 540]]))), ['Plaie fermée dans 24 s']); assert.deepEqual(dits(pageDe(vue([[80, 30, 660]]))), ['Plaie fermée dans 36 s'], 'tout juste ouverte');
  assert.deepEqual(dits(pageDe(vue([[80, 30, 301]]))), ['Plaie fermée dans 1 s']); assert.deepEqual(dits(pageDe(vue([[80, 30, 540], [40, 74, 400]]))), ['Plaie fermée dans 10 s', 'Plaie fermée dans 24 s']);
  assert.equal(net(motPlaieCourt(24)), 'Plaie : 24 s'); assert.equal(net(motPlaie(DUREE_PLAIE / 10)), 'Plaie fermée dans 36 s', 'la table va jusqu\'à sa durée');
  for (let s = 0; s <= DUREE_PLAIE / 10; s++) { assert.match(net(motPlaie(s)), new RegExp(` ${s} s$`)); assert.match(net(motPlaieCourt(s)), new RegExp(` ${s} s$`)); } conforme(motPlaie(24)); conforme(motPlaieCourt(24));
  for (const [l, h] of TAILLES) for (const o of mots(pageDe(vue([[80, 30, 540]]), { l, h }))) assert.ok(Math.hypot(o.x - o.ax, o.y - o.ay) < 9 * 966 / 80, `${l}`);
});

test('260 d : au téléphone, et quand la forme longue n\'a plus sa place près de la plaie, la forme courte ; près d\'elle, elle passe devant une longue plus loin', () => {
  for (const [[l, h], dit] of [[[1400, 966], 'Plaie fermée dans 24 s'], [[823, 412], 'Plaie fermée dans 24 s'], [[390, 844], 'Plaie : 24 s']]) assert.deepEqual(dits(pageDe(vue([[80, 30, 540]]), { l, h })), [dit], `${l}`);
  // trois murs autour d'elle : la longue irait au-delà
  const c = versEcran(pageDe(vue([[80, 30, 540]])).camera, 80.5, 30.5), murs = [[-290, 0, 400, 300], [290, 0, 400, 300]].map(([x, y, l, h]) => ({ texte: 'm', x: c.x + x, y: c.y + y, l, h })), [o] = mots(pageDe(vue([[80, 30, 540]]), { mots: murs }));
  assert.equal(net(o.texte), 'Plaie : 24 s'); assert.ok(Math.abs(o.x - c.x) < 5 && Math.abs(o.y - c.y) < 150);
});

test('260 d : à l\'étroit, d\'une image à l\'autre, le mot court reste écrit, à sa place, et son temps avance', () => {
  const signes = creerSignes(), c = versEcran(pageDe(vue([[80, 30, 540]])).camera, 80.5, 30.5), murs = [-1, 1].map(s => ({ texte: 'm', x: c.x + s * 290, y: c.y, l: 400, h: 3000 })); let la = null;
  for (let k = 0; k < 30; k++) {
    const q = pageDe(vue([[80, 30, 540]], { tic: 300 + k }), { mots: murs, signes }), M = mots(q); assert.equal(M.length, 1, `image ${k}`); assert.equal(net(M[0].texte), `Plaie : ${Math.ceil((240 - k) / 10)} s`, `image ${k}`);
    la ??= [M[0].x, M[0].y]; assert.deepEqual([M[0].x, M[0].y], la, `image ${k}`);
  }
});

test('260 d : son mot est le dernier servi : trois mots à la carte, il se tait, et les hachures restent ; un mot de ton bras passe devant lui', () => {
  const q = pageDe(vue([[80, 30, 540]]), { mots: PLEINE }); assert.deepEqual(dits(q), []); assert.equal(hachures(q).length, 1);
  const trois = pageDe(vue([[80, 30, 540], [40, 74, 400], [30, 30, 500], [90, 74, 520]])); assert.equal(mots(trois).length, 3);
});

test('260 d : la souris et le doigt sur le sol haché disent ce qu\'il est et combien de temps, mot ou pas ; d\'une case que deux plaies couvrent, la dernière à se fermer', () => {
  const DIT = 'Une plaie : rien ne pousse ici avant 24 s, tes bras non plus.', v = vue([[80, 30, 540]]);
  for (const o of [{}, { mots: PLEINE }]) { const q = pageDe(v, o); assert.equal(net(q.au(80, 30)), DIT); assert.equal(net(q.au(82, 31)), DIT); for (const [x, y] of [[80, 24], [80, 36], [74, 30]]) if (!mots(q).some(o => Math.hypot(o.x - versEcran(q.camera, x, y).x, o.y - versEcran(q.camera, x, y).y) < 90)) assert.notEqual(net(q.au(x, y)), DIT, `${x}, ${y}`); }
  const q = pageDe(v), [o] = mots(q); assert.equal(net(q.signes.phraseSous(o.x, o.y)), DIT, 'sur son mot'); conforme(DIT); assert.equal(SUJETS.plaie, null, 'pas de feuille');
  assert.equal(net(phrasePlaie(24)), DIT);
  const deux = vue([[80, 30, 400], [82, 30, 540]]); assert.equal(finPlaie(deux, 81, 30), 540); const d = pageDe(deux, { mots: PLEINE }); assert.equal(net(d.au(81, 30)), DIT); assert.equal(net(d.au(78, 30)), DIT.replace('24', '10'));
  assert.equal(finPlaie(vue([]), 80, 30), 0);
});

test('260 d : un signe neuf : sa première fois à la ligne du bas, et sa ligne à la page « Les signes » ; il va à la fin, le masque de la campagne garde ses bits', () => {
  assert.equal(SIGNES_DITS.at(-1), 'plaie'); const l = LEGENDE_SIGNES.find(s => s.cle === 'plaie'); assert.deepEqual([l.nom, l.dit, l.notion], ['Sol haché', 'la plaie d\'une coupe : rien n\'y pousse tant qu\'elle est ouverte.', undefined]); conforme(l.dit); conforme(l.nom);
  const q = pageDe(vue([[80, 30, 540]])), o = q.signes.premiers[SIGNES_DITS.indexOf('plaie')]; assert.equal(o, mots(q)[0]); assert.equal(net(q.signes.phraseDuSigne(o)), 'Une plaie : rien ne pousse ici avant 24 s, tes bras non plus.');
  assert.equal(pageDe(vue([])).signes.premiers[SIGNES_DITS.indexOf('plaie')], null);
});

test('260 d : lire deux fois la même trame ne refait rien, et rien ne grandit d\'une trame à l\'autre', () => {
  const S = creerPlaies(), v = vue([[80, 30, 540]]); S.lire(v); const t = S.cases.t, l = S.lignes[0]; S.lire(v); assert.equal(S.cases.t, t); for (let k = 1; k < 40; k++) S.lire(vue([[80, 30, 540]], { tic: 300 + k })); assert.equal(S.cases.t, t); assert.equal(S.lignes[0], l); assert.equal(S.n, 1);
});
