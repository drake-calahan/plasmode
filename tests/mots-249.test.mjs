// Décision 249 (a) du J3 (cahier, § 0.131), lot T2b-18 : trois mots que quatre lecteurs neufs ne lisaient pas, et l'âge de son cœur.
//   1. Un bras à qui le sucre manque dit « Bras affamé », sur le modèle de « Bras coupé » (« Peu de sucre » : 2 sur 4) ; ton cœur garde « Peu de sucre ».
//   2. La part d'Azur que tu touches dit « Tu bloques son second cœur » (« Garde le contact » : 2,5 sur 4) ; sans la place du mot, pas de signe.
//   3. Le flocon dont Azur mange dit « Azur mange ici » : vu, à côté de lui ; senti, dans son cercle, qui ne se montre qu'avec lui (décision 251 b ; forme d'avant : qu'une fois ce mot dit). Un état durable (247).
//   4. Son cœur vu plus tôt dit « Vu il y a 24 s » dès qu'il y a la place, et plus seulement près d'un ordre.
// Un mot de bras arrêté passe toujours devant ces deux-là. Mutations : tools/sondes/mutations-t2b18.mjs, F1 à F29.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, TEXTES_MAX } from '../src/interface/signes.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { retenu } from './aides/mots-bras.mjs';

// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant, gardée à l'étroit : « Tu perds ici : N s »)
const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), E = F.ETATS_SECOND, POULS = 60, DIX = 100, TAILLES = [[1400, 966], [823, 707], [390, 844]], MANGE = 'Azur mange ici', PERD = 'Tu perds ici dans N s', AGE = 'Vu il y a N s', COEUR = [80, 40];
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Un flocon senti, dont seule la tache est là, et un flocon vu : leur numéro, leur milieu. */
const SENTI = { numero: 3, cx: 74, cy: 78, rayon: 7, classe: 1 }, VU = { numero: 5, x: 88, y: 40, reste: 90, resteInitial: 100 }, LOIN = { numero: 6, x: 40, y: 82, reste: 90, resteInitial: 100 };
const pris = n => [[20, 20], [20, 40], [20, 60]].slice(0, n).map(([x, y]) => ({ genre: 'gain', texte: 'un mot', x, y, l: 10, h: 10 }));
const bras = (numero, x, y, etat, arret = 70, o = {}) => ({ numero, x, y, etat, arret, o });
/** Une image : `mange`, les numéros des flocons qui nourrissent son cœur, en vue ; `combat`, un compte de combat ; `perdu`, son cœur a été vu en (80, 40) au tic 200 ; `L`, tes bras ; `libres`, combien des trois places le sont. */
function image({ signes = creerSignes(), tic = 300, mange = [], taches = [SENTI], gisements = [VU], combat = false, perdu = false, coeur = COEUR, L = [], libres = 3, l = 1400, h = 966, feuille = null, boites = [], lentilles, vuAu = 200, mots = pris(3 - libres), ...plus } = {}) {
  const etrangers = [...AZUR, [...COEUR, 2]], v = lire([], { corps: CORPS, etrangers, tic, taches, gisements, epingles: L.map(b => ({ numero: b.numero, x: b.x, y: b.y, t0: 100 })),
    s1: { vivres: perdu ? [-1, -1, 60, 32, 0, 0] : [...coeur, 60, 32, 0, 0], repasFlocons: mange.map(n => [n + 1, coeur[1] * 104 + coeur[0], -1]) }, j2: { ...codeAzur(CORPS.length, etrangers.length), contact: (x, y) => (combat && x === 66 && y === 52 ? 1 : 0) }, ...plus });
  v.revele.fill(1);
  return pageDe(v, { signes, l, h, mots, feuille, boites, ...(lentilles ? { lentilles } : {}), ...(perdu ? { coeurPerdu: COEUR[1] * v.W + COEUR[0], vuAu } : {}),
    modele: m => { for (const b of L) { m.services.push({ numero: b.numero, rang: b.numero, x0: b.x - 3, y0: b.y, x1: b.x, y1: b.y, route: false, type: F.TYPES_EPINGLE.etendue, dans: null, coupe: null, rompu: false, ...b.o }); if (b.etat !== null) m.causes.push(retenu(b.numero, b.etat, { depuis: tic - b.arret })); } } });
}
const signe = (q, genre) => q.signes.pose.filter(o => o.genre === genre), dits = q => q.signes.pose.filter(o => o.texte !== null).map(o => net(o.texte).replace(/\d+/, 'N')).sort(), la = (q, x, y) => versEcran(q.camera, x + 0.5, y + 0.5);
const joue = (signes, de, a, o) => { const L = []; for (let tic = de; tic <= a; tic += 5) L.push(image({ signes, tic, ...o })); return L; };
/** Le cercle est-il sur la carte, à cette image ? (refondu, décision 251 b : les signes le tracent avec le mot, tests/mots-251.test.mjs ; forme d'avant : `q.s.taches.some(t => t.nourrit)`, la carte des flocons le traçait) */
const cercle = q => q.s.taches.some(t => q.N.ronds.some(o => o.plein && Math.hypot(o.x - t.x, o.y - t.y) < 0.5 && Math.abs(o.r - t.r) < 0.5));
const TROIS = [bras(1, 30, 30, 'rivale'), bras(2, 30, 70, 'rivale'), bras(3, 45, 85, 'rivale')];

