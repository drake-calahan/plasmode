// Décision 206 du J3 (cahier, § 0.88), lot T2b-4 : ce que fait un bras se dessine, en trois états. Il attend (une goutte s'il lui faut du sucre, une pause si un autre passe
// d'abord) ; il est bloqué (une flèche contre une barre, qui que ce soit) ; il est coupé de ton cœur, et c'est son trait qui le dit (208 b, 3 ; fil-208). Ce qui se perd est orange, avec un anneau qui se vide
// et ses secondes. Les causes, le compte des cellules et quoi faire sont à la souris, au doigt et dans la feuille. Trois signes au plus près du contact, dans l'ordre de leur force.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES, MUETS, SIGNES_MAX, PRES_SIGNE } from '../src/interface/signes.js';
import { phraseBras } from '../src/interface/textes/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { RAYON_TETE, TETE_EPINGLE } from '../src/interface/selection.js';
import { GENRES_INTENTION as G, TYPES_EPINGLE, TYPE_MORSURE, OR_ORDRE, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE, OR_LARGEUR } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt } from './aides/viser-163.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]], { or: OR, orange: ORANGE } = COULEURS_SIGNES;
const vue = (epingles, plus = {}, tic = 300) => lire([], { tic, epingles: epingles.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })), ...plus });
/** Un bras comme ressenti.js le rend (modele.services), et la cause qui l'arrête (modele.arrets). */
const service = ([numero, x, y], o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
const arret = ([numero], cause, o = {}) => ({ numero, cause, t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false, ...o });
/** La page où chaque épingle `[numero, x, y, cause, service, arret]` est dans cet état. */
const page = (L, o = {}, plus = {}, tic = 300) => pageDe(vue(L, plus, tic), { ...o, modele: m => { for (const e of L) { m.services.push(service(e, e[4] ?? {})); if (e[3]) m.arrets.push(arret(e, e[3], e[5] ?? {})); } } });
const bras = q => q.signes.pose.filter(o => o.genre === 'bras'), MORSURE = { type: TYPE_MORSURE, rang: undefined, dans: 95 };

test('206 b, 1 et 208 b, 3 : un bras arrêté a trois états, et trois seulement : il attend, il est bloqué, ou il est coupé de ton cœur, et c\'est son trait qui le dit', () => {
  const nom = (cause, s) => { const [o] = bras(page([[1, 60, 40, cause, s]])); return o === undefined ? null : `${o.nom} ${o.couleur}`; };
  assert.deepEqual(['sucre', 'dabord', 'rivale', 'mur', 'plaie', 'usure', 'coupe'].map(c => nom(c)), [`goutte ${OR}`, `pause ${OR}`, ...Array(4).fill(`barre ${OR}`), null], 'forme d\'avant : `rompu ${ORANGE}`, la pastille que personne ne lisait (208 b, 3 ; fil-208)');
  // (208 b, 1) forme d'avant : `barre ${ORANGE}` dès que son temps court ; il n'est orange que dans ses dix dernières secondes
  assert.equal(nom(null, { dans: 140 }), `barre ${OR}`, 'il n\'avance plus, sans cause connue'); assert.equal(nom(null, { dans: 90 }), `barre ${ORANGE}`);
  for (const o of bras(page([[1, 60, 40, 'sucre'], [2, 40, 60, 'coupe']]))) assert.equal(o.azur, false, 'ronde : elle parle de toi');
});
test('206 b, 1 : un bras qui avance, ou qui attend sans cause connue, n\'a pas de signe ; la carte n\'écrit plus rien d\'un bras', () => {
  for (const s of [{}, { garde: '5 cellules sur 8', texte: '5 cellules sur 8', nu: '5 cellules sur 8' }, { etat: 'attente', texte: 'en attente', nu: 'en attente' }]) { const q = page([[1, 60, 40, null, s]]); assert.deepEqual(q.signes.pose, []); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.N.mots, []); }
  for (const g of ['service', 'usure', 'poussee']) assert.ok(MUETS.has(g), g);
  const mots = ['Un mur l\'arrête'], q = page([[1, 60, 40, 'mur', { mot: 'un mur l\'arrête', mots, motsNus: mots }]]); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.N.mots, []);
});
test('206 b, 3 et 4 : un bras qui se perd est orange, son anneau se vide et ses secondes s\'écrivent ; les autres n\'ont pas de temps', () => {
  // (décision 208 b, 1) forme d'avant : « 28 s » et « 14 s » nus dès le début du compte, l'anneau plein à ce moment-là
  const lire = dans => { const q = page([[1, 60, 40, 'rivale', { dans }]]), [o] = bras(q); assert.equal(o.couleur, ORANGE); return [q.N.mots.map(net), q.N.traits.filter(t => t.couleur === ORANGE && t.tirets.length === 2 && t.tirets[1] > 40).map(t => Math.round(100 * t.tirets[0] / t.tirets[1]))]; };
  assert.deepEqual([100, 52, 14, 4].map(lire), [[['Appel s\'éteint : 10 s'], [100]], [['Appel s\'éteint : 5 s'], [52]], [['Appel s\'éteint : 1 s'], [14]], [['Appel s\'éteint : 1 s'], [4]]]);
  const calme = page([[1, 60, 40, 'rivale']]); assert.deepEqual(calme.N.mots, []); assert.equal(calme.N.traits.filter(t => t.tirets.length === 2).length, 0);
  const [m] = bras(page([[1, 60, 50, null, MORSURE]])); assert.equal(m.nom, 'machoires', 'ta Morsure qui s\'éteint'); assert.equal(net(m.texte), 'Morsure s\'éteint : 9 s');
});
test('206 b, 3 et 208 b, 1 : l\'anneau est plein quand le compte commence à s\'écrire, dix secondes avant la fin, puis se vide avec lui (la trame)', () => {
  const ordre = (sans, reste) => { const t = new Array(OR_LARGEUR).fill(0); t[OR_ORDRE] = 1; t[OR_SERVIE] = 1; t[OR_SANS_PROGRES] = sans; t[OR_RESTE] = reste; return t; };
  const lireOrdre = (sans, reste) => { const q = pageDe(vue([[1, 60, 40]], { s1: { ordres: [ordre(sans, reste)] } })), [o] = bras(q); return o === undefined ? null : [o.nom, net(o.texte), Math.round(100 * o.part)]; };
  // (208 b, 1) formes d'avant : ['barre', '15 s', 100] à 150, ['goutte', '7 s', 50] à 225
  // (208, causes-208) à 150, l'écran sait déjà qu'il attend du sucre ; forme d'avant : `barre`, bloqué sans dire par quoi
  assert.equal(lireOrdre(149, 151), null); assert.deepEqual(lireOrdre(150, 150), ['goutte', '', -100]); assert.deepEqual(lireOrdre(200, 100), ['goutte', 'Appel s\'éteint : 10 s', 100]); assert.deepEqual(lireOrdre(225, 75), ['goutte', 'Appel s\'éteint : 7 s', 75], 'dix secondes sans avancer : c\'est du sucre');
});
test('206 b, 3 : trois signes au plus à moins de six cases d\'un contact : la coupe d\'Azur, puis le bras qui se perd, puis ce que fait ton bras ; l\'autre se dit à la souris', () => {
  assert.equal(SIGNES_MAX, 3); assert.equal(PRES_SIGNE, 6);
  const L = [[1, 63, 47, 'mur'], [2, 63, 58, 'sucre'], [3, 71, 53, 'coupe', { dans: 90 }], [4, 40, 30, 'mur'], [5, 71, 49, 'mur']], j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 255 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] };
  const q = page(L, {}, { j2 }), noms = q.signes.pose.map(o => o.nom); assert.deepEqual(noms.slice(0, 2), ['ciseaux', 'croix'], '(225, L30) forme d\'avant : `barre`, le signe d\'un bras bloqué'); assert.equal(q.signes.pose[1].numero, 3, '(208 b) forme d\'avant : `rompu`, sans compte ; coupé, un bras n\'a de signe que quand il s\'éteint'); assert.equal(noms.length, 5);
  assert.equal(q.signes.pose[1].proche, false, 'forme d\'avant : son anneau seul, au contact ; il écrit son compte plus loin (204-1), et laisse sa place : une cinquième épingle'); assert.equal(q.signes.pose.filter(o => o.proche).length, 3);
  const loin = bras(q).find(o => o.numero === 4); assert.ok(loin, 'loin du contact, il ne compte pas'); const cache = [1, 2, 5].filter(n => !bras(q).some(o => o.numero === n)); assert.equal(cache.length, 1);
  const [, x, y] = L[cache[0] - 1]; assert.match(q.au(x, y), cache[0] === 2 ? /^Épingle 2\. Il attend du sucre/ : /^Épingle \d\. Un mur/);
});
test('204 c : ce que dit chaque état à la souris, au doigt et sur la tête de son épingle : la cause, quoi faire, et ses temps en secondes', () => {
  const dit = (cause, s, a, L = []) => { const q = page([[1, 60, 40, cause, s, a], ...L]), [o] = bras(q), p = versEcran(q.camera, 60.5, 40.5), tete = net(q.signes.phraseSous(p.x, p.y - TETE_EPINGLE)); if (o?.numero === 1) assert.equal(net(q.signes.phraseSous(o.x, o.y)), tete); return tete; };
  assert.equal(dit('mur'), 'Un mur l\'arrête. Appelle au coin du mur, puis derrière.');
  assert.equal(dit('plaie', {}, { fin: 425 }), 'Une plaie l\'arrête encore 12 s. Rien ne pousse sur une plaie fraîche. Attends, ou appelle d\'un autre côté.');
  assert.equal(dit('rivale', { dans: 145 }), 'Azur lui barre le passage. Mords-la ou coupe-la ici. Ton Appel s\'éteint dans 14 s.');
  assert.equal(dit(null, { dans: 145, route: true, type: TYPES_EPINGLE.route }), 'Ta Route s\'éteint dans 14 s : elle n\'avance plus.');
  assert.equal(dit('coupe', {}, {}, [[2, 40, 60, 'sucre']]), 'Épingle 1. Ce bras est coupé de ton cœur. Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.');
  assert.equal(dit(null, { garde: '5 cellules sur 8' }), '5 cellules sur 8.'); assert.equal(dit(null, { etat: 'attente' }), 'En attente : rien n\'y pousse pour l\'instant.'); assert.equal(dit(null), '');
  assert.equal(net(phraseBras({ dans: 145, type: TYPE_MORSURE })), 'Ta Morsure s\'éteint dans 14 s : elle ne prend rien. Elle ne mord que là où ton corps touche le sien.');
  const q = page([[1, 60, 40]], {}, { j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, poussees: [[1, 0, 1, 20, 340]] }, s1: { cheminsPoussee: [[1, 8, 3, 750, 1500, 340]] } }); assert.equal(net(q.au(60, 40)), 'Ta Poussée a fait 3 cellules sur 8.');
});
test('204 c : le signe d\'un bras est à côté de la tête de son épingle, ne la couvre pas, ni celle d\'une voisine, et tient dans l\'écran aux trois tailles', () => {
  for (const [l, h] of TAILLES) for (const cause of ['usure', 'sucre', 'rivale']) for (const [x, y] of [[60, 40], [101, 52], [52, 3], [63, 53]]) {
    const L = [[1, x, y, cause, { dans: 90 }], [2, x - 2, y, 'mur']], q = page(L, { l, h }), o = bras(q).find(b => b.numero === 1), ou = `${l}, ${cause}, ${x}, ${y}`; assert.ok(o, ou);
    assert.ok(o.x - o.l / 2 >= 0 && o.x + o.l / 2 <= l && o.y - o.h / 2 >= 0 && o.y + o.h / 2 <= h, ou);
    for (const [, u, v] of L) { const p = versEcran(q.camera, u + 0.5, v + 0.5); assert.ok(Math.hypot(Math.max(0, Math.abs(o.x - p.x) - o.l / 2), Math.max(0, Math.abs(o.y - p.y + TETE_EPINGLE) - o.h / 2)) >= RAYON_TETE, `${ou} : sur la tête de ${u}, ${v}`); }
  }
  const q = page([[1, 60, 40, 'sucre']]), [o] = bras(q), p = versEcran(q.camera, 60.5, 40.5); assert.ok(o.x > p.x && o.x - o.l / 2 - p.x < 16 && Math.abs(o.y - p.y + TETE_EPINGLE) < 6, 'juste à droite');
});
test('206 f : un bras qui change d\'état garde son signe en place, avec ou sans ses secondes', () => {
  const signes = creerSignes(); let P = null;
  ['sucre', 'rivale', 'usure', 'rivale', 'sucre', 'mur'].forEach((cause, k) => { for (let t = 0; t < 4; t++) { const [o] = bras(page([[1, 60, 40, cause, k > 2 ? { dans: 90 - k } : {}]], { signes }, {}, 300 + 4 * k + t)), g = [Math.round(o.x - o.l / 2), Math.round(o.y)]; P ??= g; assert.ok(Math.abs(g[0] - P[0]) <= 1 && g[1] === P[1], `${cause}, ${g} pour ${P}`); } });
});
test('163 c et 206 : toucher le signe d\'un bras ouvre la feuille de son épingle, sans poser d\'Appel dessous', () => {
  assert.equal(SUJETS.bras, 'epingle');
  for (const genre of ['souris', 'doigt']) {
    const signes = creerSignes(), E = [[3, 60, 40, 'sucre'], [5, 40, 62, 'mur']], b = doigt(vue(E), { genre, page: { signes, modele: m => { for (const e of E) { m.services.push(service(e)); m.arrets.push(arret(e, e[3])); } } } });
    for (const [numero] of E) { const o = signes.pose.find(q => q.numero === numero), r = b.toucher([o.x, o.y]); assert.equal(r.etat.feuille?.genre, 'epingle', genre); assert.equal(r.etat.feuille.numero, numero); assert.deepEqual(r.soumis, []); }
  }
});
