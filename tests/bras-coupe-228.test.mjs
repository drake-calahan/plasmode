// Décision 228 (a, b et d) du J3 (cahier, § 0.110), lot T2b-4 : ce que le quatrième passage du test de lecture a montré. À L30 et L31, huit lecteurs sur huit ont lu « bloqué » pour un bras coupé
// de ton cœur : la carte écrit maintenant « Bras coupé » à sa croix, un seul à la fois, celui de la plus grosse part ; la coupe d'Azur passe avant lui, le mot du combat après. À L35, le mot
// « vide » avait disparu du flocon sous le cœur : il revient partout où la carte d'avant l'écrivait. L'épingle bleue s'expliquait déjà ; le cercle bleu en tirets a sa première fois.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SIGNES from '../src/interface/signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { SIGNES_DITS, creerPremieres } from '../src/interface/premieres.js';
import { LEGENDE_SIGNES } from '../src/interface/textes/signes.js';
import { creerFils } from '../src/interface/fil-coupe.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { versEcran, versMonde } from '../src/interface/camera.js';
import { poserRuban } from '../src/interface/trace-ordres.js';
import { creerLecteur, OR_LARGEUR, TYPES_EPINGLE, GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire as lireSignes, pageDe, cameraDe } from './aides/signes-206.mjs';
import { SCENES, scene } from './aides/fleche-208.mjs';
import { lireCoupes } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204 } from '../tools/sondes/carte-204.mjs';

const { creerSignes, COULEURS_SIGNES, MUETS, PRES_SIGNE, TEXTES_MAX } = SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]], { orange: ORANGE } = COULEURS_SIGNES, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const MOT = 'Bras coupé', CROIX = 10, rang = cle => SIGNES_DITS.indexOf(cle), PHRASE = 'Ce bras est coupé de ton cœur. Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.';

// ---------------------------------------------------------------- la trame : un tronc, et une ou plusieurs parts que rien n'y relie
const TRONC = [...goutte(52, 52), ...segment(55, 52, 60, 52)], BOUT = segment(63, 52, 70, 52), LIEN = segment(61, 52, 62, 52);
const ordre = ({ sans = 60, reste = 240, o = 2 } = {}) => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = o; l[1] = 0; l[2] = 1; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = reste; return l; };
/** Des Appels `[numero, x, y]`, chacun au bout de sa part ; `parts` : leurs cellules. */
const lire = ({ parts = [BOUT], epingles = [[3, 80, 52]], tic = 300, o = {} } = {}) => { const corps = [...TRONC, ...parts.flat()]; return creerLecteur().lire(trameEveil({ corps, epingles: epingles.map(([numero, x, y]) => ({ numero, x, y, t0: 100, type: TYPES_EPINGLE.etendue })), jetons: { libres: 1 }, tic, gisements: [], taches: [], s1: { ordres: epingles.map(() => ordre(o)) }, j2: codeAzur(corps.length, 0) })); };
const mots = q => q.signes.pose.filter(m => m.genre === 'brasCoupe'), croixDe = (q, k = 0) => q.s.ressenti.traits.filter(t => t.coupe)[k];
const surLaCroix = (q, m, t) => { const r = CROIX * Math.max(1, q.d.e); return Math.abs(m.x - t.xc) < m.l / 2 + r && Math.abs(m.y - t.yc) < m.h / 2 + r; };

