// Décision 216 (a) du J3 (cahier, § 0.98), lot T2b-4 : une flèche peut changer de sens, elle ne ment pas pour rester calme. Sa place et sa durée restent celles d'avant (208 b, 2,
// retouches du 26/12) ; aussitôt que l'autre camp perd le premier, elle prend sa couleur et pivote sur place, en un quart de seconde : elle ne disparaît pas pour renaître. Elle
// attendait une seconde, et d'avoir vécu trois secondes : elle montrait alors l'ancien gagnant (8,9 fois sur 100), et elle renaissait ailleurs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { lire, pageDe } from './aides/signes-206.mjs';

const { or: OR, bleu: BLEU } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]], TAU = 2 * Math.PI;
const fleches = q => q.signes.pose.filter(o => o.genre === 'combat'), NU = { gisements: [], taches: [] };
const A = [[66, 52, 1]], B = [[66, 52, 2], [67, 52, 1]];   // ta cellule tombe ; puis la sienne avant la tienne
/** L'angle où va la pointe de la flèche tracée (0 : à droite, vers le corps d'Azur), en tours, de 0 à 1. */
const angle = q => { const [f] = q.N.formes.filter(t => t.points.length >= 7 && (t.couleur === OR || t.couleur === BLEU)), [o] = fleches(q); return ((Math.atan2(f.points[0][1] - o.y, f.points[0][0] - o.x) / TAU) % 1 + 1) % 1; };
const entre = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };
/** Une page dont la flèche bleue est posée depuis une seconde : `voir(tic, contacts, options)` rend l'image suivante. */
function posee([l, h] = TAILLES[0], K = A) {
  const signes = creerSignes(), voir = (tic, contacts, o = {}) => pageDe(lire(contacts, { tic, ...NU }), { l, h, signes, ...o }); let q; for (let t = 300; t <= 320; t++) q = voir(t, K);
  const [o] = fleches(q); assert.equal(o.couleur, BLEU); return { voir, q, o: { ...o } };
}

