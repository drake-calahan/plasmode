// Décision 216 (a) du J3 (cahier, § 0.98), lot T2b-4 : une flèche peut changer de sens, elle ne ment pas pour rester calme. Aussitôt que l'autre camp perd le premier, elle prend sa
// couleur et passe de l'autre côté : un demi-tour en un quart de seconde, le contact pour centre, et elle finit chez celui qui avance, comme si elle y était née. « Sur place » voulait
// dire « sans disparaître » (le directeur, 27/12, sur l'image L04). (Forme d'avant, le 26/12 : elle tournait sur elle-même, à la même place ; posée derrière ton corps, elle pointait
// alors dans le vide.) Avant 216, elle attendait une seconde, et d'avoir vécu trois secondes : elle montrait l'ancien gagnant (8,9 fois sur 100), et elle renaissait ailleurs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { lire, pageDe } from './aides/signes-206.mjs';
import { SCENES, scene, duCote } from './aides/fleche-208.mjs';

const { or: OR, bleu: BLEU } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]], TAU = 2 * Math.PI;
const fleches = q => q.signes.pose.filter(o => o.genre === 'combat'), NU = { gisements: [], taches: [] };
const A = [[66, 52, 1]], B = [[66, 52, 2], [67, 52, 1]];   // ta cellule tombe ; puis la sienne avant la tienne
/** Le dessin de la flèche : son centre, l'angle où va sa pointe et celui où elle est autour de la cellule [x, y] (en tours, de 0 à 1 ; 0 : à droite, chez Azur), et sa distance à elle. */
function dessin(q, [x, y] = [66, 52]) {
  const L = q.N.formes.filter(t => t.points.length >= 7 && (t.couleur === OR || t.couleur === BLEU)); assert.equal(L.length, 1, 'une flèche dessinée, et une seule');
  const P = L[0].points, n = P.length === 7 ? 4 : 5, o = { x: P[0][0] / 2 + (P[3][0] + P[n][0]) / 4, y: P[0][1] / 2 + (P[3][1] + P[n][1]) / 4 }, c = versEcran(q.camera, x + 0.5, y + 0.5), tour = (u, w) => ((Math.atan2(w, u) / TAU) % 1 + 1) % 1;
  return { ...o, pointe: tour(P[0][0] - o.x, P[0][1] - o.y), autour: tour(o.x - c.x, o.y - c.y), loin: Math.hypot(o.x - c.x, o.y - c.y), couleur: L[0].couleur };
}
const entre = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };
/** Une page dont la flèche bleue est posée depuis une seconde : `voir(tic, contacts, options)` rend l'image suivante. */
function posee([l, h] = TAILLES[0], K = A) {
  const signes = creerSignes(), voir = (tic, contacts, o = {}) => pageDe(lire(contacts, { tic, ...NU }), { l, h, signes, ...o }); let q; for (let t = 300; t <= 320; t++) q = voir(t, K);
  const [o] = fleches(q); assert.equal(o.couleur, BLEU); return { voir, q, o: { ...o } };
}

