// Lot T2b-18, quatre suites du lot T2b-15 (réponse du directeur du 27/12 sur les trois points laissés ; décision 241 a du J3, cahier, § 0.123). (1) « S'use contre Azur », que le mot d'un combat fait taire, ne revient
// qu'un pouls après la fin de ce mot : sur 80 parties, il restait moins de deux secondes 92 fois sur 335. (2) Après « L'Appel 2 d'abord », « Peu de sucre » attend un pouls de plus : l'autre épingle vient de finir, le
// sucre arrive, et le mot était démenti une fois sur quatre. (3) Toucher « 2 bras coupés » passe à la croix suivante, à chaque fois. (4) « vide » cède le premier : trois mots sont là, le cercle en tirets reste seul.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti, DUREE_RUPTURE } from '../src/interface/ressenti.js';
import { etatNeuf, suivreEtat, ETATS_BRAS, RIEN } from '../src/interface/etat-bras.js';
import { creerSignes } from '../src/interface/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { lire as lireContacts, pageDe } from './aides/signes-206.mjs';
import { retenu } from './aides/mots-bras.mjs';

const W = 104, POULS = 60, net = t => (t ?? '').replaceAll('\u00a0', ' '), marques = q => q.signes.pose.filter(s => s.genre === 'bras');
const APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { ...APPEL, numero: 5, x: 52, y: 80 }, CORPS = [...goutte(52, 52), ...segment(55, 52, 60, 52)];
const ordre = ({ o = 2, dabord = 0, servie = 3, tenues = 0, sans = 0, reste = 300 - sans } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = 1; l[F.OR_RESTE] = reste; return l; };
const lire = ({ corps = CORPS, ordres = [ordre()], epingles = [APPEL], tic = 300, ...o } = {}) => { const v = F.creerLecteur().lire(trameEveil({ corps, etrangers: [], epingles, jetons: { libres: 1 }, tic, s1: { ordres, porteeLame: 0 }, j2: codeAzur(corps.length, 0), ...o })); v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); return v; };

// ---------------------------------------------------------------- (1) « S'use contre Azur » et le mot d'un combat
const COMBAT = [[66, 52, 1]], USE = [1, 63, 50];
/** Une image au tic `tic` : un bras qui s'use, à côté du combat `K`, arrêté depuis `arret` tics. */
const usure = (signes, K, tic, arret = 70, [n, x, y] = USE) => marques(pageDe(lireContacts(K, { tic, gisements: [], taches: [], epingles: [{ numero: n, x, y, t0: 100 }] }), { signes, modele: m => { m.services.push({ numero: n, x0: x - 8, y0: y - 8, x1: x, y1: y, route: false, type: F.TYPES_EPINGLE.etendue, dans: null, coupe: null }); m.causes.push(retenu(n, 'usure', { depuis: tic - arret })); } })).map(s => net(s.texte));
test('T2b-18, 1 : le mot d\'un combat fait taire « S\'use contre Azur » ; il ne revient qu\'un pouls après la fin de ce mot', () => {
  const signes = creerSignes(), DIT = ['S\'use contre Azur']; assert.deepEqual(usure(signes, [], 300), DIT);
  for (const t of [305, 310, 315]) assert.deepEqual(usure(signes, COMBAT, t), [], `${t}`);
  for (let t = 320; t < 315 + POULS; t += 5) assert.deepEqual(usure(signes, [], t), [], `${t} : le combat s'est tu au tic 315`); assert.deepEqual(usure(signes, [], 315 + POULS), DIT);
});
test('T2b-18, 1 : un combat qui se rouvre avant le pouls recommence l\'attente ; un bras dont le mot n\'avait pas paru attend aussi ; arrêté depuis dix secondes, il parle tout de suite', () => {
  const signes = creerSignes(); usure(signes, COMBAT, 300); assert.deepEqual(usure(signes, [], 340), []); assert.deepEqual(usure(signes, COMBAT, 350), []); for (const t of [365, 385, 405]) assert.deepEqual(usure(signes, [], t), [], `${t}`); assert.equal(usure(signes, [], 410).length, 1);
  const dix = creerSignes(); assert.deepEqual(usure(dix, COMBAT, 300, 90), []); assert.equal(usure(dix, COMBAT, 310, 100).length, 1, 'dix secondes : il se dit même à côté du combat'); assert.equal(usure(dix, [], 315, 105).length, 1);
  // loin du combat, rien n'attend ; et une partie reprise plus tôt n'attend pas une date à venir
  const loin = creerSignes(); assert.equal(usure(loin, COMBAT, 300, 70, [1, 30, 30]).length, 1); assert.equal(usure(loin, [], 305, 70, [1, 30, 30]).length, 1);
  const reprise = creerSignes(); usure(reprise, COMBAT, 900); assert.equal(usure(reprise, [], 300).length, 1);
});
test('T2b-18, 1 : le combat ne fait attendre que les bras qui sont à côté de lui : loin de là, un autre qui s\'use parle tout de suite', () => {
  const signes = creerSignes(), L = [USE, [2, 30, 30]], ici = (K, tic) => marques(pageDe(lireContacts(K, { tic, gisements: [], taches: [], epingles: L.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })) }), { signes, modele: m => { for (const [n, x, y] of L) { m.services.push({ numero: n, x0: x - 8, y0: y - 8, x1: x, y1: y, route: false, type: F.TYPES_EPINGLE.etendue, dans: null, coupe: null }); if (n === 1 || tic > 300) m.causes.push(retenu(n, 'usure', { depuis: tic - 70 })); } } })).map(s => s.cle % 1000);
  assert.deepEqual(ici(COMBAT, 300), []); assert.deepEqual(ici([], 305), [2]);
});