test('216 a : l\'autre camp perd le premier : la même flèche, à la même place, change de camp aussitôt ; elle ne disparaît pas pour renaître', () => {
  for (const T of TAILLES) {
    const { voir, o } = posee(T);
    for (let t = 321; t < 400; t++) {
      const sienne = Math.floor((t - 321) / 9) % 2 === 1, F = fleches(voir(t, sienne ? A : B)); assert.equal(F.length, 1, `${T[0]}, tic ${t}`); const [f] = F;
      assert.equal(f.couleur, sienne ? BLEU : OR, `${T[0]}, tic ${t} : elle montre encore l'autre`); assert.equal(f.azur, sienne); assert.deepEqual([f.cle, f.x, f.y, f.l], [o.cle, o.x, o.y, o.l], `${T[0]}, tic ${t}`);
    }
    for (let t = 400; t < 460; t++) assert.deepEqual(fleches(voir(t, B)).map(f => [f.couleur, f.cle, f.x, f.y]), [[OR, o.cle, o.x, o.y]], `${T[0]}, tic ${t} : elle reste où elle est tant que ce combat dure`);
  }
});
test('216 a : l\'autre camp perdra le premier, mais pas bientôt : elle ne se retourne pas', () => {
  const { voir } = posee(); for (let t = 321; t < 338; t++) assert.deepEqual(fleches(voir(t, [[67, 52, 3], [66, 52, 4]])).map(f => f.couleur), [BLEU], `tic ${t}`);
});
test('216 a : retournée, sa pointe va vers le corps de celui qui perd maintenant, loin de la cellule qui tombe', () => {
  for (const T of TAILLES) {
    const { voir, q, o } = posee(T), vers = q => { const p = versEcran(q.camera, 66.5, 52.5); return ((Math.atan2(p.y - o.y, p.x - o.x) / TAU) % 1 + 1) % 1; };
    assert.ok(entre(angle(q), vers(q)) < 1 / 24, 'posée, elle vise ta cellule qui tombe'); let r; for (let t = 321; t <= 330; t++) r = voir(t, B);
    assert.ok(entre(angle(r), vers(r) + 0.5) < 1 / 16, `${T[0]} : ${angle(r)}`); assert.ok(Math.cos(TAU * angle(r)) > 0.5, 'vers Azur, à droite');
  }
});
test('216 a : elle pivote sur place en un quart de seconde ; ses couleurs changent dès la première image ; la partie en pause, elle finit de tourner', () => {
  const { voir, o } = posee(); voir(320, A, { temps: 50 }); const debut = angle(voir(320, A, { temps: 50.1 })), L = [];
  // la même trame, d'image en image : le temps est celui de l'écran
  for (let k = 0; k <= 30; k++) { const q = voir(321, B, { temps: 50.2 + k / 60 }), [f] = fleches(q); assert.deepEqual([f.couleur, f.x, f.y], [OR, o.x, o.y], `image ${k}`); L.push(angle(q)); }
  assert.ok(entre(L[0], debut) < 0.02, `la première image part de l'ancien sens : ${debut} puis ${L[0]}`);
  const fin = L.at(-1); assert.ok(entre(fin, debut) > 0.45, 'un demi-tour'); for (let k = 15; k <= 30; k++) assert.ok(entre(L[k], fin) < 1e-6, `image ${k} : un quart de seconde, elle y est`);
  assert.ok(entre(L[12], fin) > 1e-3, 'et pas avant un cinquième'); assert.ok(entre(L[7], debut) > 0.1 && entre(L[7], fin) > 0.1, `à mi-chemin, elle est de côté : ${L[7]}`);
  for (let k = 1; k <= 15; k++) assert.ok(entre(L[k], L[k - 1]) < 0.08 && entre(L[k], debut) >= entre(L[k - 1], debut) - 1e-9, `image ${k} : elle saute, ou revient`);
});
test('216 a : retournée en plein pivot, elle repart d\'où elle est ; une flèche neuve naît droite', () => {
  const { voir } = posee(); voir(320, A, { temps: 50 }); const L = []; for (let k = 0; k <= 6; k++) L.push(angle(voir(321, B, { temps: 50 + k / 60 }))); for (let k = 7; k <= 30; k++) L.push(angle(voir(322, A, { temps: 50 + k / 60 })));
  for (let k = 1; k < L.length; k++) assert.ok(entre(L[k], L[k - 1]) < 0.08, `image ${k} : elle saute de ${L[k - 1]} à ${L[k]}`); assert.ok(entre(L[6], L.at(-1)) > 0.05); assert.ok(entre(L[22], L[30]) < 1e-6);
  const signes = creerSignes(); let q; for (let t = 300; t < 310; t++) q = pageDe(lire(B, { tic: t, ...NU }), { signes, temps: 9 }); const a = angle(q); assert.ok(entre(a, angle(pageDe(lire(B, { tic: 310, ...NU }), { signes, temps: 12 }))) < 1e-6, 'à sa naissance, elle est déjà tournée');
});
test('216 a : la cellule qui tombe change, dans le même camp : elle tourne de ce peu, par le plus court, puis revient', () => {
  const HAUT = [[66, 49, 1]], BAS = [[66, 56, 1]], { voir } = posee(TAILLES[0], HAUT); let tic = 320, t = 50; voir(tic, HAUT, { temps: t });
  for (const K of [BAS, HAUT]) {
    const debut = angle(voir(tic, K === BAS ? HAUT : BAS, { temps: t + 0.4 })), L = []; tic++; t += 0.5; for (let k = 0; k <= 20; k++) L.push(angle(voir(tic, K, { temps: t + k / 60 })));
    const fin = entre(L.at(-1), debut); assert.ok(fin > 1 / 20 && fin < 0.4, `elle tourne de ${fin} tour`); for (const [k, a] of L.entries()) assert.ok(entre(a, debut) <= fin + 1e-9, `image ${k} : par le plus long`);
  }
});
test('216 a : sans l\'heure de l\'écran, le pivot suit la partie : trois dixièmes de seconde plus tard, elle est tournée', () => {
  const { voir, q } = posee(), debut = angle(q); voir(321, B); const fin = angle(voir(324, B)); assert.ok(entre(fin, debut) > 0.45); assert.ok(entre(fin, angle(voir(330, B))) < 1e-6);
});
test('216 a : retournée, sa place vient à manquer : une seconde, puis une autre, du côté de celui qui avance maintenant', () => {
  const { voir, o } = posee(); voir(321, B); const pris = { x: o.x + o.l / 2 + 4, y: o.y - 60, l: 200, h: 120 }, prise = { x: o.x - 6, y: o.y - 200, l: 500, h: 400 };
  assert.deepEqual(fleches(voir(322, B, { boites: [pris] })).map(f => [f.x, f.y]), [[o.x, o.y]], 'à côté : elle reste');
  const q = voir(323, B, { boites: [prise] }), [f] = fleches(q); assert.ok(f, 'elle a sa place sur ton corps'); const p = versEcran(q.camera, 67, 52); assert.equal(f.couleur, OR); assert.ok(f.x < p.x, 'de ton côté : c\'est toi qui avances'); assert.ok(Math.cos(TAU * angle(voir(330, B, { boites: [prise] }))) > 0.5, 'et vers Azur');
});
