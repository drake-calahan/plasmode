// Décision 206 du J3 (cahier, § 0.88), lot T2b-4 : la coupe d'Azur se dessine. Une paire de ciseaux dans un losange rouge, un anneau qui se vide jusqu'à sa date, et la seule
// alerte écrite de la carte : la coupe la plus proche dans le temps. Hors du contact, un trait mène à l'endroit visé. Le sort de ton cœur a ses mâchoires et son anneau ; sa
// phrase est déjà dans la plaque Menace. Ce que la coupe fait et sa parade sont à la souris, au doigt, et sa feuille s'ouvre au toucher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES, MUETS } from '../src/interface/signes.js';
import { phraseCoupe } from '../src/interface/textes/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { GENRES_INTENTION as G, OR_LARGEUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt } from './aides/viser-163.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]], { rouge: ROUGE } = COULEURS_SIGNES;
const vue = (annonces, tic = 300, libres = 1, epingles = [], plus = {}) => lire([], { tic, jetons: { libres }, epingles, ...plus, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: annonces } });
const COUPE = (tEffet, x = 62, y = 52, org = 2) => [org, G.coupeEtrangere, x, y, 1, tEffet], SORT = (tEffet, cible = 1) => [2, G.sort, 52, 52, cible, tEffet];
/** Ce qu'il reste d'un anneau : la part de son tour qui est tracée. */
const anneaux = q => q.N.traits.filter(t => t.couleur === ROUGE && t.tirets.length === 2 && t.tirets[1] > 60).map(t => t.tirets[0] / t.tirets[1]);
const signe = (q, genre) => q.signes.pose.filter(o => o.genre === genre);