// ---------------------------------------------------------------- (2) « Peu de sucre » après « L'Appel 2 d'abord »
/** L'état dit du bras 3 à chaque tic, de 300 à `fin`. `sert(t)` : l'autre épingle prend le sucre. */
function etats(fin, sert, la = () => true) { const r = creerRessenti(), L = []; for (let tic = 300; tic <= fin; tic++) { const k = sert(tic); r.trame(lire({ tic, epingles: la(tic) ? [APPEL, AUTRE] : [APPEL], ordres: la(tic) ? [ordre(), ordre({ servie: k ? 40 : 3, tenues: Math.floor((tic - 300) / 5) })] : [ordre()] })); L[tic] = r.modele.causes.find(c => c.numero === 3)?.mot ?? null; } return L; }
test('T2b-18, 2 : l\'autre épingle ne prend plus le sucre : « L\'Appel 2 d\'abord » s\'en va, et « Peu de sucre » attend un pouls de plus', () => {
  const L = etats(480, t => t < 400); assert.equal(L[399], 'dabord'); const der = L.lastIndexOf('dabord'), sucre = L.indexOf('sucre'); assert.ok(der >= 399 && der < 399 + POULS, `${der}`);
  assert.equal(sucre, 399 + POULS, 'un pouls après la dernière fois où l\'autre passait d\'abord'); assert.deepEqual([...new Set(L.slice(der + 1, sucre))], [null], 'entre les deux, rien'); assert.ok(L.slice(sucre).every(e => e === 'sucre'));
  // levée, son mot part au même tic ; « Peu de sucre » attend de même
  const M = etats(480, () => true, t => t < 400); assert.equal(M[400], null); assert.equal(M.indexOf('sucre'), 399 + POULS);
});
test('T2b-18, 2 : elle le reprend avant le pouls : c\'est encore elle, et « Peu de sucre » ne s\'est pas écrit ; sans « L\'Appel 2 d\'abord » avant lui, il n\'attend rien', () => {
  const L = etats(520, t => t < 400 || t >= 445); assert.ok(!L.includes('sucre')); assert.equal(L[446], 'dabord');
  assert.equal(etats(400, () => false).indexOf('sucre'), 300 + POULS, 'un pouls sans avancer, comme avant');
});
test('T2b-18, 2 : seul « Peu de sucre » attend : l\'autre épingle levée, un bras bloqué ou qui s\'use se dit aussitôt ; et une partie reprise plus tôt n\'attend pas une date à venir', () => {
  const rang = nom => ETATS_BRAS.indexOf(nom), dit = (m, tic, nom, la) => suivreEtat(m, tic, rang(nom), true, nom === 'dabord' ? 5 : -1, () => la), apres = nom => { const m = etatNeuf(); for (let t = 300; t < 350; t++) assert.equal(dit(m, t, 'dabord', true), 'dabord'); return { m, dit: dit(m, 350, nom, false) }; };
  assert.deepEqual([apres('usure').dit, apres('bloque').dit, apres('sucre').dit], ['usure', 'bloque', null]); const { m } = apres('sucre'); assert.equal(dit(m, 349 + POULS - 1, 'sucre', false), null); assert.equal(dit(m, 349 + POULS, 'sucre', false), 'sucre');
  // l'autre passait d'abord avant que ce bras ait à parler : rien n'a été écrit, « Peu de sucre » n'attend pas (80 parties : quinze silences de plus sinon)
  const muet = etatNeuf(); for (let t = 300; t < 360; t++) assert.equal(suivreEtat(muet, t, rang('dabord'), false, 5, () => true), null); assert.equal(dit(muet, 360, 'sucre', true), 'sucre');
  const bloque = etatNeuf(); for (let t = 300; t < 320; t++) assert.equal(dit(bloque, t, t === 300 ? 'bloque' : t < 306 ? 'dabord' : 'sucre', true), 'bloque'); assert.equal(dit(bloque, 320, 'sucre', true), 'sucre', 'le dernier mot écrit était un autre');
  // le bras repart, l'autre passe toujours d'abord ; il s'arrête de nouveau, le sucre manque : c'est un autre arrêt, il n'attend pas (sept silences de plus sinon)
  const reparti = etatNeuf(); for (let t = 300; t < 400; t++) suivreEtat(reparti, t, rang('dabord'), t < 340, 5, () => true); assert.equal(dit(reparti, 400, 'sucre', true), 'sucre');
  const plusTot = apres('sucre').m; suivreEtat(plusTot, 200, RIEN, false, -1, () => false); assert.equal(dit(plusTot, 260, 'sucre', false), 'sucre');
  assert.equal(dit(apres('sucre').m, 200, 'sucre', false), 'sucre', 'reprise en plein arrêt : rien n\'attend le tic 409');
});

