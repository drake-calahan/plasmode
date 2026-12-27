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

const TAILLES = [[1400, 966], [823, 707], [390, 844]], { orange: ORANGE, or: OR } = COULEURS_SIGNES, net = t => (t ?? '').replaceAll('\u00a0', ' '), BRANCHE = 7, TRAIT = 3;
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
const arret = (numero, cause) => ({ numero, cause, t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false });

/** Un bras dans cet état, seul : sa pastille, et ce que la première fois en dirait. `dite` : la cause est dite ; sinon l'écran la sait et attend. */
function pastille(cause, dans, dite = true) {
  const v = lire([], { epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), coupe = cause === 'coupe' ? { ax: 57, ay: 40, x: 55, y: 42 } : null;
  const q = pageDe(v, { modele: m => { m.services.push(service(1, 60, 40, { dans, coupe })); (dite ? m.arrets : m.causes ??= []).push(arret(1, cause)); } }), [o] = q.signes.pose.filter(p => p.genre === 'bras');
  return { q, o, nom: o === undefined ? null : `${o.nom} ${o.couleur}`, premiers: SIGNES_DITS.filter((_, k) => q.signes.premiers[k] !== null) };
}
test('225, L30 : la pastille d\'un bras coupé de ton cœur porte la croix, celle de son trait, et jamais la flèche contre une barre', () => {
  assert.equal(typeof DESSINS.croix, 'function', 'deux traits croisés'); const { o, q, nom } = pastille('coupe', 90);
  assert.equal(nom, `croix ${ORANGE}`, 'forme d\'avant : `barre`, le signe d\'un bras bloqué'); assert.equal(net(o.texte), 'Appel s\'éteint : 9 s'); assert.equal(q.s.ressenti.traits[0].coupe, true, 'et son trait garde la sienne');
  // la même croix que celle du trait : deux diagonales
  const { c, N } = toileQuiNote(); c.scale = () => {}; DESSINS.croix(c); c.stroke(); const [a, b] = N.traits.at(-1).chemins; assert.equal(N.traits.at(-1).chemins.length, 2);
  for (const [[x0, y0], [x1, y1]] of [a, b]) { assert.equal(Math.abs(x1 - x0), Math.abs(y1 - y0)); assert.deepEqual([x0 + x1, y0 + y1], [0, 0]); }
  assert.ok((a[1][0] - a[0][0]) * (a[1][1] - a[0][1]) * (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) < 0, 'elles se croisent');
});
test('225, L30 : coupé sans que l\'écran l\'ait encore dit, sa pastille porte déjà la croix ; les autres causes gardent la leur, et un bras coupé qui a du temps n\'en a pas', () => {
  assert.equal(pastille('coupe', 140, false).nom, `croix ${OR}`); assert.equal(pastille('coupe', 90, false).nom, `croix ${ORANGE}`); assert.equal(pastille('coupe', 140).nom, null, '(208 b, 3) son trait le dit'); assert.equal(pastille('coupe', null).nom, null);
  for (const [cause, nom] of [['rivale', 'barre'], ['mur', 'barre'], ['plaie', 'barre'], ['usure', 'barre'], ['sucre', 'goutte'], ['dabord', 'pause']]) for (const dite of [true, false]) assert.equal(pastille(cause, 90, dite).nom, `${nom} ${ORANGE}`, `${cause}, ${dite}`);
});
test('225, L30 : la première fois d\'un bras coupé dit « coupé », à la croix de son trait, et jamais « bloqué »', () => {
  for (const dans of [90, null]) { const { q, premiers } = pastille('coupe', dans); assert.deepEqual(premiers, ['coupe'], `${dans} ; forme d'avant : bloque, puis coupe`); const o = q.signes.premiers[SIGNES_DITS.indexOf('coupe')]; assert.deepEqual([o.wx, o.wy], [55, 42]); }
  assert.deepEqual(pastille('rivale', 90).premiers, ['bloque']);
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
