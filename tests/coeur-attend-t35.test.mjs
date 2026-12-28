// J3, lot T3-5, décision 261 (b) : quand ton cœur attend vraiment ton corps, l'écran dit quoi faire et montre où : « Ton cœur attend ton corps : appelle-le ici · 1 Appel », la case entourée, et son bouton [Appel ici].
// Laissé là, il ne bougeait pas de la minute ; avec cet Appel, il repart (tools/sondes/dernier-pas-t35.mjs --appeler ; les chiffres : docs/v2/s1/lot-t3-5.md, § 7). Elle se tait quand ton corps y vient déjà, sans un Appel libre,
// et quand ton cœur est coupé de ton corps : là, c'est Relier, ou l'autre part (« Ton cœur est coupé de ton corps », T3-1).
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série G).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { ouAppeler, APPEL_LOIN, APPEL_PRES } from '../src/interface/vue-ecran.js';
import { creerPropositions, proposer, PROPOSITIONS, PAS_PROPOSITION, DUREE_PROPOSITION } from '../src/interface/propositions.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { redite } from '../src/interface/rencontres.js';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques?.(t, m)); };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], BOUT = [66, 52], VA = F.ETATS_TRAJET.va, ATTEND = F.ETATS_TRAJET.attend;
/** Le champ 60 : son cœur en `de`, `pas` dans son corps, et `n` au-delà, tout droit. */
function trajet(n, { etat = ATTEND, pas = 0, de = BOUT } = {}) { const l = new Array(F.TJ_LARGEUR).fill(0); l[F.TJ_ETAT] = etat; l[F.TJ_X] = de[0] + pas + n; l[F.TJ_Y] = de[1]; l[F.TJ_PAS] = pas; l[F.TJ_AU_DELA] = n; for (let k = 0; k < pas + n; k++) l[F.TJ_PREMIER + Math.floor(k / F.PAS_PAR_ENTIER)] |= F.PAS_X.findIndex((v, a) => v === 1 && F.PAS_Y[a] === 0) << (3 * (k % F.PAS_PAR_ENTIER)); return l; }
const page = (n, o = {}, t = {}) => banc({ monde: { corps: CORPS, etrangers: [], epingles: [], jetons: { libres: 2 }, structures: [], coeurs: [{ x: BOUT[0], y: BOUT[1], tresor: [30, 0, 0], plafond: [60, 0, 0] }], s1: { trajets: [trajet(n, t)] }, ...o } });
const ou = b => { const c = ouAppeler(b.vue, 0); return c === null ? null : [c.x, c.y]; }, propose = b => proposer(b.vue, b.etat(), { notions: TOUT })?.id ?? null;

test('261 (b) : où l\'appeler : là où il va, à douze pas au plus du bout de son bras, sur son trajet', () => {
  assert.deepEqual([APPEL_LOIN, APPEL_PRES], [12, 5]);
  for (const [n, x] of [[1, 67], [8, 74], [12, 78], [13, 78], [30, 78]]) assert.deepEqual(ou(page(n)), [x, 52], `${n} pas`);
  const b = page(8), p = proposer(b.vue, b.etat(), { notions: TOUT }); assert.deepEqual([p.id, p.ordre, p.bouton, net(p.texte), p.x, p.y], ['attend', null, 'appelCorps', 'Ton cœur attend ton corps : appelle-le ici · 1 Appel', 74, 52]); conforme(p.texte);
});

