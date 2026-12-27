// Décision 208 (b 3) du J3 (cahier, § 0.90), lot T2b-4 : « coupé de ton cœur » se dessine sur le bras. Le trait d'ordre de l'épingle passe en pointillé orange, et s'arrête à la
// croix de la rupture. La pastille « cœur, croix, tiret » (206 b, 1) sort : dix lecteurs sur douze ne l'ont pas lue. Le mot est à la souris, sur l'épingle, sur le trait et sur la
// croix ; dans les dix dernières secondes, l'anneau et « s'éteint : 8 s » reviennent à côté de l'épingle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COULEURS_SIGNES } from '../src/interface/signes.js';
import * as DESSIN from '../src/interface/dessins-signes.js';
import { tracerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { creerLecteur, OR_LARGEUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { creerFils } from '../src/interface/fil-coupe.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, toileQuiNote } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), { orange: ORANGE } = COULEURS_SIGNES, PHRASE = 'Ce bras est coupé de ton cœur. Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.';
const TRONC = [...goutte(52, 52), ...segment(55, 52, 60, 52)], BOUT = segment(63, 52, 70, 52);
const ordre = ({ sans = 60, reste = 240, o = 2 } = {}) => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = o; l[1] = 0; l[2] = 1; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = reste; return l; };
/** Un Appel en (80, 52), au bout d'un bras droit ; `bout` : la part que rien ne relie au tronc. `coupe` : la coupe d'Azur, en (62, 52), à ce tic. */
const lire = ({ tronc = TRONC, bout = BOUT, tic = 300, evenements = [], type = TYPES_EPINGLE.etendue, ou = [80, 52], ...o } = {}) => { const corps = [...tronc, ...bout]; return creerLecteur().lire(trameEveil({ corps, epingles: [{ numero: 3, x: ou[0], y: ou[1], t0: 100, type }], jetons: { libres: 1 }, tic, gisements: [], taches: [], evenements, s1: { ordres: [ordre(o)] }, j2: codeAzur(corps.length, 0) })); };
const page = (o = {}, plus = {}) => pageDe(lire(o), plus);
/** Les traits d'ordre tracés : couleur, tirets, sommets en cellules (au demi près). */
const traits = q => { const { c, N } = toileQuiNote(); tracerRessenti(c, q.s.ressenti, q.d.e); const o0 = versEcran(q.camera, 0, 0), k = q.camera.echelle; return N.traits.map(t => ({ couleur: t.couleur, tirets: t.tirets.length, bouts: t.chemins.map(L => L.map(([x, y]) => [Math.round(2 * ((x - o0.x) / k - 0.5)) / 2, Math.round(2 * ((y - o0.y) / k - 0.5)) / 2])) })); };

test('208 b, 3 : le trait d\'ordre d\'un bras coupé est un pointillé orange, de l\'épingle à la croix, et rien ne va plus loin', () => {
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) {
    const q = page({}, { l, h }), T = traits(q), [fil] = T.filter(t => t.couleur === ORANGE && t.tirets === 2); assert.ok(fil, `${l}`);
    const [de, , ...reste] = fil.bouts[0], fin = reste.at(-1); assert.deepEqual(de, [80, 52]); assert.deepEqual(fil.bouts[0][1], [70, 52], 'le bout du bras'); assert.ok(fin[0] >= 60.5 && fin[0] <= 62.5 && fin[1] === 52, `la croix entre les deux bords : ${fin}`);
    const croix = T.filter(t => t.couleur === ORANGE && t.tirets === 0).flatMap(t => t.bouts); assert.equal(croix.length, 2, 'les deux branches de la croix');
    for (const t of T) for (const b of t.bouts) for (const [x] of b) assert.ok(x >= 59, `rien sur le tronc : ${x}`);
  }
});
test('208 b, 3 : la croix plus près de l\'épingle que le bout du bras : le trait va droit à elle, sans la dépasser ni revenir (vu à L12)', () => {
  for (const ou of [[64, 47], [64, 58]]) { const [fil] = traits(page({ ou, bout: segment(66, 52, 74, 52) })).filter(t => t.couleur === ORANGE && t.tirets === 2), L = fil.bouts[0], fin = L.at(-1), d = ([x, y]) => Math.hypot(x - ou[0], y - ou[1]); assert.deepEqual(L[0], ou); for (const p of L) assert.ok(d(p) <= d(fin) + 1e-9, `${ou} : ${JSON.stringify(L)}`); }
});
test('208 b, 3 : la pastille « cœur, croix, tiret » n\'existe plus ; dans ses dix dernières secondes aussi, un seul mot, « Bras coupé », à sa croix', () => {
  assert.equal(DESSIN.DESSINS.rompu, undefined); assert.deepEqual(page().signes.pose.map(o => o.genre), ['brasCoupe'], '(228 a) forme d\'avant : rien, et sa croix lue « bloqué »');
  // (241 a, lot T2b-15) forme d'avant : à son épingle, la même croix et « Appel s'éteint : 8 s », deux mots pour un bras ; son temps est à la souris
  const q = page({ sans: 215, reste: 85 }), [mot, ...plus] = q.signes.pose; assert.equal(plus.length, 0); assert.equal(net(mot.texte), 'Bras coupé'); assert.equal(q.s.ressenti.traits[0].coupe, true);
});
test('208 b, 3 : un bras relié garde son trait, sans croix ni pointillé orange ; et le liseré orange n\'y vient que dans ses dix dernières secondes', () => {
  const entier = page({ tronc: [...goutte(52, 52), ...segment(55, 52, 62, 52)] }); assert.equal(entier.s.ressenti.traits[0].coupe, false); assert.equal(traits(entier).filter(t => t.couleur === ORANGE).length, 0);
  const use = reste => page({ tronc: [...goutte(52, 52), ...segment(55, 52, 62, 52)], sans: 300 - reste, reste }).s.ressenti.traits[0].use; assert.deepEqual([145, 101, 100, 40].map(use), [false, false, true, true]);
});
test('208 b, 3 : la croix est celle de la rupture dite, quand elle est là ; le trait ne saute pas quand elle s\'efface', () => {
  const coupee = (tic, bout) => lire({ tic, bout, evenements: tic === 300 ? [{ type: 'rupture', a1: 1, a2: 52 * 104 + 62, a3: 2 }] : [] }), fin = q => { const t = q.s.ressenti.traits[0]; return [Math.round(t.xc), Math.round(t.yc)]; };
  const avant = [lire({ tic: 299, bout: [...segment(61, 52, 62, 52), ...BOUT] })], q = pageDe(coupee(300, BOUT), { avant }), p = versEcran(q.camera, 62.5, 52.5); assert.equal(q.s.ressenti.croix.length, 1); assert.deepEqual(fin(q), [Math.round(p.x), Math.round(p.y)]);
  // la croix d'une autre rupture, loin de ce bord, ou celle qui a coupé Azur, n'est pas la sienne
  const croixDe = (x, qui) => fin(pageDe(lire({ tic: 300, bout: BOUT, evenements: [{ type: 'rupture', a1: qui, a2: 52 * 104 + x, a3: qui === 1 ? 2 : 1 }] }), { avant })), sans = fin(page());
  assert.deepEqual(croixDe(40, 1), sans, 'une rupture à vingt cases'); assert.deepEqual(croixDe(63, 2), sans, 'une rupture d\'Azur');
  const dit = (...R) => { const f = creerFils().de(lire(), 3, 80, 52, R); return [f.x, f.y]; }, seule = dit(), sienne = { x: 62, y: 53, soi: true }; assert.notDeepEqual(seule, [62, 53]); assert.deepEqual(dit(sienne), [62, 53]);
  assert.deepEqual(dit(sienne, { x: 40, y: 52, soi: true }), [62, 53], 'une autre rupture, loin de ce bord'); assert.deepEqual(dit({ x: 40, y: 52, soi: true }), seule); assert.deepEqual(dit({ x: 62, y: 53 }), seule, 'une rivale morte à côté');
  for (const tic of [301, 330, 470, 490]) avant.push(coupee(tic, BOUT)); const tard = pageDe(coupee(500, BOUT), { avant: [avant[0], coupee(300, BOUT), ...avant.slice(1)] }); assert.equal(tard.s.ressenti.croix.length, 0, 'dix-huit secondes après, la croix de l\'événement est partie'); assert.deepEqual(fin(tard), fin(q));
});
test('204 c : le mot est à la souris, sur l\'épingle, sur le trait et sur la croix ; pas sur le tronc', () => {
  const q = page(); for (const x of [80, 75, 66, 62]) assert.equal(net(q.au(x, 52)), PHRASE, `${x}`); assert.equal(q.au(57, 52), null);
});
test('T2b-1b et 208 : la croix du trait se recoud comme celle d\'une rupture : au toucher, la même feuille', () => {
  const q = page(), [k, ...plus] = q.s.ressenti.coutures; assert.equal(plus.length, 0); assert.ok(k.x >= 61 && k.x <= 62 && k.y === 52, `${k.x}, ${k.y}`); assert.equal(q.vue.proprio[k.y * 104 + k.x], 0);
});
test('208 b, 3 : une Route coupée a le même trait', () => {
  const q = page({ type: TYPES_EPINGLE.route, o: TYPES_EPINGLE.route }); assert.equal(q.s.ressenti.traits.filter(t => t.coupe).length, 1);
});
