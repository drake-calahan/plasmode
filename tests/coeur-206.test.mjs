// Décisions 204 (c) et 206 (b) du J3 (cahier, § 0.86 et 0.88), lot T2b-4 : ton cœur et tes flocons se dessinent. Un cœur à qui le sucre manque porte la goutte de tes bras, avec les
// secondes qui restent avant qu'il parte ; en route, sa flèche suffit ; un second cœur est creux. « Peu de sucre arrive ici » et « Second cœur » ne s'écrivent plus sur la carte (« vide »
// y est revenu : 228 b) : les mots sont à la souris, sur le cœur, sur sa flèche ou sur le flocon. (241 b) La goutte devient un mot, « Peu de sucre », au second pouls : dix lecteurs sur dix
// l'ont mal lue. « part : 9 s » devient « Ton cœur part dans 9 s », dans les dix dernières secondes, comme avant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COULEURS_SIGNES, MUETS } from '../src/interface/signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { creerLecteur, CM_ORDONNE } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), { or: OR, orange: ORANGE } = COULEURS_SIGNES, CORPS = [...goutte(52, 52), ...segment(55, 52, 70, 52)];
/** Un cœur de faim `faim`, à `tic` ; `effet` : le tic de son départ (champ 48), − 1 s'il n'ira nulle part. */
const lire = ({ faim = 2, tresor = 10, surplus = -4, tic = 300, effet = 419, cible = null, repu = 0, libres = 1, autres = [], gisements, ...o } = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, tic, gisements, epingles: [], jetons: { libres }, bilan: { S: { surplus } },
  coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [60, 0, 0], faim, repu, ...(cible === null ? {} : { cible }) }, ...autres], j2: codeAzur(CORPS.length, 0), s1: { ordres: [], ...(faim > 0 ? { echeances: [[4, 240, effet, 52, 52, Math.min(faim, 3)]] } : {}), ...(o.s1 ?? {}) } }));
const page = (o = {}, plus = {}) => pageDe(lire(o), plus), coeur = q => q.signes.pose.filter(m => m.genre === 'coeur').map(m => [m.nom, m.couleur, m.texte === null ? null : net(m.texte)]);
const EN_ROUTE = { faim: 4, cible: [70, 52], s1: { chemins: [[6, 0]] } };

