// Décisions 204 (c) et 206 (b, c) du J3 (cahier, § 0.86 et 0.88), lot T2b-4 : Azur se dessine. Son cœur, quand tu l'as vu, porte un cœur bleu dans un losange ; là où elle vient
// manger, une goutte pleine ; sa Morsure annoncée, la gueule rouge et ses secondes ; ce qui n'est plus relié à son cœur reste gris, et sa phrase est à la souris (réunion avec T2b-5 ; forme d'avant : un cœur brisé, gris, que 13 lecteurs sur 20 n'ont pas compris). Son nom, son Humeur, « Azur vient
// manger ici », « Reste d'Azur » et sa Poussée datée quittent la carte : les mots sont à la souris, sur l'anneau, sur le reste ou sur son épingle. Une lentille ouverte rend le nom et l'Humeur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES, MUETS } from '../src/interface/signes.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, griser } from './aides/viser-163.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), TAILLES = [[1400, 966], [823, 707], [390, 844]], { bleu: BLEU, rouge: ROUGE, gris: GRIS } = COULEURS_SIGNES;
/** Azur vue : `coeur`, sa cellule ([−1, −1] : caché) ; `faim`, 1 si elle n'a plus rien à manger ; `annonces`, le champ 24 ; `gris`, ses cellules coupées de son cœur. */
function vue({ coeur = [84, 60], faim = 0, annonces = [], gris = [], humeur = -1, contacts = [], libres = 1, tic = 300, ...o } = {}) {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0, intentionsAutres: annonces }; j2.souches = j2.souches.map(l => (l[1] === 2 ? [...l.slice(0, 5), humeur, ...l.slice(6)] : l));
  return griser(lire([], { tic, jetons: { libres }, gisements: [], s1: { vivres: [...coeur, 60, 32, faim, 0] }, j2, ...o }), gris);
}
const signe = (q, genre) => q.signes.pose.filter(o => o.genre === genre), tous = q => q.signes.pose.map(o => o.genre), RESTE = [[80, 60], [81, 60], [82, 60], [83, 60], [84, 60]];

