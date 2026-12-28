// Décisions 237 (b) et 238 (d) du J3 (cahier, § 0.119 et 0.120), lot T2b-15 : la croix d'un corps coupé. Le test « qu'est-ce que c'est ? » l'a montré : à l'instant I2, la croix disait « plus relié à ton cœur »
// sur un corps d'un seul morceau, quatre secondes après que la part détachée était morte ou recousue. Elle part au même tic que la dernière cellule détachée ; tant qu'une part l'est, elle porte « Bras coupé »,
// comme celle d'un Appel. Un signe, un mot, un seul à la fois, l'Appel d'abord. Et c'est le seul signe où le joueur pose le doigt : les autres lui laissent la place.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerNoms } from '../src/interface/noms-carte.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerMots } from '../src/interface/etiquettes.js';
import { versEcran, versMonde } from '../src/interface/camera.js';
import { creerLecteur, OR_LARGEUR, TYPES_EPINGLE, CAUSES_RUPTURE, GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire as lireSignes, pageDe } from './aides/signes-206.mjs';
import { SCENES, scene } from './aides/fleche-208.mjs';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], W = 104, MOT = 'Bras coupé', CROIX = 10, { orange: ORANGE } = COULEURS_SIGNES, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');

// ---------------------------------------------------------------- la trame : un tronc, un lien d'une cellule, et la part qu'il tient
const TRONC = [...goutte(52, 52), ...segment(55, 52, 60, 52)], LIEN = [61, 52], BOUT = segment(62, 52, 70, 52);
const ordre = ({ sans = 60, reste = 240 } = {}) => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = 2; l[1] = 0; l[2] = 1; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = reste; return l; };
const lire = (tic, corps, { evenements = [], epingles = [], etrangers = [], coeurs = [{ x: 52, y: 52 }], intentionsAutres = [], ...o } = {}) => { const v = creerLecteur().lire(trameEveil({ corps, etrangers, coeurs, epingles: epingles.map(([numero, x, y]) => ({ numero, x, y, t0: 100, type: TYPES_EPINGLE.etendue })), jetons: { libres: 1 }, tic, evenements, gisements: [], taches: [], s1: { ordres: epingles.map(() => ordre()) }, j2: { ...codeAzur(corps.length, etrangers.length), intentionsAutres }, ...o })); v.revele.fill(1); return v; };
const mort = ([x, y], cause = CAUSES_RUPTURE.atrophie) => ({ type: 'rupture', a1: 1, a2: y * W + x, a3: cause }), ENTIER = [...TRONC, LIEN, ...BOUT];
/** Les trames d'avant la coupe et de la coupe. */
const COUPE = [lire(300, ENTIER), lire(301, [...TRONC, ...BOUT], { evenements: [mort(LIEN)] })];
const suivre = trames => { const r = creerRessenti(); for (const v of trames) r.trame(v); return r; }, croix = r => r.modele.ruptures.map(c => [c.x, c.y]);