test('206 b, 241 b : un cœur à qui le sucre manque porte « Peu de sucre » au second pouls ; avant son départ, les secondes qui restent, à la seconde ; orange quand il ne reçoit plus rien', () => {
  // (208 b, 1) formes d'avant : « 12 s », « 9 s », « 1 s » nus, dès le début
  // (241 b) formes d'avant : une goutte dès la première image, muette, puis « part : 9 s »
  const dure = { tenu: 60 }; assert.deepEqual(coeur(page()), [], 'moins d\'un pouls : rien'); assert.deepEqual(coeur(page({}, { tenu: 55 })), []); assert.deepEqual(coeur(page({}, dure)), [['mot', OR, 'Peu de sucre']]);
  assert.deepEqual(coeur(page({ tic: 330 })), [['mot', OR, 'Ton cœur part dans 9 s']], 'son départ n\'attend pas'); assert.deepEqual(coeur(page({ tic: 418 })), [['mot', OR, 'Ton cœur part dans 1 s']]);
  assert.deepEqual(coeur(page({ tresor: 0, tic: 330 })), [['mot', ORANGE, 'Ton cœur part dans 9 s']], 'le Trésor vide, et rien n\'entre');
  assert.deepEqual(coeur(page({ faim: 5, effet: -1 }, dure)), [['mot', OR, 'Peu de sucre']], 'il reste en place : rien à dater'); assert.deepEqual(coeur(page({ faim: 5, effet: -1, tresor: 0 }, dure)), [['mot', ORANGE, 'Peu de sucre']]);
});
test('206 b, 241 b : rien ne manque, ou il est déjà en route : pas de mot, si longtemps que ce soit', () => {
  for (const o of [{ faim: 0 }, { faim: 1, effet: 479 }, { faim: 5, effet: -1, surplus: 20 }, { repu: 1 }, EN_ROUTE]) for (const tenu of [0, 60]) assert.deepEqual(coeur(page(o, { tenu })), [], JSON.stringify(o));
});
test('204 c : la carte n\'écrit plus rien du cœur, aux trois tailles ; d\'un flocon vide, son seul mot (228 b) ; la flèche d\'un cœur en route reste', () => {
  for (const g of ['faim', 'fleche']) assert.ok(MUETS.has(g), g); assert.equal(MUETS.has('vide'), false, '(228 b, vu à L35) forme d\'avant : muet aussi, son cercle en tirets le disait seul');
  const gisements = [{ numero: 0, x: 40, y: 30, reste: 0, resteInitial: 180 }];
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) for (const o of [{}, { faim: 5, effet: -1 }, EN_ROUTE]) {
    const v = lire({ ...o, gisements }), q = pageDe(v, { l, h }); assert.deepEqual(q.s.ressenti.etiquettes, []); assert.deepEqual(q.s.vides.map(w => w.texte), ['vide'], 'forme d\'avant : aucun'); assert.deepEqual(q.s.flocons.filter(f => f.mot !== null).map(f => f.vide), [true]);
    if (o === EN_ROUTE) { assert.equal(q.s.fleche.trait, true); assert.equal(q.s.fleche.texte, ''); } else assert.equal(q.s.fleche, null);
  }
});
test('204 c : ce que le cœur dit à la souris, sur lui, sur son mot et sur sa flèche : la cause, quand il part, quoi faire', () => {
  const dit = (o = {}, x = 52, y = 52) => { const q = page(o, { tenu: 60 }), [m] = q.signes.pose, t = net(q.au(x, y)); assert.equal(m !== undefined, o !== EN_ROUTE && o.faim !== 0, 'son mot est là'); if (m) assert.equal(net(q.signes.phraseSous(m.x, m.y)), t); return t; };
  assert.equal(dit(), 'Peu de sucre arrive ici : ton cœur part dans 12 s, vers ce qui te nourrit.');
  assert.equal(dit({ tresor: 0, libres: 0 }), 'Ton cœur a faim : il part dans 12 s, vers ce qui te nourrit.');
  assert.equal(dit({ faim: 5, effet: -1 }), 'Ton corps dépense plus qu\'il ne gagne : peu de sucre arrive à ton cœur. Pose un Appel vers un flocon.');
  assert.equal(dit({ faim: 5, effet: -1, libres: 0 }), 'Ton corps dépense plus qu\'il ne gagne : peu de sucre arrive à ton cœur.');
  assert.equal(dit(EN_ROUTE), 'Ton cœur marche vers ce qui te nourrit.'); assert.equal(dit(EN_ROUTE, 55, 52), 'Ton cœur marche vers ce qui te nourrit.'); assert.equal(page(EN_ROUTE).signes.phraseSous(5, 5), null);
  const ordre = { faim: 0, s1: { chemins: [[6, CM_ORDONNE]] } }; assert.equal(dit(ordre), 'Ton cœur va où tu l\'envoies : 6 pas.'); assert.equal(dit(ordre, 55, 52), 'Ton cœur va où tu l\'envoies : 6 pas.');
  assert.equal(page({ faim: 0 }).au(52, 52), null, 'rien à en dire : la carte de lecture suffit');
});
test('206 b : un second cœur est creux ; son mot est à la souris, et il ne parle jamais de faim', () => {
  const q = page({ faim: 0, gisements: [], autres: [{ x: 68, y: 52, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true, faim: 4 }] }); assert.deepEqual(q.s.coeurs.map(c => c.second), [false, true]); assert.deepEqual(coeur(q), []);
  // la toile de la surcouche : le second a un disque sombre dedans
  const disques = []; let arc = null; const c = new Proxy({}, { get: (o, k) => (k === 'arc' ? (x, y, r) => { arc = { x, y, r }; } : k === 'fill' ? () => { if (arc !== null) disques.push({ ...arc, couleur: o.fillStyle }); } : k === 'beginPath' ? () => { arc = null; } : k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, x) => { o[k] = x; return true; } });
  creerLentilles({ toile: { getContext: () => c, width: 0, height: 0 }, densite: () => 1 }).dessiner(q.vue, { lentille: 0 }, q.camera, { largeur: 1400, hauteur: 966 });
  assert.deepEqual(q.s.coeurs.map(k => disques.filter(b => b.x === k.x && b.y === k.y && b.r > 0.3 * k.r && b.r < 0.9 * k.r).length), [0, 1]);
  assert.equal(net(q.au(68, 52)), 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.');
  // (réunion) de même sur son trait, loin de son signe, si la trame le montre en route : jamais la faim de ton cœur
  const r = page({ faim: 0, gisements: [], s1: { chemins: [[0, 0], [10, 0]] }, autres: [{ x: 68, y: 52, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true, faim: 4, cible: [58, 52] }] }), f = r.s.fleche, k = Math.floor(f.pas / 2); assert.ok(f.trait); assert.match(net(r.signes.phraseSous(f.px[k], f.py[k])), /^Ton second cœur/);
});
test('163 c : sous le doigt, le mot du cœur ouvre la feuille du cœur (241 b ; forme d\'avant : sa goutte)', () => {
  assert.equal(SUJETS.coeur, 'coeur'); const L = [], v = lire(), q = pageDe(v, { tenu: 60 }); q.signes.image(null, { vue: v, camera: q.camera, d: q.d, m: { emergences: [] }, s: q.s, modele: q.modele, mots: [], noter: (...a) => L.push(a) }); assert.ok(L.some(a => a[0] === 'coeur'));
  const [m] = q.signes.pose, p = versEcran(q.camera, 52.5, 52.5), c = q.s.coeurs[0]; assert.equal(net(m.texte), 'Peu de sucre'); assert.ok(Math.hypot(Math.max(0, Math.abs(m.x - p.x) - m.l / 2), Math.max(0, Math.abs(m.y - p.y) - m.h / 2)) > c.r, 'il ne couvre pas le cœur');
});
