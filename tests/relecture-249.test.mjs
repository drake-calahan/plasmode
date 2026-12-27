// Relecture du 27/12 (249 c), lot T2b-19 : quatre lecteurs neufs ont relu quinze signes des panneaux et des bulles. Trois mots restaient obscurs :
//   1. « Retour à 0 : sa cellule est morte, avance » (deux sur quatre) : la cellule de qui, avancer où ? Elle est d'Azur, et la suivante qui compte touche son cœur, ou l'est (traiter.js, evaluerMercis).
//   2. « Cœur creux dans un anneau », le titre d'une bulle : trois sur quatre cherchent un anneau, et trouvent l'enceinte. Le titre dit ce que c'est, et à qui.
//   3. « Mords-la » : trois sur quatre cherchent un bouton Mordre. Le geste est de la toucher, puis [Morsure], sur sa feuille.
// Mutations : tools/sondes/mutations-t2b19.mjs, série P.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import * as R from '../src/interface/textes/ressenti.js';
import * as TS from '../src/interface/textes/signes.js';
import { deSouche, nomSouche } from '../src/interface/textes/acte1.js';
import { creerPremieres, SIGNES_DITS, VU } from '../src/interface/premieres.js';
import { creerSignes } from '../src/interface/signes.js';
import { casesBarre } from '../src/interface/ordres.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { descriptionEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { doigt, effet, griser, vueDe } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { AZUR, CORPS, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const dit = (t, attendu, pourquoi) => { assert.equal(net(t), attendu, pourquoi); conforme(t); };
/** Les lignes d'un texte où `n` signes tiennent : la barre du téléphone en montre deux, de vingt-six signes (164 px à 14 px, relevé sur la page). */
const lignes = (t, n) => { const L = ['']; for (const m of net(t).split(' ')) { if (L.at(-1) !== '' && L.at(-1).length + 1 + m.length > n) L.push(m); else L[L.length - 1] += (L.at(-1) === '' ? '' : ' ') + m; } return L; };

// ---------------------------------------------------------------- 1. la cellule d'Azur
test('relecture du 27/12 (249 c), 1 : la cellule de son cœur tombe : elle est d\'Azur, et le geste a une direction, son cœur ; au téléphone, deux lignes', () => {
  const avant = 'forme d\'avant : « sa cellule que tu pressais est morte, avance » : la cellule de qui, avancer où ?';
  dit(R.compteRetombe('cedee', 2), 'Retour à 0 : la cellule d\'Azur que tu pressais est morte, avance vers son cœur', avant); dit(R.compteRetombe('cedee', 2, 0, 0, 3), 'Il redescend : la cellule d\'Azur que tu pressais est morte, avance vers son cœur', avant);
  const a0 = R.compteRetombe('cedee', 2, 0, 0, 0, true), a3 = R.compteRetombe('cedee', 2, 0, 0, 3, true);
  dit(a0, 'À 0 : cellule d\'Azur morte, vise son cœur', 'forme d\'avant : « Retour à 0 : sa cellule est morte, avance »'); dit(a3, 'Il baisse : cellule d\'Azur morte, vise son cœur', 'forme d\'avant : « Il redescend : sa cellule est morte, avance »');
  for (const t of [a0, a3]) assert.equal(lignes(t, 26).length, 2, net(t)); assert.equal(lignes('Retour à 0 : cellule d\'Azur morte, vise son cœur', 26).length, 3, 'la forme entière en prend trois');
  // les autres causes gardent leur début, à la barre aussi
  for (const c of ['bouge', 'coupe', 'mange', 'encore', 'tombe', 'force']) for (const n of [0, 3]) { const t = net(R.compteRetombe(c, 2, 3, 16, n, true)); assert.ok(t.startsWith(n > 0 ? 'Il redescend : ' : 'Retour à 0 : '), t); assert.equal(t, net(R.compteRetombe(c, 2, 3, 16, n))); }
  dit(R.ligneChute(2, { compte: 3, texte: R.compteRetombe('cedee', 2, 0, 0, 3) }), 'Le compte du cœur d\'Azur redescend : la cellule d\'Azur que tu pressais est morte, avance vers son cœur.');
});