// ---------------------------------------------------------------- 1. « Bras affamé »
test('249 a, 1 : un bras à qui le sucre manque dit « Bras affamé », et la souris « Ce bras a faim : il pousse lentement. » ; ton cœur garde « Peu de sucre »', () => {
  const q = image({ L: [bras(3, 45, 85, 'sucre')] }), [o] = signe(q, 'bras'); assert.equal(net(o.texte), 'Bras affamé', 'forme d\'avant : « Peu de sucre »'); conforme(o.texte);
  assert.equal(net(q.au(45, 85)), 'Ce bras a faim : il pousse lentement.'); conforme(q.au(45, 85));
  const signes = creerSignes(); let c = null; for (const tic of [300, 330, 360]) c = image({ signes, tic, mange: [], coeurs: [{ x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], faim: 5 }], s1: { vivres: [...COEUR, 60, 32, 0, 0], echeances: [[4, 240, -1, 52, 52, 3]] } }); assert.deepEqual(dits(c), ['Peu de sucre']);
});
test('249 a, 1 : aucune phrase d\'un bras ne dit plus « Peu de sucre » : ni celle du mot, ni celle de l\'arrêt déjà dit, ni son geste', async () => {
  const { phraseArret, PHRASE_LENT } = await import('../src/interface/textes/ressenti.js'), { MOT_SUCRE, phraseFeuille } = await import('../src/interface/textes/mots-bras.js'), ligne = { cause: 'sucre', rang: 0, route: false, reste: false, place: false }, fond = { mot: 'sucre', motif: ligne };
  for (const t of [MOT_SUCRE, PHRASE_LENT, phraseArret(ligne, 300, 0), phraseFeuille(ligne, fond), phraseFeuille(ligne, fond, { autres: true }), phraseFeuille(ligne, null)]) { assert.doesNotMatch(net(t), /Peu de sucre/); conforme(t); }
  assert.equal(net(phraseArret(ligne, 300, 0)), 'Il attend du sucre. Ce bras a faim : garde moins d\'Appels à la fois, ou prends un flocon plus près.');
});

