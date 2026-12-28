// Lot T3-6, décision 258 du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : à la graine 4832, un [Relier] posé sur la croix d'une rupture à 5:43 a joint deux bras de la même part coupée, qui avait son second cœur :
// le passage s'est ouvert, la colonie est restée hors du stock, et l'épingle a gardé un Appel jusqu'à 7:30. La couture joint d'abord la part à ton cœur ; si aucun passage ne le peut, le toucher le dit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur, CAUSES_RELIER } from '../src/interface/lecteur-trame.js';
import { couture } from '../src/interface/couture.js';
import { apercuRelier } from '../src/interface/relier.js';
import { texteCoutureRefusee, MEME_PART } from '../src/interface/textes/ordres.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';

const CROIX = [67, 58], COEURS = [{ x: 52, y: 52 }, { x: 84, y: 58, provisoire: true }];
/** La part coupée, deux bras tournés vers la croix, plus près d'elle que ton bras ; son second cœur est en (84, 58). */
const PART = [...segment(70, 55, 84, 55), ...segment(84, 56, 84, 61), ...segment(70, 61, 83, 61)], bras = x => [...goutte(52, 52), ...segment(55, 54, 56, 58), ...segment(56, 58, x, 58)];
const vue = (corps, { etrangers = [], coeurs = COEURS } = {}) => creerLecteur().lire(trameEveil({ corps, etrangers, coeurs, epingles: [] })), deux = c => [c.a, c.b].sort((p, q) => p[0] - q[0]);
const net = t => t.replaceAll('\u00a0', ' ');

test('258 : la croix joint la part coupée à ton cœur, même si deux bras de la part sont plus près', () => {
  const v = vue([...bras(60), ...PART]), c = couture(v, ...CROIX);
  assert.equal(apercuRelier(v, [70, 55], [70, 61]).refus, null, 'le témoin : Relier accepte les deux bras de la part');
  assert.equal(c.refus, null); assert.equal(deux(c)[0][0], 60); assert.ok(deux(c)[1][0] >= 70); assert.deepEqual(apercuRelier(v, c.a, c.b).chemin, c.chemin);
});

test('258 : trois bras de la part devant le tien : le tien compte quand même', () => {
  const c = couture(vue([...bras(57), ...PART, ...segment(67, 62, 67, 68), ...segment(68, 68, 84, 68), ...segment(84, 62, 84, 67)]), ...CROIX);
  assert.equal(c.refus, null); assert.equal(deux(c)[0][0], 57);
});

test('258 : aucun passage ne la rejoint à ton cœur : la cause, au toucher, et pas de Relier', () => {
  // ton corps est hors de portée de la croix : il n'y a là que les deux bras de la part
  const seule = couture(vue([...goutte(30, 52), ...PART], { coeurs: [{ x: 30, y: 52 }, COEURS[1]] }), ...CROIX); assert.deepEqual([seule.refus.cause, seule.chemin === null], [MEME_PART, false]);
  assert.equal(net(texteCoutureRefusee(MEME_PART, 5, true)), 'Ces deux bras sont de la même part coupée : les relier ne la rejoint pas à ton cœur. Ton Appel y va seul.');
  assert.equal(net(texteCoutureRefusee(MEME_PART, 5, false)), 'Ces deux bras sont de la même part coupée : les relier ne la rejoint pas à ton cœur.');
  // sans son second cœur, Relier refuse déjà ces deux bras : sa cause à lui, elle dit la même chose
  assert.equal(couture(vue([...goutte(30, 52), ...PART], { coeurs: [{ x: 30, y: 52 }] }), ...CROIX).refus.cause, CAUSES_RELIER.detache);
  // ton bras est là, un mur entre lui et elle : c'est ce refus-là qui se dit
  const mur = couture(vue([...bras(60), ...PART], { etrangers: [...segment(64, 40, 64, 75), ...segment(64, 40, 98, 40), ...segment(64, 75, 95, 75)].map(([x, y]) => [x, y, 255]) }), ...CROIX);
  assert.ok([CAUSES_RELIER.mur, CAUSES_RELIER.loin].includes(mur.refus.cause), `${mur.refus.cause}`); assert.equal(deux(mur)[0][0], 60);
});

test('258 : sans part coupée, rien ne change : deux bras de ton corps se joignent, le plus près d\'abord', () => {
  const v = vue([...goutte(52, 52), ...segment(55, 50, 70, 50), ...segment(70, 51, 70, 56), ...segment(55, 62, 70, 62), ...segment(53, 56, 55, 62), ...segment(70, 60, 70, 61)], { coeurs: COEURS.slice(0, 1) }), c = couture(v, 70, 58);
  assert.equal(c.refus, null); assert.deepEqual([c.a, c.b].sort((p, q) => p[1] - q[1]), [[70, 56], [70, 60]]);
});
