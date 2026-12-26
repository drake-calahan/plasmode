// Décision 208 (b 2) du J3 (cahier, § 0.90), lot T2b-4, retouches du 26/12 après les cinq images : la flèche part du côté de celui qui avance. À L05, la grande flèche bleue venait de
// la droite, où il n'y a personne : le corps d'Azur était au-dessus, à gauche ; à L06, d'en bas, Azur à droite. Elle est sur le corps du gagnant, ou entre lui et le contact ; plus
// petite si la place manque ; jamais du côté vide. Et elle ne clignote plus : une seconde de cause avant de paraître, trois secondes au moins, la même place tant que dure le combat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES, ECART_CONTACT } from '../src/interface/signes.js';
import { FLECHES } from '../src/interface/dessins-signes.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const { or: OR, bleu: BLEU } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]], fleches = q => q.signes.pose.filter(o => o.genre === 'combat');
const pave = (x0, y0, x1, y1) => { const L = []; for (let y = y0; y <= y1; y++) L.push(...segment(x0, y, x1, y)); return L; };
// ton bras couché, Azur dessus : à gauche (L05), au milieu, ou au bout ; et l'inverse, elle couchée et toi dessus
const SCENES = [[pave(40, 51, 66, 53), pave(48, 40, 53, 50), [50, 51]], [pave(40, 51, 66, 53), pave(55, 40, 60, 50), [57, 51]], [pave(40, 51, 66, 53), pave(63, 44, 66, 50), [66, 51]], [pave(40, 51, 52, 53), pave(53, 46, 76, 49).concat(pave(53, 50, 56, 53)), [52, 52]]];
function scene([bas, haut], K, { toi = false, tic = 300 } = {}) {
  const moi = toi ? haut : bas, elle = (toi ? bas : haut).map(([x, y]) => [x, y, 2]);
  return creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic, gisements: [], taches: [], j2: { ...codeAzur(moi.length, elle.length), contact: (x, y) => K.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } }));
}
/** De la flèche à la cellule qui tombe, dixième de case par dixième : à qui est chaque corps rencontré, et à combien de cases d'elle est le premier. Sans rien prendre à l'écran. */
function chemin(q, o, [x, y]) {
  const c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = (o.x - O.x) / c, w = (o.y - O.y) / c, d = Math.hypot(x + 0.5 - u, y + 0.5 - w), L = [];
  for (let s = 0; s <= d; s += 0.1) { const X = Math.floor(u + s * (x + 0.5 - u) / d), Y = Math.floor(w + s * (y + 0.5 - w) / d), qui = q.vue.proprio[Y * q.vue.W + X]; if (qui > 0) L.push({ qui: qui === 1 ? 'toi' : 'elle', s, reste: d - s }); }
  return L;
}
function duCote(q, o, cible, gagnant, ou) {
  const L = chemin(q, o, cible), demi = o.l / 2 / q.camera.echelle; assert.ok(L.length > 0, ou); assert.equal(L[0].qui, gagnant, `${ou} : elle vient du côté de l'autre, ou du vide`);
  assert.ok(L[0].s <= demi + 2.5, `${ou} : le corps du gagnant est à ${L[0].s.toFixed(1)} cases d'elle`); assert.ok(L.every(p => p.qui === gagnant || p.reste <= 1.6), `${ou} : elle passe par le corps de l'autre`);
}
const boite = (q, x0, y0, x1, y1) => { const a = versEcran(q.camera, x0, y0), b = versEcran(q.camera, x1, y1); return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }; };