test('237 b : la croix d\'une rupture part au tic même où la part qu\'elle a séparée n\'est plus : morte, ou recousue ; forme d\'avant : dix-huit secondes, quoi qu\'il arrive', () => {
  for (const [nom, corps] of [['morte', TRONC], ['recousue là', ENTIER], ['recousue ailleurs', [...TRONC, ...BOUT, ...segment(60, 53, 60, 55), ...segment(61, 55, 65, 55), ...segment(65, 53, 65, 54)]]]) {
    const r = suivre(COUPE); assert.deepEqual(croix(r), [LIEN]); for (let t = 302; t < 330; t++) r.trame(lire(t, [...TRONC, ...BOUT])); assert.deepEqual(croix(r), [LIEN], 'elle y est encore');
    r.trame(lire(330, corps)); assert.deepEqual(croix(r), [], nom);
  }
});
test('237 b : tant qu\'il en reste une cellule détachée, la croix reste, dix-huit secondes au plus ; la part rétrécit, change de forme, se casse en deux : c\'est toujours elle', () => {
  const r = suivre(COUPE); for (let k = 0; k < 8; k++) { r.trame(lire(302 + k, [...TRONC, ...BOUT.slice(k)])); assert.deepEqual(croix(r), [LIEN], `${9 - k} cellules`); }
  r.trame(lire(310, [...TRONC, BOUT[8]])); assert.equal(croix(r).length, 1, 'une seule'); r.trame(lire(311, TRONC)); assert.deepEqual(croix(r), []);
  const q = suivre(COUPE), casse = BOUT.filter((_, k) => k !== 4); q.trame(lire(302, [...TRONC, ...casse])); q.trame(lire(303, [...TRONC, ...casse.slice(4)])); assert.equal(croix(q).length, 1, 'la moitié la plus loin vit'); q.trame(lire(304, [...TRONC, LIEN, ...casse.slice(0, 4)])); assert.deepEqual(croix(q), []);
  const p = suivre(COUPE); for (let t = 302; t <= 481; t++) p.trame(lire(t, [...TRONC, ...BOUT])); assert.equal(croix(p).length, 1); p.trame(lire(482, [...TRONC, ...BOUT])); assert.deepEqual(croix(p), [], 'trois pouls');
});
test('237 b : chaque croix suit la part qu\'elle a séparée : une autre, détachée ailleurs, ne la retient pas ; deux croix, deux parts', () => {
  const HAUT = segment(52, 36, 52, 44), LIEN2 = [52, 47], TIGE = [...segment(52, 45, 52, 46), LIEN2, ...segment(52, 48, 52, 49)], tout = [...ENTIER, ...HAUT, ...TIGE];
  const r = suivre([lire(300, tout), lire(301, [...TRONC, ...BOUT, ...HAUT, ...TIGE], { evenements: [mort(LIEN)] }), lire(302, [...TRONC, ...BOUT, ...HAUT, ...TIGE.filter(c => c !== LIEN2)], { evenements: [mort(LIEN2)] })]);
  assert.deepEqual(croix(r), [LIEN, LIEN2]); r.trame(lire(303, [...TRONC, ...HAUT, ...TIGE.filter(c => c !== LIEN2)])); assert.deepEqual(croix(r), [LIEN2]); r.trame(lire(304, [...TRONC, ...TIGE.slice(3)])); assert.deepEqual(croix(r), []);
});
test('237 b : « Passage fermé » de même : la croix part quand la part est recousue ou morte ; une part qui vit d\'un second cœur est toujours détachée du tien', () => {
  const loin = segment(68, 53, 74, 53), corps = [...TRONC, ...segment(61, 52, 67, 52), ...loin], LOIN = [90, 60, 2], ferme = { etrangers: [[68, 52, 2], LOIN] }, avant = [lire(300, corps, { etrangers: [LOIN] }), lire(301, corps, { ...ferme, evenements: [{ type: 'delie', a1: 1, a2: 0, a3: loin.length }] })];
  for (const [nom, v] of [['rouvert', lire(303, corps, { etrangers: [LOIN] })], ['morte', lire(303, corps.slice(0, -loin.length), ferme)]]) { const r = suivre([...avant, lire(302, corps, ferme)]); assert.match(r.modele.ruptures[0].texte, /^Passage fermé/); r.trame(v); assert.deepEqual(croix(r), [], nom); }
  const r = suivre(COUPE); r.trame(lire(302, [...TRONC, ...BOUT], { coeurs: [{ x: 52, y: 52 }, { x: 66, y: 52, provisoire: true }] })); assert.deepEqual(croix(r), [LIEN]);
});
test('237 b et 211-6 : une croix qui ne dit pas une coupe garde sa règle : un chemin de moins reste jusqu\'à ce que la boucle soit refaite, une rivale morte trois pouls', () => {
  const r = creerRessenti(); r.trame(lire(300, ENTIER)); r.modele.ruptures.push({ x: 80, y: 60, texte: 'Azur est morte ici', t0: 300 }, { x: 60, y: 52, texte: 'Rompu ici : un chemin de moins', t0: 300, soi: true, a: 52 * W + 59, b: 52 * W + 61 });
  for (let t = 301; t < 310; t++) r.trame(lire(t, ENTIER)); assert.equal(croix(r).length, 2); for (let t = 310; t <= 481; t++) r.trame(lire(t, ENTIER)); assert.deepEqual(croix(r), []);
});

