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
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) for (const n of [1, 3]) {
    const [x, y] = S[2], K = [[x, y, 1], [x - 1, y, 2], [x - 2, y, 2]].slice(0, n), q = pageDe(scene(S, K, { toi }), { l, h, tenu: 10 }), [o, ...plus] = fleches(q), ou = `${l}, scène ${k}, ${toi ? 'toi' : 'elle'} avance, ${n}`;
    assert.ok(o, `${ou} : pas de flèche`); assert.equal(plus.length, 0); assert.equal(o.couleur, toi ? OR : BLEU); duCote(q, o, S[2], toi ? 'toi' : 'elle', ou);
  }
});
test('208 b, 2, retouche 1 : la place manque de ce côté : plus petite, ou aucune ; jamais du côté vide', () => {
  let petites = 0, aucune = 0, grandes = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.slice(0, 3).entries()) for (let large = 0; large <= 24; large += 2) {
    const [x, y] = S[2], K = [[x, y, 1], [x - 1, y, 2], [x - 2, y, 2]], v = scene(S, K), vide = pageDe(v, { l, h }), q = pageDe(v, { l, h, tenu: 10, boites: [boite(vide, 2, 2, 101, 47 - large / 2 - 1), boite(vide, 2, 2, x - 12 + large / 2, 50), boite(vide, x + 12 - large / 2, 2, 101, 50)] }), [o] = fleches(q), ou = `${l}, scène ${k}, ${large}`, e = q.d.e > 1 ? q.d.e : 1;
    if (!o) { aucune++; continue; } if (o.l < FLECHES[1] * e - 0.01) petites++; else grandes++; duCote(q, o, S[2], 'elle', ou);
  }
  assert.ok(grandes > 0 && petites > 0 && aucune > 0, `${grandes} grandes, ${petites} petites, ${aucune} sans place`);
  // tout son côté est pris, l'autre est libre : aucune
  const v = lire([[66, 52, 1]], { gisements: [], taches: [] }), vide = pageDe(v); assert.equal(fleches(pageDe(v, { tenu: 10, boites: [boite(vide, 67, 2, 101, 101)] })).length, 0);
});
test('208 b, 2, retouche 2 : une seconde de cause avant de paraître ; la cause passe avant : rien', () => {
  const signes = creerSignes(), image = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes })).length;
  for (let t = 300; t < 309; t++) assert.equal(image(t, [[66, 52, 1]]), 0, `tic ${t}`); assert.equal(image(309, [[66, 52, 1]]), 1, 'dix tics de cause');
  const autre = creerSignes(), voir = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes: autre })).length;
  for (let t = 300; t < 400; t++) assert.equal(voir(t, t % 10 < 5 ? [[66, 52, 1]] : t % 20 < 10 ? [[66, 52, 9]] : []), 0, `tic ${t} : une demi-seconde sur deux, ce n'est pas une seconde`);
});
test('208 b, 2, retouche 2 : elle reste trois secondes au moins, et deux secondes après sa dernière cause ; dans un combat qui dure, elle reste', () => {
  const vie = (cause, signes = creerSignes()) => { let n = 0; for (let t = 300; t < 500; t++) n += fleches(pageDe(lire(cause(t) ? [[66, 52, 1]] : [], { tic: t }), { signes })).length; return n; };
  assert.equal(vie(t => t < 310), 30, 'une cause d\'une seconde : trois secondes'); assert.equal(vie(t => t <= 350), 62, 'cause jusqu\'au tic 350 : du tic 309 au tic 370');
  assert.equal(vie(t => t < 330 || (t >= 345 && t < 360) || t >= 375), 191, 'des trous de moins de deux secondes ne la font pas clignoter');
});
test('208 b, 2, retouche 2 : l\'autre camp perd le premier : elle ne se retourne qu\'après une seconde, et pas avant ses trois secondes', () => {
  const signes = creerSignes(), couleur = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes })).map(o => o.couleur).join(), A = [[66, 52, 1]], B = [[66, 52, 2], [67, 52, 1]];
  for (let t = 300; t <= 312; t++) couleur(t, A); for (let t = 313; t < 339; t++) assert.equal(couleur(t, B), BLEU, `tic ${t} : elle a moins de trois secondes`); assert.equal(couleur(339, B), OR);
  for (let t = 340; t < 380; t++) assert.equal(couleur(t, B), OR); for (let t = 380; t < 390; t++) assert.equal(couleur(t, A), OR, `tic ${t} : l'autre camp depuis moins d'une seconde`); assert.equal(couleur(390, A), BLEU);
});
test('208 b, 2, retouche 2 : elle ne change pas de place tant que le combat est le même, quelle que soit la cellule qui tombe', () => {
  for (const [l, h] of TAILLES) { const signes = creerSignes(), S = SCENES[1], P = []; for (let t = 300; t < 420; t++) { const x = 55 + Math.floor((t % 40) / 8), q = pageDe(scene(S, [[x, 51, 1], [x === 55 ? 60 : 55, 51, 2]], { tic: t }), { l, h, signes }), [o] = fleches(q); if (o) { P.push([Math.round(o.x), Math.round(o.y)]); duCote(q, o, [x, 51], 'elle', `${l}, tic ${t}`); } } assert.equal(P.length, 111); assert.equal(new Set(P.map(String)).size, 1, `${l} : ${[...new Set(P.map(String))].join(' puis ')}`); }
});
test('208 b, 2, retouche 2 : le corps du gagnant s\'en va d\'elle, ou le contact vient sous elle : une seconde, puis une autre place, du bon côté encore', () => {
  const signes = creerSignes(), S = SCENES[1], court = [S[0], pave(55, 40, 60, 50), S[2]], K = [[57, 51, 1]]; let q; for (let t = 300; t <= 330; t++) q = pageDe(scene(S, K, { tic: t }), { signes }); const [o] = fleches(q), P = [o.x, o.y], c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = Math.floor((o.x - O.x) / c), w = Math.floor((o.y - O.y) / c);
  // ton corps arrive juste sous elle : le contact y est
  const mien = pave(u - 1, w - 1, u + 1, w + 1).filter(([x, y]) => !court[0].some(a => a[0] === x && a[1] === y)), V = [S[0].concat(mien), S[1].filter(([x, y]) => !mien.some(a => a[0] === x && a[1] === y)), S[2]];
  for (let t = 331; t < 341; t++) { const [f] = fleches(pageDe(scene(V, K, { tic: t }), { signes })); assert.deepEqual([f.x, f.y], P, `tic ${t}`); }
  const r = pageDe(scene(V, K, { tic: 341 }), { signes }), [f] = fleches(r); if (f) { assert.notDeepEqual([f.x, f.y], P); duCote(r, f, S[2], 'elle', 'après'); for (let k = 0; k < r.signes.front.contacts.n; k++) { const i = r.signes.front.contacts.t[k], p = versEcran(r.camera, i % 104 + 0.5, Math.floor(i / 104) + 0.5); assert.ok(Math.hypot(Math.max(0, Math.abs(f.x - p.x) - f.l / 2), Math.max(0, Math.abs(f.y - p.y) - f.h / 2)) >= (ECART_CONTACT - 0.01) * c); } }
});
/** Une flèche déjà posée (tic 320), grande, et ce qui l'entoure : son centre, sa demi-largeur et l'échelle. */
function posee([l, h] = TAILLES[0], signes = creerSignes()) {
  const S = [SCENES[1][0], pave(50, 26, 64, 50), [57, 51]], K = [[57, 51, 1], [56, 51, 2], [58, 51, 2]], voir = (tic, o = {}, V = S) => { const q = pageDe(scene(V, K, { tic }), { l, h, signes, ...o }); return { q, f: fleches(q)[0] }; }; let r; for (let t = 300; t <= 320; t++) r = voir(t);
  return { S, K, voir, q: r.q, o: { ...r.f }, c: r.q.camera.echelle, e: r.q.d.e > 1 ? r.q.d.e : 1 };
}
test('208 b, 2, retouche 1 : la place vient à manquer : plus petite là où elle est, et grande de nouveau quand elle revient ; elle ne hésite pas entre les deux', () => {
  for (const T of TAILLES) {
    const { S, voir, o, c, e } = posee(T), petite = FLECHES[0] * e, grande = FLECHES[1] * e, b = { x: o.x + petite / 2 + 4, y: o.y - 30, l: 60, h: 60 }; assert.ok(Math.abs(o.l - grande) < 0.01, 'grande d\'abord');
    for (let t = 321; t < 325; t++) { const { f } = voir(t, { boites: [b] }); assert.deepEqual([f.x, f.y, f.l], [o.x, o.y, petite], `${T[0]}, tic ${t}`); }
    // une cellule à toi vient dans son corps, et le contact est à une case de la grande : trop près pour qu'elle grandisse, pas assez pour qu'elle rapetisse
    const u = Math.floor(o.wx + 0.5 + o.dx / c), w = Math.floor(o.wy + 0.5 + o.dy / c), loin = (x, y) => Math.hypot(Math.max(0, Math.abs(x - u) - grande / 2 / c), Math.max(0, Math.abs(y - w) - grande / 2 / c));
    const pres = ([x, y]) => Math.min(...S[1].filter(a => Math.max(Math.abs(a[0] - x), Math.abs(a[1] - y)) <= 1).map(a => loin(...a))), [x, y] = S[1].filter(a => a[1] < w && pres(a) > 0.82 && pres(a) < 1.38)[0], V = [S[0].concat([[x, y]]), S[1].filter(a => a[0] !== x || a[1] !== y), S[2]]; for (let t = 325; t < 360; t++) assert.equal(voir(t, {}, V).f.l, petite, `${T[0]}, tic ${t}`); assert.ok(Math.abs(voir(360).f.l - grande) < 0.01, 'la place revient');
    const n = posee(T); for (let t = 321; t < 360; t++) assert.ok(Math.abs(n.voir(t, {}, V).f.l - grande) < 0.01, `${T[0]}, tic ${t} : elle garde sa taille`);
  }
});
test('208 b, 2, retouche 1 : une petite flèche a la place de grandir', () => {
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.slice(0, 3).entries()) {
    const signes = creerSignes(), [x, y] = S[2]; let f, P; for (let t = 300; t < 350; t++) { [f] = fleches(pageDe(scene(S, t < 320 ? [[x, y, 1]] : [[x, y, 1], [x - 1, y, 2], [x - 2, y, 2]], { tic: t }), { l, h, signes })); if (t === 315) P = [f.x, f.y, f.l]; }
    assert.deepEqual([f.x, f.y], P.slice(0, 2), `${l}, scène ${k}`); assert.ok(f.l > 1.4 * P[2], `${l}, scène ${k} : ${f.l}`);
  }
});
test('208 b, 2, retouche 1 : un panneau s\'ouvre sur elle : elle est ailleurs aussitôt, ou se tait ; la carte change de taille : elle garde son endroit', () => {
  const { voir, o, S } = posee(), { q, f } = voir(321, { boites: [{ x: o.x - 40, y: o.y - 40, l: 80, h: 80 }] }); if (f) { assert.ok(Math.abs(f.x - o.x) >= 40 + f.l / 2 || Math.abs(f.y - o.y) >= 40 + f.h / 2); duCote(q, f, S[2], 'elle', 'à côté du panneau'); }
  const signes = creerSignes(), a = posee(TAILLES[0], signes), u = [a.o.dx / a.c, a.o.dy / a.c], b = pageDe(scene(S, a.K, { tic: 321 }), { l: 1100, h: 760, signes }), [g] = fleches(b), v = [g.dx / b.camera.echelle, g.dy / b.camera.echelle]; assert.ok(b.camera.echelle < 0.9 * a.c); assert.deepEqual(v.map(x => +x.toFixed(6)), u.map(x => +x.toFixed(6)));
});
test('204-4 : la flèche a son mot sous la souris, même quand la cellule est tombée et que plus rien ne s\'use', () => {
  const signes = creerSignes(); for (let t = 300; t <= 320; t++) pageDe(lire([[66, 52, 1]], { tic: t }), { signes }); const net = t => (t ?? '').replaceAll('\u00a0', ' '), mot = (etrangers, tic) => { const q = pageDe(lire([], { tic, etrangers, j2: codeAzur(CORPS.length, etrangers.length) }), { signes }), [o] = fleches(q); assert.ok(o); return net(q.signes.phraseSous(o.x, o.y)); };
  assert.equal(mot(AZUR, 325), 'Tu touches Azur ici : personne n\'y perd.');
  // la cellule qui tombait n'est plus au contact, le combat continue à quatre cases de là ; puis plus rien ne se touche
  assert.equal(mot(AZUR.filter(([x, y]) => y < 49 || x > 67), 326), 'Tu touches Azur ici : personne n\'y perd.'); assert.equal(mot(AZUR.filter(([x]) => x > 75), 327), 'Le combat vient de finir ici.');
});
