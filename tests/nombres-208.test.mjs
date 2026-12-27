// Décision 208 (a, b 1) du J3 (cahier, § 0.90), lot T2b-4 : un nombre porte son mot. « < 6 s » s'est lu « Azur me coupe dans 6 s », et cinq lecteurs sur six n'ont pas su ce que
// « 8 s » comptait. Les chiffres du front sortent, réglage compris. Un compte s'écrit avec son mot (« Appel s'éteint : 8 s », et « Morsure s'éteint : 8 s » ; forme d'avant le 26/12 : « s'éteint : 8 s », et quoi ?), dans les dix dernières secondes seulement ; avant, il est
// à la souris. Une seconde coupe, le sort de ton cœur et la Morsure d'Azur gardent leur anneau, et leur temps à la souris. Trois textes au plus sur la carte, un seul près d'un
// contact (204-1) : la coupe, puis ce qui s'éteint le plus tôt ; les autres s'écrivent plus loin, ou gardent leur anneau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SIGNES from '../src/interface/signes.js';
import * as MOTS from '../src/interface/textes/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { creerLecteur, GENRES_INTENTION as G, TYPES_EPINGLE, TYPE_MORSURE } from '../src/interface/lecteur-trame.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { retenu } from './aides/mots-bras.mjs';

const { creerSignes, COULEURS_SIGNES, PRES_SIGNE, TEXTES_MAX } = SIGNES;
const net = t => (t ?? '').replaceAll('\u00a0', ' '), { or: OR, orange: ORANGE } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]];
const service = ([numero, x, y, dans, o = {}]) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, ...o });
const vue = (L, annonces = [], contact = () => 0, tic = 300) => lire([], { tic, epingles: L.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })), j2: { ...codeAzur(CORPS.length, AZUR.length), contact, intentionsAutres: annonces } });
/** Chaque épingle `[numero, x, y, dans, service]` s'éteint dans `dans` tics (null : elle avance). (241 a) `cause` : ce qui la retient, dite d'un mot tant que son temps ne s'écrit pas. */
const page = (L, o = {}, annonces = [], contact) => pageDe(vue(L, annonces, contact), { ...o, modele: m => { for (const e of L) { m.services.push(service(e)); if (e[4]?.cause) m.causes.push(retenu(e[0], e[4].cause)); } } });
const mots = q => q.N.mots.map(net), bras = q => q.signes.pose.filter(o => o.genre === 'bras'), anneau = q => q.N.traits.filter(t => t.couleur === ORANGE && t.tirets.length === 2 && t.tirets[1] > 40).map(t => Math.round(100 * t.tirets[0] / t.tirets[1]));

