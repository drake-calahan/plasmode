// Décision 225 du J3 (cahier, § 0.107), lot T2b-4 : le combat prend un mot court et un compte. Au troisième passage du test de lecture, la flèche seule perdait contre la phrase d'avant : elle dit
// qui avance, mais ni que c'est urgent, ni quand. « Tu perds ici : 5 s », « Azur perd ici : 2 s », au bout de la flèche, de l'encre et du cerne de « Morsure s'éteint ». Il naît avec l'annonce, trois
// pouls avant la première cellule qui tombe, et meurt avec elle, la flèche aussi ; un seul combat à la fois a son mot. (206 b, 4 : « la carte n'écrit plus le mot d'un combat » ne vaut plus.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerFront, BIENTOT, AVANCE, PERTE } from '../src/interface/front.js';
import { motCombat, motCombatCourt } from '../src/interface/textes/signes.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import { GENRES_INTENTION as G, CE_M, CE_LARGEUR, CT_LARGEUR, CT_TENUE, CT_PRESSION, VIDE, TYPE_MORSURE } from '../src/interface/lecteur-trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { SCENES, scene, pointeDe } from './aides/fleche-208.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], NU = { gisements: [], taches: [] }, net = t => (t ?? '').replaceAll('\u00a0', ' ');
const mots = q => q.signes.pose.filter(o => o.genre === 'perte'), fleches = q => q.signes.pose.filter(o => o.genre === 'combat'), dit = q => q.N.mots.map(net);
/** Les secondes de chaque cellule [x, y, pouls, secondes] : la masse qui lui reste et ce qui la presse, comme le monde les écrit (champs 2 et 34) ; elle tombe quand elle a perdu sa masse. */
function presser(v, K) {
  const L = K.filter(c => c[3] !== undefined).map(([x, y, , s]) => [y * v.W + x, s]).sort((a, b) => a[0] - b[0]); v.contactIndices.fill(VIDE);
  L.forEach(([i, s], r) => { v.cellules[CE_LARGEUR * i + CE_M] = 0.8; v.contactIndices[r] = i; v.contactForces[CT_LARGEUR * r + CT_TENUE] = 0.05; v.contactForces[CT_LARGEUR * r + CT_PRESSION] = 0.05 + 0.8 / (REGLAGE_CONTACT.kC * s); });
  return v;
}
const vueDe = (K, o = {}) => presser(lire(K, { ...NU, ...o }), K), page = (K, tic = 301, o = {}) => pageDe(vueDe(K, { tic }), o);
/** Deux combats loin l'un de l'autre : ton bras du haut contre Azur, et celui du bas ; `K` : [x, y, pouls, secondes]. */
const MOI2 = [...CORPS, ...segment(60, 53, 60, 72), ...segment(61, 72, 66, 72)], ELLE2 = [...AZUR, ...segment(67, 70, 67, 74).map(([x, y]) => [x, y, 2])];
const deux = (K, tic = 301) => presser(creerLecteur().lire(trameEveil({ corps: MOI2, etrangers: ELLE2, epingles: [], jetons: { libres: 1 }, tic, ...NU, j2: { ...codeAzur(MOI2.length, ELLE2.length), contact: (x, y) => K.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } })), K);

/** Un trait finit-il au bord de ce mot ? */
const traitDuMot = (q, m) => q.N.traits.some(t => t.couleur === m.couleur && t.chemins.some(c => c.length === 2 && Math.abs(c[1][0] - m.x) <= m.l / 2 + 1 && Math.abs(c[1][1] - m.y) <= m.h / 2 + 1));

// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant, gardée à l'étroit : « Tu perds ici : 5 s »)
test('225 a : au bout de la flèche, un mot court et un compte : « Tu perds ici dans 5 s », « Azur perd ici dans 2 s »', () => {
  for (const [l, h] of TAILLES) for (const [K, texte] of [[[[66, 52, 1, 5.4]], 'Tu perds ici dans 5 s'], [[[67, 52, 1, 2.4]], 'Azur perd ici dans 2 s'], [[[66, 52, 3, 14.2]], 'Tu perds ici dans 14 s']]) {
    const q = page(K, 301, { l, h }), [m, ...plus] = mots(q), [f] = fleches(q); assert.ok(m && f, `${l}, ${texte}`); assert.equal(plus.length, 0); assert.equal(net(m.texte), texte); assert.deepEqual(dit(q), [texte], `${l} : un seul texte sur la carte`);
    // à la queue de la flèche, et non devant sa pointe : le bord du mot est à une demi-flèche d'elle au plus ; à peine plus loin au téléphone, un trait les relie
    const [X, Y] = pointeDe(q, f), queue = [2 * f.x - X, 2 * f.y - Y], ecart = ([a, b]) => Math.hypot(Math.max(0, Math.abs(m.x - a) - m.l / 2), Math.max(0, Math.abs(m.y - b) - m.h / 2)); assert.ok(ecart(queue) <= ecart([X, Y]) + 0.01, `${l}, ${texte} : il est du côté de sa pointe`); const d = ecart(queue), e = Math.max(1, q.d.e); assert.ok(d <= 14 * e || (d <= 30 * e && traitDuMot(q, m)), `${l}, ${texte} : à ${d.toFixed(0)} px de sa queue`);
  }
  assert.equal(net(motCombat(false, 3, 4)).startsWith('Azur'), false); assert.match(net(motCombat(false, 3, 4)), / perd ici dans 4 s$/); assert.equal(motCombat(true, 0, 7), motCombat(true, 0, 7)); assert.match(motCombatCourt(true, 0, 7), /ici\u00a0: 7 s$/, 'une espace insécable devant les deux points'); assert.equal(net(motCombatCourt(false, 3, 4)), net(motCombat(false, 3, 4)).replace(' dans ', ' : ')); assert.equal(motCombatCourt(true, 0, 7), motCombatCourt(true, 0, 7));
});
test('225 a : la même encre et le même cerne que « Morsure s\'éteint »', () => {
  const encres = q => { const L = []; let c = null; c = new Proxy({ fillText: t => L.push([net(t), c.fillStyle, c.font]), strokeText: t => L.push([net(t), c.strokeStyle, c.lineWidth]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); q.signes.tracer(c); return new Map(L.map(([t, ...x], k) => [`${k % 2 ? 'encre' : 'cerne'} ${t.replace(/ (?::|dans) .*/, '')}`, x])); };
  const E = [{ numero: 1, x: 30, y: 30, t0: 100 }], v = presser(lire([[66, 52, 1, 5.4]], { ...NU, tic: 301, epingles: E }), [[66, 52, 1, 5.4]]);
  const modele = m => m.services.push({ numero: 1, rang: 1, x0: 27, y0: 30, x1: 30, y1: 30, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: 60, type: TYPE_MORSURE, garde: null, mot: null, mots: null, motsNus: null, route: false });
  for (const [l, h] of TAILLES) { const M = encres(pageDe(v, { l, h, modele })); assert.ok(M.has('encre Morsure s\'éteint') && M.has('encre Tu perds ici'), [...M.keys()].join()); for (const k of ['encre', 'cerne']) assert.deepEqual(M.get(`${k} Tu perds ici`), M.get(`${k} Morsure s'éteint`)); assert.equal(M.get('encre Tu perds ici')[0], COULEURS_SIGNES.orange); }
});
test('225 b : le mot et la flèche naissent avec l\'annonce, trois pouls avant, à la première image ; ils meurent avec elle', () => {
  assert.equal(BIENTOT, 3); const signes = creerSignes(), voir = (tic, K) => { const q = page(K, tic, { signes }); return [fleches(q).length, mots(q).length]; };
  assert.deepEqual(voir(301, [[66, 52, 4, 20]]), [0, 0], 'quatre pouls : pas encore'); assert.deepEqual(voir(302, [[66, 52, 3, 17]]), [1, 1], 'dès la première image'); assert.deepEqual(voir(311, [[66, 52, 2, 9]]), [1, 1]);
  assert.deepEqual(voir(312, [[66, 52, 4, 20]]), [0, 0], 'l\'annonce est finie : eux aussi, à la même image'); assert.deepEqual(voir(321, [[66, 52, 1, 3]]), [1, 1]); assert.deepEqual(voir(322, [[66, 52, 255]]), [0, 0], 'le contact dure, plus personne n\'y perd'); assert.deepEqual(voir(331, [[66, 52, 1, 3]]), [1, 1]); assert.deepEqual(voir(332, []), [0, 0], 'le combat est fini');
});
test('225 b : le compte descend d\'une seconde par seconde ; il avance d\'un coup quand la cellule tombera plus tôt, et ne recule que si c\'est de plus d\'une seconde', () => {
  assert.equal(AVANCE, 10); const signes = creerSignes(), lu = (tic, K) => dit(page(K, tic, { signes })).join();
  assert.equal(lu(301, [[66, 52, 2, 9.4]]), 'Tu perds ici dans 9 s'); assert.equal(lu(306, [[66, 52, 2, 9.4]]), 'Tu perds ici dans 8 s'); assert.equal(lu(311, [[66, 52, 2, 8.4]]), 'Tu perds ici dans 8 s');
  assert.equal(lu(321, [[66, 52, 2, 8.2]]), 'Tu perds ici dans 7 s', 'huit dixièmes de plus : il descend encore'); assert.equal(lu(331, [[66, 52, 1, 3.4]]), 'Tu perds ici dans 3 s', 'plus tôt : aussitôt'); assert.equal(lu(341, [[66, 52, 2, 10.4]]), 'Tu perds ici dans 10 s', 'le bras est nourri : il le dit');
  assert.equal(lu(351, [[66, 52, 1, 0.4]]), 'Tu perds ici dans 1 s'); assert.equal(lu(359, [[66, 52, 1, 0.4]]), 'Tu perds ici dans 1 s', 'jamais « 0 s »');
  assert.deepEqual(dit(page([[66, 52, 1, 5.4]], 309)), ['Tu perds ici dans 4 s'], 'le contact date de huit dixièmes');
});
test('225 b : sans les forces du contact, le compte est celui du champ 21, six secondes par pouls ; et jamais au-delà de ce qu\'il promet', () => {
  assert.equal(PERTE, REGLAGE_CONTACT.kC, 'la part perdue est celle de la règle');
  assert.deepEqual(dit(page([[66, 52, 1]])), ['Tu perds ici dans 6 s']); assert.deepEqual(dit(page([[66, 52, 3]])), ['Tu perds ici dans 18 s']); assert.deepEqual(dit(page([[66, 52, 1, 30]])), ['Tu perds ici dans 6 s']); assert.deepEqual(dit(page([[66, 52, 2, 2]])), ['Tu perds ici dans 6 s']);
});
test('225 : le mot dit le camp de la flèche, qui perd le premier à la seconde près ; l\'autre passe devant : les deux le disent aussitôt', () => {
  const signes = creerSignes(), voir = (tic, K) => { const q = page(K, tic, { signes }), [f] = fleches(q); return [f.azur, ...dit(q)]; };
  assert.deepEqual(voir(301, [[66, 52, 1, 5.3], [67, 52, 1, 2.3]]), [false, 'Azur perd ici dans 2 s'], 'toutes deux en six secondes : la sienne d\'abord'); assert.deepEqual(voir(311, [[66, 52, 1, 3.3], [67, 52, 1, 5.3]]), [true, 'Tu perds ici dans 3 s'], 'et son compte est le sien, non celui de l\'autre');
  const q = page([[66, 52, 1, 5.3], [67, 52, 1, 2.3]]); assert.equal(net(q.au(66, 52)), '1 cellule à toi et 1 d\'Azur s\'usent, une d\'Azur tombe en moins de 6 s.', 'la souris ne dit pas l\'autre camp');
});
test('225 c : un seul combat a son mot à la fois, celui dont la cellule tombe le plus tôt ; une seconde d\'avance pour en changer ; les autres gardent leur flèche', () => {
  const signes = creerSignes(), voir = (tic, a, b) => { const q = pageDe(deux([[66, 50, a > 6 ? 2 : 1, a], [67, 72, b > 6 ? 2 : 1, b]], tic), { signes }); assert.equal(fleches(q).length, 2, `tic ${tic}`); return dit(q).join(); };
  assert.equal(voir(301, 5.4, 8.4), 'Tu perds ici dans 5 s'); assert.equal(voir(311, 5.4, 3.8), 'Tu perds ici dans 4 s', 'six dixièmes d\'avance : il reste'); assert.equal(voir(321, 5.4, 3.2), 'Azur perd ici dans 2 s', 'plus d\'une seconde : il y va'); assert.equal(voir(331, 0.9, 2.2), 'Azur perd ici dans 1 s', 'neuf dixièmes : il reste');
  const q = pageDe(deux([[66, 50, 4, 20], [67, 72, 1, 5.4]], 341), { signes }); assert.deepEqual([fleches(q).length, dit(q).join()], [1, 'Azur perd ici dans 5 s']); assert.equal(dit(pageDe(deux([[66, 50, 2, 9.4], [67, 72, 4, 20]], 351), { signes })).join(), 'Tu perds ici dans 9 s', 'le sien fini, l\'autre l\'a aussitôt');
});
test('204-1 et 204 c : le mot ne couvre ni le contact, ni une tête d\'épingle, ni un flocon, ni un cœur, ni sa flèche', () => {
  let n = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) for (const riche of [false, true]) {
    const [x, y] = S[2], v = scene(S, [[x, y, 1]], { toi, tic: 301 }), w = riche ? lire([[66, 50 + k, 1]], { tic: 301, epingles: [{ numero: 1, x: 70, y: 50, t0: 100 }, { numero: 2, x: 72, y: 47, t0: 100 }] }) : v, q = pageDe(w, { l, h }), [m] = mots(q), [f] = fleches(q), ou = `${l}, scène ${k}, ${toi}, ${riche}`; if (m === undefined) continue; n++;
    const hors = (a, b, r = 0) => Math.hypot(Math.max(0, Math.abs(m.x - a) - m.l / 2), Math.max(0, Math.abs(m.y - b) - m.h / 2)) >= r, W = q.vue.W;
    assert.ok(f, ou); assert.ok(Math.abs(m.x - f.x) >= (m.l + f.l) / 2 || Math.abs(m.y - f.y) >= (m.h + f.h) / 2, `${ou} : il est sur la flèche`); assert.ok(m.x - m.l / 2 >= 0 && m.x + m.l / 2 <= l && m.y - m.h / 2 >= 0 && m.y + m.h / 2 <= h, `${ou} : il sort de l'écran`);
    for (let c = 0; c < q.signes.front.contacts.n; c++) { const i = q.signes.front.contacts.t[c], p = versEcran(q.camera, i % W + 0.5, Math.floor(i / W) + 0.5); assert.ok(hors(p.x, p.y, q.camera.echelle), `${ou} : il couvre le contact`); }
    for (const c of [...q.s.flocons, ...q.s.coeurs]) assert.ok(hors(c.x, c.y, c.r), `${ou} : il couvre un flocon ou un cœur`); for (const c of q.s.epingles) assert.ok(hors(c.x, c.y - 20, 8), `${ou} : il couvre une épingle`);
  }
  assert.ok(n >= 40, `${n} sur 48`);
});
test('204-1 : trois textes au plus, un seul à moins de six cases d\'un contact : la coupe d\'Azur a déjà pris sa place, le mot va plus loin, un trait l\'y tient, ou se tait', () => {
  let loins = 0;
  for (const [l, h] of TAILLES) for (let y = 49; y <= 56; y++) {
    const K = [[66, y, 1, 5.4]], v = presser(lire(K, { ...NU, tic: 301, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (a, b) => (a === 66 && b === y ? 1 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] } }), K), q = pageDe(v, { l, h }), T = q.signes.pose.filter(o => o.texte !== null);
    assert.ok(T.some(o => o.genre === 'coupeAzur')); assert.ok(T.filter(o => o.proche).length <= 1, `${l}, ${y}`); const [m] = mots(q); if (m === undefined) continue; assert.equal(m.proche, false); loins++; assert.ok(traitDuMot(q, m), `${l}, ${y} : rien ne le tient à sa flèche`);
  }
  assert.ok(loins > 12, `${loins}`);
  // trois mots de l'écran sont déjà là : la flèche seule
  const ailleurs = [20, 60, 100].map(y => ({ genre: 'x', texte: 'mot', x: 200, y: 300 + y, l: 40, h: 16, ax: 200, ay: 300 + y })), q = page([[66, 52, 1, 5.4]], 301, { mots: ailleurs }); assert.deepEqual([fleches(q).length, mots(q).length], [1, 0]);
});
test('204-1 : son texte compte : le compte de ta Morsure, près du même contact, va plus loin, ou garde son seul anneau', () => {
  for (const [l, h] of TAILLES) for (const y of [48, 52, 56]) {
    const E = [{ numero: 1, x: 63, y, t0: 100 }], K = [[66, 52, 1, 5.4]], v = presser(lire(K, { ...NU, tic: 301, epingles: E }), K);
    const modele = m => m.services.push({ numero: 1, rang: 1, x0: 60, y0: y, x1: 63, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: 60, type: TYPE_MORSURE, garde: null, mot: null, mots: null, motsNus: null, route: false });
    const q = pageDe(v, { l, h, modele }), T = q.signes.pose.filter(o => o.texte !== null); assert.equal(mots(q).length, 1, 'le combat passe avant'); assert.ok(q.signes.pose.some(o => o.genre === 'bras')); assert.ok(T.filter(o => o.proche).length <= 1, `${l}, ${y} : ${T.map(o => net(o.texte)).join(', ')}`);
  }
});
test('225 a : une autre flèche vient où il est : il lui laisse la place, à la même image', () => {
  let croisees = 0;
  for (const [l, h] of TAILLES) for (let x = 77; x <= 89; x += 2) for (const y of [49, 52, 55]) {
    // le combat du haut a le mot, à droite ; un autre s'ouvre au bout du corps d'Azur, sous le mot
    const elle = [...segment(67, 48, 67, 57), ...segment(68, y, x, y)].map(([a, b]) => [a, b, 2]), moi = [...CORPS, ...segment(x + 1, y - 3, x + 1, y + 3)], signes = creerSignes();
    const voir = (tic, K) => pageDe(presser(creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic, ...NU, j2: { ...codeAzur(moi.length, elle.length), contact: (a, b) => K.find(c => c[0] === a && c[1] === b)?.[2] ?? 0 } })), K), { l, h, signes });
    const [a] = mots(voir(301, [[66, y, 1, 2.4]])).map(o => ({ ...o })), q = voir(302, [[66, y, 1, 2.4], [x + 1, y, 2, 9.4]]), F = fleches(q), [m] = mots(q); if (a === undefined) continue; if (F.some(f => Math.abs(a.x - f.x) < (a.l + f.l) / 2 && Math.abs(a.y - f.y) < (a.h + f.h) / 2)) croisees++;
    for (const f of F) assert.ok(m === undefined || Math.abs(m.x - f.x) >= (m.l + f.l) / 2 || Math.abs(m.y - f.y) >= (m.h + f.h) / 2, `${l}, ${x}, ${y} : il couvre une flèche`);
  }
  assert.ok(croisees > 0, `${croisees}`);
});
test('225 b : la flèche n\'a pas de place : son mot non plus ; et il la suit quand elle passe de l\'autre côté', () => {
  const large = lire([[66, 52, 1]], { ...NU, tic: 301 }), vide = pageDe(large), a = versEcran(vide.camera, 64, 2), b = versEcran(vide.camera, 101, 101), q = pageDe(large, { boites: [{ x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y }] }); assert.deepEqual([fleches(q).length, mots(q).length], [0, 0]);
  for (const [l, h] of TAILLES) { const signes = creerSignes(), voir = (tic, K) => { const r = page(K, tic, { l, h, signes }); return [{ ...fleches(r)[0] }, { ...mots(r)[0] }]; }, [f, m] = voir(301, [[66, 52, 1, 5.4]]), [g, n] = voir(302, [[66, 52, 1, 5.4], [67, 52, 1, 1.4]]); assert.ok(g.x < f.x && n.x < m.x, `${l} : il reste de l'autre côté`); assert.ok(Math.hypot(Math.max(0, Math.abs(n.x - g.x) - (n.l + g.l) / 2), Math.max(0, Math.abs(n.y - g.y) - (n.h + g.h) / 2)) <= 16 * Math.max(1, l / 1000), `${l} : il est loin d'elle`); }
});
test('206 f : le mot tient en place tant que sa flèche y est, et que son compte change', () => {
  for (const [l, h] of TAILLES) { const signes = creerSignes(), P = new Set(); for (let t = 301; t < 430; t++) { const s = 13.4 - Math.floor((t - 301) / 10), [m] = mots(page([[66, 52, Math.ceil(s / 6), s]], t, { l, h, signes })); assert.ok(m, `${l}, tic ${t}`); P.add(`${m.x.toFixed(3)} ${m.y.toFixed(3)} ${m.l}`); } assert.equal(P.size, 1, `${l} : ${[...P].join(', ')}`); }
});
test('204-4 et 206 b, 5 : la souris et le doigt sur le mot disent le combat ; il n\'est pas un signe de plus dans la page « Les signes »', () => {
  const q = page([[66, 52, 1, 5.4]]), [m] = mots(q), [f] = fleches(q); assert.equal(net(q.signes.phraseSous(m.x, m.y)), 'Ta cellule tombe en moins de 6 s contre Azur.'); assert.equal(q.signes.phraseSous(m.x, m.y), q.signes.phraseSous(f.x, f.y)); assert.equal(SUJETS.perte, 'rivale');
  // (refondu, lot T2b-10, réunion : le filet de 218 b est le dix-neuvième signe dit ; lot T2b-19, décision 249 c, 6 : la pierre grise et la chair sombre ; formes d'avant : 17, 18, puis 19)
  assert.equal(SIGNES_DITS.length, 22, '(refondu, 260 d) … et la plaie d\'une coupe ; (228 d) dix-sept, le cercle en tirets, et le filet de ce qui nourrit son cœur (218 b)'); assert.ok(!SIGNES_DITS.includes('perte')); assert.equal(q.signes.premiers[SIGNES_DITS.indexOf('recule')], f, 'la première fois est celle de la flèche');
  const { premiers } = page([[67, 52, 1, 5.4]]).signes; assert.equal(premiers[SIGNES_DITS.indexOf('recule')], null, 'Azur perd ici : tu ne recules pas'); assert.equal(premiers[SIGNES_DITS.indexOf('avance')].genre, 'combat');
});
test('225 : lire le front n\'alloue rien, et une trame déjà lue n\'est pas relue', () => {
  const F = creerFront(), v = vueDe([[66, 52, 1, 5.4]], { tic: 301 }), f = F.lire(v).fleches.find(o => o.vive); assert.ok(f.mot); assert.equal(F.lire(v).fleches.find(o => o.vive), f); const fin = f.fin; F.lire(v); assert.equal(f.fin, fin); assert.equal(f.secondes, 5);
  // en pause, un ordre refait la trame du même tic : c'est le même combat, la même flèche
  const w = vueDe([[66, 52, 1, 5.4], [66, 53, 2, 9]], { tic: 301 }), g = F.lire(w).fleches.filter(o => o.vive); assert.deepEqual([g.length, g[0] === f, g[0].cle, g[0].mot], [1, true, 0, true]);
  // une autre partie commence : son combat est un autre, et son compte aussi
  const [n] = F.lire(vueDe([[66, 52, 2, 11.4]], { tic: 101 })).fleches.filter(o => o.vive); assert.deepEqual([n.cle, n.secondes, n.mot], [1, 11, true]);
});