// (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
test('206 b : une coupe annoncée est une paire de ciseaux en losange rouge, son anneau se vide jusqu\'à sa date, et la carte dit « Azur te coupe dans 6 s »', () => {
  const part = tic => { const q = pageDe(vue([COUPE(360)], tic)), [o] = signe(q, 'coupeAzur'); assert.equal(o.nom, 'ciseaux'); assert.equal(o.azur, true); assert.equal(o.couleur, ROUGE); assert.equal(anneaux(q).length, 1); return { reste: anneaux(q)[0], mots: q.N.mots.map(net) }; };
  const L = [300, 330, 354].map(part); [1, 0.5, 0.1].forEach((r, k) => assert.ok(Math.abs(L[k].reste - r) < 0.03, `${L[k].reste} pour ${r}`));
  assert.deepEqual(L.map(o => o.mots), [['Azur te coupe dans 6 s'], ['Azur te coupe dans 3 s'], ['Azur te coupe dans 1 s']]);
  assert.deepEqual(pageDe(vue([])).signes.pose, []);
});
test('206 b et 204 c : une seule alerte écrite, la coupe la plus proche dans le temps ; l\'autre garde son anneau', () => {   // (208 b, 1) forme d'avant : « 5 s » nu à côté de l'autre
  for (const L of [[COUPE(350, 58, 52), COUPE(330, 66, 54)], [COUPE(330, 66, 54), COUPE(350, 58, 52)]]) {
    const q = pageDe(vue(L)); assert.deepEqual(q.N.mots.map(net), ['Azur te coupe dans 3 s']); assert.equal(anneaux(q).length, 2); assert.equal(signe(q, 'coupeAzur').length, 2);
    assert.equal(q.signes.pose[0].wx, 66, 'la plus proche dans le temps se pose la première');
  }
});
test('206 b : le sort de ton cœur a ses mâchoires et son anneau ; la plaque Menace a déjà sa phrase ; un cœur épargné n\'a pas de signe', () => {
  const q = pageDe(vue([SORT(350)])), [o] = signe(q, 'sortAzur'); assert.equal(o.nom, 'machoires'); assert.deepEqual(q.N.mots, [], '(208 b, 1) forme d\'avant : « 5 s » nu'); assert.equal(anneaux(q).length, 1);
  assert.equal(pageDe(vue([SORT(350, -1)])).signes.pose.length, 0); assert.equal(pageDe(vue([SORT(350, 3)])).signes.pose.length, 0, 'le cœur d\'une autre');
  const deux = pageDe(vue([SORT(320), COUPE(350)])); assert.deepEqual(deux.N.mots.map(net), ['Azur te coupe dans 5 s']); assert.equal(anneaux(deux).length, 2);
});
test('206 b : un genre que le signe ne dit pas garde son mot, et un mot que le signe dit se tait sur les deux toiles', () => {
  const page = L => doigt(vue(L), { page: { signes: creerSignes() } }).ecrits.map(o => net(o.texte));
  assert.ok(MUETS.has('coupeEtrangere') && MUETS.has('sort'));
  assert.equal(page([COUPE(360)]).filter(t => /te coupe/i.test(t)).length, 1, 'une fois, et non deux');
  assert.equal(page([[2, G.raid, 62, 52, 1, 360]]).filter(t => /raid/i.test(t)).length, 1); assert.equal(page([[2, G.trocPropose, 62, 52, 1, 360]]).filter(t => /Troc/.test(t)).length, 1);
});
test('204 c : la coupe et sa phrase ne couvrent ni le contact, ni une épingle, ni le cœur, aux trois tailles, et un trait mène à l\'endroit visé', () => {
  for (const [l, h] of TAILLES) for (const [x, y] of [[62, 52], [66, 53], [66, 49], [52, 52], [52, 57]]) {
    const q = pageDe(vue([COUPE(360, x, y)]), { l, h }), [o] = signe(q, 'coupeAzur'), ou = `${l} × ${h}, ${x}, ${y}`, p = versEcran(q.camera, x + 0.5, y + 0.5); assert.ok(o, `${ou} : montrée`); assert.deepEqual(q.N.mots.map(net), ['Azur te coupe dans 6 s'], ou);
    assert.ok(o.x - o.l / 2 >= 0 && o.x + o.l / 2 <= l && o.y - o.h / 2 >= 0 && o.y + o.h / 2 <= h, `${ou} : dans l'écran`);
    for (const u of [66, 67]) for (let v = u === 66 ? 49 : 48; v <= (u === 66 ? 56 : 57); v++) { const c = versEcran(q.camera, u + 0.5, v + 0.5); assert.ok(Math.hypot(Math.max(0, Math.abs(o.x - c.x) - o.l / 2), Math.max(0, Math.abs(o.y - c.y) - o.h / 2)) >= 1.39 * q.camera.echelle, `${ou} : sur ${u}, ${v}`); }
    for (const c of q.s.coeurs) assert.ok(Math.abs(o.x - c.x) > (o.l) / 2 + c.r || Math.abs(o.y - c.y) > o.h / 2 + c.r, `${ou} : sur le cœur`);
    assert.ok(q.N.traits.some(t => t.couleur === ROUGE && t.chemins.some(ch => Math.hypot(ch[0][0] - p.x, ch[0][1] - p.y) < 1.5)), `${ou} : le trait part de l'endroit visé`);
  }
  const nu = pageDe(vue([COUPE(360, 52, 57)], 300, 1, [], { gisements: [], taches: [] })), [o] = nu.signes.pose, [c] = nu.s.coeurs; assert.equal(nu.s.flocons.length, 0);
  assert.ok(Math.abs(o.x - c.x) > o.l / 2 + c.r || Math.abs(o.y - c.y) > o.h / 2 + c.r, 'le cœur, sans flocon sous lui');
});
test('204 c : à la souris et au doigt, sur le signe comme à l\'endroit visé : quoi, quand, et la parade du moment', () => {
  const AVEC = 'Azur te coupe dans 6 s. Pour la parer, tranche son bras près d\'ici.', SANS = 'Azur te coupe dans 6 s. Aucun Appel libre pour trancher son bras : ton corps se refermera seul.';
  for (const [libres, dit] of [[1, AVEC], [0, SANS]]) { const q = pageDe(vue([COUPE(360)], 300, libres)), [o] = signe(q, 'coupeAzur'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), dit); const p = versEcran(q.camera, 62.5, 52.5); assert.equal(net(q.signes.phraseSous(p.x + 4, p.y + 3)), dit); assert.equal(q.signes.phraseSous(o.x, o.y + 60), null); }
  assert.equal(net(phraseCoupe(2, 14, true)), AVEC.replace('6 s', '2 s'));
  const q = pageDe(vue([SORT(350)])), [o] = signe(q, 'sortAzur'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), 'Azur dévore ton cœur dans 5 s. Écarte-la de lui avant la fin du compte.');
  { const p = versEcran(q.camera, 52.5, 52.5); for (const [u, w] of [[0, 0], [5, 4], [-6, 3]]) assert.match(net(q.signes.phraseSous(p.x + u, p.y + w)), /^Azur dévore ton cœur dans 5 s\./, 'sur ton cœur aussi : c\'est ce qui presse'); }
});
test('204 c : une coupe annoncée à côté de ton épingle se dit avant elle, sous la souris : c\'est ce qui presse', () => {
  const ordre = new Array(OR_LARGEUR).fill(-1); [2, 0, 1, 0, 60, 0, 0].forEach((v, k) => { ordre[k] = v; }); ordre[15] = 1; ordre[16] = 240;
  const q = pageDe(vue([COUPE(360, 62, 60)], 300, 1, [{ numero: 3, x: 63, y: 60, t0: 100, type: TYPES_EPINGLE.etendue }], { s1: { ordres: [ordre] } })), p = versEcran(q.camera, 62.5, 60.5); assert.equal(q.modele.services.length, 1, 'une épingle, à une case');
  for (const [u, w] of [[0, 0], [4, 0], [3, -3]]) assert.match(net(q.signes.phraseSous(p.x + u, p.y + w)), /^Azur te coupe dans 6 s\./, `${u}, ${w}`);
});
test('163 c et 206 : toucher le signe ouvre la feuille de l\'épingle d\'Azur, sans poser d\'Appel dessous', () => {
  assert.equal(SUJETS.coupeAzur, 'epingleRivale'); assert.equal(SUJETS.sortAzur, 'epingleRivale');
  for (const genre of ['souris', 'doigt']) { const signes = creerSignes(), b = doigt(vue([COUPE(360, 62, 60)]), { genre, page: { signes } }), [o] = signes.pose, r = b.toucher([o.x, o.y]);
    assert.equal(r.etat.feuille?.genre, 'epingleRivale', genre); assert.deepEqual([r.etat.feuille.x, r.etat.feuille.y], [62, 60]); assert.deepEqual(r.soumis, []); }
});
test('204 c : un panneau qui grandit sur la coupe la fait partir à l\'image même, le jeu en pause compris (vu à L05, en 823 × 707 : sa phrase passait sous l\'Économie)', () => {
  const zero = () => ({ x: 0, y: 0, l: 0, h: 0 });
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), [a] = signe(pageDe(vue([COUPE(360)]), { l, h, signes }), 'coupeAzur'), P = { x: a.x - 20, y: a.y - 200, l: 400, h: 205 }, vraies = { objectif: zero(), menace: zero(), economie: P };
    const [b] = signe(pageDe(vue([COUPE(360)]), { l, h, signes, vraies }), 'coupeAzur'); assert.ok(b, `${l}`); assert.ok(b.x + b.l / 2 <= P.x || b.y - b.h / 2 >= P.y + P.h || b.y + b.h / 2 <= P.y, `${l} : ${b.x}, ${b.y} sous le panneau`);
  }
});
test('206 f : pendant tout son compte, la coupe ne bouge pas', () => {
  const signes = creerSignes(); let P = null;
  for (let t = 300; t < 360; t += 2) { pageDe(vue([COUPE(360, 66, 53)], t), { signes }); const [o] = signes.pose; P ??= [o.x, o.y]; assert.deepEqual([o.x, o.y], P, `tic ${t}`); }
  // une épingle la gênait, on la lève : une meilleure place est libre, elle n'y va pas
  const autre = creerSignes(), E = [{ numero: 3, x: 63, y: 76, t0: 100 }], ou = q => signe(q, 'coupeAzur').map(o => [o.x, o.y])[0], C = [COUPE(360, 62, 80)], Q = ou(pageDe(vue(C, 300, 1, E), { signes: autre }));
  assert.notDeepEqual(Q, ou(pageDe(vue(C)))); for (let t = 301; t < 360; t++) assert.deepEqual(ou(pageDe(vue(C, t), { signes: autre })), Q, `tic ${t}, l'épingle levée`);
});