test('216 a : l\'autre camp perd le premier : la même flèche passe de son côté aussitôt, à la place où elle serait née ; elle ne disparaît pas pour renaître', () => {
  for (const T of TAILLES) {
    const { voir, o } = posee(T), nee = K => { const signes = creerSignes(); let q; for (let t = 300; t <= 312; t++) q = pageDe(lire(K, { tic: t, ...NU }), { l: T[0], h: T[1], signes }); return fleches(q)[0]; }, ici = { [BLEU]: nee(A), [OR]: nee(B) };
    assert.ok(ici[OR].x < ici[BLEU].x, 'chez toi, à gauche ; chez elle, à droite');
    for (let t = 321; t < 400; t++) {
      const sienne = Math.floor((t - 321) / 9) % 2 === 1, F = fleches(voir(t, sienne ? A : B)); assert.equal(F.length, 1, `${T[0]}, tic ${t}`); const [f] = F, n = ici[sienne ? BLEU : OR];
      assert.equal(f.couleur, sienne ? BLEU : OR, `${T[0]}, tic ${t} : elle montre encore l'autre`); assert.equal(f.azur, sienne); assert.deepEqual([f.cle, f.x, f.y, f.l], [o.cle, n.x, n.y, n.l], `${T[0]}, tic ${t}`);
    }
    const n = ici[OR]; for (let t = 400; t < 460; t++) assert.deepEqual(fleches(voir(t, B)).map(f => [f.couleur, f.cle, f.x, f.y]), [[OR, o.cle, n.x, n.y]], `${T[0]}, tic ${t} : elle reste où elle est tant que ce combat dure`);
  }
});
// (225 b ; forme d'avant : la sienne à trois pouls, et la flèche restait, bleue, deux secondes encore)
test('216 a et 225 b : l\'autre camp perdra le premier, mais pas bientôt : elle ne se retourne pas, elle s\'en va avec son annonce', () => {
  const { voir } = posee(); for (let t = 321; t < 338; t++) assert.deepEqual(fleches(voir(t, [[67, 52, 4], [66, 52, 5]])).map(f => f.couleur), [], `tic ${t}`);
});
test('216 a, sur l\'image L04 : retournée, elle ne pointe jamais dans le vide : elle est chez celui qui avance, et va vers la cellule de l\'autre qui tombe', () => {
  let n = 0;
  for (const T of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) {
    const [x, y] = S[2], face = S[1].filter(([u, w]) => Math.max(Math.abs(u - x), Math.abs(w - y)) === 1)[0], signes = creerSignes(), voir = (t, K) => pageDe(scene(S, K, { toi, tic: t }), { l: T[0], h: T[1], signes }), ou = `${T[0]}, scène ${k}, ${toi ? 'toi' : 'elle'} avance d'abord`;
    let q; for (let t = 300; t <= 320; t++) q = voir(t, [[x, y, 1]]); const [a] = fleches(q); assert.ok(a, ou); duCote(q, a, [x, y], toi ? 'toi' : 'elle', ou);
    for (let t = 321; t <= 330; t++) q = voir(t, [[x, y, 2], [...face, 1]]); const [b] = fleches(q); if (b === undefined) continue; n++;
    assert.equal(b.cle, a.cle); assert.equal(b.couleur, toi ? BLEU : OR, ou); duCote(q, b, face, toi ? 'elle' : 'toi', ou); const d = dessin(q, face); assert.ok(entre(d.pointe, d.autour + 0.5) < 1 / 16, `${ou} : sa pointe va à ${d.pointe}, la cellule est à ${(d.autour + 0.5) % 1}`);
  }
  assert.ok(n >= 20, `${n} retournements sur 24 ont leur place`);
});
test('216 a : elle tourne autour du contact : un demi-tour en un quart de seconde, sa pointe toujours vers lui ; ses couleurs changent dès la première image ; la partie en pause, elle finit', () => {
  for (const T of TAILLES) {
    const { voir } = posee(T); voir(320, A, { temps: 50 }); const debut = dessin(voir(320, A, { temps: 50.1 })), L = []; let q;
    // la même trame, d'image en image : le temps est celui de l'écran
    for (let k = 0; k <= 30; k++) { q = voir(321, B, { temps: 50.2 + k / 60 }); L.push(dessin(q)); assert.equal(L[k].couleur, OR, `image ${k}`); }
    const [f] = fleches(q), fin = L.at(-1), c = q.camera.echelle; assert.ok(Math.hypot(fin.x - f.x, fin.y - f.y) < 1e-6, 'elle finit à sa place');
    assert.ok(Math.hypot(L[0].x - debut.x, L[0].y - debut.y) < 0.2 * c && entre(L[0].pointe, debut.pointe) < 0.02, 'la première image part de l\'ancienne place'); assert.ok(entre(fin.autour, debut.autour) > 0.35, `de l'autre côté : de ${debut.autour} à ${fin.autour}`);
    for (let k = 15; k <= 30; k++) assert.ok(Math.hypot(L[k].x - fin.x, L[k].y - fin.y) < 1e-6 && entre(L[k].pointe, fin.pointe) < 1e-6, `image ${k} : un quart de seconde, elle y est`); assert.ok(entre(L[12].autour, fin.autour) > 1e-3, 'et pas avant un cinquième');
    const [bas, haut] = [Math.min(debut.loin, fin.loin), Math.max(debut.loin, fin.loin)];
    for (let k = 0; k <= 15; k++) {
      assert.ok(L[k].loin > bas - 1.5 * c && L[k].loin < haut + 1.5 * c, `image ${k} : à ${(L[k].loin / c).toFixed(1)} cases du contact, elle le traverse ou s'en va`); assert.ok(entre(L[k].pointe, L[k].autour + 0.5) < 0.09, `image ${k} : sa pointe ne va plus au contact`);
      if (k > 0) assert.ok(entre(L[k].autour, L[k - 1].autour) < 0.08 && entre(L[k].autour, debut.autour) >= entre(L[k - 1].autour, debut.autour) - 1e-9, `image ${k} : elle saute, ou revient`);
    }
    assert.ok(entre(L[7].autour, debut.autour) > 0.1 && entre(L[7].autour, fin.autour) > 0.1, 'à mi-chemin, elle est de côté');
  }
});
test('216 a : retournée en plein demi-tour, elle repart d\'où elle est ; une flèche neuve naît droite, à sa place', () => {
  const { voir, q: { camera: { echelle: c } } } = posee(); voir(320, A, { temps: 50 }); const L = []; for (let k = 0; k <= 6; k++) L.push(dessin(voir(321, B, { temps: 50 + k / 60 }))); for (let k = 7; k <= 30; k++) L.push(dessin(voir(322, A, { temps: 50 + k / 60 })));
  for (let k = 1; k < L.length; k++) assert.ok(Math.hypot(L[k].x - L[k - 1].x, L[k].y - L[k - 1].y) < 2.5 * c && entre(L[k].pointe, L[k - 1].pointe) < 0.08, `image ${k} : elle saute`); assert.ok(entre(L[6].autour, L.at(-1).autour) > 0.05); assert.ok(Math.hypot(L[22].x - L[30].x, L[22].y - L[30].y) < 1e-6);
  const signes = creerSignes(); let q; for (let t = 300; t < 310; t++) q = pageDe(lire(B, { tic: t, ...NU }), { signes, temps: 9 }); const a = dessin(q), b = dessin(pageDe(lire(B, { tic: 310, ...NU }), { signes, temps: 12 })); assert.ok(entre(a.pointe, b.pointe) < 1e-6 && Math.hypot(a.x - b.x, a.y - b.y) < 1e-6, 'à sa naissance, elle est déjà tournée');
});
test('216 a : la carte glisse ou change de taille pendant son demi-tour : elle reste autour du contact', () => {
  const { voir } = posee(); voir(320, A, { temps: 50 }); const L = []; for (let k = 0; k <= 15; k++) L.push(k); let q0 = null;
  for (const k of L) { const [l, h] = k < 8 ? [1400, 966] : [1100, 760], q = voir(321, B, { temps: 50 + k / 60, l, h }), d = dessin(q), c = q.camera.echelle; if (q0 !== null) assert.ok(entre(d.autour, q0.autour) < 0.08 && Math.abs(d.loin / c - q0.loin) < 1.2, `image ${k}`); q0 = { autour: d.autour, loin: d.loin / c }; }
});
test('216 a et 219 b : la cellule qui tombe change, dans le même camp et le même combat, et sa pointe touche encore ce contact : elle ne bouge ni ne tourne', () => {
  // (forme d'avant : « elle tourne de ce peu, par le plus court, puis revient » ; elle visait alors de loin la cellule qui tombe, et non le contact)
  for (const T of TAILLES) { const { voir, q } = posee(T, [[66, 49, 1]]), a = dessin(q); for (let t = 321; t < 360; t++) { const b = dessin(voir(t, [[66, t % 20 < 10 ? 56 : 49, 1]])); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6 && entre(a.pointe, b.pointe) < 1e-6, `${T[0]}, tic ${t}`); } }
});
test('216 a : sans l\'heure de l\'écran, le demi-tour suit la partie : trois dixièmes de seconde plus tard, elle est à sa place', () => {
  const { voir, q } = posee(), debut = dessin(q); voir(321, B); const fin = dessin(voir(324, B)), apres = dessin(voir(330, B)); assert.ok(entre(fin.autour, debut.autour) > 0.35); assert.ok(Math.hypot(fin.x - apres.x, fin.y - apres.y) < 1e-6);
});
test('216 a : de l\'autre côté, la place manque : plus petite, sur le corps de celui qui avance ; sans aucune place, elle se tait, et revient dès qu\'il y en a une', () => {
  for (const T of TAILLES) {
    const { voir, q } = posee(T), n = (() => { const signes = creerSignes(); let r; for (let t = 300; t <= 312; t++) r = pageDe(lire(B, { tic: t, ...NU }), { l: T[0], h: T[1], signes }); return fleches(r)[0]; })(), c = q.camera.echelle, coin = versEcran(q.camera, 0, 0);
    const prise = { x: n.x - 8, y: n.y - 8, l: 16, h: 16 }, a = voir(321, B, { boites: [prise] }), [f] = fleches(a); assert.ok(f, `${T[0]} : elle a une autre place`); assert.equal(f.couleur, OR); assert.notDeepEqual([f.x, f.y], [n.x, n.y]); assert.ok(f.x < versEcran(q.camera, 67, 52).x, 'de ton côté : c\'est toi qui avances');
    const r = posee(T), tout = { x: coin.x, y: coin.y, l: 66.9 * c, h: 104 * c }; assert.equal(fleches(r.voir(321, B, { boites: [tout] })).length, 0, 'ton côté est pris'); const [g] = fleches(r.voir(322, B)); assert.deepEqual([g.couleur, g.x, g.y], [OR, n.x, n.y], 'la place revient : elle aussi, sans attendre');
  }
});