// ---------------------------------------------------------------- (3) toucher « 2 bras coupés »
const LIEN = [61, 52], TRONC = CORPS, BOUT = segment(62, 52, 70, 52), BAS = segment(52, 60, 52, 74), ENTIER = [...TRONC, LIEN, ...BOUT, ...segment(52, 56, 52, 59), ...BAS], COUPE = [...TRONC, ...BOUT, ...BAS];
const mort = ([x, y]) => ({ type: 'rupture', a1: 1, a2: y * W + x, a3: F.CAUSES_RUPTURE.atrophie }), MOT = 'Bras coupé';
/** Une partie coupée au tic 301 ; `epingles` : les Appels dont le bras est coupé. Rend ce que le joueur voit à chaque toucher : où est « Bras coupé ». */
function touches(epingles, n, t1 = 482, o = {}) {
  const r = creerRessenti(), signes = creerSignes(), E = { epingles, ordres: epingles.map(() => ordre()) }; r.trame(lire({ corps: ENTIER, tic: 300, ...E })); r.trame(lire({ corps: COUPE, tic: 301, evenements: [mort(LIEN)], ...E })); for (let t = 302; t <= t1; t++) r.trame(lire({ corps: COUPE, tic: t, ...E }));
  let tic = t1; const voir = () => { const v = lire({ corps: COUPE, tic, ...E }), q = pageDe(v, { signes, ressenti: r, ...o }), M = q.signes.pose.filter(s => s.genre === 'brasCoupe'); assert.ok(M.length <= 1, 'un seul mot à la fois'); return M.length === 0 ? '' : M[0].ay > versEcran(q.camera, 52, 54).y ? 'bas' : 'droite'; };
  const vus = [voir()]; for (let k = 0; k < n; k++) { assert.notEqual(r.montrerPart(lire({ corps: COUPE, tic, ...E }), signes.croixDite()), null); vus.push(voir()); } return { vus, voir, r, signes, aller: t => { tic = t; return voir(); } };
}
const DROITE = { ...APPEL, x: 92, y: 52 }, BASSE = { ...AUTRE, x: 52, y: 92 };
test('T2b-18, 3 : deux Appels coupés, leurs croix à l\'écran : chaque toucher passe le mot à l\'autre, dès le premier', () => {
  const { vus } = touches([DROITE, BASSE], 4); assert.notEqual(vus[0], ''); const autre = vus[0] === 'bas' ? 'droite' : 'bas'; assert.deepEqual(vus, [vus[0], autre, vus[0], autre, vus[0]]);
});
test('T2b-18, 3 : un Appel coupé et une part que rien n\'appelle : le toucher y mène aussi, le mot avec ; dix-huit secondes plus tard, l\'Appel d\'abord, comme avant', () => {
  const q = touches([DROITE], 1); assert.deepEqual(q.vus, ['droite', 'bas']); const p = touches([DROITE], 3); assert.deepEqual(p.vus, ['droite', 'bas', 'droite', 'bas']);
  const deux = touches([DROITE, BASSE], 1), avant = deux.vus[0]; assert.notEqual(deux.vus[1], avant); assert.equal(deux.aller(482 + DUREE_RUPTURE), deux.vus[1]); assert.equal(deux.aller(483 + DUREE_RUPTURE), avant, 'la plus grosse part, d\'elle-même');
});
test('T2b-18, 3 : un seul bras coupé : le toucher y mène, comme avant ; et la page dit au ressenti quelle croix porte le mot', () => {
  const r = creerRessenti(), corps = [...TRONC, ...BOUT], v = lire({ corps, tic: 301, epingles: [DROITE] }); r.trame(lire({ corps: [...corps, LIEN], epingles: [DROITE] })); r.trame(v); const c = r.montrerPart(v); assert.ok(c); for (const dite of [null, c]) assert.deepEqual(r.montrerPart(v, dite), c);
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /montrerPart: v => ressenti\.montrerPart\(v, signes\?\.croixDite\(\) \?\? null\)/); assert.equal(creerSignes().croixDite(), null);
});
test('T2b-18, 3 : une croix se reconnaît à sa colonne et à sa ligne ; la rupture demandée après un Appel prend son tour ; hors de l\'écran, le mot va à la croix que le joueur voit', () => {
  const neuve = () => touches([DROITE, BASSE], 0).r, v = lire({ corps: COUPE, tic: 482, epingles: [DROITE, BASSE], ordres: [ordre(), ordre()] }), c = neuve().montrerPart(v); for (const dite of [{ x: c.x, y: c.y + 7 }, { x: c.x + 7, y: c.y }]) assert.deepEqual(neuve().montrerPart(v, dite), c, 'une autre croix porte le mot : la plus grosse part d\'abord');
  assert.equal(touches([DROITE], 2).r.modele.montree.numero, DROITE.numero); assert.equal(touches([DROITE], 3).r.modele.montree.numero, -1);
  const o = {}, q = touches([DROITE], 1, 482, o); assert.equal(q.voir(), 'bas'); o.cadre = { cx: 72, cy: 40, rayon: 15 }; assert.equal(q.voir(), 'droite');
});

