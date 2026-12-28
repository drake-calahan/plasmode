// Décision 208 (b 2) du J3 (cahier, § 0.90), lot T2b-4 : un combat est une flèche, et une seule. Elle a la couleur de celui qui avance, et sa pointe va vers celui qui perd sa
// première cellule le premier ; deux tailles au plus ; à côté du contact, jamais dessus. Personne n'y perd de cellule bientôt : rien. Les dents (206 b) se mêlaient (L04, L06), et
// une petite dent dans un combat calme a fait dire « Azur » (L10) : elles sortent, avec la ligne claire, dont les petits bouts se lisaient « + » et « − ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerLecteur, GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { demiPastille } from '../src/interface/dessins-signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { retenu } from './aides/mots-bras.mjs';
import { doigt } from './aides/viser-163.mjs';
import { CORPS, AZUR, lire, pageDe as pageAlors } from './aides/signes-206.mjs';
import { duCote, montree, sousElle } from './aides/fleche-208.mjs';

// (retouches du 26/12, tests/fleche-cote-208.test.mjs) une flèche paraît après une seconde de cause : les essais d'une seule image jouent la seconde d'avant ; forme d'avant : à la
// première image. (Décision 225 b) Elle naît maintenant avec l'annonce, à la première image, d'une cellule à trois pouls ou moins (formes d'avant : une seconde de cause, deux pouls) ; et elle n'est plus jamais devant celui qui avance : elle se tait plutôt.
const pageDe = (v, o = {}) => pageAlors(v, { tenu: o.signes ? 0 : 10, ...o });

const net = t => (t ?? '').replaceAll('\u00a0', ' '), { or: OR, bleu: BLEU } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]];
const fleches = q => q.signes.pose.filter(o => o.genre === 'combat');
/** Une flèche tracée : sa couleur, où est sa pointe et où est sa queue ; `n`, ses sommets. */
const tracees = q => q.N.formes.filter(f => f.couleur === OR || f.couleur === BLEU).filter(f => f.points.length >= 7).map(f => { const [pointe] = f.points, m = f.points.reduce(([a, b], [x, y]) => [a + x / f.points.length, b + y / f.points.length], [0, 0]); return { couleur: f.couleur, sens: [Math.sign(Math.round(pointe[0] - m[0])) + 0, Math.sign(Math.round(pointe[1] - m[1])) + 0], n: f.points.length, points: f.points }; });