// ---------------------------------------------------------------- « Bras coupé », à la croix d'une rupture
const mots = q => q.signes.pose.filter(o => o.nom === 'mot' && net(o.texte) === MOT), pageCoupe = (o = {}, page = {}) => pageDe(lire(302, [...TRONC, ...BOUT], o), { avant: COUPE, ...page });
const surUneCroix = (q, m) => { const r = CROIX * Math.max(1, q.d.e); return [...q.s.ressenti.croix, ...q.s.ressenti.traits.filter(t => t.coupe).map(t => ({ x: t.xc, y: t.yc }))].some(c => Math.abs(m.x - c.x) < m.l / 2 + r && Math.abs(m.y - c.y) < m.h / 2 + r); };
test('238 d : la croix d\'une rupture porte « Bras coupé », le même mot, de la même couleur, que celle d\'un Appel, à côté d\'elle, aux trois tailles ; la croix partie, le mot aussi', () => {
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), q = pageCoupe({}, { l, h, signes }), [m, ...plus] = mots(q), p = versEcran(q.camera, LIEN[0] + 0.5, LIEN[1] + 0.5), e = Math.max(1, q.d.e); assert.ok(m, `${l} ; forme d'avant : une croix sans mot, lue deux fois sur quatre`); assert.equal(plus.length, 0);
    assert.equal(m.couleur, ORANGE); assert.equal(m.h, 18 * e); assert.equal(surUneCroix(q, m), false); assert.ok(Math.hypot(Math.max(0, Math.abs(m.x - p.x) - m.l / 2), Math.max(0, Math.abs(m.y - p.y) - m.h / 2)) <= 20 * e, `${l} : à côté d'elle`); assert.ok(q.N.mots.map(net).includes(MOT));
    const r = pageDe(lire(303, ENTIER), { avant: [...COUPE, lire(302, [...TRONC, ...BOUT])], l, h, signes }); assert.deepEqual(mots(r), [], `${l} : recousu`); assert.equal(r.s.ressenti.croix.length, 0);
  }
});
test('238 d et 228 a : un seul mot à la fois : la plus grosse part d\'abord, et il ne passe pas à l\'autre pour une cellule ; l\'Appel coupé passe avant elles', () => {
  const HAUT = segment(52, 24, 52, 46), LIEN2 = [52, 47], TIGE = segment(52, 48, 52, 49), LONG = segment(62, 52, 81, 52), entier = [...TRONC, LIEN, ...LONG, ...HAUT, LIEN2, ...TIGE], de = (n, o = {}) => lire(o.tic ?? 303, [...TRONC, ...TIGE, ...LONG, ...HAUT.slice(HAUT.length - n)], o);
  const avant = [lire(300, entier), lire(301, [...TRONC, ...TIGE, ...LONG, ...HAUT], { evenements: [mort(LIEN), mort(LIEN2)] })], signes = creerSignes(), la = q => { const [m, ...plus] = mots(q); assert.equal(plus.length, 0); return m.ay < versEcran(q.camera, 52, 50).y ? 'haut' : 'droite'; };
  const page = (v, o = {}) => pageDe(v, { avant, ...o }); assert.equal(page(de(23)).s.ressenti.croix.length, 2, 'deux croix'); assert.equal(la(page(de(23), { signes })), 'haut'); const r = page(de(23), { signes }).modele; assert.equal(r.ruptures.length, 2);
  // la même partie, une trame après l'autre : le ressenti garde ses croix
  const R = creerRessenti(), suite = (v, S = signes) => { R.trame(v); return la(pageDe(v, { signes: S, modele: m => { m.ruptures.length = 0; m.ruptures.push(...R.modele.ruptures); } })); }; for (const v of avant) R.trame(v);
  assert.equal(suite(de(23, { tic: 302 })), 'haut'); assert.equal(suite(de(19, { tic: 303 })), 'haut', 'dix-neuf cellules contre vingt : il reste'); assert.equal(suite(de(19, { tic: 304 }), creerSignes()), 'droite', 'sans passé, la plus grosse'); assert.equal(suite(de(12, { tic: 305 })), 'droite', 'douze');
  // un Appel posé au-delà de la plus petite, à sa droite : le mot va à sa croix, et ouvre la feuille de son épingle
  const q = page(de(23, { epingles: [[3, 92, 52]] })), [m] = mots(q); assert.equal(la(q), 'droite', 'l\'Appel d\'abord'); assert.equal(m.numero, 3);
});
test('238 d : une croix qui ne dit pas une coupe n\'a pas de mot : « Bras coupé » serait faux', () => {
  const avec = coupe => pageDe(lire(303, ENTIER), { modele: m => { m.ruptures.push({ x: 60, y: 40, texte: 'Rompu ici', dit: 'Rompu ici.', t0: 300, soi: true, masse: 9, ...(coupe ? { coupe } : {}) }); } }); assert.equal(mots(avec(true)).length, 1); assert.deepEqual(mots(avec(false)), []);
});
test('204-4 : sous la souris, le mot dit la phrase de sa croix, la même qu\'elle', () => {
  const q = pageCoupe(), [m] = mots(q), dit = 'Rompu ici : capillaire trop fin. Ce qui est au-delà n\'est plus relié à ton cœur. Pose un Appel dessus : ton corps le recoud.'; assert.equal(net(q.signes.phraseSous(m.x, m.y)), dit); assert.equal(net(q.au(...LIEN)), dit);
});
test('163 c et T2b-1b, 4 : toucher le mot, c\'est toucher la croix : la feuille de la rupture, [Relier] et [Appel ici], aux trois tailles', () => {
  const HAUT = [...segment(80, 50, 80, 57), ...segment(70, 58, 80, 58)], BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], corps = [...goutte(52, 52), ...BAS, ...HAUT], PASSAGE = segment(65, 58, 69, 58), croix0 = [67, 58];
  for (const [largeur, hauteur, genre] of [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt']]) {
    const b = banc({ notions: TOUT, largeur, hauteur, genre, monde: { corps, structures: [], epingles: [] } }), r = creerRessenti(), signes = creerSignes(), M = creerMots();
    const poser = (o = {}) => { b.trame({ corps, structures: [], epingles: [], ...o }); r.trame(b.vue); const v = pageDe(b.vue, { l: largeur, h: hauteur, signes, modele: m => { m.ruptures.length = 0; m.ruptures.push(...r.modele.ruptures); } }); M.vider(); v.signes.image(null, { vue: b.vue, camera: b.camera, d: v.d, m: v.m, s: { ...v.s, ressenti: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, muets: signes.muets, echelle: v.d.e }) }, modele: r.modele, mots: [], noter: M.noter }); b.ctl.etiquettes(null, { ressenti: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, muets: signes.muets, echelle: v.d.e }) }, M.liste); return v; };
    poser(); poser({ corps: [...corps, ...PASSAGE.filter(([x]) => x !== croix0[0])], evenements: [mort(croix0, CAUSES_RUPTURE.prelevement)] }); poser();
    const m = M.liste.find(o => net(o.texte) === MOT); assert.ok(m, `${largeur} : le mot est noté`); const p = b.ecran(croix0); assert.ok(Math.abs(m.x - p.x) > 30 || Math.abs(m.y - p.y) > 14, 'à côté de la croix'); assert.ok(Math.hypot(m.ax - p.x, m.ay - p.y) < 1, 'il nomme sa croix');
    const w = versMonde(b.camera, m.x, m.y); b.clic([w.x - 0.5, w.y - 0.5]); assert.equal(resume(b), 'feuille rupture', `${largeur}`); assert.deepEqual(b.soumis, [], 'rien ne part avant');
  }
});