test('228 a : à la croix d\'un bras coupé de ton cœur, la carte écrit « Bras coupé », du même corps et de la même couleur que le mot d\'un combat, aux trois tailles', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(lire(), { l, h }), [m, ...plus] = mots(q), t = croixDe(q); assert.ok(m, `${l} ; forme d'avant : la croix seule, lue « bloqué » par huit lecteurs sur huit`); assert.equal(plus.length, 0);
    assert.equal(net(m.texte), MOT); assert.equal(m.couleur, ORANGE); assert.ok(q.N.mots.map(net).includes(MOT)); assert.equal(m.h, 18 * Math.max(1, q.d.e));
    assert.equal(surLaCroix(q, m, t), false, `${l} : il ne couvre pas sa croix`); const e = Math.max(1, q.d.e), loin = Math.hypot(Math.max(0, Math.abs(m.x - t.xc) - m.l / 2), Math.max(0, Math.abs(m.y - t.yc) - m.h / 2)); assert.ok(loin <= 20 * e, `${l} : à côté d'elle, ${loin}`);
  }
});
test('228 a : un seul à la fois, celui de la plus grosse part ; les autres gardent leur croix ; il ne passe pas à une autre pour une cellule de plus', () => {
  const A = segment(52, 63, 52, 66), B = segment(63, 52, 74, 52), epingles = [[3, 52, 76], [4, 84, 52]], signes = creerSignes(), un = pageDe(lire({ parts: [A, B], epingles }), { signes });
  assert.equal(un.s.ressenti.traits.filter(t => t.coupe).length, 2, 'deux croix'); const [m, ...plus] = mots(un); assert.equal(plus.length, 0, 'un seul mot'); const p = versEcran(un.camera, 61.5, 52.5); assert.ok(Math.hypot(m.ax - p.x, m.ay - p.y) < 2.1 * un.camera.echelle, 'à la croix de la grosse');
  // la part A gagne : à peine plus grosse, le mot reste où il est ; bien plus grosse, il y va
  const de = (n, tic) => mots(pageDe(lire({ parts: [segment(52, 63, 52, 62 + n), B], epingles, tic }), { signes, avant: [] }))[0];
  assert.equal(de(13, 320).cle, m.cle, 'treize cellules contre douze'); assert.notEqual(de(13, 320).cle, undefined); assert.notEqual(de(24, 340).cle, m.cle, 'le double');
  // de deux parts égales, la première épingle
  const egal = mots(pageDe(lire({ parts: [segment(52, 63, 52, 74), segment(63, 52, 74, 52)], epingles }), {}))[0]; assert.ok(egal.ay > versEcran(un.camera, 52, 60).y, 'la première des feuilles');
});
test('228 a : la grosseur d\'une part est sa matière, comptée sur elle seule', () => {
  const f = (parts, x, y) => creerFils().de(lire({ parts }), 3, x, y, []); assert.ok(f([BOUT], 80, 52).masse > 0); const seule = f([BOUT], 80, 52).masse, deux = f([BOUT, segment(52, 63, 52, 90)], 80, 52).masse; assert.equal(deux, seule, 'ni l\'autre part, ni le tronc');
  assert.ok(Math.abs(f([segment(63, 52, 78, 52)], 80, 52).masse / seule - 2) < 0.01, 'deux fois plus de cellules');
});
test('228 a : le mot est vrai ou n\'est pas là : le bras se recoud, il s\'en va à la même trame, quand l\'écran, lui, dit encore la cause', () => {
  const signes = creerSignes(), avant = [300, 310, 320, 330].map(tic => lire({ tic, o: { sans: tic - 240 } })), q = pageDe(avant[3], { signes, avant: avant.slice(0, 3) }); assert.equal(mots(q).length, 1);
  const recousu = lire({ tic: 331, parts: [LIEN, BOUT], o: { sans: 0 } }), r = pageDe(recousu, { signes, avant }); assert.equal(r.modele.arrets[0]?.cause, 'coupe', 'l\'écran tient sa cause un moment (187 a)'); assert.deepEqual(mots(r), []); assert.ok(!r.N.mots.map(net).includes(MOT));
  // et un bras relié, ou une part sans épingle, n'en ont pas
  assert.deepEqual(mots(pageDe(lire({ parts: [LIEN, BOUT] }))), []); assert.deepEqual(mots(pageDe(lire({ epingles: [[3, 52, 40]] }))), []);
});
test('228 a : le mot vaut pour toute part détachée, même petite, plus près de l\'épingle que ton corps par le chemin et en cases', () => {
  // vu dans une vraie partie (vivres, graine 4) : une cellule détachée, à 22 cases de l'épingle ; le corps relié, à 21 ; l'écran compte une diagonale 7/5 et la trouvait plus proche. (L31 du quatrième
  // passage : une part de trois cellules ; forme écrite d'abord ici : cinq cellules au moins, et L31 n'aurait pas eu son mot)
  const n = k => mots(pageDe(lire({ parts: [segment(63, 52, 62 + k, 52)] }))).length; assert.deepEqual([1, 3, 5, 8].map(n), [1, 1, 1, 1]);
  // le bout de ton corps est à 12 cases, toutes en diagonale (84 pour la règle) ; la part, droite, à 13 (65), puis à 11 : seule la seconde est plus près de l'épingle aussi en cases
  const loin = d => mots(pageDe(lire({ parts: [segment(72, 64 + d, 72, 71 + d)], epingles: [[3, 72, 64]] }))).length; assert.deepEqual([loin(13), loin(11)], [0, 1]);
  // le jalon suivant d'une Route garde le numéro de l'épingle : ses cases se comptent de nouveau. Et deux épingles au bout du même bras ont chacune leur croix
  const suite = [[300, 64], [310, 92], [320, 92], [330, 92]].map(([tic, y]) => lire({ tic, parts: [segment(72, 77, 72, 84)], epingles: [[3, 72, y]] })); assert.equal(mots(pageDe(suite[0])).length, 0); assert.equal(mots(pageDe(suite[3], { avant: suite.slice(0, 3) })).length, 1);
  assert.equal(pageDe(lire({ epingles: [[3, 80, 52], [4, 78, 58]] })).s.ressenti.traits.filter(t => t.coupe).length, 2);
});
test('228 a : une croix hors de l\'écran, ou sous un panneau, n\'a pas de mot : il va à la suivante', () => {
  const v = lire({ parts: [segment(52, 63, 52, 67), BOUT], epingles: [[3, 52, 76], [4, 80, 52]] }), q = pageDe(v), p = versEcran(q.camera, 61.5, 52.5), cache = { x: p.x - 40, y: p.y - 40, l: 80, h: 80 }, r = pageDe(v, { boites: [cache] });
  assert.ok(mots(q)[0].ax > versEcran(q.camera, 56, 52).x, 'la grosse part'); assert.ok(Math.abs(mots(r)[0].ax - versEcran(q.camera, 52.5, 60).x) < 2 * q.camera.echelle, 'l\'autre');
  const pres = cadre => mots(pageDe(v, { cadre })); assert.equal(pres({ cx: 52, cy: 66, rayon: 5 }).length, 1); assert.deepEqual(pres({ cx: 20, cy: 20, rayon: 8 }), []);
});
test('204-4 et 163 c : sous la souris, le mot dit la phrase de son bras ; au toucher, il ouvre la feuille de son épingle, et non d\'une voisine', () => {
  const q = pageDe(lire({ parts: [BOUT], epingles: [[4, 61, 60], [3, 80, 52]] })), [m] = mots(q); assert.equal(net(q.signes.phraseSous(m.x, m.y)).replace(/^Épingle \d\. /, ''), PHRASE); assert.equal(SUJETS.brasCoupe, 'epingle');
  const L = []; q.signes.image(null, { vue: q.vue, camera: q.camera, d: q.d, m: q.m, s: q.s, modele: q.modele, mots: [], noter: (...a) => L.push(a.map(o => (o !== null && typeof o === 'object' ? { ...o } : o))) }); const [, , , , , , o] = L.find(a => a[0] === 'brasCoupe'), p = versEcran(q.camera, 80.5, 52.5); assert.ok(Math.hypot(o.x - p.x, o.y - p.y) < 1, `${o.x}, ${o.y}`);
});

