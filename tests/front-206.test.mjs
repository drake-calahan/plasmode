// Décision 206 du J3 (cahier, § 0.88), lot T2b-4 : la phrase d'un combat n'est plus sur la carte (depuis 225, un mot court et un compte y sont, au bout de la flèche : mot-225). Les phrases sont à la souris au repos et au doigt posé, en secondes ; un signe tient en place.
// (Décision 208 b, 2) Les quatre essais des dents et de la ligne claire (206 b) sont partis avec elles : leur « qui gagne », leur force et leur forme sans la couleur sont ceux de
// la flèche, dans fleche-208. « Aucune perte ne se tait » ne vaut plus de la carte, qui ne montre que les combats où une cellule tombe bientôt : la souris les dit tous.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, MUETS } from '../src/interface/signes.js';
import { phraseCombat, frontCalme } from '../src/interface/textes/signes.js';
import { carteDe, modeleHud } from '../src/interface/hud.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { retenu } from './aides/mots-bras.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, cameraDe, pageDe } from './aides/signes-206.mjs';

// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant, gardée à l'étroit : « Tu perds ici : 5 s »)
test('206 b, 4 : le mot d\'un combat est à la souris, en secondes, et la carte n\'écrit plus cette phrase', () => {
  const v = lire([[66, 51, 2], [66, 52, 1], [67, 55, 3]]), q = pageDe(v);
  assert.ok(MUETS.has('tombe')); assert.deepEqual(q.s.ressenti.etiquettes.filter(o => o.genre === 'tombe'), []); assert.deepEqual(q.N.mots.map(t => t.replaceAll('\u00a0', ' ')), ['Tu perds ici dans 5 s'], 'son mot court, et rien d\'autre (225 a ; forme d\'avant : pas un mot, pas un chiffre)');
  assert.equal(q.au(66, 52), '2 cellules à toi et 1 d\'Azur s\'usent, une à toi tombe en moins de 6 s.'); assert.equal(q.au(67, 52), q.au(66, 52), 'des deux côtés du contact');
  assert.equal(q.au(60, 52), null, 'loin du contact, rien'); assert.equal(pageDe(lire([[66, 52, 9]])).au(66, 52), 'Ta cellule tombe en moins de 54 s contre Azur.', 'un combat lent se dit aussi');
  assert.equal(pageDe(lire([[66, 52, 255]])).au(66, 52), frontCalme(2)); assert.equal(frontCalme(2), 'Tu touches Azur ici : personne n\'y perd.');
  assert.equal(phraseCombat({ n: 3, soi: false, miennes: 0, leurs: 1, souche: 2, parToi: true }), 'Une cellule d\'Azur mordue par toi tombe en moins de 18 s.');
});
test('206 b, 4 : la carte de lecture porte ce mot en tête, à la souris et au doigt', () => {
  const v = lire([[66, 52, 1]]), q = pageDe(v), p = versEcran(q.camera, 66.5, 52.5);
  for (const doigt of [false, true]) { const c = carteDe(v, { x: p.x, y: p.y, doigt }, q.camera, q.d, [], [], q.signes.phraseSous(p.x, p.y)); assert.equal(c.lignes[0], 'Ta cellule tombe en moins de 6 s contre Azur.'); assert.equal(c.mots, 1); assert.ok(c.lignes.length > 1); }
});
test('204 c, 2, vu sur la vraie page : un signe posé sur le sol nu dit son mot seul ; « Hors de ton corps, Stock 0 S, biomasse 0 % » ne le suit plus', () => {
  const v = lire([[66, 52, 1]]), q = pageDe(v), sol = versEcran(q.camera, 60.5, 30.5), corps = versEcran(q.camera, 60.5, 52.5);
  const lire2 = (p, doigt, dite) => { const l = { x: p.x, y: p.y, doigt }, a = carteDe(v, l, q.camera, q.d, [], [], dite), s = {}; const m = modeleHud({ vue: v, etat: { lecture: l }, camera: q.camera, disposition: q.d, notions: ['appel'], signes: { phraseSous: () => dite, pose: [] } }, s); assert.deepEqual([...m.lecture.lignes], a.lignes, 'les deux chemins de la carte'); return a.lignes; };
  for (const doigt of [false, true]) {
    assert.deepEqual(lire2(sol, doigt, 'Azur vient manger ici.'), ['Azur vient manger ici.']); assert.ok(lire2(corps, doigt, 'Azur vient manger ici.').length > 1, 'sur ton corps, la cellule se lit aussi');
    assert.ok(lire2(sol, doigt, null).length > 1, 'sans signe, le sol se lit comme avant');
  }
});
// (décision 208 a) l'essai du réglage des chiffres (206 b, 2) est parti avec eux ; nombres-208 dit qu'ils ne reviennent pas
test('206 f : un signe ne bouge qu\'après une seconde entière de meilleure place, et ne revient pas', () => {
  // (208 a) forme d'avant : le même essai sur l'écusson des chiffres du front
  const signes = creerSignes(), place = () => { const o = signes.pose.find(q => q.genre === 'bras'); return [Math.round(o.x), Math.round(o.y)]; }, E = [{ numero: 1, x: 60, y: 40, t0: 100 }];
  const modele = m => { m.services.push({ numero: 1, rang: 1, x0: 57, y0: 40, x1: 60, y1: 40, etat: 'plein', texte: null, dans: null, type: 1, garde: null, mot: null, mots: null, motsNus: null }); m.causes.push(retenu(1, 'mur')); };
  const image = (tic, sous) => { const moi = [...CORPS, ...sous.map(([x, y]) => [x, y])], elle = [...AZUR, ...sous.map(([x, y]) => [x + 1, y, 2])]; pageDe(creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: E, jetons: { libres: 1 }, tic, j2: { ...codeAzur(moi.length, elle.length), contact: () => 0 } })), { signes, modele }); };
  image(300, []); const P = place(); for (let t = 301; t < 330; t++) { image(t, []); assert.deepEqual(place(), P, `tic ${t}`); }
  // un combat s'ouvre sous lui : sa place ne vaut plus ; il y reste une seconde, puis il s'en va
  const cam = cameraDe(lire([])), sous = [[Math.floor((P[0] - 700) / cam.echelle + cam.cx), Math.floor((P[1] - 483) / cam.echelle + cam.cy)]];
  for (let t = 330; t < 340; t++) { image(t, sous); assert.deepEqual(place(), P, `tic ${t} : moins d'une seconde`); }
  image(340, sous); const Q = place(); assert.ok(Math.hypot(Q[0] - P[0], Q[1] - P[1]) > cam.echelle, `${P} puis ${Q}`);
  for (let t = 341; t < 350; t++) { image(t, sous); assert.deepEqual(place(), Q, `tic ${t}`); }
  // sa première place se libère par à-coups : il ne revient pas
  for (let t = 350; t < 380; t++) { image(t, t % 4 ? [] : sous); assert.deepEqual(place(), Q, `tic ${t}, par à-coups`); }
});