test('208 b, 1 : ce qui s\'éteint le dit avec son mot, dans les dix dernières secondes seulement ; avant, un bras bloqué comme un autre, et son temps à la souris', () => {
  // (241 a) son état d'un mot, puis son temps, seul : un seul mot par épingle. Formes d'avant : `barre` en or sans texte, puis en orange avec son compte et un anneau qui se vidait
  const lu = dans => { const q = page([[1, 60, 40, dans, { cause: 'rivale' }]]), [o] = bras(q); return [o.nom, o.couleur, mots(q), anneau(q)]; };
  for (const dans of [280, 145, 101]) assert.deepEqual(lu(dans), ['mot', OR, ['Bras bloqué'], []], `${dans}`);
  assert.deepEqual([100, 85, 45, 4].map(lu), ['10 s', '8 s', '4 s', '1 s'].map(t => ['mot', ORANGE, [`Appel s'éteint : ${t}`], []]));
  assert.deepEqual(bras(page([[1, 60, 40, 145]])), [], '(241 a) sans état connu, pas d\'image seule ; forme d\'avant : `barre`');
  const q = page([[1, 60, 40, 145]]); assert.equal(net(q.au(60, 40)), 'Ton Appel s\'éteint dans 14 s : il n\'avance plus.', 'avant, à la souris');
});
test('208 b, 1 : ta Morsure qui ne prend rien n\'a de signe que dans ses dix dernières secondes', () => {
  const M = { type: TYPE_MORSURE, rang: undefined }; let q = page([[1, 60, 40, 140, M]]); assert.deepEqual(bras(q), []); assert.match(net(q.au(60, 40)), /^Ta Morsure s'éteint dans 14 s/);
  q = page([[1, 60, 40, 80, M]]); assert.deepEqual(bras(q).map(o => [o.nom, o.couleur]), [['machoires', ORANGE]]); assert.deepEqual(mots(q), ['Morsure s\'éteint : 8 s']);
});
test('208 b, 1, et 241 b : ton cœur dit « Ton cœur part dans 9 s » dans les dix dernières secondes ; avant, et moins d\'un pouls, rien', () => {
  const lu = effet => { const v = creerLecteur().lire(trameEveil({ corps: CORPS, tic: 300, epingles: [], jetons: { libres: 1 }, bilan: { S: { surplus: -4 } }, coeurs: [{ x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], faim: 2, repu: 0 }], j2: codeAzur(CORPS.length, 0), s1: { ordres: [], echeances: [[4, 240, effet, 52, 52, 2]] } })), q = pageDe(v); return [q.signes.pose.map(o => o.nom), mots(q)]; };
  // (241 b) formes d'avant : une goutte, muette à 419 et 401, puis son anneau et « part : 10 s », « part : 9 s », « part : 1 s » ; le mot porte maintenant le nombre, et rien d'autre
  assert.deepEqual([419, 401, 400, 390, 301].map(lu), [[[], []], [[], []], ...[10, 9, 1].map(n => [['mot'], [`Ton cœur part dans ${n} s`]])]);
});
test('208 b, 1 : aucun nombre nu : une seconde coupe, le sort de ton cœur et sa Morsure gardent leur anneau, et leur temps à la souris', () => {
  const COUPE = (t, x, y) => [2, G.coupeEtrangere, x, y, 1, t], q = page([[1, 40, 30, 85], [2, 60, 80, 140]], {}, [COUPE(330, 58, 70), COUPE(350, 66, 54), [2, G.sort, 52, 52, 1, 340], [2, G.morsure, 66, 49, 1, 355]]);
  assert.deepEqual(q.signes.pose.filter(o => o.azur && o.part >= 0).map(o => [o.nom, Math.round(100 * o.part)]).sort(), [['ciseaux', 50], ['ciseaux', 83], ['machoires', 67], ['machoires', 92]]);
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s », « coupe : 3 s »
  assert.deepEqual(mots(q).sort(), ['Appel s\'éteint : 8 s', 'Azur te coupe dans 3 s']); for (const m of mots(q)) assert.match(m, /^[^\d<]{4}/, m);
  for (const [genre, dit] of [['coupeAzur', /^Azur te coupe dans 5 s/], ['sortAzur', /dans 4 s/], ['morsureAzur', /dans 6 s/]]) { const o = q.signes.pose.filter(m => m.genre === genre).at(-1); assert.match(net(q.signes.phraseSous(o.x, o.y)), dit); }
});
test('208 b, 1 : une coupe sans place pour sa phrase dit encore son nom', () => {
  assert.equal(net(MOTS.motCoupeCourt(3)), 'Te coupe dans 3 s');
  // des bulles ne laissent libre qu'un couloir autour de l'endroit visé, dix pixels trop étroit pour la phrase
  const v = vue([], [[2, G.coupeEtrangere, 40, 80, 1, 330]]), libre = pageDe(v), p = versEcran(libre.camera, 40.5, 80.5), [l] = libre.signes.pose, demi = l.l / 2 - 5; assert.deepEqual(mots(libre), ['Azur te coupe dans 3 s']);
  const boites = [{ x: 0, y: 0, l: p.x - demi, h: 966 }, { x: p.x + demi, y: 0, l: 1400, h: 966 }], q = pageDe(v, { boites });
  assert.deepEqual(mots(q), ['Te coupe dans 3 s']); const [o] = q.signes.pose; assert.ok(Math.abs(o.x - p.x) + o.l / 2 <= demi, 'dans le couloir'); assert.equal(net(q.signes.phraseSous(o.x, o.y)).slice(0, 25), 'Azur te coupe dans 3 s. P');
});
test('204-1 et 208 b, 1 : trois textes au plus sur la carte ; un seul à moins de six cases du contact, le plus pressé ; les autres n\'ont pas de signe (241 a), et leur temps à la souris', () => {
  assert.equal(TEXTES_MAX, 3); const contact = (x, y) => (x === 66 && y === 52 ? 255 : 0);
  // quatre bras loin du contact : les trois plus pressés s'écrivent
  const loin = page([[1, 30, 30, 90], [2, 30, 70, 20], [3, 60, 20, 60], [4, 45, 85, 40]]); assert.deepEqual(mots(loin).sort(), ['Appel s\'éteint : 2 s', 'Appel s\'éteint : 4 s', 'Appel s\'éteint : 6 s']);
  // ceux que l'écran écrit encore comptent aussi
  const ecrit = (x, y) => ({ genre: 'gain', texte: 'un mot', x, y, l: 80, h: 20 }); assert.deepEqual(mots(page([[1, 30, 30, 90], [2, 30, 70, 20], [3, 60, 20, 60]], { mots: [ecrit(900, 700), ecrit(950, 800)] })), ['Appel s\'éteint : 2 s']);
  // (241 a) sans place pour le mot, pas de signe ; formes d'avant : les quatre, chacun dans son anneau
  assert.deepEqual(bras(loin).map(o => o.numero).sort(), [2, 3, 4]); assert.equal(anneau(loin).length, 0); assert.match(net(loin.au(30, 30)), /s'éteint dans 9 s/);
  // deux bras au contact, et des bulles qui ne laissent qu'un couloir autour de lui : un seul texte, le plus pressé, dans l'ordre où ils viennent ou dans l'autre (sans ces bulles, l'autre s'écrit plus loin : essai suivant)
  const v0 = vue([[1, 63, 47, 30]], [], contact), p0 = versEcran(pageDe(v0).camera, 66.5, 52.5), c0 = pageDe(v0).camera.echelle;
  const couloir = (g, d) => [{ x: 0, y: 0, l: p0.x - g * c0, h: 966 }, { x: p0.x + d * c0, y: 0, l: 1400, h: 966 }, { x: 0, y: 0, l: 1400, h: p0.y - 12.5 * c0 }, { x: 0, y: p0.y + 12.5 * c0, l: 1400, h: 966 }], boites = couloir(22, 22);
  for (const [a, b] of [[85, 30], [30, 85]]) { const q = page([[1, 63, 47, a], [2, 63, 58, b]], { boites }, [], contact); assert.deepEqual(mots(q), ['Appel s\'éteint : 3 s']); assert.equal(bras(q).length, 1, '(241 a) forme d\'avant : deux anneaux'); assert.match(net(q.au(63, a === 85 ? 47 : 58)), /s'éteint dans 8 s/); }
  // et sans place, il n'a plus de signe (241 a : jamais une image seule) ; la place revenue, il s'écrit où il était. Forme d'avant : son anneau restait, sans bouger, quand son texte se taisait
  const signes = creerSignes(), S = [[], [ecrit(900, 700), ecrit(950, 800), ecrit(200, 800)], [ecrit(p0.x + 8 * c0, p0.y)], []].map((mots, k) => { const [o] = bras(pageDe(vue([[1, 64, 45]], [], contact, 300 + 5 * k), { signes, boites: couloir(27, 11.5), mots, modele: m => m.services.push(service([1, 64, 45, 90 - 5 * k])) })); return o === undefined ? null : [Math.round(o.x), Math.round(o.y), net(o.texte)]; });
  assert.deepEqual(S.map(q => q?.[2]), ['Appel s\'éteint : 9 s', undefined, undefined, 'Appel s\'éteint : 7 s']); assert.deepEqual(S[3].slice(0, 2), S[0].slice(0, 2));
  // ton cœur, lui, garde sa goutte dans son anneau : sans place pour « part : 9 s », ni ici ni plus loin, l'anneau ne bouge pas
  const COEUR = { x: 64, y: 45, tresor: [10, 0, 0], plafond: [60, 0, 0], faim: 2, repu: 0 }, coeurAu = tic => lire([], { tic, epingles: [], gisements: [], taches: [], bilan: { S: { surplus: -4 } }, coeurs: [COEUR], s1: { ordres: [], echeances: [[4, 240, 390, 64, 45, 2]] }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact } });
  for (const [g, d] of [[20, 11.5], [12, 20]]) {
    const autre = creerSignes(), C = [[], [ecrit(p0.x + 8 * c0, p0.y)], [ecrit(p0.x + 8 * c0, p0.y)]].map((mots, k) => { const u = pageDe(coeurAu(300 + 5 * k), { signes: autre, boites: couloir(g, d), mots }).signes.pose.find(m => m.genre === 'coeur'); return [Math.round(u.x + (u.dx >= 0 ? -1 : 1) * (u.l / 2 - u.large)), Math.round(u.y), net(u.texte)]; });
    // son compte commence quand un autre texte est déjà près du contact : il n'a pas de place, et la goutte sans compte ne bouge pas non plus
    const tard = creerSignes(), D = [280, 285, 290, 295].map(tic => { const u = pageDe(coeurAu(tic), { signes: tard, boites: couloir(g, d), mots: [ecrit(p0.x + 8 * c0, p0.y)] }).signes.pose.find(m => m.genre === 'coeur'); return [Math.round(u.x), Math.round(u.y), net(u.texte)]; }); for (const u of D) { assert.equal(u[2], ''); assert.ok(Math.abs(u[0] - D[0][0]) <= 8 && u[1] === D[0][1], `${g}, ${d} : ${u} pour ${D[0]}, son anneau en plus`); }
    assert.deepEqual(C.map(u => u[2]), ['part : 9 s', '', ''], `${g}, ${d}`); for (const u of C) assert.deepEqual(u.slice(0, 2), C[0].slice(0, 2), `${g}, ${d}`);
  }
  // une coupe y est déjà : elle garde la place près du contact
  const q = page([[1, 63, 47, 30]], {}, [[2, G.coupeEtrangere, 66, 53, 1, 360]], contact); assert.deepEqual(q.signes.pose.filter(m => m.texte !== null && m.proche).map(m => net(m.texte)), ['Azur te coupe dans 6 s']); assert.equal(bras(q).length, 1);
  const c = q.camera.echelle, o = q.signes.pose.find(m => m.texte !== null), loins = Array.from({ length: 10 }, (_, k) => versEcran(q.camera, 67.5, 48.5 + k)).map(p => Math.hypot(Math.max(0, Math.abs(o.x - p.x) - o.l / 2), Math.max(0, Math.abs(o.y - p.y) - o.h / 2))); assert.ok(Math.min(...loins) < PRES_SIGNE * c, 'le texte de la coupe est bien près du contact');
});
test('204-1 et 208 b, 1 : près d\'un contact qui a déjà son texte, ce qui s\'éteint écrit le sien à plus de six cases de lui, tenu par son fil ; il y reste, même quand l\'autre s\'en va', () => {
  // forme d'avant : il se taisait (« Morsure s'éteint : 8 s » manquait à une image du second passage de lecture, la coupe d'Azur ayant pris la place)
  const contact = (x, y) => (x === 66 && y === 52 ? 255 : 0), M = { type: TYPE_MORSURE, rang: undefined }, COUPE = tic => [[2, G.coupeEtrangere, 66, 53, 1, tic]];
  const pres = (q, o) => { const c = q.camera.echelle; return Math.min(...Array.from({ length: 10 }, (_, k) => versEcran(q.camera, 67.5, 48.5 + k)).map(p => Math.hypot(Math.max(0, Math.abs(o.x - p.x) - o.l / 2), Math.max(0, Math.abs(o.y - p.y) - o.h / 2)))) / c; };
  for (const [l, h] of TAILLES) for (const [quoi, L] of [['Morsure', [[1, 60, 49, 80, M]]], ['Appel', [[1, 60, 49, 80]]]]) {
    const signes = creerSignes(), q = page(L, { signes, l, h }, COUPE(330), contact), [o] = bras(q), P = [o.x, o.y]; assert.deepEqual(mots(q).sort(), ['Azur te coupe dans 3 s', `${quoi} s'éteint : 8 s`].sort(), `${l} ${quoi}`);
    assert.ok(pres(q, o) >= PRES_SIGNE - 0.55, `${l} : à ${pres(q, o)} cases`); const n = q.signes.pose.filter(m => m.texte !== null && m.proche).length; assert.ok(n <= 1 && (n === 1 || l === 390), `${l} : ${n} près`);
    // la coupe est partie : il ne revient pas contre son épingle (à 390, il ne s'était pas écarté : la coupe s'écrit à plus de six cases)
    if (l > 390) for (const dans of [70, 55, 40]) { const r = pageDe(vue([[1, 60, 49]], [], contact, 380 - dans), { signes, l, h, modele: m => m.services.push(service([1, 60, 49, dans, L[0][4]])) }), [u] = bras(r); assert.deepEqual(mots(r), [`${quoi} s'éteint : ${Math.floor(dans / 10)} s`]); assert.deepEqual([u.x, u.y], P, `${l} ${dans}`); }
  }
  // la coupe naît quand son compte est déjà écrit, contre son épingle : il s'écarte tout de suite, une fois
  const signes = creerSignes(), T = [[90, []], [80, COUPE(360)], [75, COUPE(360)], [60, COUPE(360)]].map(([dans, A], k) => { const q = pageDe(vue([[1, 63, 47]], A, contact, 300 + 5 * k), { signes, modele: m => m.services.push(service([1, 63, 47, dans])) }), [o] = bras(q); assert.ok(mots(q).includes(`Appel s'éteint : ${Math.floor(dans / 10)} s`), `${dans}`); return [o.x, o.y]; });
  assert.notDeepEqual(T[0], T[1]); assert.deepEqual(T[1], T[2]); assert.deepEqual(T[1], T[3]);
  // un contact naît près de lui : il s'écarte encore, sans se taire
  const neuf = pageDe(lire([], { tic: 325, epingles: [{ numero: 1, x: 63, y: 47, t0: 100 }], etrangers: [...AZUR, [57, 51, 2]], j2: { ...codeAzur(CORPS.length, AZUR.length + 1), contact, intentionsAutres: COUPE(360) } }), { signes, modele: m => m.services.push(service([1, 63, 47, 55])) }), [n] = bras(neuf), p = versEcran(neuf.camera, 57.5, 51.5);
  const mord = creerSignes(), service1 = dans => m => m.services.push(service([1, 63, 47, dans, M])); for (const [k, dans] of [90, 80, 75, 60].entries()) pageDe(vue([[1, 63, 47]], k === 0 ? [] : COUPE(360), contact, 300 + 5 * k), { signes: mord, modele: service1(dans) });
  assert.ok(mots(pageDe(neuf.vue, { signes: mord, modele: service1(55) })).includes('Morsure s\'éteint : 5 s'), 'ta Morsure de même : sans son texte, elle n\'a plus de signe');
  assert.ok(mots(neuf).includes('Appel s\'éteint : 5 s')); assert.notDeepEqual([n.x, n.y], T[3]); assert.equal(n.proche, false); assert.ok(Math.hypot(Math.max(0, Math.abs(n.x - p.x) - n.l / 2), Math.max(0, Math.abs(n.y - p.y) - n.h / 2)) >= PRES_SIGNE * neuf.camera.echelle);
});
test('208 a : les chiffres du front sont sortis, réglage compris', () => {
  assert.equal(creerSignes().chiffres, undefined); assert.doesNotMatch(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /chiffres=1|signes\.chiffres/);
  assert.deepEqual(mots(pageDe(lire([[66, 51, 2], [66, 52, 1], [67, 55, 3]]), { chiffres: true })), ['Tu perds ici : 5 s'], '(225 a ; forme d\'avant : rien) un seul nombre, avec son mot');
});
test('206 f et 208 : un bras garde son signe en place quand ses dix dernières secondes commencent : son mot change, et non sa place', () => {
  // (241 a) « Bras bloqué », puis « Appel s'éteint : 10 s » ; forme d'avant : `barre`, puis son compte et son anneau
  const signes = creerSignes(); let P = null;
  for (let dans = 130; dans > 0; dans -= 5) { const q = pageDe(vue([[1, 60, 40]], [], undefined, 430 - dans), { signes, modele: m => { m.services.push(service([1, 60, 40, dans])); m.causes.push(retenu(1, 'rivale')); } }), [o] = bras(q), g = o.x - o.l / 2; P ??= [g, o.y]; assert.ok(Math.abs(g - P[0]) <= 5 && Math.abs(o.y - P[1]) < 1, `${dans} : ${g}, ${o.y} pour ${P}`); }
});