// ---------------------------------------------------------------- l'ordre des places
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, rompu: false, ...o });
/** Un combat et son mot ; `croix` : celle d'un bras coupé, en (x, y) dans le monde ; `dit` : le bras l'est en ce moment. */
const combat = (S, toi, { l = 1400, h = 966, signes = creerSignes(), tic = 301, croix = null, dit = true } = {}) => { const [x, y] = S[2], v = scene(S, [[x, y, 1]], { toi, tic }); return pageDe(v, { l, h, signes, modele: m => { if (croix !== null) m.services.push(service(1, 90, 90, { rompu: dit, coupe: { bout: 0, ax: 88, ay: 90, x: croix[0], y: croix[1], masse: 9 } })); } }); };
const duCombat = q => q.signes.pose.find(o => o.genre === 'perte'), sur = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
test('228 a : « Bras coupé » passe avant le mot du combat : près d\'un contact, un seul texte s\'écrit, et c\'est lui ; l\'autre va plus loin, un trait l\'y tient, ou il se tait', () => {
  let n = 0, loin = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) {
    const [x, y] = S[2], sans = combat(S, toi, { l, h }), avant = duCombat(sans); if (avant === undefined || !avant.proche) continue;
    const signes = creerSignes(); combat(S, toi, { l, h, signes }); const q = combat(S, toi, { l, h, signes, tic: 302, croix: [x + 4, y + 3] }), [m] = mots(q), o = duCombat(q), ou = `${l}, scène ${k}, ${toi}`; n++;
    assert.ok(m, ou); assert.equal(surLaCroix(q, m, croixDe(q)), false, ou); if (o !== undefined) { assert.equal(sur(m, o), false, `${ou} : l'un sur l'autre`); assert.equal(surLaCroix(q, o, croixDe(q)), false, ou); }
    if (m.proche) { assert.ok(o === undefined || !o.proche, `${ou} : deux textes près du contact`); loin++; }
    // il n'est plus coupé : le combat garde son mot
    const r = combat(S, toi, { l, h, signes, tic: 303, croix: [x + 4, y + 3], dit: false }); assert.deepEqual(mots(r), [], ou);
  }
  assert.ok(n >= 12, `${n}`); assert.ok(loin >= n / 2, `${loin} sur ${n}`);
});
test('228 a : loin de tout contact, chacun a sa place ; et « Bras coupé » qui naît sous le mot du combat le chasse à la même image', () => {
  for (const [l, h] of TAILLES) {
    const S = SCENES[1], [x, y] = S[2], loin = combat(S, false, { l, h, croix: [x, y + 26] }); assert.equal(mots(loin).length, 1, `${l}`); assert.deepEqual([duCombat(loin).x, duCombat(loin).y], [duCombat(combat(S, false, { l, h })).x, duCombat(combat(S, false, { l, h })).y], `${l} : le mot du combat reste à sa flèche`);
    const signes = creerSignes(), un = combat(S, false, { l, h, signes }), m = { ...duCombat(un) }, e = Math.max(1, un.d.e), a = versMonde(un.camera, m.x - m.l / 2 - 24 * e, m.y), deux = combat(S, false, { l, h, signes, tic: 302, croix: [a.x - 0.5, a.y - 0.5] }), [b] = mots(deux), o = duCombat(deux);
    assert.ok(b, `${l}`); if (o !== undefined) { assert.equal(sur(b, o), false, `${l}`); assert.equal(surLaCroix(deux, o, croixDe(deux)), false, `${l}`); }
  }
});
test('228 a : la coupe d\'Azur passe avant « Bras coupé » : près du contact, sa phrase s\'écrit, et lui va plus loin ; jamais plus de trois textes', () => {
  for (const [l, h] of TAILLES) {
    const j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 66 && y === 52 ? 1 : 0), intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 350]] }, page = croix => pageDe(lireSignes([], { tic: 300, taches: [], j2 }), { l, h, modele: m => { if (croix) m.services.push(service(1, 40, 30, { rompu: true, coupe: { bout: 0, ax: 42, ay: 31, x: 62, y: 57, masse: 9 } })); } });
    const sans = page(false), q = page(true), C = p => p.signes.pose.find(o => o.genre === 'coupeAzur'); assert.ok(C(sans)?.texte, `${l}`); assert.deepEqual([C(q).texte, Math.round(C(q).x), Math.round(C(q).y)], [C(sans).texte, Math.round(C(sans).x), Math.round(C(sans).y)], `${l} : elle ne bouge pas`);
    const T = q.signes.pose.filter(o => o.texte !== null); assert.ok(T.length <= TEXTES_MAX); if (C(q).proche) assert.equal(T.filter(o => o.proche).length, 1, `${l} : un seul texte à moins de ${PRES_SIGNE} cases`); for (const m of mots(q)) for (const o of T) if (o !== m) assert.equal(sur(m, o), false, `${l}`);
  }
});

