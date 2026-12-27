// Décision 225 du J3 (cahier, § 0.107), lot T2b-4 ; correction demandée par le directeur au quatrième passage du test de lecture, vue à l'instant L30. Un bras coupé de ton cœur a sa croix au bout
// d'un trait orange (208 b, 3). Le mot d'un combat (« Tu perds ici : 1 s ») en couvrait la moitié ; et dans ses dix dernières secondes, la pastille de ce bras portait la flèche contre une barre, le
// signe d'un bras bloqué. Le mot ne couvre plus jamais cette croix, et la pastille porte la croix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { versEcran, versMonde } from '../src/interface/camera.js';
import { TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { lire, pageDe, toileQuiNote } from './aides/signes-206.mjs';
import { SCENES, scene } from './aides/fleche-208.mjs';
import { lireCroix, mesurerSignes, resumerSignes } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204 } from '../tools/sondes/carte-204.mjs';
import { retenu } from './aides/mots-bras.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], { orange: ORANGE, or: OR } = COULEURS_SIGNES, net = t => (t ?? '').replaceAll('\u00a0', ' '), BRANCHE = 7, TRAIT = 3;
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
const arret = (numero, cause) => ({ numero, cause, t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false });

/** Un bras dans cet état, seul : son signe, et ce que la première fois en dirait. `dite` : la cause est dite ; sinon l'écran la sait et attend. `rompu` : il est coupé à ce tic même. */
function pastille(cause, dans, dite = true, rompu = cause === 'coupe') {
  const v = lire([], { taches: [], epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), coupe = cause === 'coupe' && dite ? { ax: 57, ay: 40, x: 55, y: 42, masse: 9 } : null;
  const q = pageDe(v, { modele: m => { m.services.push(service(1, 60, 40, { dans, coupe, rompu })); if (dite) m.arrets.push(arret(1, cause)); m.causes.push(retenu(1, cause)); } }), [o] = q.signes.pose.filter(p => p.genre === 'bras');
  return { q, o, nom: o === undefined ? null : `${net(o.texte)} ${o.couleur}`, premiers: SIGNES_DITS.filter((_, k) => q.signes.premiers[k] !== null) };
}
test('225, L30 : un bras coupé de ton cœur se lit à sa croix, et son épingle ne porte ni « bloqué », ni autre chose, même dans ses dix dernières secondes', () => {
  // (décision 241 a, lot T2b-15 ; formes d'avant : une pastille à l'épingle, `barre` à L30, puis `croix` avec « Appel s'éteint : 9 s ») un seul mot par épingle, le premier vrai : « Bras coupé », à la croix de son trait
  for (const dans of [90, 140, null]) { const { o, q } = pastille('coupe', dans); assert.equal(o, undefined, `${dans}`); assert.equal(q.s.ressenti.traits[0].coupe, true, 'son trait garde sa croix'); assert.deepEqual(q.signes.pose.filter(p => p.genre === 'brasCoupe').map(p => net(p.texte)), ['Bras coupé']); }
  assert.match(net(pastille('coupe', 90).q.au(60, 40)), /Ton Appel s'éteint dans 9 s/, 'son temps est à la souris');
});
test('225, L30 : coupé sans que l\'écran l\'ait encore dit, son temps se lit s\'il s\'éteint, et jamais « bloqué » ; les autres causes laissent la place à leur compte dans leurs dix dernières secondes', () => {
  // (241 a) formes d'avant : une croix en or à 140, en orange à 90 ; et `barre`, `goutte` ou `pause` en orange pour les autres, avec leur compte
  assert.equal(pastille('coupe', 140, false).nom, null); assert.equal(pastille('coupe', 90, false).nom, `Appel s'éteint : 9 s ${ORANGE}`);
  for (const [cause, mot] of [['rivale', 'Bras bloqué'], ['mur', 'Bras bloqué'], ['plaie', 'Bras bloqué'], ['usure', 'S\'use contre Azur'], ['sucre', 'Peu de sucre'], ['dabord', 'L\'Appel 2 d\'abord']]) for (const dite of [true, false]) { assert.equal(pastille(cause, 90, dite).nom, `Appel s'éteint : 9 s ${ORANGE}`, `${cause}, ${dite}`); assert.equal(pastille(cause, 140, dite).nom, `${mot} ${OR}`, `${cause}, ${dite}`); }
});
test('225, L30 : la première fois d\'un bras coupé dit « coupé », à la croix de son trait, et jamais « bloqué »', () => {
  for (const dans of [90, null]) { const { q, premiers } = pastille('coupe', dans); assert.deepEqual(premiers, ['coupe'], `${dans} ; forme d'avant : bloque, puis coupe`); const o = q.signes.premiers[SIGNES_DITS.indexOf('coupe')]; assert.deepEqual([o.wx, o.wy], [55, 42]); }
  assert.deepEqual(pastille('rivale', 140).premiers, ['bloque']); assert.deepEqual(pastille('rivale', 90).premiers, [], '(241 a) « Appel s\'éteint : 9 s » se lit seul ; forme d\'avant : bloque');
});

/** Un combat et son mot, et un bras coupé dont la croix est en (x, y) dans le monde. */
const combat = (S, toi, { l, h, signes, tic = 301, croix = null }) => { const [x, y] = S[2], v = scene(S, [[x, y, 1]], { toi, tic }); return pageDe(v, { l, h, signes, modele: m => { if (croix !== null) m.services.push(service(1, 90, 90, { coupe: { ax: 88, ay: 90, x: croix[0], y: croix[1] } })); } }); };
const motDe = q => q.signes.pose.find(o => o.genre === 'perte');
/** Le mot est-il sur la croix, telle que la toile la reçoit ? */
function couvre(q, m) { const t = q.s.ressenti.traits.find(o => o.coupe), r = (BRANCHE + TRAIT) * Math.max(1, q.d.e); return Math.abs(m.x - t.xc) < m.l / 2 + r && Math.abs(m.y - t.yc) < m.h / 2 + r; }
test('225, L30 : le mot d\'un combat ne naît jamais sur la croix d\'un bras coupé ; il prend une autre place, aux trois tailles', () => {
  let n = 0, garde = 0;
  for (const [l, h] of TAILLES) for (const [k, S] of SCENES.entries()) for (const toi of [false, true]) {
    const sans = combat(S, toi, { l, h, signes: creerSignes() }), m = motDe(sans); if (m === undefined) continue;
    for (const dx of [-0.45, 0, 0.45]) for (const dy of [-0.5, 0.5]) { const a = versMonde(sans.camera, m.x + dx * m.l, m.y + dy * m.h), q = combat(S, toi, { l, h, signes: creerSignes(), croix: [a.x, a.y] }), o = motDe(q); n++; if (o === undefined) continue; garde++; assert.equal(couvre(q, o), false, `${l}, scène ${k}, ${toi}, ${dx}, ${dy}`); }
  }
  assert.ok(n >= 100, `${n}`); assert.ok(garde >= 0.9 * n, `il se dit encore : ${garde} sur ${n}`);
});
test('225, L30 : une croix qui naît sous le mot le chasse à la même image, sans attendre sa seconde ; elle s\'en va, il reste où il est', () => {
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), S = SCENES[1], de = (tic, croix) => combat(S, false, { l, h, signes, tic, croix }), un = de(301, null), m = { ...motDe(un) }, a = versMonde(un.camera, m.x, m.y);
    const deux = de(302, [a.x, a.y]), o = { ...motDe(deux) }; assert.ok(o.texte, `${l} : il a une autre place`); assert.equal(couvre(deux, o), false, `${l}`);
    const p = versEcran(deux.camera, a.x, a.y); assert.ok(Math.hypot(p.x - m.x, p.y - m.y) < 1, 'la croix était bien sous lui');
    const trois = motDe(de(303, null)); assert.deepEqual([Math.round(trois.x), Math.round(trois.y)], [Math.round(o.x), Math.round(o.y)], `${l} : pas de saut pour rien`);
  }
});
test('la sonde des signes compte les croix vues, celles qu\'un signe couvre et lequel, et les pastilles d\'un bras coupé qui disent « bloqué »', async () => {
  const M = await chargerEcran204(), { camera } = pageDe(lire([])), p = versEcran(camera, 55.5, 42.5), boite = (genre, x, y, l, h, o = {}) => ({ genre, x, y, l, h, ...o }), S = (o = {}) => ({ services: [service(1, 60, 40, o), service(2, 20, 20)], arrets: [], causes: [], ...o });
  const lu = (pose, m) => lireCroix(M, camera, pose, m), coupe = { ax: 57, ay: 40, x: 55, y: 42 }, R = 10;
  assert.deepEqual(lu([], S()), { vues: 0, mot: 0, couvertes: 0, signes: {}, pastilles: 0, bloques: 0 }); assert.deepEqual(lu([], S({ coupe })), { vues: 1, mot: 0, couvertes: 0, signes: {}, pastilles: 0, bloques: 0 });
  const mot = d => boite('perte', p.x + 90 + d, p.y, 180, 18); assert.equal(lu([mot(R - 1)], S({ coupe })).mot, 1, 'un pixel de la croix'); assert.equal(lu([mot(R + 1)], S({ coupe })).mot, 0, 'à côté'); assert.equal(lu([mot(0)], S()).mot, 0, 'pas de croix');
  assert.deepEqual(lu([mot(0), boite('combat', p.x, p.y, 30, 30), boite('combat', p.x + 4, p.y, 30, 30)], S({ coupe })), { vues: 1, mot: 1, couvertes: 1, signes: { perte: 1, combat: 1 }, pastilles: 0, bloques: 0 });
  // la pastille d'un bras coupé : la cause dite, ou celle que l'écran sait déjà
  const past = (nom, m) => { const q = lu([boite('bras', 9, 9, 20, 20, { numero: 1, nom })], S(m)); return [q.pastilles, q.bloques]; };
  assert.deepEqual(past('barre', { arrets: [arret(1, 'coupe')] }), [1, 1]); assert.deepEqual(past('barre', { causes: [arret(1, 'coupe')] }), [1, 1]); assert.deepEqual(past('croix', { arrets: [arret(1, 'coupe')] }), [1, 0]); assert.deepEqual(past('barre', { arrets: [arret(1, 'mur')] }), [0, 0], 'bloqué pour de bon'); assert.deepEqual(past('barre', { arrets: [arret(2, 'coupe')] }), [0, 0], 'le voisin');
  assert.deepEqual(past('barre', { arrets: [arret(1, 'mur')], causes: [arret(1, 'coupe')] }), [0, 0], 'la cause dite d\'abord');
  // le résumé, et une partie
  const T = (vues, mot, couvertes, pastilles, bloques) => ({ vues, mot, couvertes, signes: { perte: mot }, pastilles, bloques }), FL = { vives: 1, montrees: 1, touche: 1, trait: 0, perdant: 0, mots: 1, dits: 1, loin: 0 }, partie = croix => ({ plan: 'assaut', graine: 1, orphelines: 0, tailles: [{ taille: 'x', images: 1, pres: 0, sur: 0, comptes: 0, muets: 0, minutes: [], tours: [], sautent: {}, fleches: FL, croix }], bras: { arretes: 1, sans: 0, cas: [] }, passages: { tous: 0, dits: 0 }, premieres: {} });
  assert.deepEqual(resumerSignes([partie(T(90, 3, 10, 8, 4)), partie(T(10, 2, 10, 2, 1))]).tailles.x.croix, { vues: 100, mot: 5, couvertes: 20, signes: { perte: 5 }, pastilles: 10, bloques: 50 });
  assert.equal(resumerSignes([{ ...partie(null), tailles: [{ ...partie(null).tailles[0], croix: undefined }] }]).tailles.x.croix.vues, 0, 'un relevé d\'avant n\'en a pas');
  const [t] = mesurerSignes(M, 'assaut', 1, { tailles: [[1400, 966]], fin: 2400 }).tailles; assert.ok(t.croix.vues > 20, JSON.stringify(t.croix));
});
