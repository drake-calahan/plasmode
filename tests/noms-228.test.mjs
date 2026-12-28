// Décision 228 (c) du J3 (cahier, § 0.110), lot T2b-4 : « Avancée » se tait dans la mêlée. Au quatrième passage du test de lecture, le nom d'une structure se posait sur le contact, sur un signe ou
// sur un mot. Il entre dans les places des mots, le dernier : il ne couvre ni un contact, ni un cœur, ni une croix, ni un mot, ni un signe ; sans place, il n'est pas dessiné ; Azur en vue à
// moins de six cases de lui, il se tait. Et aucun signe ne se déplace pour lui.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSignes } from '../src/interface/signes.js';
import { creerNoms } from '../src/interface/noms-carte.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles, etiquettesScene } from '../src/interface/lentilles.js';
import { versEcran } from '../src/interface/camera.js';
import { CE_LARGEUR, CE_SAT, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { lire, cameraDe, AZUR } from './aides/signes-206.mjs';
import { lireNoms } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204, cellulesDeContact, mesurerCarte } from '../tools/sondes/carte-204.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], nom = (x, y, o = {}) => ({ numero: 7, t: 1, rang: 0, nom: 'Avancée', x, y, ...o });
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false, rompu: false, ...o });
/** La page, dans l'ordre d'une image : la scène, le modèle du HUD et ses noms, puis les signes. `signes` null : la carte d'avant. */
function pageDe(v, actives, { l = 1400, h = 966, signes = creerSignes(), modele = null, fois = 2 } = {}) {
  const r = creerRessenti(), camera = cameraDe(v, l, h), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }), toile = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }), sortie = {}; r.trame(v); if (modele !== null) modele(r.modele);
  let m = null, s = null, otes = 0; const avantTrace = q => { m = modeleHud({ vue: v, etat: {}, camera, disposition: d, emergences: actives, notions: ['appel'], etiquettes: etiquettesScene(q, [], true), signes }, sortie); return m.emergences; };
  for (let k = 0; k < fois; k++) { s = toile.dessiner(v, { lentille: 0 }, camera, { largeur: l, hauteur: h, ressenti: r.modele, muets: signes?.muets ?? null, echelle: d.e, u1: d.u1 === true, emergences: actives, avantTrace }); if (signes !== null) otes = signes.image(null, { vue: v, camera, d, m, s, modele: r.modele, mots: [] }); }
  return { v, camera, d, m, s, signes, otes, noms: m.emergences.map(q => ({ ...q, boite: { ...q.boite } })) };
}
const calme = (o = {}) => lire([], { taches: [], gisements: [], ...o }), couvre = (b, x, y, r = 0) => x > b.x - r && x < b.x + b.l + r && y > b.y - r && y < b.y + b.h + r;
/** De la boîte d'un nom à la cellule d'Azur que tu vois la plus proche, en cases. */
const vues = v => AZUR.filter(([x, y]) => v.revele[y * v.W + x] === 1), loinDAzur = (q, b) => Math.min(...vues(q.v).map(([x, y]) => { const p = versEcran(q.camera, x + 0.5, y + 0.5); return Math.hypot(Math.max(0, b.x - p.x, p.x - b.x - b.l), Math.max(0, b.y - p.y, p.y - b.y - b.h)) / q.camera.echelle; }));