// ---------------------------------------------------------------- la croix se touche : les autres signes lui laissent la place
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
/** Une croix en (x, y) dans le monde : celle d'un bras coupé, ou celle d'une rupture. */
const poserCroix = (m, genre, [x, y]) => (genre === 'bras' ? m.services.push(service(1, 90, 90, { coupe: { bout: 0, ax: 88, ay: 90, x, y, masse: 9 } })) : m.ruptures.push({ x, y, texte: 'Rompu ici', dit: 'Rompu ici.', t0: 300, soi: true, coupe: true, masse: 9 }));
const dessus = q => q.signes.pose.filter(o => surUneCroix(q, o)).map(o => o.genre);
test('237 b : la flèche d\'un combat ne naît pas sur la croix d\'un corps coupé, et la quitte à la même image si la croix naît sous elle ; elle a presque toujours une autre place', () => {
  let n = 0, garde = 0;
  for (const genre of ['bras', 'rupture']) for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) {
    const [x, y] = S[2], page = (o = {}) => pageDe(scene(S, [[x, y, 1]], { toi, tic: o.tic ?? 301 }), { l, h, signes: o.signes ?? creerSignes(), modele: m => { if (o.croix) poserCroix(m, genre, o.croix); } }), fleche = q => q.signes.pose.find(o => o.genre === 'combat'), signes = creerSignes(), un = page({ signes }), f = fleche(un); if (f === undefined) continue;
    const a = versMonde(un.camera, f.x, f.y), ici = [a.x - 0.5, a.y - 0.5], ou = `${genre}, ${l}, scène ${k}, ${toi}`; n += 2;
    for (const q of [page({ croix: ici }), page({ signes, tic: 302, croix: ici })]) { assert.deepEqual(dessus(q), [], `${ou} ; forme d'avant : la flèche dessus`); if (fleche(q) !== undefined) garde++; }
  }
  assert.ok(n >= 60, `${n}`); assert.ok(garde >= 0.85 * n, `${garde} sur ${n}`);
});
test('237 b et 219 d : l\'épingle bleue d\'Azur ne se pose pas sur la croix ; elle se tait, son mot reste à la souris ; plus loin, elle est là', () => {
  const ORDRE = [2, G.appelEtendue, 60, 40, 0, -1], v = lireSignes([], { taches: [], gisements: [], j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [ORDRE] } });
  for (const genre of ['bras', 'rupture']) for (const [l, h] of TAILLES) {
    const page = croix0 => pageDe(v, { l, h, modele: m => { if (croix0) poserCroix(m, genre, croix0); } }), ordres = q => q.signes.pose.filter(o => o.genre === 'ordreAzur'), nue = page(null), [o] = ordres(nue); assert.ok(o); const c = nue.camera.echelle;
    const q = page([60, 40 - (o.h - 4) / c]); assert.deepEqual(dessus(q), [], `${genre}, ${l}`); assert.match(net(q.signes.phraseSous(o.ax, o.ay)), /Azur/); assert.equal(ordres(page([60 + (o.l / 2 + 14 * Math.max(1, nue.d.e)) / c, 40])).length, 1, `${genre}, ${l} : à côté, les deux`);
  }
});
test('228 c et 237 b : le nom d\'une structure ne se pose pas non plus sur la croix d\'une rupture', () => {
  const v = lire(300, ENTIER), q = pageDe(v), N = creerNoms(), etat = croix0 => ({ scene: { coeurs: [], azur: null, ressenti: { traits: [], croix: croix0 } }, marques: [], contacts: { n: 0, t: [] }, mots: null, textes: 0, e: 1 }), p = versEcran(q.camera, 70, 30), b = { x: p.x, y: p.y, l: 60, h: 20 };
  assert.equal(N.lire(v, q.camera, etat([]), null).libre(b, 70, 30), true); assert.equal(N.lire(v, q.camera, etat([{ x: p.x + 65, y: p.y + 10 }]), null).libre(b, 70, 30), false); assert.equal(N.lire(v, q.camera, etat([{ x: p.x + 75, y: p.y + 10 }]), null).libre(b, 70, 30), true);
});

// ---------------------------------------------------------------- la vérité des croix, lue dans le monde
test('237 b : dans une vraie partie, aucune croix d\'un corps coupé n\'est périmée : la part qu\'elle a séparée est encore là, détachée, à chaque tic', async () => {
  const { mesurerCroix, resumerCroix } = await import('../tools/sondes/croix-237.mjs'), p = await mesurerCroix('assaut', 8, 1900), { genres } = resumerCroix([p]), G_ = ['rupture', 'passage'].map(g => genres[g]).filter(g => g !== undefined);
  assert.ok(G_.reduce((n, g) => n + g.croix, 0) >= 4, JSON.stringify(genres)); assert.deepEqual(G_.map(g => g.perimees), G_.map(() => 0), JSON.stringify(genres));
});
