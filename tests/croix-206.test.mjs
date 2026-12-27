// Décisions 204 (c) et 206 (b) du J3 (cahier, § 0.86 et 0.88), lot T2b-4 : ce qui vient d'arriver garde son dessin, et la carte ne l'écrit plus. La croix d'une rupture, la flèche du
// cœur qui a sauté, le pointillé d'un trou : leur cause et quoi faire sont à la souris, sur le dessin, et le carnet les dit une fois. Une annonce parée n'a pas de dessin : le carnet
// le dit. Un passage fermé devant moins de cinq cellules ne coupe rien (190 e, 193 c, 205 e) : ni croix, ni phrase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MUETS } from '../src/interface/signes.js';
import { creerLecteur, EVENEMENTS, CAUSES_RUPTURE as K, CAUSES_DEPLACEMENT, GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, cameraDe } from './aides/signes-206.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]];
const lire = (corps, o = {}) => { const etrangers = o.etrangers ?? []; return creerLecteur().lire(trameEveil({ corps, etrangers, epingles: [], coeurs: [{ x: 52, y: 52 }], jetons: { libres: 1 }, tic: 300, s1: { ordres: [] }, j2: codeAzur(corps.length, etrangers.length), ...o })); };
const RACINE = [...goutte(52, 52), ...segment(55, 52, 59, 52)], BOUT = segment(61, 52, 70, 52);
const rompu = (cause, o = {}) => lire([...RACINE, ...BOUT], { evenements: [{ type: 'rupture', a1: 1, a2: 52 * W + 60, a3: cause }], ...o });
/** Une part de `n` cellules, dont une cellule d'Azur ferme le seul pas, en diagonale. */
const ferme = n => { const loin = segment(61, 53, 60 + n, 53); return lire([...RACINE, [60, 52], ...loin], { etrangers: [[61, 52, 2]], evenements: [{ type: 'delie', a1: 1, a2: 2, a3: n }] }); };
const BRAS = [...goutte(52, 52), ...segment(44, 52, 40, 48), ...segment(40, 48, 40, 37), ...segment(41, 36, 50, 36), ...segment(60, 52, 64, 48), ...segment(64, 48, 64, 37), ...segment(63, 36, 54, 36)];
const trou = () => lire(BRAS, { evenements: [{ type: EVENEMENTS.intentionAtteinte, a1: 7, a2: 1, a3: 36 * W + 50 }] });
const DEUX = [...goutte(52, 52), ...goutte(73, 57)], saut = o => { const deplace = [{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: 57 * W + 73, a3: CAUSES_DEPLACEMENT.morceau }]; return pageDe(lire(DEUX, { tic: 301, coeurs: [{ x: 73, y: 57 }], evenements: deplace }), { ...o, avant: [lire(DEUX)] }); };