// ---------------------------------------------------------------- (4) « vide » cède le premier
const VIDES = [[40, 30], [40, 74], [84, 74]].map(([x, y], numero) => ({ numero, x, y, reste: 0, resteInitial: 180 })), ecrit = (x, y) => ({ genre: 'gain', texte: 'un mot', x, y, l: 80, h: 20 }), TROIS = [ecrit(900, 700), ecrit(950, 800), ecrit(300, 700)];
/** Une image, puis la suivante : combien de « vide » celle-ci écrit, et combien de flocons y sont en tirets. */
const vides = (signes, tic, mots, o = {}) => { const v = lireContacts([], { tic, gisements: VIDES, epingles: [] }); const q = pageDe(v, { signes, mots, ...o }); return [q.s.vides.length, q.s.flocons.filter(f => f.vide).length]; };
test('T2b-18, 4 : trois mots sur la carte, « vide » ne s\'écrit plus, et le flocon garde son cercle en tirets ; deux mots, il reste', () => {
  for (const [l, h] of [[1400, 966], [823, 707]]) { const signes = creerSignes(); vides(signes, 300, TROIS.slice(0, 2), { l, h }); assert.deepEqual(vides(signes, 300, TROIS.slice(0, 2), { l, h }), [3, 3]); vides(signes, 305, TROIS, { l, h }); assert.deepEqual(vides(signes, 305, TROIS, { l, h }), [0, 3], `${l}`); }
  // les noms des structures sont des mots, eux aussi
  const signes = creerSignes(), nom = { nom: 'Tronc', boite: { x: 60, y: 60, l: 50, h: 18 } }, avec = n => { const v = lireContacts([], { tic: 300, gisements: VIDES, epingles: [] }), q = pageDe(v, { signes, mots: TROIS.slice(0, 2) }); q.m.emergences = Array.from({ length: n }, () => ({ ...nom })); signes.image(null, { vue: v, camera: q.camera, d: q.d, m: q.m, s: q.s, modele: q.modele, mots: TROIS.slice(0, 2) }); return signes.muets.has('vide'); };
  assert.equal(avec(0), false); assert.equal(avec(1), true);
});
test('T2b-18, 4 : il revient quand un pouls a passé avec une place libre, pas à chaque mot qui bouge ; une autre partie n\'en garde rien', () => {
  const signes = creerSignes(); vides(signes, 300, TROIS); const n = (t, k) => { vides(signes, t, TROIS.slice(0, k)); return vides(signes, t, TROIS.slice(0, k))[0]; };
  assert.equal(n(310, 2), 0); assert.equal(n(300 + POULS - 5, 2), 0); assert.equal(n(300 + POULS, 2), 3); assert.equal(n(370, 3), 0); assert.equal(n(400, 2), 0); assert.equal(n(410, 3), 0); assert.equal(n(465, 2), 0); assert.equal(n(470, 2), 3);
  assert.equal(n(500, 3), 0); assert.equal(n(300, 2), 3, 'reprise plus tôt : rien n\'attend une date à venir'); assert.equal(creerSignes().muets.has('vide'), false); assert.notEqual(creerSignes().muets, creerSignes().muets);
});
