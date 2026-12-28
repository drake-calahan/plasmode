// Décision 204 (a, c) du J3 (cahier, § 0.86), réunion de T2b-4 avec T2b-1d, T2b-5 et T2b-7 : ce que ces lots écrivaient sur la carte y reste dessiné, et ses mots viennent là où est
// le joueur, une seule fois. « Son cœur est sorti de ta vue » se disait trois fois (la carte, l'anneau en tirets, l'épingle au petit cœur) : la ligne du carnet seule l'écrit, l'anneau
// et l'épingle le disent à la souris. « Rompu ici : un chemin de moins » a sa croix ; « Le cœur d'Azur a tenu » son cercle, et une cellule grise la promesse que sa règle lui fait.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b4.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, MUETS } from '../src/interface/signes.js';
import { SILENCE_RUPTURE } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { griser } from './aides/viser-163.mjs';
import { AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'')), W = 104, TAILLES = [[1400, 966], [823, 707], [390, 844]];
const ecrits = q => [...q.s.ressenti.etiquettes.map(t => net(t.texte)), ...q.N.mots.map(net)];
const deplie = (v, gris = []) => { v.revele.fill(1); return gris.length > 0 ? griser(v, gris) : v; };

// ---------------------------------------------------------------- l'épingle qui suit son cœur (T2b-7, 212 a) et l'anneau en tirets (216 b)
const SUIT = F.OR_SUIT, ligne = suit => { const l = new Array(17).fill(0); l[0] = 2; for (let c = 7; c <= 14; c++) l[c] = -1; l[SUIT] = suit; l[16] = 250; return l; };
const suivre = (suit, { tic = 300, coeur = [84, 60], evenements = [], epingle = [72, 40] } = {}) => deplie(lire([], { tic, gisements: [], taches: [], evenements, epingles: [{ numero: 7, x: epingle[0], y: epingle[1], t0: 50, type: 'etendue' }], s1: { ordres: [ligne(suit)], vivres: [...coeur, 60, 32, 0, 0] } }));
test('212 (a) et 204 c : une épingle qui suit son cœur le dit à la souris, de sa pointe à sa tête ; perdue de vue, elle dit qu\'elle reste là ; une autre n\'en dit rien', () => {
  for (const [l, h] of TAILLES) {
    const dit = (suit, dy) => { const q = pageDe(suivre(suit), { l, h }), p = versEcran(q.camera, 72.5, 40.5); return net(q.signes.phraseSous(p.x, p.y - dy)); };
    for (const dy of [0, 13]) {
      assert.match(dit(1, dy), /(^|\. )Elle suit (son cœur|le cœur d'Azur) tant que tu le vois\.$/, `${l}, ${dy}`); assert.match(dit(0, dy), /(^|\. )Son cœur est sorti de ta vue : elle reste là où tu l'as vu\.$/, `${l}, ${dy}`);
      assert.doesNotMatch(dit(-1, dy) ?? '', /cœur/, `${l}, ${dy} : posée ailleurs`);
    }
  }
  // elle est sur lui, puisqu'elle le suit : sa tête parle d'elle, là où elle est dessinée, debout sur le losange, qui parle de lui, comme au doigt (220, 260 a, 4) ; formes d'avant : la tête disait « Cœur d'Azur », puis elle le couvrait
  for (const [l, h] of TAILLES) { const q = pageDe(suivre(1, { epingle: [84, 60] }), { l, h }), p = versEcran(q.camera, 84.5, 60.5), [e] = q.s.epingles; for (const dy of [2, 13]) assert.match(net(q.signes.phraseSous(e.x, e.y - dy)), /Elle suit le cœur d'Azur tant que tu le vois\.$/, `${l}, ${dy}`); assert.match(net(q.signes.phraseSous(p.x, p.y)), /^Cœur d'Azur\./, `${l}`); }
});
test('204 c, réunion : son cœur sort de ta vue : un seul texte l\'écrit, la ligne du carnet ; son losange évidé et l\'épingle le disent à la souris', () => {
  // forme d'avant : « Son cœur est sorti de ta vue » sur la carte trois secondes, en plus de la ligne
  assert.ok(MUETS.has('paree'));
  for (const [l, h] of TAILLES) {
    const avant = [suivre(1, { tic: 299 })], v = suivre(0, { coeur: [-1, -1], evenements: [{ type: 'coeurHorsDeVue', a1: 7, a2: 0, a3: 60 * W + 84 }] }), q = pageDe(v, { l, h, avant, coeurPerdu: 60 * W + 84, vuAu: v.tic - 30 });
    assert.deepEqual(q.annonces.map(a => net(a.texte)).filter(t => /vue/.test(t)), ['Son cœur est sorti de ta vue : ton ordre reste là où tu l\'as vu.'], `${l}`); assert.deepEqual(ecrits(q).filter(t => /vue|cœur/i.test(t)), [], `${l} : rien sur la carte`);
    assert.equal(q.s.azur.perdu, true); assert.match(net(q.au(84, 60)), /^Cœur d'Azur\. Vu ici il y a 3 s\./, `${l} : son losange (232 d ; forme d'avant : un anneau en tirets, « Vu ici pour la dernière fois »)`); assert.match(net(q.au(72, 40)), /Son cœur est sorti de ta vue/, `${l} : l'épingle`);
  }
});

// ---------------------------------------------------------------- la croix d'une boucle rompue (T2b-1d, 211-6)
const tour = (x0, y0, x1, y1) => [...segment(x0, y0, x1, y0), ...segment(x1, y0 + 1, x1, y1), ...segment(x0, y1, x1 - 1, y1), ...segment(x0, y0 + 1, x0, y1 - 1)];
const BOUCLE = [...goutte(52, 52), ...tour(55, 44, 70, 52)], CASSE = [62, 44], corpsDe = (tic, corps) => deplie(lire([], { tic, corps, etrangers: [], gisements: [], taches: [], j2: codeAzur(corps.length, 0) }));
test('211-6 et 204 c : la croix d\'une boucle rompue ne s\'écrit plus ; à la souris, sur elle, « un chemin de moins » et quoi faire, la phrase du carnet', () => {
  // forme d'avant : « Rompu ici : un chemin de moins » écrit à côté d'elle
  for (const [l, h] of TAILLES) {
    const q = pageDe(corpsDe(301, BOUCLE.filter(([x, y]) => x !== CASSE[0] || y !== CASSE[1])), { l, h, avant: [corpsDe(300, BOUCLE)] }); assert.deepEqual(q.modele.ruptures.map(o => [o.x, o.y]), [CASSE], `${l}`); assert.equal(q.s.ressenti.croix.length, 1);
    assert.deepEqual(ecrits(q), [], `${l} : rien d'écrit`); const dit = net(q.au(...CASSE)); assert.equal(dit, 'Rompu ici : un chemin de moins. Ton corps se tient encore, mais par un chemin plus long. Pose un Appel dessus : ton corps le recoud.', `${l}`);
    assert.deepEqual(q.annonces.map(a => net(a.texte)), [dit], `${l} : la même au carnet`);
  }
});

// ---------------------------------------------------------------- le cœur qui a arrêté ta coupe, et la promesse d'une cellule grise (T2b-5)
test('203-5 et 204 c : là où son cœur a arrêté ta coupe, le cercle dit pourquoi à la souris, trois secondes ; rien ne s\'écrit', () => {
  const v = (tic, evenements = []) => deplie(lire([], { tic, gisements: [], taches: [], evenements, s1: { vivres: [84, 60, 60, 32, 0, 0] } })), refus = [{ type: 'refus', a1: F.COMMANDES.couper, a2: F.RAISONS.coeur, a3: 52 * W + 76 }];
  for (const [l, h] of TAILLES) {
    const q = pageDe(v(300, refus), { l, h }); assert.equal(q.s.ressenti.butes.length, 1, `${l}`); assert.deepEqual(ecrits(q), []); const dit = net(q.au(76, 52)); assert.match(dit, /cœur/, `${l}`); assert.equal(dit, net(pageDe(v(330), { l, h, avant: [v(300, refus)] }).au(76, 52)), 'trois secondes');
    assert.notEqual(net(pageDe(v(340), { l, h, avant: [v(300, refus)] }).au(76, 52)), dit, `${l} : parti, il ne dit plus rien`); assert.notEqual(net(q.au(76, 40)), dit, 'ailleurs non plus');
  }
});