// ---------------------------------------------------------------- 2. « Tu bloques son second cœur »
const PART = [80, 81, 82, 83, 84, 85].flatMap(x => [31, 32, 33].map(y => [x, y])), CONTRE = [...segment(66, 45, 79, 32), ...segment(66, 46, 66, 48)];
/** La part d'Azur, touchée par ton corps ou non. */
function part(touche, plus = {}) {
  const corps = touche ? [...CORPS, ...CONTRE] : CORPS, etrangers = [...AZUR, ...PART.map(([x, y]) => [x, y, 2])], v = lire([], { tic: 300, corps, etrangers, taches: [], gisements: [], s1: { vivres: [-1, -1, 60, 32, 0, 0], seconds: [[2, E.attend, 82, 32, 480, PART.length, 1, 1]] }, j2: codeAzur(corps.length, etrangers.length) });
  griser(v, PART); v.revele.fill(1); return pageDe(v, plus);
}
test('249 a, 2 : la part que tu touches dit « Tu bloques son second cœur », aux trois tailles ; lâchée, son compte reprend', () => {
  for (const [l, h] of TAILLES) { const [o] = signe(part(true, { l, h }), 'part'); assert.ok(o, `${l}`); assert.equal(net(o.texte), 'Tu bloques son second cœur', `${l} ; forme d'avant : « Garde le contact »`); conforme(o.texte); }
  assert.match(net(signe(part(false), 'part')[0].texte), /^Second cœur (d'Azur )?dans 18 s$/);
});
test('249 a, 2 : sans la place du mot, pas de signe, et pas de mot plus court', () => {
  // un couloir autour de sa place, de moins en moins long : le mot entier, ou rien
  const q0 = part(true), [o] = signe(q0, 'part'), p = la(q0, 82, 32), bas = Math.max(p.y, o.y) + o.h / 2 + 4, haut = Math.min(p.y, o.y) - o.h / 2 - 4, g = Math.min(p.x, o.x - o.l / 2) - 14, d = o.x + o.l / 2 + 4; let muets = 0, entiers = 0;
  for (let coupe = 0; coupe <= 0.7 * o.l; coupe += 10) {
    const boites = [{ x: 0, y: 0, l: g, h: 966 }, { x: d - coupe, y: 0, l: 1400 - d + coupe, h: 966 }, { x: 0, y: 0, l: 1400, h: haut }, { x: 0, y: bas, l: 1400, h: 966 }], [b] = signe(part(true, { boites }), 'part');
    if (b === undefined) muets++; else { entiers++; assert.equal(net(b.texte), 'Tu bloques son second cœur', `${coupe} px de moins ; forme d'avant : « Garde le contact »`); }
  }
  assert.ok(muets > 3 && entiers > 0, `${muets} muets, ${entiers} entiers`); assert.deepEqual(signe(part(true, { mots: pris(3) }), 'part'), []);
});

// ---------------------------------------------------------------- 3. « Azur mange ici »
test('249 a, 3 : un flocon senti dont Azur mange porte « Azur mange ici », dans son cercle ; un flocon vu, à côté de lui ; aux trois tailles', () => {
  for (const [l, h] of TAILLES) {
    // (à 390, les boutons du zoom couvrent le bas du lieu)
    const q = image({ mange: [3], l, h, ...(l === 390 ? { taches: [{ ...SENTI, cy: 28 }] } : {}) }), [o, autre] = signe(q, 'mange'), t = q.s.taches[0]; assert.ok(o, `${l}`); assert.equal(autre, undefined); assert.equal(net(o.texte), MANGE); conforme(o.texte); assert.ok(Math.hypot(o.x - t.x, o.y - t.y) < 1, `${l} : au milieu du cercle`);
    // un mot est déjà au milieu : plus haut ou plus bas, toujours dans le cercle
    const plus = l === 390 ? { taches: [{ ...SENTI, cy: 28 }] } : {}, z = image({ mange: [3], l, h, ...plus, mots: [{ genre: 'gain', texte: 'un mot', x: t.x, y: t.y, l: 20, h: 10 }] }), [w] = signe(z, 'mange'); assert.ok(w, `${l}`); assert.ok(Math.abs(w.x - t.x) < 1 && Math.abs(w.y - t.y) > 5 && Math.abs(w.y - t.y) + w.h / 2 <= t.r, `${l} : ${w.y - t.y} pour ${t.r}`);
    const r = image({ mange: [5], l, h }), [u] = signe(r, 'mange'), f = r.s.flocons[0]; assert.ok(u, `${l}`); assert.equal(net(u.texte), MANGE); const d = Math.hypot(Math.max(0, Math.abs(u.x - f.x) - u.l / 2), Math.max(0, Math.abs(u.y - f.y) - u.h / 2)); assert.ok(d >= f.r - 1 && d <= f.r + 14, `${l} : ${d} pour un flocon de ${f.r}`);
  }
});
test('249 a, 3 : ni un autre flocon, ni quand son cœur sort de ta vue, ni d\'un flocon que tu ne vois ni ne sens', () => {
  for (const o of [{ mange: [] }, { mange: [3], perdu: true }, { mange: [9] }]) assert.deepEqual(signe(image(o), 'mange'), [], JSON.stringify(o));
  const deux = image({ mange: [3], gisements: [VU, LOIN] }); assert.deepEqual(signe(deux, 'mange').map(o => o.numero), [3]);
});
// (refondu, décision 251 b : même après son mot, le cercle seul ne se lisait pas, 1,5 lecteur sur 4 ; forme d'avant : « le cercle seul ne se montre qu'une fois son mot dit dans la partie ; dit, il reste sans lui »)
test('249 a, 3 et 251 b : le cercle ne se montre qu\'avec son mot, avant qu\'il ait été dit dans la partie comme après', () => {
  const signes = creerSignes(); for (const q of joue(signes, 300, 360, { mange: [3], libres: 0 })) { assert.equal(cercle(q), false, `${q.vue.tic} ; forme d'avant : le cercle, dès que son cœur mange là`); assert.deepEqual(signe(q, 'mange'), []); }
  assert.equal(signe(image({ signes, tic: 365, mange: [3] }), 'mange').length, 1); assert.equal(cercle(image({ signes, tic: 370, mange: [3] })), true, 'avec son mot');
  for (const q of joue(signes, 375, 420, { mange: [3], libres: 0 })) { assert.equal(cercle(q), false, `${q.vue.tic} : sans son mot ; forme d'avant : il restait`); assert.deepEqual(signe(q, 'mange'), []); }
  assert.equal(cercle(image({ signes, tic: 425, mange: [] })), false, 'il n\'y mange plus');
  // le mot dit d'un flocon que tu vois ne le montre pas non plus ailleurs (forme d'avant : il le montrait) ; ni une partie reprise plus tôt
  const autre = creerSignes(); joue(autre, 300, 305, { mange: [5] }); assert.equal(cercle(image({ signes: autre, tic: 310, mange: [3], libres: 0 })), false); image({ signes: autre, tic: 200, mange: [3], libres: 0 }); assert.equal(cercle(image({ signes: autre, tic: 205, mange: [3], libres: 0 })), false);
});
test('249 a, 3 : deux flocons, une place : le mot est au plus proche de son cœur ; deux places, aux deux', () => {
  for (const mange of [[3, 5], [5, 3]]) { assert.deepEqual(signe(image({ mange, libres: 1 }), 'mange').map(o => o.numero), [5], `${mange}`); assert.deepEqual(signe(image({ mange, libres: 2 }), 'mange').map(o => o.numero).sort(), [3, 5]); }
  // son cœur est ailleurs : l'autre est le plus proche
  const coeur = [72, 74], vers = { mange: [3, 5], libres: 1, coeur, etrangers: [...AZUR, [...coeur, 2]] }; assert.deepEqual(signe(image(vers), 'mange').map(o => o.numero), [3]);
});
test('249 a, 3 et 247 : un état durable : dix secondes devant le compte d\'un combat, puis derrière ; un seul passe devant, le plus proche', () => {
  const signes = creerSignes(), o = { mange: [3, 5], combat: true, libres: 1 }; for (const q of joue(signes, 300, 295 + DIX, o)) { assert.deepEqual(dits(q), [MANGE], `${q.vue.tic}`); assert.equal(signe(q, 'mange')[0].numero, 5); }
  for (const q of joue(signes, 305 + DIX, 450, o)) assert.deepEqual(dits(q), [PERD], `${q.vue.tic}`);
  // le second flocon n'a pas de première fois : ton second cœur, déjà lu dix secondes, passe devant lui
  const deja = creerSignes(), nee = { corps: [...CORPS, ...segment(38, 30, 43, 30), ...segment(38, 31, 43, 31)], coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }, { x: 40, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }] }; assert.deepEqual(dits(joue(deja, 300, 300 + DIX, nee).at(-1)), ['Ton second cœur']);
  assert.deepEqual(dits(image({ signes: deja, tic: 305 + DIX, ...nee, mange: [3, 5], libres: 2 })), [MANGE, 'Ton second cœur']);
  assert.deepEqual(dits(image({ signes, tic: 455, ...o, libres: 2 })), [MANGE, PERD].sort()); assert.deepEqual(dits(image({ mange: [3, 5], combat: true, libres: 2 })), [MANGE, PERD].sort(), 'le second n\'est pas une première fois');
  // la feuille de ce flocon ouverte, son mot revient ; celle d'un autre, non
  assert.deepEqual(dits(image({ signes, tic: 460, ...o, feuille: { genre: 'gisement', numero: 5 } })), [MANGE]); assert.deepEqual(dits(image({ signes, tic: 465, ...o, feuille: { genre: 'gisement', numero: 6 } })), [PERD]);
});
test('249 a, 3 et 4 : le mot d\'un bras arrêté passe devant tous les deux, où qu\'il s\'écrive ; trois mots au plus', () => {
  for (const o of [{ mange: [3, 5] }, { perdu: true }]) {
    const signes = creerSignes(); joue(signes, 300, 310, o); const q = image({ signes, tic: 315, ...o, L: TROIS }); assert.deepEqual(dits(q), Array(3).fill('Bras bloqué'), JSON.stringify(o)); assert.equal(signe(q, 'mange').length, 0); assert.equal(signe(q, 'coeurPerdu').length, o.perdu ? 1 : 0, 'son losange reste');
    for (const n of [1, 2]) assert.ok(dits(image({ ...o, L: TROIS.slice(0, n) })).length <= TEXTES_MAX);
  }
  // un bras dont le mot irait sur le sien, déjà écrit : il le prend, et l'autre va ailleurs
  let n = 0; for (let x = 66; x <= 82; x += 2) for (const y of [76, 78, 80, 82]) { const L = [bras(3, x, y, 'rivale')], seul = signe(image({ L }), 'bras')[0], signes = creerSignes(); if (seul === undefined) continue; joue(signes, 300, 310, { mange: [3] }); const q = image({ signes, tic: 315, mange: [3], L }), [b] = signe(q, 'bras'), [m] = signe(q, 'mange'); assert.ok(b, `${x}, ${y}`); assert.deepEqual([b.x, b.y], [seul.x, seul.y], `${x}, ${y}`); n++;
    if (m !== undefined) assert.ok(Math.abs(m.x - b.x) >= (m.l + b.l) / 2 || Math.abs(m.y - b.y) >= (m.h + b.h) / 2, `${x}, ${y} : l'un sur l'autre`); } assert.ok(n > 20, `${n}`);
});
// (206 f) mesuré sur 80 parties, avec ce mot : les sauts passaient de 2 à 3 par minute en médiane. Il sautait à chaque gêne, puis revenait à sa place d'avant
test('249 a, 3 et 206 f : « Azur mange ici » tient en place : gêné, il se tait une seconde avant d\'aller ailleurs ; la place rendue plus tôt, il y est encore ; ailleurs, il y reste', () => {
  for (const numero of [3, 5]) {
    const o = { mange: [numero] }, vue = image(o), [chez] = signe(vue, 'mange'), sur = { mots: [{ genre: 'gain', texte: 'un mot', x: chez.x, y: chez.y, l: 20, h: 10 }] }, ou = q => signe(q, 'mange').map(m => [Math.round(m.x), Math.round(m.y)]), ici = [[Math.round(chez.x), Math.round(chez.y)]];
    // moins d'une seconde
    { const signes = creerSignes(); joue(signes, 300, 310, o); assert.deepEqual(ou(image({ signes, tic: 315, ...o, ...sur })), [], `${numero} : gêné, il se tait ; forme d'avant : il sautait`); assert.deepEqual(ou(image({ signes, tic: 320, ...o, ...sur })), []); assert.deepEqual(ou(image({ signes, tic: 322, ...o })), ici, `${numero} : sa place lui est rendue`); }
    // une seconde
    const signes = creerSignes(); joue(signes, 300, 310, o); joue(signes, 315, 320, { ...o, ...sur }); const la = ou(image({ signes, tic: 325, ...o, ...sur })); assert.equal(la.length, 1, `${numero} : après une seconde, il va ailleurs`); assert.notDeepEqual(la, ici);
    for (const q of joue(signes, 330, 400, o)) assert.deepEqual(ou(q), la, `${numero}, ${q.vue.tic} : il n'en revient pas`);
    // tu, il ne tient pas de place : le compte du combat la prend ; à une autre échelle, il se replace aussitôt
    { const signes = creerSignes(), un = { ...o, combat: true, mots: [...pris(1), ...sur.mots] }; joue(signes, 300, 310, { ...o, combat: true, libres: 1 }); assert.deepEqual(dits(image({ signes, tic: 315, ...un })), [PERD], `${numero}`); assert.equal(ou(image({ signes, tic: 316, ...o, l: 823, h: 707 })).length, 1, `${numero} : à une autre échelle`); }
    // une partie reprise plus tôt n'attend pas une date à venir
    const autre = creerSignes(); joue(autre, 300, 310, o); image({ signes: autre, tic: 315, ...o, ...sur }); image({ signes: autre, tic: 100, ...o, ...sur }); assert.equal(ou(image({ signes: autre, tic: 110, ...o, ...sur })).length, 1);
  }
});
test('249 a, 3 et 4 : un mot de bras lu, qui revient après dix secondes, passe aussi devant eux', () => {
  for (const o of [{ mange: [5] }, { perdu: true }]) {
    const signes = creerSignes(), E = [bras(1, 30, 30, 'sucre'), bras(2, 30, 70, 'sucre'), bras(3, 60, 20, 'sucre'), bras(4, 45, 85, 'sucre')], va = (de, a, qui) => joue(signes, de, a, { ...o, L: E.filter(b => qui.includes(b.numero)) }).at(-1), ici = q => signe(q, 'bras').map(s => s.numero).sort();
    va(300, 355, [1, 2, 3, 4]); assert.deepEqual(ici(va(360, 365, [1, 2, 3, 4])), [1, 2, 4], 'le troisième cède'); const q = va(370, 480, [1, 3, 4]); assert.deepEqual(ici(q), [1, 3, 4], JSON.stringify(o)); assert.equal(dits(q).length, 3);
  }
});
test('249 a, 3 : la souris sur le mot, ou dans le cercle sans lui, dit ce qu\'il veut dire et quoi faire ; le mot n\'ouvre pas de feuille', () => {
  const DIT = 'Le cœur d\'Azur mange ici. Coupe entre les deux pour lui ôter ce flocon.', q = image({ mange: [3] }), [o] = signe(q, 'mange'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), DIT); conforme(DIT); assert.equal(SUJETS.mange, null);
  const signes = creerSignes(); joue(signes, 300, 305, { mange: [3] }); const r = image({ signes, tic: 310, mange: [3], libres: 0 }), t = r.s.taches[0]; assert.equal(net(r.signes.phraseSous(t.x + 0.5 * t.r, t.y)), DIT); assert.notEqual(net(r.signes.phraseSous(t.x + 1.2 * t.r, t.y)), DIT); assert.notEqual(net(image({ mange: [] }).signes.phraseSous(t.x, t.y)), DIT);
});