// ---------------------------------------------------------------- la vérité du mot, lue dans le monde
test('228 a : la sonde compte les images où le mot se dit, deux fois, loin de sa croix ou sur une croix, et celles où le monde dit le contraire', async () => {
  const M = await chargerEcran204(), { camera } = pageDe(lire()), p = versEcran(camera, 62, 52.5), mot = (dx, dy, o = {}) => ({ genre: 'brasCoupe', numero: 1, ax: p.x, ay: p.y, x: p.x + dx, y: p.y + dy, l: 90, h: 18, ...o }), S = { services: [service(1, 80, 52, { rompu: true, coupe: { x: 61.5, y: 52 } })] };
  const lu = (L, m = () => ({ relie: false }), s = S) => { const { la, dits, deux, loin, sur: s1, faux, decale } = lireCoupes(M, camera, L, s, m); return [la, dits, deux, loin, s1, faux, decale]; };
  assert.deepEqual(lu([]), [1, 0, 0, 0, 0, 0, 0]); assert.deepEqual(lu([], undefined, { services: [service(1, 80, 52)] }), [0, 0, 0, 0, 0, 0, 0]); assert.deepEqual(lu([mot(60, 0)]), [1, 1, 0, 0, 0, 0, 0]); assert.deepEqual(lu([mot(60, 0), mot(-60, 0)]), [1, 1, 1, 0, 0, 0, 0]);
  assert.deepEqual(lu([mot(120, 0)]), [1, 1, 0, 1, 0, 0, 0], 'au bout d\'un trait'); assert.deepEqual(lu([mot(50, 0)]), [1, 1, 0, 0, 1, 0, 0], 'sur sa croix'); assert.deepEqual(lu([mot(60, 0)], () => ({ relie: true })), [1, 1, 0, 0, 0, 1, 0], 'relié, dans le monde'); assert.deepEqual(lu([mot(60, 0)], () => null), [1, 1, 0, 0, 0, 0, 1], 'le monde est ailleurs');
});