test('208 b, 2 : une flèche par combat, de la couleur de celui qui avance, tournée vers celui qui perd sa première cellule', () => {
  const NU = { gisements: [], taches: [] };   // rien d'autre à l'écran : la flèche a sa place derrière, tout droit
  let q = pageDe(lire([[66, 50, 1], [66, 51, 2], [66, 52, 3]], NU)), [t, ...plus] = tracees(q); assert.deepEqual([t.couleur, t.sens[0], plus.length], [BLEU, -1, 0], 'ta cellule tombe : la flèche est bleue et va chez toi'); assert.equal(fleches(q).length, 1);
  q = pageDe(lire([[67, 52, 1], [67, 53, 1], [67, 54, 1], [66, 54, 2]], NU)); [t, ...plus] = tracees(q); assert.deepEqual([t.couleur, t.sens[0], plus.length], [OR, 1, 0], 'des deux camps, la sienne tombe la première : une seule flèche, dorée, vers elle');
});
test('208 b, 2 : personne ne perd de cellule bientôt : rien, ni flèche, ni ligne, ni dent ; le combat se dit à la souris', () => {
  for (const contacts of [[], [[66, 50, 255], [67, 50, 255]], [[66, 52, 4], [67, 52, 4]], [[67, 50, 9]]]) { const q = pageDe(lire(contacts)); assert.deepEqual(fleches(q), [], JSON.stringify(contacts)); assert.deepEqual(q.N, { triangles: [], traits: [], mots: [], formes: [], poses: [], ronds: [] }, JSON.stringify(contacts)); }
  // (225 b ; forme d'avant : en douze secondes au plus)
  assert.equal(fleches(pageDe(lire([[66, 52, 3]]))).length, 1, 'en dix-huit secondes au plus : elle est là'); assert.equal(net(pageDe(lire([[66, 52, 4]])).au(66, 52)), 'Ta cellule tombe en moins de 24 s contre Azur.');
});
test('208 b, 2 : deux combats loin l\'un de l\'autre ont chacun la leur ; un combat de dix cellules n\'en a qu\'une', () => {
  assert.equal(fleches(pageDe(lire([...segment(67, 48, 67, 57).map(([x, y]) => [x, y, 1])]))).length, 1);
  const moi = [...CORPS, ...segment(60, 53, 60, 72), ...segment(61, 72, 66, 72)], elle = [...AZUR, ...segment(67, 70, 67, 74).map(([x, y]) => [x, y, 2])];
  const v = creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(moi.length, elle.length), contact: (x, y) => ((x === 66 && y === 50) || (x === 67 && y === 72) ? 1 : 0) } }));
  assert.deepEqual(tracees(pageDe(v)).map(t => [t.couleur, t.sens[0]]).sort(), [[BLEU, -1], [OR, 1]].sort());
  // ce qui se touche sans rien perdre ne fait pas un seul combat de deux
  const calme = [...CORPS, ...segment(66, 57, 66, 74)], face = [...segment(67, 48, 67, 74)].map(([x, y]) => [x, y, 2]);
  const w = creerLecteur().lire(trameEveil({ corps: calme, etrangers: face, epingles: [], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(calme.length, face.length), contact: (x, y) => (x === 66 ? (y === 50 || y === 72 ? 1 : 255) : 0) } }));
  assert.equal(fleches(pageDe(w)).length, 2, 'deux combats, une ligne calme entre eux');
});
test('208 b, 2 : deux tailles, et deux seulement : la grande quand deux cellules au moins tombent en six secondes', () => {
  const taille = contacts => Math.round(Math.max(...fleches(pageDe(lire(contacts))).map(o => 2 * o.r)));
  const petite = taille([[67, 52, 1]]), grande = taille([[67, 51, 1], [67, 52, 1]]); assert.ok(petite > 0 && grande >= 1.35 * petite, `${petite} puis ${grande}`);
  assert.equal(taille([[67, 49, 1], [67, 56, 1]]), petite, 'à plus de quatre cases, ce n\'est pas le même effort'); assert.equal(taille(segment(67, 48, 67, 57).map(([x, y]) => [x, y, 1])), grande); assert.equal(taille([[67, 52, 1], [66, 50, 2], [66, 51, 2]]), petite, 'ce que perd l\'autre ne compte pas');
});
test('208 b, 2 et 219 b : la pointe de la flèche touche le contact, et la flèche ne le couvre pas ; d\'abord derrière celui qui avance', () => {
  // (forme d'avant, 204 c : à une case au moins de tout contact, et à huit cases au plus ; à L18, elle était entre deux combats, et personne ne savait lequel elle disait)
  for (const [l, h] of TAILLES) for (const contacts of [[[66, 50, 1]], [[67, 57, 1]], [[67, 48, 1], [67, 49, 1]], [[66, 56, 1], [66, 55, 1]]]) {
    const q = pageDe(lire(contacts), { l, h }), [o] = fleches(q), ou = `${l}, ${contacts}`, qui = contacts[0][0] === 66 ? 'elle' : 'toi'; assert.ok(o, ou);
    montree(q, o, contacts[0], qui, ou); assert.deepEqual(sousElle(q, o)[qui === 'toi' ? 'elle' : 'toi'], [], `${ou} : elle couvre ce qui se perd`);
  }
  const q = pageDe(lire([[66, 52, 1]], { gisements: [], taches: [] })), [o] = fleches(q); assert.ok(o.x > versEcran(q.camera, 68, 52).x, 'derrière Azur, qui avance');
});
test('208 b, 2 : où qu\'elle se pose, sa pointe vise la cellule qui tombe ; et elle ne passe jamais devant (vu à L04 et L05 : de côté ou devant, elle montrait le vide)', () => {
  // une boîte de l'écran sur ces cases
  const prise = (q, x0, y0, x1, y1) => { const a = versEcran(q.camera, x0, y0), b = versEcran(q.camera, x1, y1); return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }; };
  for (const [l, h] of TAILLES) for (const [cas, y0, y1] of [['derrière', 50, 50], ['tout droit pris', 50, 55]]) {
    const v = lire([[66, 52, 1]], { gisements: [], taches: [] }), vide = pageDe(v, { l, h }), q = pageDe(v, { l, h, boites: [prise(vide, 67, y0, 82, y1)] }), [t] = tracees(q), [o] = fleches(q), ou = `${l}, ${cas}`; assert.ok(o, ou);
    const p = versEcran(q.camera, 66.5, 52.5), m = t.points.reduce(([a, b], [x, y]) => [a + x / t.points.length, b + y / t.points.length], [0, 0]), u = [t.points[0][0] - m[0], t.points[0][1] - m[1]], w = [p.x - o.x, p.y - o.y];
    assert.ok(o.x > p.x, `${ou} : du côté d'Azur`); assert.ok((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w) > Math.cos(Math.PI / 12), `${ou} : elle vise à côté, ${u} pour ${w}`);
  }
  // tout est pris derrière, ou le corps d'Azur est loin au-delà de ce qui est pris : aucune ; forme d'avant (retouche 1) : devant, la pointe vers ta cellule
  const v = lire([[66, 52, 1]], { gisements: [], taches: [] }), vide = pageDe(v);
  for (const boite of [prise(vide, 64, 2, 101, 101), prise(vide, 67, 38, 73, 67)]) { const q = pageDe(v, { boites: [boite] }); assert.equal(fleches(q).length, 0, 'devant, elle montrerait le vide'); assert.equal(tracees(q).length, 0); }
});
test('208 b, 2 : rien entre sa pointe et la cellule qui tombe, ni un cœur, ni un flocon, ni une épingle (vu à L04 : derrière le cœur d\'Azur, elle semblait l\'attaquer) ; tout le reste pris, elle reste montrée', () => {
  const prise = (q, x0, y0, x1, y1) => { const a = versEcran(q.camera, x0, y0), b = versEcran(q.camera, x1, y1); return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }; }, v = lire([[66, 52, 1]], { gisements: [], taches: [] });
  for (const [l, h] of TAILLES) {
    const vide = pageDe(v, { l, h }), B = prise(vide, 69, 51, 71, 54), q = pageDe(v, { l, h, boites: [B] }), [o] = fleches(q), p = versEcran(q.camera, 66.5, 52.5); assert.ok(o, `${l}`); assert.ok(o.x > p.x, `${l} : du côté d'Azur`);
    for (let k = 0; k <= 20; k++) { const x = o.x + k * (p.x - o.x) / 20, y = o.y + k * (p.y - o.y) / 20; assert.ok(Math.hypot((x - B.x) * 2 / B.l - 1, (y - B.y) * 2 / B.h - 1) >= 1, `${l} : la flèche, en ${Math.round(o.x)}, ${Math.round(o.y)}, montre ce qui est entre elle et la cellule`); }
    // son cœur aussi, là où son losange a sa place (241 c ; formes d'avant : l'anneau de son cœur pressé, qui se dessinait ailleurs que les signes et ne se trace plus ; avant lui, l'anneau gris d'un reste)
    const X = l === 390 ? 76 : 71, contact = (x, y) => (x === 66 && y === 52 ? 1 : 0), g = pageDe(lire([], { gisements: [], taches: [], s1: { vivres: [X, 52, 300, 1, 0, 0], presse: [X, 52, 3, 17, 16, 1] }, j2: { ...codeAzur(CORPS.length, AZUR.length), voies: [3, 6, 40, 0], contact } }), { l, h }), c = versEcran(g.camera, X + 0.5, 52.5), rayon = demiPastille(8.5 * Math.max(1, g.d.e), true, -1, Math.max(1, g.d.e)), [f] = fleches(g); assert.ok(f, `${l} : une flèche, son cœur à côté`);
    for (let k = 0; k <= 20; k++) assert.ok(Math.hypot(f.x + k * (p.x - f.x) / 20 - c.x, f.y + k * (p.y - f.y) / 20 - c.y) >= rayon - 0.5, `${l} : la flèche, en ${Math.round(f.x)}, ${Math.round(f.y)}, montre son cœur`);
    assert.equal(g.signes.pose.filter(o => o.genre === 'coeurAzur').length, 1, `${l} : son losange est là`);
    // un mur entre le contact et la seule place, sur le corps d'Azur : elle s'y pose plutôt que de se taire (forme d'avant : un mur tout autour, à trois cases, et elle derrière lui)
    const large = segment(67, 40, 84, 40).flatMap(([x]) => segment(x, 40, x, 66)).map(([x, y]) => [x, y, 2]), g2 = lire([[66, 52, 1]], { gisements: [], taches: [], etrangers: large, j2: { ...codeAzur(CORPS.length, large.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0) } });
    // sur ce grand corps, une chose entre la place la plus proche et la cellule : elle se met là où rien ne les sépare
    const C = prise(vide, 68.5, 51, 70, 54), z = pageDe(g2, { l, h, boites: [C] }), [n] = fleches(z); assert.ok(n, `${l}`); for (let k = 0; k <= 20; k++) assert.ok(Math.hypot((n.x + k * (p.x - n.x) / 20 - C.x) * 2 / C.l - 1, (n.y + k * (p.y - n.y) / 20 - C.y) * 2 / C.h - 1) >= 1, `${l} : elle montre ce qui est entre elles`);
    const m = pageDe(g2, { l, h, boites: [prise(vide, 67, 30, 69, 76)] }), [d] = fleches(m); assert.ok(d, `${l} : muette`); assert.ok(d.x > versEcran(m.camera, 69, 52).x, `${l} : au-delà du mur`); duCote(m, d, [66, 52], 'elle', `${l}, au-delà du mur`); assert.ok(d.relie, `${l} : un trait passe le mur`);
    // (219 b ; forme d'avant : à huit cases au plus) plus loin, le trait ne serait plus court : aucune
    assert.equal(fleches(pageDe(g2, { l, h, boites: [prise(vide, 67, 20, 67 + 60 * Math.max(1, vide.d.e) / vide.camera.echelle, 90)] })).length, 0, `${l} : elle est loin de ce qu'elle juge`);
  }
});
// (refondu, décision 260 a, 4 : son losange ne quitte plus son cœur, et c'est la flèche qui se met à côté de lui. Forme d'avant : il lui laissait la place, et se promenait)
test('208 b, 2, 206 b, 3 et 260 a, 4 : la flèche passe avant ce qui n\'est qu\'à Azur, une part à elle ou ce qu\'elle mange ; son cœur, lui, reste où il est, et elle ne le couvre pas (vu à L04)', () => {
  let cote = 0;
  for (const [l, h] of TAILLES) for (let y = 48; y <= 60; y += 2) for (let x = 70; x <= 78; x += 2) {
    const v = (contacts, tic, X = x, Y = y) => lire([], { tic, gisements: [], taches: [], s1: { vivres: [X, Y, 60, 32, 0, 0] }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (a, b) => contacts.find(c => c[0] === a && c[1] === b)?.[2] ?? 0 } });
    const signes = creerSignes(), un = pageDe(v([], 300), { l, h, signes }).signes.pose.map(o => ({ ...o })).find(o => o.genre === 'coeurAzur'), deux = pageDe(v([[66, 52, 1]], 310), { l, h, signes, tenu: 5 }).signes.pose, [f] = deux.filter(o => o.genre === 'combat'), [seule] = fleches(pageDe(v([[66, 52, 1]], 310), { l, h })), ou = `${l}, son cœur en ${x}, ${y}`;
    assert.deepEqual([f.x, f.y].map(Math.round), [seule.x, seule.y].map(Math.round), `${ou} : la flèche se range derrière un signe d'Azur`);
    const k = deux.find(o => o.genre === 'coeurAzur'); if (un) { assert.ok(k, ou); assert.deepEqual([k.x, k.y], [un.x, un.y], `${ou} : il n'a pas bougé`); const u = Math.max(0, Math.abs(k.x - f.x) - f.l / 2), w = Math.max(0, Math.abs(k.y - f.y) - f.h / 2); assert.ok(u + w >= k.demi, `${ou} : elle le couvre`); }
    for (const o of deux) if (o !== f && o !== k) assert.ok(Math.abs(o.x - f.x) >= (o.l + f.l) / 2 || Math.abs(o.y - f.y) >= (o.h + f.h) / 2, `${ou} : ${o.genre} couvre la flèche`);
    const [libre] = fleches(pageDe(v([[66, 52, 1]], 310, 84, 68), { l, h })); if (Math.hypot(libre.x - f.x, libre.y - f.y) > 2) cote++;
  }
  assert.ok(cote > 3, `${cote}`);
});
test('204-4 : sans les couleurs, la flèche d\'Azur se distingue encore : une queue fendue ; la tienne est droite', () => {
  const [sienne] = tracees(pageDe(lire([[66, 52, 1]]))), [tienne] = tracees(pageDe(lire([[67, 52, 1]]))); assert.equal(tienne.n, 7); assert.equal(sienne.n, 8);
});
test('206 f et 208 : une flèche ne suit pas la première cellule de case en case ; une taille qui ne dure pas une seconde ne se montre pas', () => {
  // (forme d'avant : une seconde de vie au moins, et un retour après trois ; la retouche 2 du 26/12 les redit autrement, tests/fleche-cote-208.test.mjs)
  const signes = creerSignes(), image = (t, contacts) => { const q = pageDe(lire(contacts, { tic: t }), { signes }); return fleches(q).map(o => [o.couleur, Math.round(o.x), Math.round(o.y)]); };
  for (let t = 300; t < 310; t++) image(t, [[66, 50, 1], [66, 53, 2]]); const [P] = image(310, [[66, 50, 1], [66, 53, 2]]); assert.equal(P[0], BLEU);
  for (let t = 311; t < 330; t++) assert.deepEqual(image(t, t % 2 ? [[66, 50, 2], [66, 53, 1]] : [[66, 50, 1], [66, 53, 2]]), [P], `tic ${t}`);
  for (const t of [341, 360, 380]) assert.deepEqual(image(t, [[66, 50, 2]]), [P], 'la cellule suivante du même camp tombe presque aussi tôt : elle reste'); assert.deepEqual(image(381, [[66, 50, 4]]), [], 'plus rien ne tombe bientôt : elle s\'en va (225 b : à la même image ; forme d\'avant : deux secondes après)');
  const grande = creerSignes(), taille = (t, contacts) => Math.round(2 * fleches(pageDe(lire(contacts, { tic: t, gisements: [], taches: [] }), { signes: grande })).map(o => o.r)[0]); for (let t = 300; t < 310; t++) taille(t, [[66, 50, 1]]); const petit = taille(310, [[66, 50, 1]]);
  for (let t = 311; t < 330; t++) assert.equal(taille(t, t % 4 ? [[66, 50, 1], [66, 51, 1]] : [[66, 50, 1]]), petit, `tic ${t}`); for (let t = 330; t < 341; t++) taille(t, [[66, 50, 1], [66, 51, 1]]); assert.ok(taille(341, [[66, 50, 1], [66, 51, 1]]) > petit);
});
test('204 c et 163 c : la flèche dit le combat à la souris et au doigt, en secondes, et ouvre la feuille d\'Azur', () => {
  const q = pageDe(lire([[66, 51, 2], [66, 52, 1], [67, 55, 3]])), [o] = fleches(q); assert.equal(net(q.signes.phraseSous(o.x, o.y)), '2 cellules à toi et 1 d\'Azur s\'usent, une à toi tombe en moins de 6 s.');
  assert.equal(SUJETS.combat, 'rivale'); const signes = creerSignes(); pageDe(lire([[66, 52, 1]], { tic: 295 }), { signes, tenu: 5 }); const b = doigt(lire([[66, 52, 1]]), { genre: 'doigt', page: { signes } }), [f] = signes.pose.filter(m => m.genre === 'combat'), r = b.toucher([f.x, f.y]); assert.equal(r.etat.feuille?.genre, 'rivale'); assert.deepEqual(r.soumis, []);
});
test('206 b, 3 : une flèche et trois ordres d\'Azur près du même contact : les quatre signes sont là (décision 241 a : un bras n\'a plus de pastille ; réunion de T2b-15 et T2b-16, forme d\'avant : trois parts coupées, qui ont leur mot)', () => {
  const ordres = [[62, 49], [62, 57], [70, 49]].map(([x, y]) => [2, G.appelEtendue, x, y, 0, -1]), v = lire([[66, 52, 1]], { gisements: [], taches: [], epingles: [], j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0), intentionsAutres: ordres } });
  const q = pageDe(v); assert.equal(fleches(q).length, 1); assert.equal(q.signes.pose.filter(o => o.genre === 'ordreAzur' && o.proche).length, 3);
});
test('206 b, 3 : la flèche ne compte pas parmi les trois signes, et la coupe garde sa phrase à côté d\'elle', () => {
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
  const v = lire([[66, 52, 1]], { gisements: [], taches: [], j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] } }), q = pageDe(v); assert.equal(fleches(q).length, 1); assert.deepEqual(q.N.mots.map(net).filter(t => !/ici (?::|dans) /.test(t)), ['Azur te coupe dans 6 s'], 'son mot à elle est au bout de la flèche (225 ; refondu, décision 251 c, 2 ; forme d\'avant : « … ici : N s »)');
  // deux bras arrêtés près du contact, une coupe et une flèche. (Décision 241 a ; forme d'avant : quatre signes, deux d'entre eux des pastilles sans mot) Un bras écrit son mot, et la carte en porte trois. (Décision 247) la coupe, puis les deux bras ; le compte du combat, servi après eux, attend, et sa flèche reste. Forme d'avant : la coupe, le combat, et un bras ; l'autre se tait
  const L = [[1, 63, 47], [2, 63, 58]], w = lire([[66, 52, 1]], { gisements: [], taches: [], epingles: L.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })), j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] } });
  const modele = m => { for (const [numero, x, y] of L) { m.services.push({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: 0, garde: null, mot: null, mots: null, motsNus: null, route: false }); m.causes.push(retenu(numero, 'mur')); } };
  const p = pageDe(w, { modele }).signes.pose; const signes = p.filter(o => o.genre !== 'perte'); assert.deepEqual(signes.map(o => o.genre).sort(), ['bras', 'bras', 'combat', 'coupeAzur'], '(225 : le mot de la flèche ne compte pas non plus)'); assert.deepEqual(p.filter(o => o.texte !== null).map(o => o.genre).sort(), ['bras', 'bras', 'coupeAzur']); assert.deepEqual(signes.filter(o => o.proche).map(o => o.genre).sort(), ['combat', 'coupeAzur'], 'le mot d\'un bras n\'est pas au contact (204-1)');
});
