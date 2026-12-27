// Décision 206 du J3 (cahier, § 0.88), lot T2b-4 : ce que fait un bras se lit d'un coup d'œil. (Décision 241 a, lot T2b-15) Passé un pouls, un mot à son épingle : « Bras affamé » (249 a, 1 ; forme d'avant : « Peu de sucre »), « L'Appel 2 d'abord », « Bras bloqué »,
// « S'use contre Azur » ; forme d'avant : une goutte, une pause, une flèche contre une barre. Coupé de ton cœur, c'est son trait qui le dit (208 b, 3 ; fil-208). Ce qui se perd est orange, avec ses secondes ; l'anneau est parti avec la pastille.
// Les causes, le compte des cellules et quoi faire sont à la souris, au doigt et dans la feuille. Trois signes au plus près du contact, dans l'ordre de leur force.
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
import { retenu } from './aides/mots-bras.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]], { or: OR, orange: ORANGE } = COULEURS_SIGNES;
const vue = (epingles, plus = {}, tic = 300) => lire([], { tic, epingles: epingles.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })), ...plus });
/** Un bras comme ressenti.js le rend (modele.services), et la cause qui l'arrête (modele.arrets). */
const service = ([numero, x, y], o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
const arret = ([numero], cause, o = {}) => ({ numero, cause, t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false, ...o });
/** La page où chaque épingle `[numero, x, y, cause, service, arret]` est dans cet état. */
const page = (L, o = {}, plus = {}, tic = 300) => pageDe(vue(L, plus, tic), { ...o, modele: m => { for (const e of L) { m.services.push(service(e, e[4] ?? {})); if (e[3]) { m.arrets.push(arret(e, e[3], e[5] ?? {})); m.causes.push(retenu(e[0], e[3], e[5] ?? {})); } } } });   // (241 a) la carte lit `causes`
const bras = q => q.signes.pose.filter(o => o.genre === 'bras'), MORSURE = { type: TYPE_MORSURE, rang: undefined, dans: 95 };

test('241 a (206 b, 1 et 208 b, 3) : un bras arrêté dit son état d\'un mot, en or ; coupé de ton cœur, c\'est son trait qui le dit', () => {
  const nom = (cause, s) => { const [o] = bras(page([[1, 60, 40, cause, s]])); return o === undefined ? null : `${o.nom} ${net(o.texte)} ${o.couleur}`; };
  // formes d'avant : `goutte`, `pause` et `barre`, trois pastilles (206 b, 1) ; et `rompu`, une quatrième (208 b, 3 ; fil-208)
  assert.deepEqual(['sucre', 'dabord', 'rivale', 'mur', 'plaie', 'usure', 'coupe'].map(c => nom(c)), [`mot Bras affamé ${OR}`, `mot L'Appel 2 d'abord ${OR}`, ...Array(3).fill(`mot Bras bloqué ${OR}`), `mot S'use contre Azur ${OR}`, null]);
  // (208 b, 1) il n'est orange que dans ses dix dernières secondes ; (241 a) avant, sans état connu, rien : forme d'avant, `barre` en or, « il n'avance plus, sans cause connue »
  assert.equal(nom(null, { dans: 140 }), null); assert.equal(nom(null, { dans: 90 }), `mot Appel s'éteint : 9 s ${ORANGE}`);
  for (const o of bras(page([[1, 60, 40, 'sucre'], [2, 40, 60, 'coupe']]))) assert.equal(o.azur, false, 'elle parle de toi');
});
test('206 b, 1 : un bras qui avance, ou qui attend sans cause connue, n\'a pas de signe ; l\'étiquette d\'avant ne s\'écrit plus', () => {
  for (const s of [{}, { garde: '5 cellules sur 8', texte: '5 cellules sur 8', nu: '5 cellules sur 8' }, { etat: 'attente', texte: 'en attente', nu: 'en attente' }]) { const q = page([[1, 60, 40, null, s]]); assert.deepEqual(q.signes.pose, []); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.N.mots, []); }
  for (const g of ['service', 'usure', 'poussee']) assert.ok(MUETS.has(g), g);
  const mots = ['Un mur l\'arrête'], q = page([[1, 60, 40, 'mur', { mot: 'un mur l\'arrête', mots, motsNus: mots }]]); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.N.mots.map(net), ['Bras bloqué'], '(241 a) son mot court ; forme d\'avant : aucun');
});
test('206 b, 3 et 4 : un bras qui se perd est orange, et ses secondes s\'écrivent ; les autres n\'ont pas de temps', () => {
  // (décision 208 b, 1) forme d'avant : « 28 s » et « 14 s » nus dès le début du compte ; (241 a) et un anneau qui se vidait autour de sa pastille : [100], [52], [14], [4]
  const anneaux = q => q.N.traits.filter(t => t.tirets.length === 2 && t.tirets[1] > 40).length, lire = dans => { const q = page([[1, 60, 40, 'rivale', { dans }]]), [o] = bras(q); assert.equal(o.couleur, ORANGE); assert.equal(anneaux(q), 0); return q.N.mots.map(net); };
  assert.deepEqual([100, 52, 14, 4].map(lire), [['Appel s\'éteint : 10 s'], ['Appel s\'éteint : 5 s'], ['Appel s\'éteint : 1 s'], ['Appel s\'éteint : 1 s']]);
  const calme = page([[1, 60, 40, 'rivale']]); assert.deepEqual(calme.N.mots.map(net), ['Bras bloqué'], '(241 a) forme d\'avant : aucun'); assert.equal(anneaux(calme), 0);
  const q = page([[1, 60, 50, null, MORSURE]]), [m] = bras(q); assert.equal(m.nom, 'machoires', 'ta Morsure qui s\'éteint garde sa gueule et son anneau'); assert.equal(net(m.texte), 'Morsure s\'éteint : 9 s'); assert.equal(m.couleur, ORANGE); assert.ok(anneaux(q) > 0);
  assert.deepEqual([95, 40].map(dans => page([[1, 60, 50, null, { ...MORSURE, dans }]]).N.traits.filter(t => t.couleur === ORANGE && t.tirets.length === 2 && t.tirets[1] > 40).map(t => Math.round(100 * t.tirets[0] / t.tirets[1]))), [[95], [40]], 'plein à dix secondes, puis il se vide');
});
test('206 b, 3 et 208 b, 1 : le compte s\'écrit dix secondes avant la fin ; avant, son état (la trame)', () => {
  const ordre = (sans, reste) => { const t = new Array(OR_LARGEUR).fill(0); t[OR_ORDRE] = 1; t[OR_SERVIE] = 1; t[OR_SANS_PROGRES] = sans; t[OR_RESTE] = reste; return t; };
  const lireOrdre = (sans, reste) => { const q = pageDe(vue([[1, 60, 40]], { s1: { ordres: [ordre(sans, reste)] } })), [o] = bras(q); return o === undefined ? null : [o.nom, net(o.texte)]; };
  // (208 b, 1) formes d'avant : ['barre', '15 s', 100] à 150, ['goutte', '7 s', 50] à 225 ; (241 a) ['goutte', '', −100] à 150, et rien à 149 : l'état se dit passé un pouls, d'un mot
  assert.equal(lireOrdre(59, 241), null); assert.deepEqual(lireOrdre(60, 240), ['mot', 'Bras affamé']); assert.deepEqual(lireOrdre(150, 150), ['mot', 'Bras affamé']); assert.deepEqual(lireOrdre(200, 100), ['mot', 'Appel s\'éteint : 10 s']); assert.deepEqual(lireOrdre(225, 75), ['mot', 'Appel s\'éteint : 7 s']);
});
test('206 b, 3 et 204-1 : trois signes et un texte au plus à moins de six cases d\'un contact, trois textes en tout : la coupe d\'Azur, puis le bras qui se perd, puis ce que font tes autres bras ; ce qui se tait se dit à la souris', () => {
  assert.equal(SIGNES_MAX, 3); assert.equal(PRES_SIGNE, 6);
  const L = [[1, 63, 47, 'mur'], [2, 63, 58, 'sucre'], [3, 71, 53, 'coupe', { dans: 90 }], [4, 40, 30, 'mur'], [5, 71, 49, 'mur']], j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 255 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] };
  // (241 a) formes d'avant : cinq signes, dont trois pastilles au contact, `ciseaux`, `croix` (225, L30 ; avant elle, `barre`, puis `rompu`), et une cinquième épingle qui se taisait
  const q = page(L, {}, { j2 }), T = q.signes.pose.filter(o => o.texte !== null); assert.equal(q.signes.pose[0].nom, 'ciseaux'); assert.equal(q.signes.pose[1].numero, 3, 'puis celui qui s\'éteint'); assert.equal(net(q.signes.pose[1].texte), 'Appel s\'éteint : 9 s');
  assert.equal(T.length, 3); assert.ok(T.filter(o => o.proche).length <= 1); assert.ok(q.signes.pose.filter(o => o.proche).length <= SIGNES_MAX); assert.ok(bras(q).every(o => o.texte !== null), 'jamais une image seule'); assert.equal(bras(q).length, 2);
  const cache = L.filter(([n]) => !bras(q).some(o => o.numero === n)); assert.equal(cache.length, 3); for (const [n, x, y] of cache) assert.match(q.au(x, y), n === 2 ? /^Épingle 2\. Il attend du sucre/ : /^Épingle \d\. Un mur/);
});
test('206 b, 3 : trois signes au plus à moins de six cases d\'un contact, et loin de lui sans compte : quatre ordres d\'Azur loin, les quatre ; au contact, trois', () => {
  // (décision 241 a) les bras n'ont plus de pastille ; (réunion de T2b-15 et T2b-16 ; forme d'avant : quatre parts coupées, qui ne se disent plus sans leur mot) l'épingle bleue est le seul signe d'une place qui n'a pas de mot
  const bleues = (P, contact) => pageDe(lire([], { epingles: [], gisements: [], taches: [], j2: { ...codeAzur(CORPS.length, AZUR.length), contact, intentionsAutres: P.map(([x, y]) => [2, G.appelEtendue, x, y, 0, -1]) } })).signes.pose.filter(o => o.genre === 'ordreAzur');
  assert.equal(bleues([[20, 20], [30, 80], [90, 20], [90, 85]], () => 0).length, 4); const pres = bleues([[62, 49], [62, 57], [70, 49], [70, 57]], (x, y) => (x === 66 && y === 52 ? 255 : 0)); assert.equal(pres.length, 3); assert.ok(pres.every(o => o.proche));
});
test('204 c : ce que dit chaque état à la souris, au doigt et sur la tête de son épingle : la cause, quoi faire, et ses temps en secondes', () => {
  const dit = (cause, s, a, L = []) => { const q = page([[1, 60, 40, cause, s, a], ...L]), [o] = bras(q), p = versEcran(q.camera, 60.5, 40.5), tete = net(q.signes.phraseSous(p.x, p.y - TETE_EPINGLE)); if (o?.numero === 1) assert.equal(net(q.signes.phraseSous(o.x, o.y)), tete); return tete; };
  assert.equal(dit('mur'), 'Un mur l\'arrête. Appelle au coin du mur, puis derrière.');
  assert.equal(dit('plaie', {}, { fin: 425 }), 'Une plaie l\'arrête encore 12 s. Rien ne pousse sur une plaie fraîche. Attends, ou appelle d\'un autre côté.');
  // (refondu, relecture du 27/12 (249 c) : forme d'avant : « Mords-la ou coupe-la ici. »)
  assert.equal(dit('rivale', { dans: 145 }), 'Azur lui barre le passage. Touche-la ici, puis [Morsure], ou coupe-la avec [Lame]. Ton Appel s\'éteint dans 14 s.');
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
    const signes = creerSignes(), E = [[3, 60, 40, 'sucre'], [5, 40, 62, 'mur']], b = doigt(vue(E), { genre, page: { signes, modele: m => { for (const e of E) { m.services.push(service(e)); m.arrets.push(arret(e, e[3])); m.causes.push(retenu(e[0], e[3])); } } } });
    for (const [numero] of E) { const o = signes.pose.find(q => q.numero === numero), r = b.toucher([o.x, o.y]); assert.equal(r.etat.feuille?.genre, 'epingle', genre); assert.equal(r.etat.feuille.numero, numero); assert.deepEqual(r.soumis, []); }
  }
});