// ---------------------------------------------------------------- 2. le titre de la bulle
const E = F.ETATS_SECOND, bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; }, PART = bloc(80, 30, 6, 6), MIENNE = segment(30, 30, 47, 30);
function part(seconds, tic) {
  const corps = [...CORPS, ...MIENNE], etrangers = [...AZUR, ...PART.map(([x, y]) => [x, y, 2])], v = griser(lire([], { tic, corps, etrangers, gisements: [], taches: [], s1: { vivres: [-1, -1, 60, 32, 0, 0], seconds, presse: [-1, -1, -1, -1, -1, -1] }, j2: codeAzur(corps.length, etrangers.length) }), PART); v.revele.fill(1); return v;
}
/** La bulle de la première fois, quand le signe est là depuis une seconde. */
function bulle(seconds) { const signes = creerSignes(), P = creerPremieres({ vus: ~(1 << SIGNES_DITS.indexOf('nait')) & ((1 << SIGNES_DITS.length) - 1) }); for (let tic = 300; tic <= 300 + VU + 1; tic++) { const q = pageDe(part(seconds, tic), { signes }); P.trame(tic, tic / 10, q.signes); } return P.bulle(); }
test('relecture du 27/12 (249 c), 2 : la bulle d\'un second cœur qui naît a pour titre ce que c\'est, et à qui ; son texte ne change pas ; la légende, qui montre le dessin, garde le nom du dessin', () => {
  const elle = bulle([[2, E.attend, 82, 32, 480, 36, 1, 1]]), moi = bulle([[1, E.attend, 38, 30, 480, 18, 1, 1]]);
  dit(elle.titre, 'Second cœur d\'Azur', 'forme d\'avant : « Cœur creux dans un anneau »'); assert.match(net(elle.texte), /^Un second cœur d'Azur naît ici dans \d+ s : \d+ cellules, il en faut \d+\. Amène ton corps contre cette part : tant qu'il la touche, aucun n'y naît\.$/);
  dit(moi.titre, 'Ton second cœur'); assert.match(net(moi.texte), /^Cette part de ton corps est coupée : un second cœur y naît dans \d+ s\. Touche-la pour la recoudre\.$/);
  assert.deepEqual([0, 2, 3, 4].map(s => net(TS.titreSecond(s))), ['Ton second cœur', 'Second cœur d\'Azur', ...[3, 4].map(s => `Second cœur ${net(deSouche(nomSouche(s)))}`)]);
  assert.equal(TS.LEGENDE_SIGNES.find(s => s.cle === 'nait').nom, 'Cœur creux dans un anneau');
});
test('relecture du 27/12 (249 c), 2 : né, le tien a pour titre « Ton second cœur », et sa bulle ne le redit pas ; la souris, qui n\'a pas de titre, le dit', () => {
  // un joueur neuf l'a vu au dédale : que désigne « rond » ?
  const signes = creerSignes(), P = creerPremieres({ vus: ~(1 << SIGNES_DITS.indexOf('second')) & ((1 << SIGNES_DITS.length) - 1) }), corps = [...CORPS, ...MIENNE], coeurs = [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }, { x: 38, y: 30, tresor: [5, 0, 0], plafond: [15, 0, 0], provisoire: 1 }]; let q;
  for (let tic = 300; tic <= 300 + VU + 1; tic++) { const v = lire([], { tic, corps, etrangers: AZUR, gisements: [], taches: [], coeurs, j2: codeAzur(corps.length, AZUR.length) }); v.revele.fill(1); q = pageDe(v, { signes }); P.trame(tic, tic / 10, q.signes); }
  const b = P.bulle(); assert.ok(b !== null); dit(b.titre, 'Ton second cœur', 'forme d\'avant : « Cœur creux dans un rond »'); dit(b.texte, 'Cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.', 'forme d\'avant : « Ton second cœur : cette part… », sous un autre titre');
  assert.equal(net(q.au(38, 30)), 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.');
  assert.equal(TS.LEGENDE_SIGNES.find(s => s.cle === 'second').nom, 'Cœur creux dans un rond');
});

// ---------------------------------------------------------------- 3. le geste, par le nom du bouton
const RAISONS = F.RAISONS, C = F.COMMANDES;
test('relecture du 27/12 (249 c), 3 : un bras qu\'Azur arrête ou use, une Poussée, un flocon qu\'elle couvre : le geste a le nom de son bouton', () => {
  dit(R.phraseArret({ cause: 'rivale', org: 2 }, 300, 2), 'Azur lui barre le passage. Touche-la ici, puis [Morsure], ou coupe-la avec [Lame].', 'forme d\'avant : « Mords-la ou coupe-la ici. »');
  dit(R.phraseArret({ cause: 'usure', org: 2 }, 300, 2), 'Ce bras s\'use contre Azur. Touche-la, puis [Morsure], ou rappelle ton bras.', 'forme d\'avant : « Mords-la, ou rappelle ton bras. »');
  dit(R.phraseArret({ cause: 'usure', org: 2, reste: true }, 300, 2), 'Ce bras s\'use contre un bras coupé d\'Azur. Touche-le, puis [Morsure], ou rappelle ton bras.', 'forme d\'avant : « Mords-le, ou rappelle ton bras. »');
  dit(R.texteRefus(C.pousser, RAISONS.rivaleDevant, 5, true, null, { souche: 2 }), 'Elle n\'y poussera rien : son chemin bute sur Azur. Touche-la, puis [Morsure], ou coupe-la avec [Lame].', 'forme d\'avant : « Mords-la ou coupe-la. »');
  // la feuille d'Azur est déjà ouverte : son bouton est à côté
  dit(R.texteRefus(C.appeler, R.REFUS_ECRAN.couvert + 2), 'Flocon couvert par Azur : [Morsure] d\'abord.', 'forme d\'avant : « mords-la d\'abord »');
});
test('relecture du 27/12 (249 c), 3 : ce que la phrase promet existe : toucher Azur, vive ou coupée de son cœur, ouvre sa feuille, et [Morsure] y est ; [Lame] est une case de la barre', () => {
  const fil = [...segment(68, 40, 90, 40), ...segment(90, 41, 90, 60)].map(([x, y]) => [x, y, 2]), corps = [...goutte(40, 52), ...segment(43, 52, 60, 52)];
  const monde = () => vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52, tresor: [7, 0, 0], plafond: [15, 0, 0] }], jetons: { libres: 1 }, tic: 300, corps, etrangers: fil, j2: codeAzur(corps.length, fil.length) }));
  for (const gris of [[], fil]) { const b = doigt(griser(monde(), gris)), t = b.toucher(b.ecran(80, 40)); assert.equal(effet(t), 'azur'); const m = t.hud().feuille.decisions.find(d => d.nom === 'morsure'); assert.ok(m, `${gris.length}`); assert.equal(net(m.texte), 'Morsure'); assert.notEqual(m.inactif, true); }
  assert.ok(casesBarre(['appel', 'priorite', 'poussee', 'route', 'coupe', 'morsure']).some(c => net(c.mot ?? c.texte ?? c.nom).toLowerCase() === 'lame'));
});