test('204 c : la carte n\'écrit plus la croix, le saut du cœur, le trou ni l\'annonce parée ; leur dessin reste, aux trois tailles', () => {
  for (const g of ['rupture', 'saut', 'trou', 'paree']) assert.ok(MUETS.has(g), g);
  for (const [l, h] of TAILLES) {
    const q = pageDe(rompu(K.atrophie), { l, h }); assert.equal(q.s.ressenti.croix.length, 1); assert.deepEqual(q.s.ressenti.etiquettes, [], `${l}`);
    const t = pageDe(trou(), { l, h }); assert.equal(t.s.ressenti.trous.length, 1); assert.deepEqual(t.s.ressenti.etiquettes, [], `${l}`);
    const s = saut({ l, h }); assert.equal(s.s.ressenti.sauts.length, 1); assert.deepEqual(s.s.ressenti.etiquettes.filter(e => e.genre === 'saut'), [], `${l}`);
  }
});
test('204 c : la croix dit sa cause et quoi faire à la souris, à dix pixels au plus ; la même phrase que le carnet', () => {
  const FIN = ' Ce qui est au-delà n\'est plus relié à ton cœur.', dit = (v, x = 60, y = 52) => net(pageDe(v).au(x, y));
  assert.equal(dit(rompu(K.atrophie)), `Rompu ici : capillaire trop fin.${FIN} Pose un Appel dessus : ton corps le recoud.`);
  // (T2b-16, décision 244) Formes d'avant : « Rompu ici : coupe d'une rivale »
  assert.equal(dit(rompu(K.coupeEtrangere)), `Rompu ici : une rivale t'a coupé.${FIN}`);
  const q = pageDe(rompu(K.atrophie)), p = versEcran(q.camera, 60.5, 52.5), e = q.d.e; assert.match(net(q.signes.phraseSous(p.x, p.y - 9 * e)), /^Rompu ici/); assert.equal(q.signes.phraseSous(p.x, p.y - 12 * e), null);
  const f = pageDe(ferme(10)), [croix] = f.s.ressenti.croix; assert.equal(net(f.signes.phraseSous(croix.x, croix.y)), 'Passage fermé par Azur : une part de ton corps n\'est plus reliée à ton cœur.');   // (208 b, 5) par quoi ; forme d'avant : « ici »
});
test('204 c : la flèche du cœur qui a sauté se lit de bout en bout, et le trou aussi', () => {
  const q = saut(), dit = (x, y) => net(q.au(x, y)); assert.match(dit(62, 54), /^Ton corps s'est rompu : ton cœur est passé sur le plus gros morceau, vers la droite\. Pose un Appel/); assert.equal(dit(66, 55.5), dit(62, 54)); assert.equal(q.au(62, 45), null);
  const t = pageDe(trou()); for (const x of [50, 52, 54]) assert.equal(net(t.au(x, 36)), 'Ton bras est arrivé, mais il reste un trou devant lui. Pose un Appel au milieu du trou.', `${x}`);
});
test('204 c : ce qui est mort ici se dit de même : un cœur, une rivale, un passage que tu tenais', () => {
  const dit = o => net(pageDe(lire(RACINE), { modele: m => m.ruptures.push({ x: 60, y: 45, t0: 300, ...o }) }).au(60, 45));
  assert.equal(dit({ texte: 'Ton cœur est mort ici', dit: 'La phrase du carnet.' }), 'La phrase du carnet.');
  const r = creerRessenti(), v = lire([...RACINE, ...BOUT], { evenements: [{ type: EVENEMENTS.relierTombe, a1: 3, a2: 1, a3: 52 * W + 60 }] }); r.trame(v);
  assert.equal(r.modele.ruptures.length, 1); assert.equal(r.modele.ruptures[0].dit, r.annonces().find(a => a.cle === 'relierTombe').texte);
});
test('190 e, 193 c, 205 e : un passage fermé devant moins de cinq cellules ne coupe rien : ni croix, ni phrase, et le silence ne commence pas', () => {
  const r = creerRessenti(), lignes = n => { const v = ferme(n); r.trame(v); return [r.modele.ruptures.length, r.annonces().map(a => a.cle)]; };
  for (const n of [1, 2, 4]) assert.deepEqual(lignes(n), [0, []], `${n}`);
  const s = creerRessenti(); s.trame(ferme(5)); assert.deepEqual([s.modele.ruptures.length, s.annonces().map(a => a.cle)], [1, ['rupture.passage']]);
});
test('204 c : une annonce d\'Azur parée se dit une fois, au carnet ; la carte n\'en écrit rien', () => {
  const r = creerRessenti(), v = lire(RACINE, { etrangers: segment(67, 48, 67, 57).map(([x, y]) => [x, y, 2]), evenements: [{ type: 'annonceTombee', a1: 2, a2: 52 * W + 66, a3: G.coupeEtrangere }] }); r.trame(v);
  assert.deepEqual(r.annonces().filter(a => a.cle === 'paree').map(a => net(a.texte)), ['Azur n\'a pas coupé : elle n\'a rien tranché.']);   // (203-4 ; forme d'avant : « Coupe d'Azur parée : elle n'a rien tranché. », sans que ta Lame y soit pour rien)
  const c = cameraDe(v), q = placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, muets: MUETS }); assert.deepEqual(q.etiquettes, []);
});