test('208 b, 2, retouche 1 : la flèche est du côté de celui qui avance, sur son corps ou entre lui et le contact (vu à L05 et L06 : elle venait du vide)', () => {
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) for (const n of [1, 2]) {
    const [x, y] = S[2], K = [[x, y, 1], [x - 1, y, 1]].slice(0, n), q = pageDe(scene(S, K, { toi }), { l, h, tenu: 10 }), [o, ...plus] = fleches(q), ou = `${l}, scène ${k}, ${toi ? 'toi' : 'elle'} avance, ${n}`;
    assert.ok(o, `${ou} : pas de flèche`); assert.equal(plus.length, 0); assert.equal(o.couleur, toi ? OR : BLEU); duCote(q, o, S[2], toi ? 'toi' : 'elle', ou);
  }
});
test('208 b, 2, retouche 1 : la place manque de ce côté : plus petite, ou aucune ; jamais du côté vide', () => {
  let petites = 0, aucune = 0, grandes = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.slice(0, 3).entries()) for (let large = 0; large <= 24; large += 2) {
    const [x, y] = S[2], K = [[x, y, 1], [x - 1, y, 1]], v = scene(S, K), vide = pageDe(v, { l, h }), q = pageDe(v, { l, h, tenu: 10, boites: [boite(vide, 2, 2, 101, 47 - large / 2 - 1), boite(vide, 2, 2, x - 12 + large / 2, 50), boite(vide, x + 12 - large / 2, 2, 101, 50)] }), [o] = fleches(q), ou = `${l}, scène ${k}, ${large}`, e = q.d.e > 1 ? q.d.e : 1;
    if (!o) { aucune++; continue; } if (o.l < FLECHES[1] * e - 0.01) petites++; else grandes++; duCote(q, o, S[2], 'elle', ou);
  }
  assert.ok(grandes > 0 && petites > 0 && aucune > 0, `${grandes} grandes, ${petites} petites, ${aucune} sans place`);
  // tout son côté est pris, l'autre est libre : aucune
  const v = lire([[66, 52, 1]], { gisements: [], taches: [] }), vide = pageDe(v); assert.equal(fleches(pageDe(v, { tenu: 10, boites: [boite(vide, 67, 2, 101, 101)] })).length, 0);
});
test('208 b, 2, retouche 2 : une seconde de cause avant de paraître ; la cause passe avant : rien', () => {
  const signes = creerSignes(), image = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes })).length;
  for (let t = 300; t < 310; t++) assert.equal(image(t, [[66, 52, 1]]), 0, `tic ${t}`); assert.equal(image(310, [[66, 52, 1]]), 1);
  const autre = creerSignes(), voir = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes: autre })).length;
  for (let t = 300; t < 400; t++) assert.equal(voir(t, t % 9 ? [[66, 52, 1]] : [[66, 52, 9]]), 0, `tic ${t} : jamais une seconde entière`);
});
test('208 b, 2, retouche 2 : elle reste trois secondes au moins, et deux secondes après sa dernière cause ; dans un combat qui dure, elle reste', () => {
  const vie = (cause, signes = creerSignes()) => { let n = 0; for (let t = 300; t < 500; t++) n += fleches(pageDe(lire(cause(t) ? [[66, 52, 1]] : [], { tic: t }), { signes })).length; return n; };
  assert.equal(vie(t => t <= 310), 30, 'une cause d\'une seconde : trois secondes'); assert.equal(vie(t => t <= 350), 61, 'cause jusqu\'au tic 350 : du tic 310 au tic 370');
  assert.equal(vie(t => t < 330 || (t >= 345 && t < 360) || t >= 375), 190, 'des trous de moins de deux secondes ne la font pas clignoter');
});
test('208 b, 2, retouche 2 : l\'autre camp perd le premier : elle ne se retourne qu\'après une seconde, et pas avant ses trois secondes', () => {
  const signes = creerSignes(), couleur = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes })).map(o => o.couleur).join(), A = [[66, 52, 1]], B = [[66, 52, 2], [67, 52, 1]];
  for (let t = 300; t <= 312; t++) couleur(t, A); for (let t = 313; t < 340; t++) assert.equal(couleur(t, B), BLEU, `tic ${t} : elle a moins de trois secondes`); assert.equal(couleur(340, B), OR);
  for (let t = 341; t < 380; t++) assert.equal(couleur(t, B), OR); for (let t = 380; t < 390; t++) assert.equal(couleur(t, A), OR, `tic ${t} : l'autre camp depuis moins d'une seconde`); assert.equal(couleur(390, A), BLEU);
});
test('208 b, 2, retouche 2 : elle ne change pas de place tant que le combat est le même, quelle que soit la cellule qui tombe', () => {
  for (const [l, h] of TAILLES) { const signes = creerSignes(), S = SCENES[1], P = []; for (let t = 300; t < 420; t++) { const x = 55 + Math.floor((t % 40) / 8), q = pageDe(scene(S, [[x, 51, 1], [x === 55 ? 60 : 55, 51, 2]], { tic: t }), { l, h, signes }), [o] = fleches(q); if (o) { P.push([Math.round(o.x), Math.round(o.y)]); duCote(q, o, [x, 51], 'elle', `${l}, tic ${t}`); } } assert.equal(P.length, 110); assert.equal(new Set(P.map(String)).size, 1, `${l} : ${[...new Set(P.map(String))].join(' puis ')}`); }
});
test('208 b, 2, retouche 2 : le corps du gagnant s\'en va d\'elle, ou le contact vient sous elle : une seconde, puis une autre place, du bon côté encore', () => {
  const signes = creerSignes(), S = SCENES[1], court = [S[0], pave(55, 40, 60, 50), S[2]], K = [[57, 51, 1]]; let q; for (let t = 300; t <= 330; t++) q = pageDe(scene(S, K, { tic: t }), { signes }); const [o] = fleches(q), P = [o.x, o.y], c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = Math.floor((o.x - O.x) / c), w = Math.floor((o.y - O.y) / c);
  // ton corps arrive juste sous elle : le contact y est
  const mien = pave(u - 1, w - 1, u + 1, w + 1).filter(([x, y]) => !court[0].some(a => a[0] === x && a[1] === y)), V = [S[0].concat(mien), S[1].filter(([x, y]) => !mien.some(a => a[0] === x && a[1] === y)), S[2]];
  for (let t = 331; t < 341; t++) { const [f] = fleches(pageDe(scene(V, K, { tic: t }), { signes })); assert.deepEqual([f.x, f.y], P, `tic ${t}`); }
  const r = pageDe(scene(V, K, { tic: 341 }), { signes }), [f] = fleches(r); if (f) { assert.notDeepEqual([f.x, f.y], P); duCote(r, f, S[2], 'elle', 'après'); for (let k = 0; k < r.signes.front.contacts.n; k++) { const i = r.signes.front.contacts.t[k], p = versEcran(r.camera, i % 104 + 0.5, Math.floor(i / 104) + 0.5); assert.ok(Math.hypot(Math.max(0, Math.abs(f.x - p.x) - f.l / 2), Math.max(0, Math.abs(f.y - p.y) - f.h / 2)) >= (ECART_CONTACT - 0.01) * c); } }
});
test('204-4 : la flèche a son mot sous la souris, même quand la cellule est tombée et que plus rien ne s\'use', () => {
  const signes = creerSignes(); for (let t = 300; t <= 320; t++) pageDe(lire([[66, 52, 1]], { tic: t }), { signes }); const q = pageDe(lire([], { tic: 325 }), { signes }), [o] = fleches(q); assert.ok(o); assert.ok(q.signes.phraseSous(o.x, o.y)?.length > 10);
});