// (T2b-29) un nom posé à côté du corps tombe pile à six cases d'elle, 5,999999999999994 à l'arrondi de la machine ; forme d'avant : « >= 6 »
test('228 c : Azur en vue à moins de six cases de lui, le nom d\'une structure se tait ; plus loin, il s\'écrit ; la carte d\'avant n\'en savait rien', () => {
  const v = calme(); let tus = 0, dits = 0;
  for (const [l, h] of TAILLES) for (const [x, y] of [[66, 52], [62, 50], [64, 44], [84, 56], [76, 66], [30, 30], [40, 80], [48, 74]]) {
    const q = pageDe(v, [nom(x, y)], { l, h }), pres = Math.min(...vues(v).map(([a, b]) => Math.hypot(a - x, b - y))) < 6, ou = `${l}, ${x}, ${y}`; assert.equal(pageDe(v, [nom(x, y)], { l, h, signes: null }).noms.length, 1, `${ou} : la carte d'avant l'écrivait`);
    if (pres) { assert.deepEqual(q.noms, [], `${ou} : dans la mêlée`); tus++; } for (const p of q.noms) { assert.ok(loinDAzur(q, p.boite) >= 6 - 1e-9, `${ou} : ${loinDAzur(q, p.boite)}`); dits++; }
  }
  assert.ok(tus >= 9 && dits >= 6, `${tus}, ${dits}`); for (const [l, h] of TAILLES) assert.equal(pageDe(v, [nom(30, 30)], { l, h }).noms.length, 1, `${l} : loin d'elle`);
  // le HUD ne l'écrit pas même une image : rien à ôter ensuite. Et ce que tu ne vois pas ne se devine pas à son silence
  for (const [l, h] of TAILLES) { const q = pageDe(v, [nom(66, 52)], { l, h, fois: 1 }); assert.deepEqual([q.noms, q.otes], [[], 0], `${l}`); }
  const cachee = calme(); for (const [x, y] of AZUR) cachee.revele[y * cachee.W + x] = 0; assert.equal(pageDe(cachee, [nom(80, 57)], {}).noms.length, 1, 'elle n\'est pas en vue'); assert.equal(pageDe(v, [nom(80, 57)], {}).noms.length, 0);
});
test('228 c : un reste gris d\'elle n\'est plus elle : le nom s\'écrit près de lui, sans couvrir le contact', () => {
  for (const [l, h] of TAILLES) for (const [x, y] of [[62, 50], [66, 53], [60, 53]]) {
    const v = lire([[66, 52, 90]], { taches: [], gisements: [] }); for (const [a, b] of AZUR) v.cellules[CE_LARGEUR * (b * v.W + a) + CE_SAT] = -1;
    const q = pageDe(v, [nom(x, y)], { l, h }), T = q.signes.front.contacts; assert.ok(T.n > 0, 'un contact'); for (const p of q.noms) for (let k = 0; k < T.n; k++) { const i = T.t[k], c = versEcran(q.camera, i % v.W + 0.5, Math.floor(i / v.W) + 0.5); assert.ok(!couvre(p.boite, c.x, c.y, q.camera.echelle / 2), `${l}, ${x}, ${y}`); }
    if (l === 1400) assert.equal(q.noms.length, 1, `${x}, ${y}`);
  }
});
test('228 c : il ne couvre ni un cœur, ni la croix d\'un bras coupé, ni un mot, ni un signe ; et aucun d\'eux ne bouge pour lui : il est le dernier', () => {
  let poses = 0, temoins = 0; const E = e => ({ ...e, boite: undefined });
  for (const [l, h] of TAILLES) for (let y = 36; y <= 74; y += 4) for (let x = 28; x <= 50; x += 4) {
    const v = calme({ epingles: [{ numero: 1, x: 36, y: 40, t0: 100 }, { numero: 2, x: 30, y: 62, t0: 100 }] }), modele = m => { m.services.push(service(1, 36, 40, { dans: 90 }), service(2, 30, 62, { rompu: true, coupe: { bout: 0, ax: 33, ay: 62, x: 38, y: 62, masse: 5 } })); m.arrets.push({ numero: 1, cause: 'mur', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); };
    const q = pageDe(v, [nom(x, y)], { l, h, modele }), sans = pageDe(v, [], { l, h, modele }), avant = pageDe(v, [nom(x, y)], { l, h, modele, signes: null }), ou = `${l}, ${x}, ${y}`, t = q.s.ressenti.traits.find(o => o.coupe), e = Math.max(1, q.d.e);
    assert.deepEqual(q.signes.pose.map(o => [o.genre, o.texte, o.x, o.y]), sans.signes.pose.map(o => [o.genre, o.texte, o.x, o.y]), `${ou} : personne ne bouge pour lui`);
    const surQuelqueChose = b => { const c = q.s.coeurs[0]; return couvre(b, c.x, c.y, c.r) || couvre(b, t.xc, t.yc, 10 * e) || q.signes.pose.some(o => b.x < o.x + o.l / 2 && b.x + b.l > o.x - o.l / 2 && b.y < o.y + o.h / 2 && b.y + b.h > o.y - o.h / 2); };
    for (const p of avant.noms) if (surQuelqueChose(p.boite)) temoins++;
    for (const p of q.noms) { poses++; assert.equal(surQuelqueChose(p.boite), false, `${ou} : ${JSON.stringify(E(p))}`); }
  }
  assert.ok(poses >= 60 && temoins >= 15, `${poses}, ${temoins}`);
});
test('228 c : un signe qui naît sous lui l\'ôte à la même image ; la page et la sonde refont alors le HUD ; à l\'image suivante il prend une autre place, ou se tait', () => {
  let otes = 0;
  for (const [l, h] of TAILLES) {
    const v = calme({ epingles: [{ numero: 1, x: 36, y: 40, t0: 100 }] }), signes = creerSignes(), vide = pageDe(v, [nom(34, 40)], { l, h, signes, fois: 1 }); assert.equal(vide.noms.length, 1); assert.equal(vide.otes, 0);
    const modele = m => { m.services.push(service(1, 36, 40, { dans: 90 })); m.arrets.push({ numero: 1, cause: 'mur', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); };
    const q = pageDe(v, [nom(34, 40)], { l, h, signes, modele, fois: 1 }), [o] = q.signes.pose, sur = b => b.x < o.x + o.l / 2 && b.x + b.l > o.x - o.l / 2 && b.y < o.y + o.h / 2 && b.y + b.h > o.y - o.h / 2; assert.ok(o); if (sur(vide.noms[0].boite)) { assert.equal(q.otes, 1, `${l}`); assert.deepEqual(q.noms, []); otes++; }
    for (const p of pageDe(v, [nom(34, 40)], { l, h, signes, modele, fois: 1 }).noms) assert.equal(sur(p.boite), false, `${l}`);
  }
  assert.ok(otes >= 1, `${otes}`);
  for (const f of ['src/jeu/principal.js', 'tools/sondes/carte-204.mjs']) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /signes\.image\(/); assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /if \(signes\.image\([^;]*\) > 0\) hud\.image\(m\)/);
});
test('228 c : la sonde compte les noms montrés, et ceux qui couvrent un contact, un cœur, une croix ou un signe, ou qu\'Azur côtoie', async () => {
  const M = await chargerEcran204(), v = lire([[66, 52, 90]], { taches: [], gisements: [] }), camera = cameraDe(v), K = cellulesDeContact(v), au = (x, y) => { const p = versEcran(camera, x + 0.5, y + 0.5); return { boite: { x: p.x - 10, y: p.y - 10, l: 20, h: 20 } }; }, S = { services: [service(1, 30, 30, { coupe: { x: 34, y: 34 } })] };
  const lu = (L, pose = []) => { const r = lireNoms(M, v, camera, L, [1, 2], K, pose, S); return [r.actifs, r.montres, r.contact, r.coeur, r.croix, r.signe, r.azur]; }, p = versEcran(camera, 40.5, 80.5);
  assert.deepEqual(lu([]), [2, 0, 0, 0, 0, 0, 0]); assert.deepEqual(lu([au(40, 80)]), [2, 1, 0, 0, 0, 0, 0]); assert.deepEqual(lu([au(66, 52)]), [2, 1, 1, 0, 0, 0, 1]); assert.deepEqual(lu([au(52, 52), au(34, 34)]), [2, 2, 0, 1, 1, 0, 0]); assert.deepEqual(lu([au(40, 80)], [{ x: p.x + 15, y: p.y, l: 12, h: 12 }]), [2, 1, 0, 0, 0, 1, 0]);
});
test('228 c et 204-1 : trois textes sont écrits, il n\'est pas le quatrième', () => {
  const v = calme(), c = cameraDe(v), p = versEcran(c, 30.5, 30.5), dit = textes => creerNoms().lire(v, c, { scene: null, marques: [], contacts: { t: [], n: 0 }, mots: null, e: 1, textes }, []).libre({ x: p.x - 30, y: p.y - 40, l: 60, h: 20 }, 30, 30); assert.deepEqual([0, 2, 3].map(dit), [true, true, false]);
  // la page le sait : trois mots de l'autre toile, et le nom se tait
  const mots = [[60, 60], [60, 100], [60, 140]].map(([x, y]) => ({ x, y, l: 40, h: 16 })), signes = creerSignes(), q = pageDe(v, [nom(30, 30)], { signes, fois: 1 }); assert.equal(q.noms.length, 1); assert.equal(signes.image(null, { vue: v, camera: q.camera, d: q.d, m: q.m, s: q.s, modele: creerRessenti().modele, mots }), 1); assert.deepEqual(q.m.emergences, []);
});
// (lot T2b-13, vu à la mesure de 160 parties : 39 images sur 73 890 avaient deux comptes et deux noms) chaque nom se comptait seul contre les textes déjà là
test('228 c et 204-1 : deux textes sont écrits, et deux structures ont un nom à dire : une seule le dit, à la première image comme à la suivante', () => {
  for (const [l, h] of TAILLES) {
    const v = calme({ epingles: [{ numero: 1, x: 36, y: 40, t0: 100 }, { numero: 2, x: 30, y: 62, t0: 100 }] }), deux = [nom(48, 74), nom(40, 84, { numero: 8, nom: 'Tronc' })], modele = n => m => { for (const s of [service(1, 36, 40, { dans: 90 }), service(2, 30, 62, { dans: 80 })].slice(0, n)) { m.services.push(s); m.arrets.push({ numero: s.numero, cause: 'mur', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); } };
    for (const [n, noms] of [[0, 2], [1, 2], [2, 1]]) for (const fois of [1, 2]) { const q = pageDe(v, deux, { l, h, modele: modele(n), fois }); assert.equal(q.signes.pose.filter(o => o.texte !== null).length, n, `${l} : ${n} comptes`); assert.ok(l === 390 && n === 2 ? q.noms.length <= noms : q.noms.length === noms, `${l}, ${n} comptes, image ${fois} : ${q.noms.length}`); if (fois === 2) assert.equal(q.otes, 0, 'le HUD ne le propose plus'); }
  }
});
test('228 c : la sonde des parties suit les structures, comme la page : leurs noms y sont', async () => {
  const M = await chargerEcran204(); let n = 0; mesurerCarte(M, 'assaut', 1, { tailles: [[1400, 966]], fin: 700, signes: true, suivre: ({ actives }) => { n += actives.length; } }); assert.ok(n >= 10, `${n}`);
});