// ---------------------------------------------------------------- (b) le mot « vide »
test('228 b : un flocon vide porte son mot, partout où la carte d\'avant l\'écrivait, sous ton cœur aussi ; aucun signe ne s\'y pose', () => {
  assert.equal(MUETS.has('vide'), false, 'forme d\'avant (206) : son cercle en tirets le disait seul, et ton cœur le cache');
  const gisements = [{ numero: 0, x: 40, y: 30, reste: 0, resteInitial: 180 }, { numero: 1, x: 52, y: 52, reste: 0, resteInitial: 180 }, { numero: 2, x: 80, y: 60, reste: 90, resteInitial: 180 }, { numero: 3, x: 63, y: 56, reste: 0, resteInitial: 180 }];
  for (const [l, h] of TAILLES) {
    const v = lireSignes([[66, 52, 1]], { gisements, tic: 301, epingles: [{ numero: 1, x: 40, y: 30, t0: 100 }] }), q = pageDe(v, { l, h }), c = cameraDe(v, l, h), avant = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, c, { largeur: l, hauteur: h, echelle: q.d.e, u1: q.d.u1 === true, ressenti: creerRessenti().modele });
    const boites = s => s.vides.map(w => [w.texte, Math.round(w.x), Math.round(w.y)]); assert.deepEqual(boites(q.s), boites(avant), `${l}`); assert.equal(q.s.vides.length, 2, `${l} : ni le plein, ni celui dont l'épingle cache le mot`);
    for (const o of q.signes.pose) for (const w of q.s.vides) assert.equal(sur(o.genre === 'combat' ? { ...o, l: 0.7 * o.l, h: 0.7 * o.h } : o, w), false, `${l} : ${o.genre} sur « vide »`);
  }
  // au téléphone, le mot est plus large que son flocon : le mot du combat ne s'y pose pas non plus. Et trois flocons vides ne le font pas taire : « vide » est le dessin du flocon, pas un texte de plus
  let n = 0; for (let y = 40; y <= 46; y += 2) for (let x = 68; x <= 78; x += 2) { const q = pageDe(lireSignes([[66, 52, 1]], { gisements: [{ numero: 0, x, y, reste: 0, resteInitial: 180 }], tic: 301 }), { l: 390, h: 844 }), o = duCombat(q); if (o === undefined || q.s.vides.length === 0) continue; n++; assert.equal(sur(o, q.s.vides[0]), false, `${x}, ${y}`); }
  assert.ok(n >= 20, `${n}`); const trois = pageDe(lireSignes([[66, 52, 1]], { gisements: [[40, 30], [40, 74], [84, 74]].map(([x, y], numero) => ({ numero, x, y, reste: 0, resteInitial: 180 })), tic: 301 })); assert.equal(trois.s.vides.length, 3); assert.ok(duCombat(trois)?.texte);
});

