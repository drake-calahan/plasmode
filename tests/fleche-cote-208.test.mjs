// Décision 208 (b 2) du J3 (cahier, § 0.90), lot T2b-4, retouches du 26/12 après les cinq images : la flèche part du côté de celui qui avance. À L05, la grande flèche bleue venait de
// la droite, où il n'y a personne : le corps d'Azur était au-dessus, à gauche ; à L06, d'en bas, Azur à droite. Elle est sur le corps du gagnant, ou entre lui et le contact ; plus
// petite si la place manque ; jamais du côté vide. Et elle ne clignote plus : une seconde de cause avant de paraître, trois secondes au moins, la même place tant que dure le combat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { FLECHES } from '../src/interface/dessins-signes.js';
import { versEcran } from '../src/interface/camera.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { pave, SCENES, scene, duCote, pointeDe, sousElle } from './aides/fleche-208.mjs';

const { or: OR, bleu: BLEU } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]], fleches = q => q.signes.pose.filter(o => o.genre === 'combat');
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
test('208 b, 2 et 216 a : l\'autre camp perd le premier : elle se retourne aussitôt', () => {
  // (forme d'avant, retouche 2 du 26/12 : « après une seconde, et pas avant ses trois secondes » ; elle montrait l'ancien gagnant, tests/fleche-216.test.mjs)
  const signes = creerSignes(), couleur = (t, K) => fleches(pageDe(lire(K, { tic: t }), { signes })).map(o => o.couleur).join(), A = [[66, 52, 1]], B = [[66, 52, 2], [67, 52, 1]];
  for (let t = 300; t <= 312; t++) couleur(t, A); for (let t = 313; t < 380; t++) assert.equal(couleur(t, B), OR, `tic ${t}`); for (let t = 380; t < 391; t++) assert.equal(couleur(t, A), BLEU, `tic ${t}`);
});
test('208 b, 2, retouche 2 : elle ne change pas de place tant que le combat est le même, quelle que soit la cellule qui tombe', () => {
  for (const [l, h] of TAILLES) { const signes = creerSignes(), S = SCENES[1], P = []; for (let t = 300; t < 420; t++) { const x = 55 + Math.floor((t % 40) / 8), q = pageDe(scene(S, [[x, 51, 1], [x === 55 ? 60 : 55, 51, 2]], { tic: t }), { l, h, signes }), [o] = fleches(q); if (o) { P.push([Math.round(o.x), Math.round(o.y)]); duCote(q, o, [x, 51], 'elle', `${l}, tic ${t}`); } } assert.equal(P.length, 111); assert.equal(new Set(P.map(String)).size, 1, `${l} : ${[...new Set(P.map(String))].join(' puis ')}`); }
});
test('208 b, 2, retouche 2 : le corps du gagnant s\'en va d\'elle, ou le contact vient sous elle : une seconde, puis une autre place, du bon côté encore', () => {
  const signes = creerSignes(), S = SCENES[1], court = [S[0], pave(55, 40, 60, 50), S[2]], K = [[57, 51, 1]]; let q; for (let t = 300; t <= 330; t++) q = pageDe(scene(S, K, { tic: t }), { signes }); const [o] = fleches(q), P = [o.x, o.y], c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = Math.floor((o.x - O.x) / c), w = Math.floor((o.y - O.y) / c);
  // ton corps arrive juste sous elle : le contact y est
  const mien = pave(u - 1, w - 1, u + 1, w + 1).filter(([x, y]) => !court[0].some(a => a[0] === x && a[1] === y)), V = [S[0].concat(mien), S[1].filter(([x, y]) => !mien.some(a => a[0] === x && a[1] === y)), S[2]];
  for (let t = 331; t < 341; t++) { const [f] = fleches(pageDe(scene(V, K, { tic: t }), { signes })); assert.deepEqual([f.x, f.y], P, `tic ${t}`); }
  const r = pageDe(scene(V, K, { tic: 341 }), { signes }), [f] = fleches(r); assert.ok(f, 'elle a une autre place'); assert.notDeepEqual([f.x, f.y], P); const z = pageDe(scene(V, K, { tic: 345 }), { signes }), [g] = fleches(z); assert.deepEqual([g.x, g.y], [f.x, f.y]); duCote(z, g, S[2], 'elle', 'après');
  // (219 b ; forme d'avant : à une case au moins de tout contact) sa pointe y touche : elle ne couvre aucune cellule du perdant
  assert.deepEqual(sousElle(z, g).toi, []);
});
/** Une flèche déjà posée (tic 320), grande, et ce qui l'entoure : son centre, sa demi-largeur et l'échelle. */
function posee([l, h] = TAILLES[0], signes = creerSignes()) {
  const S = [SCENES[1][0], pave(50, 26, 64, 50), [57, 51]], K = [[57, 51, 1], [56, 51, 2], [58, 51, 2]], voir = (tic, o = {}, V = S) => { const q = pageDe(scene(V, K, { tic }), { l, h, signes, ...o }); return { q, f: fleches(q)[0] }; }; let r; for (let t = 300; t <= 320; t++) r = voir(t);
  return { S, K, voir, q: r.q, o: { ...r.f }, c: r.q.camera.echelle, e: r.q.d.e > 1 ? r.q.d.e : 1 };
}
test('208 b, 2, retouche 1 : la place vient à manquer : plus petite là où elle est, et grande de nouveau quand elle revient ; elle ne hésite pas entre les deux', () => {
  for (const T of TAILLES) {
    const { S, voir, o, q, e } = posee(T), petite = FLECHES[0] * e, grande = FLECHES[1] * e, b = { x: o.x + petite / 2 + 4, y: o.y - 30, l: 60, h: 60 }; assert.ok(Math.abs(o.l - grande) < 0.01, 'grande d\'abord');
    // (219 b ; forme d'avant : au même centre) sa pointe ne bouge pas : c'est elle qui montre
    const P = pointeDe(q, o), ici = (r, f, ou) => { const X = pointeDe(r, f); assert.ok(Math.hypot(X[0] - P[0], X[1] - P[1]) < 1e-6, `${ou} : sa pointe`); };
    for (let t = 321; t < 325; t++) { const { q: r, f } = voir(t, { boites: [b] }); assert.equal(f.l, petite, `${T[0]}, tic ${t}`); ici(r, f, `${T[0]}, tic ${t}`); }
    // (219 b ; forme d'avant : le contact à une case de la grande) deux cellules à toi viennent sous la grande : trop pour qu'elle grandisse, pas assez pour qu'elle rapetisse
    const { elle } = sousElle(q, o), deux = elle.filter(([x, y]) => Math.abs(x - S[2][0]) >= 1 && y < S[2][1] - 1).slice(0, 2), V = [S[0].concat(deux), S[1].filter(a => !deux.some(d => d[0] === a[0] && d[1] === a[1])), S[2]]; assert.equal(deux.length, 2);
    for (let t = 325; t < 360; t++) assert.equal(voir(t, {}, V).f.l, petite, `${T[0]}, tic ${t}`); assert.ok(Math.abs(voir(360).f.l - grande) < 0.01, 'la place revient');
    const n = posee(T); for (let t = 321; t < 360; t++) assert.ok(Math.abs(n.voir(t, {}, V).f.l - grande) < 0.01, `${T[0]}, tic ${t} : elle garde sa taille`);
  }
});
test('208 b, 2, retouche 1 : une petite flèche a la place de grandir', () => {
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.slice(0, 3).entries()) {
    const signes = creerSignes(), [x, y] = S[2]; let f, P, X; for (let t = 300; t < 350; t++) { const q = pageDe(scene(S, t < 320 ? [[x, y, 1]] : [[x, y, 1], [x - 1, y, 2], [x - 2, y, 2]], { tic: t }), { l, h, signes }); [f] = fleches(q); if (t === 315) P = [...pointeDe(q, f), f.l]; if (t === 349) X = pointeDe(q, f); }
    assert.ok(Math.hypot(X[0] - P[0], X[1] - P[1]) < 1e-6, `${l}, scène ${k} : sa pointe reste (219 b ; forme d'avant : son centre)`); assert.ok(f.l > 1.4 * P[2], `${l}, scène ${k} : ${f.l}`);
  }
});
test('208 b, 2, retouche 1 : un panneau s\'ouvre sur elle : elle est ailleurs aussitôt, ou se tait ; la carte change de taille : elle garde son endroit', () => {
  const { voir, o, S } = posee(), { f } = voir(321, { boites: [{ x: o.x - 40, y: o.y - 40, l: 80, h: 80 }] }); if (f) { assert.ok(Math.abs(f.x - o.x) >= 40 + f.l / 2 || Math.abs(f.y - o.y) >= 40 + f.h / 2); const r = voir(325, { boites: [{ x: o.x - 40, y: o.y - 40, l: 80, h: 80 }] }); duCote(r.q, r.f, S[2], 'elle', 'à côté du panneau'); }
  const signes = creerSignes(), a = posee(TAILLES[0], signes), en = (q, f) => { const p = versEcran(q.camera, 57.5, 51.5), X = pointeDe(q, f); return [(X[0] - p.x) / q.camera.echelle, (X[1] - p.y) / q.camera.echelle]; }, u = en(a.q, a.o), b = pageDe(scene(S, a.K, { tic: 321 }), { l: 1100, h: 760, signes }), [g] = fleches(b), v = en(b, g); assert.ok(b.camera.echelle < 0.9 * a.c); assert.deepEqual(v.map(x => +x.toFixed(6)), u.map(x => +x.toFixed(6)));
});
test('204-4 : la flèche a son mot sous la souris, même quand la cellule est tombée et que plus rien ne s\'use', () => {
  const signes = creerSignes(); for (let t = 300; t <= 320; t++) pageDe(lire([[66, 52, 1]], { tic: t }), { signes }); const net = t => (t ?? '').replaceAll('\u00a0', ' '), mot = (etrangers, tic) => { const q = pageDe(lire([], { tic, etrangers, j2: codeAzur(CORPS.length, etrangers.length) }), { signes }), [o] = fleches(q); assert.ok(o); return net(q.signes.phraseSous(o.x, o.y)); };
  assert.equal(mot(AZUR, 325), 'Tu touches Azur ici : personne n\'y perd.');
  // la cellule qui tombait n'est plus au contact, le combat continue à quatre cases de là ; puis plus rien ne se touche
  assert.equal(mot(AZUR.filter(([x, y]) => y < 49 || x > 67), 326), 'Tu touches Azur ici : personne n\'y perd.'); assert.equal(mot(AZUR.filter(([x]) => x > 75), 327), 'Le combat vient de finir ici.');
});