// ---------------------------------------------------------------- 4. « Vu il y a 24 s »
test('249 a, 4 : son cœur vu plus tôt porte son âge dès qu\'il y a la place, sans un ordre à toi près de lui ; sans place, son losange seul', () => {
  for (const [l, h] of TAILLES) { const [o] = signe(image({ perdu: true, l, h }), 'motCoeur'); assert.equal(net(o?.texte), 'Vu il y a 10 s', `${l} ; forme d'avant : à moins de six cases d'une épingle à toi seulement`); }
  const muet = image({ perdu: true, libres: 0 }); assert.equal(signe(muet, 'coeurPerdu').length, 1); assert.deepEqual(signe(muet, 'motCoeur'), []);
  const signes = creerSignes(), o = { perdu: true, combat: true, libres: 1 }; for (const q of joue(signes, 300, 295 + DIX, o)) assert.deepEqual(dits(q), [AGE], `${q.vue.tic}`); for (const q of joue(signes, 305 + DIX, 430, o)) assert.deepEqual(dits(q), [PERD], `${q.vue.tic}`);
});
// (refondu, décision 260 a, 4 : le losange ne quitte plus sa cellule du tout, et son âge est un mot à côté de lui, qui cherche sa place comme les autres ; formes d'avant : l'âge collé à lui se taisait dès
// que ses deux côtés étaient pris, et une épingle à toi sur lui le poussait à côté)
test('249 a, 4 et 260 a, 4 : son losange ne quitte jamais sa cellule : la place prise des deux côtés, son âge se met au-dessus ou au-dessous ; un bras à toi va jusqu\'à lui, il y est encore', () => {
  for (const [l, h] of TAILLES) {
    const libre = image({ perdu: true, l, h }), ou = la(libre, 80, 40), colle = q => { const [o] = signe(q, 'coeurPerdu'); return Math.hypot(o.x - ou.x, o.y - ou.y) < 1e-6; }; assert.ok(colle(libre), `${l}`);
    const g = 60, mots = [-1, 1].map(c => ({ genre: 'gain', texte: 'un mot', x: ou.x + c * g, y: ou.y, l: 60, h: 30 })), serre = image({ perdu: true, l, h, mots }), [m] = signe(serre, 'motCoeur'); assert.ok(colle(serre), `${l}`);
    assert.ok(m, `${l}`); assert.ok(Math.abs(m.y - ou.y) > 15, `${l} : ${m.y - ou.y}`); for (const o of mots) assert.ok(Math.abs(m.x - o.x) >= (m.l + o.l) / 2 || Math.abs(m.y - o.y) >= (m.h + o.h) / 2, `${l} : sur un autre mot`);
  }
  const q = image({ perdu: true, L: [bras(5, 80, 40, null)] }), [o] = signe(q, 'coeurPerdu'), p = la(q, 80, 40); assert.equal(net(signe(q, 'motCoeur')[0]?.texte).replace(/\d+/, 'N'), AGE); assert.ok(Math.hypot(o.x - p.x, o.y - p.y) < 1e-6);
});
