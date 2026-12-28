// Décision 219 (b) du J3 (cahier, § 0.101), lot T2b-4 : la pointe de la flèche touche le contact qu'elle juge, à douze pixels au plus ; si rien n'y tient, un trait court la relie à la
// cellule qui tombe, comme les autres signes ; et deux combats proches ont chacun la leur, ou aucune. Au second passage du test de lecture, la flèche de L18 était entre deux combats :
// « je ne sais pas quel contact elle désigne », quatre lecteurs sur quatre. (Forme d'avant, 208 b, 2 : à côté du contact, à une case au moins, à huit cases au plus.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes } from '../src/interface/signes.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { pave, SCENES, scene, duCote, montree, pointeDe, traitDe, contactDuPerdant, sousElle } from './aides/fleche-208.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], fleches = q => q.signes.pose.filter(o => o.genre === 'combat'), NU = { gisements: [], taches: [] };
const boite = (q, x0, y0, x1, y1) => { const a = versEcran(q.camera, x0, y0), b = versEcran(q.camera, x1, y1); return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }; };
const loin = (q, o, [x, y]) => { const [X, Y] = pointeDe(q, o), p = versEcran(q.camera, x + 0.5, y + 0.5); return Math.hypot(p.x - X, p.y - Y); };

test('219 b : la pointe de la flèche touche le contact qu\'elle juge, à douze pixels au plus ; sinon un trait court l\'y relie, et elle ne couvre rien de ce qui se perd', () => {
  let touche = 0, relie = 0, aucune = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) for (let pris = 0; pris < 9; pris++) {
    // neuf pavés de quatre cases, l'un après l'autre, autour de la cellule qui tombe : ce que l'écran a déjà posé là ; le dernier est sur elle
    const [x, y] = S[2], v = scene(S, [[x, y, 1], [x - 1, y, 2]], { toi }), vide = pageDe(v, { l, h }), a = pris * Math.PI / 4, X = x + (pris === 8 ? 0 : 4 * Math.cos(a)), Y = y + (pris === 8 ? 0 : 4 * Math.sin(a)), q = pageDe(v, { l, h, tenu: 10, boites: [boite(vide, X - 2, Y - 2, X + 2, Y + 2)] }), [o] = fleches(q), ou = `${l}, scène ${k}, ${toi ? 'toi' : 'elle'}, pavé ${pris}`;
    if (o === undefined) { aucune++; continue; } duCote(q, o, S[2], toi ? 'toi' : 'elle', ou); assert.deepEqual(sousElle(q, o)[toi ? 'elle' : 'toi'], [], `${ou} : elle couvre le perdant`); if (traitDe(q, o) === null) touche++; else relie++;
  }
  assert.ok(touche > 150 && relie > 0, `${touche} touchent, ${relie} ont un trait, ${aucune} se taisent`);
});
test('219 b, sur l\'image L18 : deux combats proches ont chacun la leur ; aucune n\'est entre les deux', () => {
  const moi = [...CORPS, ...segment(60, 53, 60, 72), ...segment(61, 72, 66, 72)], elle = [...AZUR, ...segment(67, 68, 67, 76).map(([x, y]) => [x, y, 2]), ...pave(68, 68, 71, 76).map(([x, y]) => [x, y, 2])]; let deux = 0;
  for (const [l, h] of TAILLES) for (let y = 49; y <= 56; y++) for (const gisements of [[], undefined]) {
    const K = [[66, y], [66, 72]], v = creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic: 300, ...(gisements ? { gisements } : {}), j2: { ...codeAzur(moi.length, elle.length), contact: (a, b) => (K.some(c => c[0] === a && c[1] === b) ? 1 : 0) } })), vide = pageDe(v, { l, h });
    for (let pris = 0; pris < 3; pris++) {
      const q = pageDe(v, { l, h, tenu: 10, boites: pris === 0 ? [] : [boite(vide, 67, (pris === 1 ? y : 72) - 3, 70, (pris === 1 ? y : 72) + 3)] }), F = fleches(q), ou = `${l}, ${y}, pris ${pris}`; assert.ok(F.length <= 2); if (F.length === 2) deux++;
      for (const o of F) { const sienne = K.find(([a, b]) => { const p = versEcran(q.camera, a + 0.5, b + 0.5); return Math.hypot(p.x - o.ax, p.y - o.ay) < 1; }), autre = K.find(c => c !== sienne); assert.ok(sienne, ou); montree(q, o, sienne, 'elle', ou); if (Math.abs(y - 72) >= 18) assert.ok(loin(q, o, autre) > 1.5 * loin(q, o, sienne), `${ou} : on ne sait pas laquelle elle montre`); }
    }
  }
  assert.ok(deux > 90, `${deux} images sur 144 en ont deux`);
});
test('219 b : un flocon est sur la cellule qui tombe : sa pointe touche une autre cellule du même contact, à quatre cases au plus ; et son dessin ne couvre ni flocon ni cœur', () => {
  let autres = 0, serres = 0;
  for (const [l, h] of TAILLES) for (const contacts of [[[66, 52, 1]], [[66, 51, 1]], [[66, 53, 1]], [[67, 52, 1]], [[67, 50, 1]], [[66, 55, 1]]]) {
    const q = pageDe(lire(contacts), { l, h, tenu: 10 }), [o] = fleches(q), ou = `${l}, ${contacts}`; assert.ok(o, ou); const [x, y] = contacts[0], C = montree(q, o, [x, y], x === 66 ? 'elle' : 'toi', ou)[0]; assert.ok(Math.hypot(C[0] - x, C[1] - y) <= 5.7, ou); if (C[0] !== x || C[1] !== y) autres++;
    const P = q.N.formes.filter(f => f.points.length >= 7 && f.couleur === o.couleur)[0].points;
    for (const f of [...q.s.flocons, ...q.s.coeurs.map(c => ({ x: c.x, y: c.y, r: c.r + 5 }))]) { for (const [a, b] of [...P, [o.x, o.y]]) assert.ok(Math.hypot(a - f.x, b - f.y) >= f.r, `${ou} : elle est sur un flocon ou un cœur`); if (Math.abs(o.x - f.x) < o.l / 2 + f.r && Math.abs(o.y - f.y) < o.h / 2 + f.r) serres++; }
  }
  assert.ok(autres > 5, `${autres}`); assert.ok(serres > 5, `${serres} : la boîte d'une flèche en travers est plus grande qu'elle, et ne la chasse pas`);
});
test('219 b : le contact recule sous sa pointe : un trait court l\'y relie, elle ne bouge pas ; plus loin, une seconde, et elle y va, sans trait en chemin', () => {
  let vites = 0;
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), e = l === 1400 ? 1.35 : 1, corps = n => [pave(40, 51 + n, 66, 62), pave(48, 34, 66, 50 + n), [57, 51 + n]], voir = (t, n) => pageDe(scene(corps(n), [[57, 51 + n, 1]], { tic: t }), { l, h, signes }); let q; for (let t = 300; t <= 320; t++) q = voir(t, 0);
    const [o] = fleches(q), P = pointeDe(q, o), c = q.camera.echelle, recule = Math.floor((24 * e - loin(q, o, [57, 51])) / c); assert.ok(loin(q, o, [57, 51]) <= 12.01 && traitDe(q, o) === null, `${l} : elle touche`); assert.ok(recule >= 1);
    let traits = 0; for (let t = 321, n = 1; n <= recule; n++) for (let k = 0; k < 15; k++, t++) { q = voir(t, n); const [f] = fleches(q), X = pointeDe(q, f); assert.ok(Math.hypot(X[0] - P[0], X[1] - P[1]) < 1e-6, `${l}, reculé de ${n}, tic ${t} : elle bouge`); montree(q, f, [57, 51 + n], 'elle', `${l}, reculé de ${n}`); if (traitDe(q, f) !== null) traits++; }
    assert.ok(traits > 0, `${l} : jamais de trait`); const t0 = 400, n = recule + 2; for (let t = t0 - 20; t < t0; t++) voir(t, recule);
    for (let t = t0; t < t0 + 10; t++) { const X = pointeDe(q = voir(t, n), fleches(q)[0]); assert.ok(Math.hypot(X[0] - P[0], X[1] - P[1]) < 1e-6, `${l}, tic ${t} : elle attend une seconde`); }
    // le combat est passé plus loin encore, à plus d'un trait court : elle n'attend pas, elle dirait un autre endroit
    { const autre = creerSignes(), la = (t, m) => pageDe(scene(corps(m), [[57, 51 + m, 1]], { tic: t }), { l, h, signes: autre }), m = Math.ceil(57 * e / c); if (m <= 8) { for (let t = 300; t <= 320; t++) la(t, 0); la(321, m); const r = la(325, m), [f] = fleches(r); assert.ok(f && loin(r, f, [57, 51 + m]) <= 12.01, `${l} : elle y va aussitôt`); vites++; } }
    q = voir(t0 + 10, n); assert.equal(traitDe(q, fleches(q)[0]), null, `${l} : pas de trait en chemin`); q = voir(t0 + 14, n); assert.ok(loin(q, fleches(q)[0], [57, 51 + n]) <= 12.01, `${l} : elle y touche de nouveau`); assert.equal(contactDuPerdant(q, [57, 51 + n], 'elle').length > 0, true);
  }
  assert.ok(vites > 0);
});
test('219 b : seule place, loin du contact : le trait part de la cellule qui tombe et finit à sa pointe, de sa couleur ; plus de quarante pixels, elle se tait', () => {
  const large = pave(67, 30, 96, 74).map(([x, y]) => [x, y, 2]), v = lire([], { ...NU, etrangers: large, j2: { ...codeAzur(CORPS.length, large.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0) } });
  for (const [l, h] of TAILLES) {
    const vide = pageDe(v, { l, h }), c = vide.camera.echelle, e = Math.max(1, vide.d.e), page = px => pageDe(v, { l, h, tenu: 10, boites: [boite(vide, 60, 20, 66.5 + px / c, 90)] }); let vues = 0;
    for (let px = 14 * e; px < 60 * e; px += 3) { const q = page(px), [o] = fleches(q); if (o === undefined) { assert.ok(px > 30 * e, `${l}, ${px} px : muette`); continue; } vues++; assert.ok(px < 40 * e, `${l}, ${px} px : trop loin`); const t = traitDe(q, o), p = versEcran(q.camera, 66.5, 52.5); assert.ok(t !== null, `${l}, ${px} px : pas de trait`); assert.ok(Math.hypot(t[0][0] - p.x, t[0][1] - p.y) < 0.01); assert.ok(loin(q, o, [66, 52]) <= 40.01 * e); }
    assert.ok(vues >= 4, `${l} : ${vues}`);
  }
});