test('261 (b) : rien s\'il n\'attend pas, sans un Appel libre, coupé de son corps, ou si un ordre y tire déjà', () => {
  assert.equal(ou(page(8, {}, { etat: VA })), null, 'il va encore'); assert.equal(ou(page(8, { jetons: { libres: 0 } })), null, 'aucun Appel libre');
  // coupé : son morceau est plus petit que l'autre part de ton corps
  const coupe = page(8, { corps: [...segment(60, 52, 66, 52), ...goutte(30, 52), ...segment(33, 52, 50, 52)] }); assert.equal(ou(coupe), null); assert.equal(propose(coupe), null);
  const epingle = (x, y, o = {}) => ou(page(8, { epingles: [{ numero: 4, x, y, t0: 100, type: F.TYPES_EPINGLE.etendue, ...o }] }));
  assert.equal(epingle(74, 52), null, 'un Appel est là'); assert.equal(epingle(79, 57), null, 'à cinq cases'); assert.deepEqual(epingle(80, 52), [74, 52], 'à six'); assert.deepEqual(epingle(74, 58), [74, 52]); assert.deepEqual(epingle(40, 30), [74, 52]);
  assert.deepEqual(epingle(74, 52, { type: F.TYPE_MORSURE }), [74, 52], 'une Morsure ne fait pas venir ton corps');
  const jalons = l => { const v = new Array(F.OR_LARGEUR).fill(0); v[F.OR_ORDRE] = F.TYPES_EPINGLE.route; v[F.OR_NB_JALONS] = l.length; l.flat().forEach((c, k) => { v[F.OR_X1 + k] = c; }); return page(8, { epingles: [{ numero: 4, x: l[0][0], y: l[0][1], t0: 100, type: F.TYPES_EPINGLE.route }], s1: { trajets: [trajet(8)], ordres: [v] } }); };
  assert.equal(ou(jalons([[40, 30], [73, 50]])), null, 'une Route y passe'); assert.deepEqual(ou(jalons([[40, 30], [40, 20]])), [74, 52]);
  assert.equal(ou(page(8, { etrangers: [[74, 52, 2]] })), null, 'une rivale tient cette case'); assert.equal(proposer(page(8).vue, page(8).etat(), { notions: TOUT.filter(n => n !== 'deplacerCoeur') }), null);
});

test('261 (b) : [Appel ici] y pose l\'Appel, d\'un toucher, et la ligne s\'en va ; sans cause, il ne fait rien', () => {
  const b = page(8); assert.ok(b.ctl.bouton('appelCorps')); assert.deepEqual([b.soumis, resume(b)], [[{ type: 'appeler', x: 74, y: 52, typeAppel: 'etendue' }], 'repos']);
  b.trame({ epingles: [{ numero: 4, x: 74, y: 52, t0: 300, type: F.TYPES_EPINGLE.etendue }] }); assert.equal(propose(b), null); assert.equal(b.ctl.bouton('appelCorps'), false); assert.equal(b.soumis.length, 1);
  const p = page(8), m = modeleHud({ vue: p.vue, etat: p.etat(), camera: p.camera, disposition: disposition(390, 844), notions: TOUT, bulle: { id: 'attend', titre: '', texte: proposer(p.vue, p.etat(), { notions: TOUT }).texte, ordre: null, bouton: 'appelCorps', numero: 0, partante: false, ancre: { genre: 'monde', x: 74, y: 52, place: null } } });
  assert.equal(m.bulle?.bouton, 'appelCorps');
});

test('261 (b) : elle paraît quand il attend depuis un pouls, dure six secondes, et revient à un autre endroit, dix secondes après ; la ligne « Ton cœur attend que ton corps avance » ne se redit pas dessous', () => {
  const P = creerPropositions({ notions: TOUT }), b = page(8); let t = 0;
  const lire = (n, o = {}) => { const v = []; for (let k = 0; k < n; k++) { b.trame(o, null, PAS_PROPOSITION); t += 0.5; P.avancer(t, { etat: b.etat() }); P.trame(b.vue, t, { etat: b.etat() }); v.push(P.proposition()?.id ?? null); } return v; };
  const vus = lire(60); assert.equal(vus.indexOf('attend'), 60 / PAS_PROPOSITION - 1, 'un pouls'); assert.equal(vus.filter(x => x === 'attend').length, 2 * DUREE_PROPOSITION); assert.ok(vus.slice(30).every(x => x === null), 'une fois, tant qu\'il attend là');
  assert.ok(lire(4, { s1: { trajets: [trajet(8, { etat: VA, pas: 0 })] } }).every(x => x === null)); assert.equal(lire(14).at(-1), 'attend', 'il a avancé, puis il attend encore');
  const Q = creerPropositions({ notions: TOUT }); let u = 0; for (let k = 0; k < 12; k++) { b.trame(k === 9 ? { s1: { trajets: [trajet(8, { etat: VA })] } } : {}, null, PAS_PROPOSITION); u += 0.5; Q.avancer(u, { etat: b.etat() }); Q.trame(b.vue, u, { etat: b.etat() }); } assert.equal(Q.proposition(), null, 'il a bougé dans le pouls : on recompte');
  assert.equal(redite({ id: 'attend' }, { id: 'coeur.attend' }), true); assert.equal(PROPOSITIONS.at(-1).id, 'attend');
});