test('206 b et c, 241 c : le cœur d\'Azur, dès qu\'il est vu, porte un cœur bleu en losange, sans mot, sur lui ; caché, rien', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue(), { l, h }), [o] = signe(q, 'coeurAzur'); assert.ok(o, `${l}`); assert.deepEqual([o.nom, o.couleur, o.azur, o.texte, o.wx, o.wy], ['coeur', BLEU, true, null, 84, 60]);
    if (q.s.azur !== null) { assert.equal(q.s.azur.etiquette.cachee, true); const d = Math.hypot(o.x - q.s.azur.x, o.y - q.s.azur.y); assert.ok(d < 0.6, `${l} : sur son cœur, ${d} px ; (décision 241 c) forme d'avant : contre son grand anneau bleu, qui n'est plus`); }
    assert.deepEqual(tous(pageDe(vue({ coeur: [-1, -1] }), { l, h })), []);
  }
});
test('206 c et 244 : son nom ne s\'écrit plus ; une lentille ouverte le rend, sans chiffre d\'Humeur ; tant qu\'on ne l\'a pas vue, son repère garde son nom', () => {
  const q = pageDe(vue({ humeur: -10 }), { lentille: 2 }); assert.equal(q.s.azur.etiquette.cachee, false); assert.equal(net(q.s.azur.etiquette.texte), 'Cœur d\'Azur', '(T2b-16, décision 244) forme d\'avant : « Cœur d\'Azur · Humeur − 10 »');
  const seul = pageDe(lire([], { etrangers: [], s1: { vivres: [-1, -1, 60, 32, 0, 0] }, j2: codeAzur(CORPS.length, 0) }), { azur: { x: 80, y: 60 } }); assert.equal(seul.s.azur.repere, true); assert.equal(seul.s.azur.etiquette.cachee, false); assert.deepEqual(tous(seul), []); assert.equal(seul.signes.phraseSous(seul.s.azur.x, seul.s.azur.y), null, 'son repère a son mot : la souris ne dit pas « Cœur d\'Azur » d\'un cœur que tu n\'as pas vu');
});
// (T2b-16, décision 244) Formes d'avant : « Cœur d'Azur. Humeur − 10 envers toi. », « Azur. Son cœur n'est pas en vue. Humeur − 10 envers toi. » ; ce que l'Humeur change est sur sa feuille (tests/mots-244.test.mjs)
test('206 c et 244 : à la souris, sur elle et sur son signe, son nom et rien de son Humeur, quelle qu\'elle soit', () => {
  const dit = (o, x = 84, y = 60) => net(pageDe(vue(o)).au(x, y));
  assert.equal(dit({ humeur: -10 }), 'Cœur d\'Azur.'); assert.equal(dit({ humeur: 3 }), 'Cœur d\'Azur.'); assert.equal(dit({ humeur: 0 }), 'Cœur d\'Azur.');
  const q = pageDe(vue({ humeur: -10 })), [o] = signe(q, 'coeurAzur'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), 'Cœur d\'Azur.');
  const cache = pageDe(vue({ coeur: [-1, -1], humeur: -10 })); assert.equal(cache.s.azur, null, '(232 d) plus aucun cercle au milieu d\'elle'); assert.equal(net(cache.au(84, 60)), 'Azur. Son cœur est caché.', '(232 d) dit sur son corps ; formes d\'avant : la même phrase sur un cercle en tirets (228 d), « Azur. Humeur − 10 envers toi. » avant elle');
});
test('204 c, 241 c : « Azur vient manger ici » est à la souris, sur son épingle bleue, là où elle va, avec quoi faire', () => {
  const ICI = [2, G.appelGisement, 60, 40, 0, -1], q = pageDe(vue({ faim: 1, annonces: [ICI] })), [o] = signe(q, 'ordreAzur'); assert.deepEqual([o.nom, o.couleur, o.azur, o.texte, o.wx, o.wy], ['epingle', BLEU, true, null, 60, 40], '(décision 241 c) forme d\'avant : une goutte pleine dans un losange, le même ordre d\'elle sous un autre dessin');
  assert.equal(net(q.au(60, 40)), 'Azur vient manger ici. Prends-lui la place, ou tranche le bras qui y va.'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), net(q.au(60, 40)));
  for (const p of [{ annonces: [ICI] }, { faim: 1, annonces: [[2, G.appelEtendue, 60, 40, 0, -1]] }, { faim: 1, annonces: [[3, G.appelGisement, 60, 40, 0, -1]] }]) { const r = pageDe(vue(p)); assert.equal(signe(r, 'ordreAzur').length, 1, 'la même épingle'); assert.doesNotMatch(net(r.au(60, 40)), /vient manger/, JSON.stringify(p)); }
  assert.equal(net(pageDe(vue({ annonces: [ICI] })).au(60, 40)), 'Appel d\'Azur. Son corps pousse vers cette épingle.', 'elle a de quoi manger : un Appel comme un autre');
});
test('206 b : sa Morsure annoncée est une gueule rouge en losange et son anneau ; sa Poussée n\'a qu\'une épingle bleue ; les deux se disent à la souris', () => {
  const mord = [2, G.morsure, 66, 52, 1, 340], q = pageDe(vue({ annonces: [mord] })), [o] = signe(q, 'morsureAzur'); assert.deepEqual([o.nom, o.couleur, o.azur, o.texte], ['machoires', ROUGE, true, null]); assert.ok(Math.abs(o.part - 40 / 60) < 1e-9); assert.deepEqual(q.N.mots, [], '(208 b, 1) forme d\'avant : « 4 s » nu');
  // (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s »
  assert.equal(net(q.au(66, 52)), 'Azur te mord dans 4 s. Elle ne mord que là où son corps touche le tien. Pour la parer : tranche le bras qui te touche.');
  assert.equal(net(pageDe(vue({ annonces: [mord], libres: 0 })).au(66, 52)), 'Azur te mord dans 4 s. Elle ne mord que là où son corps touche le tien. Pour la parer, il te faut un Appel libre : lève une épingle, puis tranche le bras qui te touche.');
  assert.deepEqual(signe(pageDe(vue({ annonces: [[2, G.morsure, 66, 52, 3, 340]] })), 'morsureAzur'), [], 'sur une autre que toi, elle garde son mot');
  const pose = pageDe(vue({ annonces: [[2, G.morsure, 66, 52, 1, -1]] })); assert.deepEqual(signe(pose, 'morsureAzur'), [], 'posée, elle n\'a plus de date'); assert.match(net(pose.au(66, 52)), /^Morsure d'Azur\. Elle ne mord que/);
  const pousse = pageDe(vue({ annonces: [[2, G.poussee, 60, 40, 1, 340]] })); assert.deepEqual(tous(pousse), ['coeurAzur', 'ordreAzur'], '(219 d) son ordre a son épingle, sans date ; forme d\'avant : le point bleu de l\'écran, que huit lecteurs sur huit n\'ont pas compris'); assert.match(net(pousse.au(60, 40)), /^Poussée d'Azur dans 4 s\. Son corps va pousser plus vite vers cette épingle\./);
});
// (refondu, décision 251 c, 4 ; formes d'avant : « Reste d'Azur : coupé de son cœur. », « Reste d'Azur : coupé de son cœur, il use encore ce qui le touche. »)
test('204, réunion avec T2b-5 : un bras coupé d\'Azur n\'a plus de signe, il est gris ; à la souris, sa phrase ; « il use encore » seulement s\'il use', () => {
  // forme d'avant (206 b) : un cœur brisé, gris, en losange, à côté de lui ; ce signe est parti avec l'anneau gris, et le cœur creux d'une part promise dit le reste (seconds-signes-204)
  const q = pageDe(vue({ gris: RESTE })); assert.deepEqual(tous(q), ['coeurAzur']); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.s.ressenti.restes, []); assert.equal(q.modele.restes.length, 1);
  for (const [x, y] of RESTE.slice(0, 2)) assert.equal(net(q.au(x, y)), 'Bras coupé d\'Azur : plus rien ne le relie à son cœur.', `${x}, ${y}`);
  const PRES = AZUR.filter(([x]) => x === 67).map(([x, y]) => [x, y]), use = pageDe(vue({ gris: PRES, contacts: [[66, 52, 1]] })); assert.equal(use.modele.restes.length, 1);
  for (const [x, y] of PRES) assert.match(net(use.au(x, y)), /^Bras coupé d'Azur : il use encore ce qui le touche\./, `${x}, ${y}`);
});
test('206 f : d\'une part à une autre, c\'est un autre signe, qui se pose et ne saute pas ; la même part, quand son cœur promis change de cellule, garde le sien', () => {
  // forme d'avant : le cœur brisé de deux restes, reconnus à leurs cellules ; une part a son numéro (seconds.js)
  const signes = creerSignes(), la = (parts, t) => { const q = pageDe(vue({ gris: RESTE }), { signes, modele: m => { m.parts.length = 0; m.parts.push(...parts.map(([numero, x]) => ({ numero, x, y: 60, org: 2, mien: false, part: 0.5, secondes: 15, fin: '', touche: false }))); } }); return signe(q, 'part')[0]; };
  const a = la([[1, 70]]).cle, b = la([[1, 71]]).cle, c = la([[2, 84]]).cle; assert.equal(b, a); assert.notEqual(c, a); assert.ok([a, c].every(k => k >= 2000 && k < 2900));
});
test('204 c : plus un de ces mots sur les deux toiles, aux trois tailles ; un raid et un Troc gardent le leur', () => {
  for (const g of ['azur', 'reste', 'appel', 'morsure', 'poussee']) assert.ok(MUETS.has(g), g);
  const page = v => doigt(v, { page: { signes: creerSignes() } }).ecrits.map(o => net(o.texte)), L = [[2, G.appelGisement, 60, 40, 0, -1], [2, G.morsure, 66, 52, 1, 340], [2, G.poussee, 58, 44, 1, 350]];
  assert.deepEqual(page(vue({ faim: 1, annonces: L, gris: RESTE })).filter(t => /Azur/.test(t)), []);
  for (const [g, mot] of [[G.raid, /raid/i], [G.trocPropose, /Troc/]]) assert.equal(page(vue({ annonces: [[2, g, 62, 52, 1, 360]] })).filter(t => mot.test(t)).length, 1);
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ faim: 1, annonces: L, gris: RESTE }), { l, h }); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.ok(q.s.azur === null || q.s.azur.etiquette.cachee); }
});
test('206 b, 3 : au plus trois signes près du contact ; la coupe d\'Azur d\'abord, puis tes bras, sa Morsure, et ce qui est à elle en dernier', () => {
  const contacts = [[66, 52, 1], [67, 52, 2]], L = [[2, G.morsure, 66, 54, 1, 330], [2, G.coupeEtrangere, 64, 52, 1, 350], [2, G.appelGisement, 69, 50, 0, -1]];
  const q = pageDe(vue({ coeur: [70, 54], faim: 1, annonces: L, contacts })), T = tous(q).filter(g => g !== 'combat' && g !== 'perte');   // (208 b, 2) la flèche du combat est à part, et son mot (225)
  assert.equal(T.shift(), 'coeurAzur', '(260 a, 4) son cœur est toujours là, sur sa cellule ; forme d\'avant : en dernier, s\'il restait une place'); assert.equal(T[0], 'coupeAzur'); assert.equal(T[1], 'morsureAzur'); assert.ok(T.length <= 2, T.join());
});
test('163 c : au doigt, chacun ouvre la feuille de ce qu\'il nomme ; et chaque dessin existe', () => {
  assert.deepEqual(['coeurAzur', 'coeurPerdu', 'morsureAzur', 'ordreAzur', 'secondAzur'].map(g => SUJETS[g]), ['rivale', 'rivale', 'epingleRivale', 'epingleRivale', 'rivale'], '(décision 241 c) forme d\'avant : « mange » aussi'); for (const n of ['coeur', 'creux', 'epingle']) assert.equal(typeof DESSINS[n], 'function', n);
});
