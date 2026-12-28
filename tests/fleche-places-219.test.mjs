// Décision 219 (b) du J3 (cahier, § 0.101), lot T2b-4 : ce que garde chacune des règles qui choisissent la place d'une flèche. Treize mutations de ces règles passaient les essais de
// 208, 216 et 219 : chacune a ici l'image où elle se voit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes } from '../src/interface/signes.js';
import { duCoteGagnant, TOUCHER } from '../src/interface/cote-gagnant.js';
import { versEcran } from '../src/interface/camera.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { lire, pageDe } from './aides/signes-206.mjs';
import { pave, SCENES, scene, montree, pointeDe, traitDe, sousElle } from './aides/fleche-208.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], fleches = q => q.signes.pose.filter(o => o.genre === 'combat'), NU = { gisements: [], taches: [] };
const boite = (q, x0, y0, x1, y1) => { const a = versEcran(q.camera, x0, y0), b = versEcran(q.camera, x1, y1); return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }; };
const loin = (q, o, [x, y]) => { const [X, Y] = pointeDe(q, o), p = versEcran(q.camera, x + 0.5, y + 0.5); return Math.hypot(p.x - X, p.y - Y); };
/** Le bout de ton bras, (66, 52), tombe contre un grand corps d'Azur, qui tient tout ce qui est à sa droite. */
const BRAS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], LARGE = pave(67, 30, 96, 74).map(([x, y]) => [x, y, 2]), large = (tic = 300, contacts = [[66, 52, 1]]) => lire([], { ...NU, tic, corps: BRAS, etrangers: LARGE, j2: { ...codeAzur(BRAS.length, LARGE.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } });

test('208 b, 2 : le trait de la flèche à la cellule qui tombe : le corps du gagnant contre elle, aucun du perdant avant le contact, et jamais le vide', () => {
  const W = 40, table = (elle, toi) => { const vue = { W, H: W, N: W * W, revele: new Uint8Array(W * W).fill(1), proprio: new Uint8Array(W * W) }; for (const [x, y] of elle) vue.proprio[y * W + x] = 2; for (const [x, y] of toi) vue.proprio[y * W + x] = 1; return vue; };
  const juge = (elle, toi, u) => duCoteGagnant(table(elle, toi), 20, 20, false, u, 20.5, 1, TOUCHER), MOI = [[20, 20]];
  assert.equal(juge(pave(10, 20, 19, 20), MOI, 8.5), true, 'son corps commence une case et demie plus loin'); assert.equal(juge(pave(10, 20, 19, 20), MOI, 5.5), false, 'quatre cases et demie : elle vient du vide');
  assert.equal(juge(pave(10, 20, 13, 20), [[15, 20], ...MOI], 8.5), false, 'ton corps est sur le chemin'); assert.equal(juge(pave(10, 20, 18, 20), [[19, 20], ...MOI], 8.5), true, 'celui-là est au contact');
  assert.equal(juge([], MOI, 8.5), false, 'personne chez le gagnant'); assert.equal(juge([], [], 8.5), false, 'la cellule est tombée, et aucun corps n\'est là : rien à montrer');
});
test('219 b : le gagnant n\'a qu\'un couloir entre les cellules du perdant : la flèche ne couvre aucune de celles-ci, quitte à être petite, loin ou absente', () => {
  let vues = 0;
  for (const [l, h] of TAILLES) for (const large of [1, 2, 3, 4, 6]) for (const toi of [false, true]) {
    // le perdant couché, et debout des deux côtés du couloir du gagnant
    const g = 55, d = g + large, perd = [...pave(40, 51, 76, 55), ...pave(g - 6, 38, g - 1, 50), ...pave(d, 38, d + 5, 50)], gagne = pave(g, 34, d - 1, 50), q = pageDe(scene([toi ? gagne : perd, toi ? perd : gagne, []].slice(0, 2), [[g, 51, 1]], { toi: false }), { l, h, tenu: 10 });
    for (const o of fleches(q)) { if ((o.couleur === '#ffd84a') !== toi) continue; vues++; assert.deepEqual(sousElle(q, o)[toi ? 'elle' : 'toi'], [], `${l}, un couloir de ${large}, ${toi ? 'toi' : 'elle'}`); }
  }
  assert.ok(vues > 8, `${vues}`);
});
test('219 b : un flocon tient son rond, pas le carré autour : la flèche passe dans ce coin', () => {
  let coins = 0;
  for (const [l, h] of TAILLES) for (let y = 44; y <= 61; y += 1) for (const x of [69, 71, 73]) {
    const v = lire([[66, 52, 1]], { taches: [], gisements: [{ numero: 1, x, y, reste: 300, resteInitial: 700, rayon: 3 }] }), q = pageDe(v, { l, h, tenu: 10 }), [o] = fleches(q); if (o === undefined) continue;
    const P = q.N.formes.filter(f => f.points.length >= 7 && f.couleur === o.couleur)[0].points; for (const f of q.s.flocons) { assert.ok(P.every(([a, b]) => Math.hypot(a - f.x, b - f.y) >= f.r), `${l}, ${x}, ${y} : sur lui`); if (P.some(([a, b]) => Math.abs(a - f.x) < f.r - 1 && Math.abs(b - f.y) < f.r - 1)) coins++; }
  }
  assert.ok(coins > 0, `${coins}`);
});
test('219 b : reliée par un trait, même de biais, la flèche va vers la cellule qui tombe', () => {
  for (const [l, h] of TAILLES) for (const haut of [false, true]) {
    const v = large(), vide = pageDe(v, { l, h }), c = vide.camera.echelle, n = 24 * vide.d.e / c, q = pageDe(v, { l, h, tenu: 10, boites: [haut ? boite(vide, 60, 52.5 - n, 90, 90) : boite(vide, 60, 20, 90, 52.5 + n)] }), [o] = fleches(q), ou = `${l}, ${haut ? 'au-dessus' : 'au-dessous'}`; assert.ok(o, ou);
    const t = traitDe(q, o), p = versEcran(q.camera, 66.5, 52.5), [X, Y] = pointeDe(q, o); assert.ok(t !== null, ou); const u = [X - o.x, Y - o.y], w = [p.x - X, p.y - Y]; assert.ok(Math.abs(w[1]) > Math.abs(w[0]), `${ou} : de biais`);
    assert.ok((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w) > Math.cos(Math.PI / 10), `${ou} : elle va ${u.map(Math.round)}, la cellule est à ${w.map(Math.round)}`);
  }
});
test('208 b, 2 et 219 b : la place la plus proche est derrière un cœur ou un mot : une autre, d\'où rien ne la sépare de la cellule', () => {
  for (const [l, h] of TAILLES) {
    // une boîte sur le contact et ses quatre cases : rien n'y touche ; une autre, dedans, entre la cellule et la place qui vient ensuite
    const v = large(), vide = pageDe(v, { l, h }), n = 22 * vide.d.e / vide.camera.echelle, G = boite(vide, 60, 52.5 - n, 66.5 + n, 52.5 + n), C = boite(vide, 66.5 + n * 0.35, 52.5 - n * 0.25, 66.5 + n * 0.8, 52.5 + n * 0.25), p = versEcran(vide.camera, 66.5, 52.5);
    const passe = o => { let m = Infinity; for (let k = 0; k <= 40; k++) m = Math.min(m, Math.hypot((o.x + k * (p.x - o.x) / 40 - C.x) * 2 / C.l - 1, (o.y + k * (p.y - o.y) / 40 - C.y) * 2 / C.h - 1)); return m; };
    const [seule] = fleches(pageDe(v, { l, h, tenu: 10, boites: [G] })), [o] = fleches(pageDe(v, { l, h, tenu: 10, boites: [G, C] })); assert.ok(seule && o, `${l}`); assert.ok(passe(seule) < 1, `${l} : sans lui, elle serait derrière, ${passe(seule).toFixed(2)}`); assert.ok(passe(o) >= 1, `${l} : elle montre ce qui est entre elles`);
  }
});
// (refondu au lot T3-1, décision 230 e : ton cœur porte son signe, et la flèche s'en écarte d'une case ; il est ici loin du contact. Forme d'avant : dessous, en (52, 52), sans signe)
test('219 b : la cellule qui tombe change, de cinq à huit cases, le long du même contact : la flèche ne bouge pas, et n\'a pas de trait', () => {
  for (const [l, h] of TAILLES) for (const n of [5, 6, 7, 8]) {
    const signes = creerSignes(), S = [pave(40, 51, 66, 62), pave(44, 34, 66, 50)], voir = (t, x) => pageDe(scene(S, [[x, 51, 1]], { tic: t, coeurs: [{ x: 43, y: 60, tresor: [30, 0, 0], plafond: [60, 0, 0] }] }), { l, h, signes }); let q; for (let t = 300; t <= 320; t++) q = voir(t, 52);
    const P = pointeDe(q, fleches(q)[0]); for (let t = 321; t <= 345; t++) { q = voir(t, 52 + n); const [o] = fleches(q), X = pointeDe(q, o), ou = `${l}, à ${n} cases, tic ${t}`; assert.ok(Math.hypot(X[0] - P[0], X[1] - P[1]) < 1e-6, `${ou} : elle bouge`); assert.equal(traitDe(q, o), null, `${ou} : un trait vers une cellule de plus`); }
  }
});
test('219 b : le contact est pris à cinq cases de chaque côté : elle ne va pas toucher une cellule plus loin, qui n\'est pas ce qui tombe ; un trait, ou rien', () => {
  for (const [l, h] of TAILLES) {
    const S = [pave(30, 51, 90, 62), pave(34, 30, 86, 50)], v = scene(S, [[60, 51, 1]]), vide = pageDe(v, { l, h }), q = pageDe(v, { l, h, tenu: 10, boites: [boite(vide, 54.9, 48.5, 66.1, 52)] }), [o] = fleches(q); if (o === undefined) continue;
    const L = montree(q, o, [60, 51], 'elle', `${l}`); assert.ok(L.some(([x, y]) => Math.hypot(x - 60, y - 51) <= 5.7), `${l} : elle touche ${L.map(c => c.join())}`);
  }
});
test('219 b : elle va à une place d\'où un trait la relie : pas de trait en chemin, puis le trait', () => {
  let faits = 0;
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), voir = (t, temps, o = {}) => pageDe(large(t), { l, h, signes, temps, ...o }); let q; for (let t = 300; t <= 320; t++) q = voir(t, t / 10);
    const n = 16 * q.d.e / q.camera.echelle, boites = [boite(q, 60, 20, 66.5 + n, 90)]; assert.equal(traitDe(q, fleches(q)[0]), null); q = voir(321, 32.1, { boites }); assert.ok(fleches(q)[0].va, `${l} : elle part`);
    q = voir(322, 32.2, { boites }); assert.ok(fleches(q)[0].va, `${l} : en chemin`); assert.equal(traitDe(q, fleches(q)[0]), null, `${l} : elle traîne un trait`); q = voir(325, 32.5, { boites }); assert.ok(traitDe(q, fleches(q)[0]) !== null, `${l} : arrivée, son trait`); faits++;
  }
  assert.equal(faits, 3);
});
test('219 b : la carte grossit d\'un coup, sa pointe est loin du contact : elle s\'y repose aussitôt, sans attendre une seconde ni faire le chemin', () => {
  const PRES = { 1400: 10.1, 823: 9, 390: 7 };   // au plus près : 48 px la case, ou presque
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), voir = (t, cadre = null) => pageDe(lire([[66, 52, 1]], { tic: t, ...NU }), { l, h, signes, cadre }); let q; for (let t = 300; t <= 320; t++) q = voir(t);
    const petit = q.camera.echelle; q = voir(321, { cx: 66, cy: 52, rayon: PRES[l] }); const [o] = fleches(q); assert.ok(q.camera.echelle > 3 * petit, `${l}`); assert.ok(o, `${l}`); assert.ok(loin(q, o, [66, 52]) <= 12.01, `${l} : ${loin(q, o, [66, 52])}`); assert.equal(o.va, false, `${l} : pas de chemin`);
    const nee = pageDe(lire([[66, 52, 1]], { tic: 321, ...NU }), { l, h, tenu: 20, cadre: { cx: 66, cy: 52, rayon: PRES[l] } }); assert.deepEqual(pointeDe(q, o).map(Math.round), pointeDe(nee, fleches(nee)[0]).map(Math.round), `${l} : à la place où elle naîtrait`);
  }
});
test('216 a : une flèche s\'en va en chemin ; celle d\'un autre combat, qui naît ensuite, naît à sa place et non sur ce chemin', () => {
  for (const [l, h] of TAILLES) {
    // la même heure à toutes les images : la partie avance, l'écran n'a pas eu le temps de tourner
    const signes = creerSignes(), S = SCENES[1], T = [[...S[0], ...pave(70, 66, 90, 70)], [...S[1], ...pave(74, 56, 84, 65)]], voir = (t, K) => pageDe(scene(T, K, { tic: t }), { l, h, signes, temps: 40 }), UN = [[57, 51, 1]], DEUX = [[57, 51, 2], [57, 50, 1]], LA = [[78, 66, 1]]; let q;
    for (let t = 300; t <= 320; t++) q = voir(t, UN); q = voir(321, DEUX); assert.ok(fleches(q)[0].va, `${l} : elle se retourne`);
    for (let t = 322; t < 360; t++) q = voir(t, []); assert.equal(fleches(q).length, 0, `${l} : partie`);
    let nee = null; for (let t = 360; t < 420 && nee === null; t++) { q = voir(t, LA); nee = fleches(q).find(o => Math.hypot(o.wx - 78, o.wy - 66) < 3) ?? null; } assert.ok(nee, `${l} : jamais née`); assert.ok(loin(q, nee, [78, 66]) <= 12.01 || traitDe(q, nee) !== null, `${l} : dessinée ailleurs, à ${loin(q, nee, [78, 66]).toFixed(0)} px`); assert.equal(nee.va, false);
  }
});