// ---------------------------------------------------------------- (d) l'épingle bleue et le cercle bleu en tirets s'expliquent
const premiersDe = q => SIGNES_DITS.filter((_, k) => q.signes.premiers[k] !== null);
test('228 d : l\'épingle bleue avait déjà sa première fois et sa phrase au toucher, à toute heure (219 d) : l\'essai le prouve, rien ne s\'y ajoute', () => {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [[2, G.appelEtendue, 80, 30, 0, -1]] }, q = pageDe(lireSignes([], { taches: [], gisements: [], s1: { vivres: [-1, -1, 60, 32, 0, 0] }, j2 })), o = q.signes.premiers[rang('ordreAzur')]; assert.ok(o); const dit = net(q.signes.phraseDuSigne(o)); assert.match(dit, /^Appel d'Azur\./);
  assert.equal(net(q.signes.phraseSous(o.x, o.y)), dit); assert.equal(net(q.au(80, 30)), dit); assert.equal(LEGENDE_SIGNES.find(s => s.cle === 'ordreAzur').dit, 'une rivale envoie son corps ici.');
  const P = creerPremieres(); for (let t = 0; t <= 20; t++) P.trame(300 + t, 30 + t / 10, q.signes); assert.deepEqual([P.bulle()?.titre, `Appel d'Azur. ${net(P.bulle()?.texte)}`], ['Ordre d\'Azur', dit], '(refondu, décision 254 b 7, lot T2b-20 : le titre nomme la chose, la bulle ne la redit pas. Forme d\'avant : « Épingle bleue », et la phrase entière)'); const Q = creerPremieres({ vus: 1 << rang('ordreAzur') }); for (let t = 0; t <= 20; t++) Q.trame(300 + t, 30 + t / 10, q.signes); assert.equal(Q.bulle(), null, 'une fois ; au toucher, toujours'); assert.equal(net(q.au(80, 30)), dit);
});
// (décision 232 d, lot T2b-13) forme d'avant : « Cercle bleu en tirets », le même que celui de son départ ; « Cœur d'Azur. Vu ici pour la dernière fois. » ; ses coins autour de l'anneau. C'est son losange au cœur, évidé, et la phrase dit depuis combien de secondes
test('228 d, 232 d : son cœur vu plus tôt a sa première fois ; la même phrase au toucher, à toute heure', () => {
  assert.equal(rang('coeurPerdu'), 17, '(refondu, réunion avec T2b-10 : le filet de 218 b vient après lui ; forme d\'avant : le dernier de dix-huit) un signe neuf va à la fin'); assert.deepEqual(SIGNES_DITS.slice(18), ['repas', 'mur', 'grise', 'plaie'], '(refondu, décision 260 d : la plaie d\'une coupe ; décision 249 c, T2b-19 : la pierre grise et la chair sombre viennent après ; forme d\'avant : [\'repas\'])'); const L = LEGENDE_SIGNES.find(s => s.cle === 'coeurPerdu'); assert.equal(L.nom, 'Cœur creux dans un losange'); assert.match(L.dit, /plus en vue/); assert.equal(L.notion, 'poussee');
  for (const [l, h] of TAILLES) {
    const v = lireSignes([], { taches: [] }), ou = 60 * v.W + 84, q = pageDe(v, { l, h, coeurPerdu: ou, vuAu: v.tic - 240 }), o = q.signes.premiers[rang('coeurPerdu')]; assert.equal(q.s.azur.perdu, true); assert.ok(o, `${l}`); assert.deepEqual([o.wx, o.wy], [84, 60]);
    const dit = net(q.signes.phraseDuSigne(o)); assert.match(dit, /^Cœur d'Azur\. Vu ici il y a 24 s\./); assert.equal(net(q.au(84, 60)), dit, `${l} : au toucher`); assert.ok(!premiersDe(pageDe(v, { l, h })).includes('coeurPerdu'), `${l} : jamais vu, pas de phrase`);
    const b = pageDe(v, { l, h, coeurPerdu: ou, vuAu: v.tic - 240, bulle: { id: 'signe-coeurPerdu', titre: L.nom, texte: dit, partante: false, signe: rang('coeurPerdu'), ancre: { genre: 'monde', x: 84, y: 60, place: null } } }), T = b.N.traits.filter(t => t.couleur === COULEURS_SIGNES.creme && t.n === 4); assert.equal(T.length, 1, `${l} : ses coins autour de lui`);
    const X = T[0].chemins.flat().map(p => p[0]); const [k] = b.signes.pose.filter(m => m.genre === 'coeurPerdu'); assert.ok(Math.min(...X) < k.x - k.demi && Math.max(...X) > k.x + k.demi, `${l} : (décision 238 a) il est un signe ; forme d'avant : tracé avec la carte, là même sous un bouton`);
  }
});
// (réunion avec T2b-10, décision 227 : un mot ne se fait jamais barrer par un signe) « Coupe », le mot du trait que tu traces, est écrit sous les signes : il se met hors du fil qui tient « Bras coupé », et de la croix
test('227 et 228 a : le mot du trait que tu traces se met hors de « Bras coupé », du fil qui l\'y tient et de la croix du bras, aux trois tailles, le doigt n\'importe où autour', () => {
  const touche = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2; let fils = 0, changes = 0;
  for (const [l, h] of TAILLES) for (const serre of [false, true]) {
    const t = croixDe(pageDe(lire(), { l, h })), g = 16, B = (x, y, a, b) => ({ x, y, l: a, h: b }), autour = [B(t.xc - 70, t.yc - 30, 70 - g, 60), B(t.xc + g, t.yc - 30, 70 - g, 60), B(t.xc - g, t.yc - 30, 2 * g, 30 - g), B(t.xc - g, t.yc + g, 2 * g, 30 - g)];
    const q = pageDe(lire(), { l, h, boites: serre ? autour : [] }), [m] = mots(q); assert.ok(m, `${l}`); const e = Math.max(1, q.d.e), croix = { x: t.xc, y: t.yc, l: 2 * CROIX * e, h: 2 * CROIX * e };
    // le fil, comme la toile l'a tracé : le segment qui part de la croix et finit au bord du mot
    const lien = q.N.traits.filter(k => k.couleur === ORANGE).flatMap(k => k.chemins ?? []).find(c => c.length === 2 && Math.abs(Math.hypot(c[0][0] - m.ax, c[0][1] - m.ay) - CROIX * e) < 0.5); assert.equal(lien !== undefined, serre, `${l}, ${serre}`); if (serre) fils++;
    const surLeFil = r => { if (lien === undefined) return false; for (let k = 0; k <= 60; k++) if (touche({ x: lien[0][0] + (lien[1][0] - lien[0][0]) * k / 60, y: lien[0][1] + (lien[1][1] - lien[0][1]) * k / 60, l: 2, h: 2 }, r)) return true; return false; };
    const barre = r => touche(m, r) || touche(croix, r) || surLeFil(r), prises = q.signes.prises([]);
    for (let a = 0; a < 16; a++) for (const r of [10, 30, 60]) {
      const x1 = m.ax + r * Math.cos(a * Math.PI / 8), y1 = m.ay + r * Math.sin(a * Math.PI / 8), pose = eviter => poserRuban({ x: 0, y: 0, l: 48, h: 20 }, { x0: x1 - 40, y0: y1, x1, y1 }, 28, l, h, eviter), r1 = pose(prises); assert.ok(!barre(r1), `${l}, ${serre}, ${a}, ${r}`); if (barre(pose([]))) changes++;
    }
  }
  assert.equal(fils, 3); assert.ok(changes > 20, `${changes}`);
});
// (décision 235, vu sur la vraie page à 823 px : la flèche d'un combat était posée sur « Coupe ») la flèche, là où elle est tracée, et l'épingle d'Azur, de sa pointe à sa tête
test('235 : le mot du trait que tu traces se met hors des flèches d\'un combat et de l\'épingle d\'Azur, aux trois tailles', () => {
  const touche = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2, dans = (p, r) => p.x >= r.x - 0.1 && p.x <= r.x + r.l + 0.1 && p.y >= r.y - 0.1 && p.y <= r.y + r.h + 0.1;
  const jeu = (o, l, h) => pageDe(lireSignes([[66, 52, 1]], { taches: [], gisements: [], j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (a, b) => (a === 66 && b === 52 ? 1 : 0), ...o } }), { l, h }); let fleches = 0, epingles = 0;
  for (const [l, h] of TAILLES) for (const [genre, o] of [['combat', {}], ['ordreAzur', { intentionsAutres: [[2, G.appelEtendue, 60, 40, 0, -1]] }]]) {
    const q = jeu(o, l, h), prises = q.signes.prises([]), S = q.signes.pose.filter(s => s.genre === genre); assert.ok(S.length > 0, `${genre}, ${l}`);
    for (const s of S) {
      const e = Math.max(1, q.d.e), c = genre === 'combat' ? Array.from({ length: 11 }, (_, k) => ({ x: s.tx + (k / 5 - 1) * s.r * Math.cos(s.angle), y: s.ty + (k / 5 - 1) * s.r * Math.sin(s.angle) })) : Array.from({ length: 11 }, (_, k) => ({ x: s.ax, y: s.ay + Math.sign(s.dy) * s.h * k / 10 }));
      for (const p of c) assert.ok(prises.some(r => dans(p, r)), `${genre}, ${l} : ${JSON.stringify(p)}`); if (genre === 'combat') fleches++; else epingles++;
      const corps = { x: c[5].x, y: c[5].y, l: 8 * e, h: 8 * e }, mot = eviter => poserRuban({ x: 0, y: 0, l: 48, h: 20 }, { genre: 'lame', x0: c[5].x - 60, y0: c[5].y + 28, x1: c[5].x, y1: c[5].y + 28 }, 28, l, h, eviter); assert.ok(touche(mot([]), corps)); assert.ok(!touche(mot(prises), corps), `${genre}, ${l}`);
    }
  }
  assert.ok(fleches >= 3 && epingles === 3, `${fleches}, ${epingles}`);
});
