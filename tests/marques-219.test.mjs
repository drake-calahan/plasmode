// Décision 219 (d) du J3 (cahier, § 0.101), lot T2b-4 : trois marques que personne ne comprenait, déjà dans la version en ligne. Chacune a maintenant son mot à la souris et au doigt,
// sa ligne à « Les signes » et sa phrase la première fois ; ou elle s'en va.
//  - Les taches jaunes floues (huit lecteurs sur huit) : une odeur, un flocon que tu ne vois pas encore. Le mot d'avant, « son reste est caché », ne disait ni quoi ni où.
//  - Le petit point bleu, posé sur ton corps (huit sur huit) : un ordre d'Azur. C'est une épingle à présent, comme les tiennes, sa tête en losange.
//  - Le petit rond brun cerclé, ton second cœur (trois sur quatre) : voir seconds-signes-204.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerPremieres, SIGNES_DITS, VU } from '../src/interface/premieres.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { LEGENDE_SIGNES, legendeSignes } from '../src/interface/textes/signes.js';
import { feuilleTache, motsTache } from '../src/interface/textes/eveil.js';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe as deuxToiles } from './aides/viser-163.mjs';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'')), TAILLES = [[1400, 966], [823, 707], [390, 844]], { bleu: BLEU, creme: CREME } = COULEURS_SIGNES, rang = cle => SIGNES_DITS.indexOf(cle);
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const vue = (annonces = [], o = {}) => lire([], { tic: 300, gisements: [], taches: [], jetons: { libres: 1 }, s1: { vivres: [-1, -1, 60, 32, o.faim ?? 0, 0] }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: annonces }, ...o });
const ordres = q => q.signes.pose.filter(o => o.genre === 'ordreAzur'), DESSUS = [2, G.appelEtendue, 60, 52, 0, -1];

test('219 d : un ordre d\'Azur est une épingle bleue à tête en losange, sa pointe sur la case, même sur ton corps ; aux trois tailles', () => {
  for (const [l, h] of TAILLES) for (const [genre, tEffet] of [[G.appelGisement, -1], [G.appelEtendue, -1], [G.appelFlair, -1], [G.poussee, 340], [G.morsure, -1]]) {
    const q = pageDe(vue([[2, genre, 60, 52, 1, tEffet]]), { l, h }), [o] = ordres(q); assert.ok(o, `${l}, genre ${genre}`);
    assert.deepEqual([o.nom, o.couleur, o.azur, o.texte, o.wx, o.wy], ['epingle', BLEU, true, null, 60, 52]); assert.ok(Math.abs(o.x - o.ax) < 0.5 && Math.abs(o.y + o.h / 2 - o.ay) < 0.5, 'elle est plantée là'); assert.ok(o.h >= 16 && o.h <= 34 && o.l <= o.h, `${o.l} × ${o.h}`);
  }
  assert.equal(typeof DESSINS.epingle, 'function'); assert.equal(SUJETS.ordreAzur, 'epingleRivale');
});
test('219 d : ce qui a déjà son signe n\'a pas d\'épingle de plus : sa coupe, sa Morsure datée ; un raid et un Troc gardent leur mot', () => {
  for (const [a, o] of [[[2, G.coupeEtrangere, 60, 52, 1, 350], {}], [[2, G.morsure, 60, 52, 1, 340], {}], [[2, G.raid, 60, 52, 1, 360], {}], [[2, G.trocPropose, 60, 52, 1, 360], {}], [[2, G.morsure, 60, 52, 3, 340], {}]]) assert.deepEqual(ordres(pageDe(vue([a], o))), [], JSON.stringify(a));
  // même là où ce signe a dû s'écarter et laisse la place libre : contre un bord, au téléphone
  for (const [l, h] of TAILLES) for (const [x, y] of [[60, 52], [50, 6], [52, 98]]) for (const genre of [G.coupeEtrangere, G.morsure]) assert.deepEqual(ordres(pageDe(vue([[2, genre, x, y, 1, 350]], { epingles: [{ numero: 1, x, y, t0: 100 }] }), { l, h })), [], `${l}, ${x}, ${y}`);
  // (241 c) forme d'avant : qui vient manger portait une goutte en losange, tenue à sa case par un fil ; c'est maintenant l'épingle bleue, une seule, sur sa case, et le toucher dit « Azur vient manger ici »
  const q = pageDe(vue([[2, G.appelGisement, 60, 40, 0, -1]], { faim: 1 })), L = ordres(q); assert.deepEqual(L.map(o => [o.nom, o.wx, o.wy]), [['epingle', 60, 40]]); assert.equal(q.signes.pose.length, 1); assert.match(net(q.au(60, 40)), /^Azur vient manger ici\./);
});
test('219 d : sur la vraie page, plus de point bleu ; un raid, un Troc et une Morsure pour une autre, qui gardent leur mot, gardent leur point', () => {
  const points = (annonces, signes) => {
    // (la toile de l'écran du J2, relue par ses mots et ses signes : le point a six pixels de rayon)
    const v = vue(annonces), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); return deuxToiles(v, camera, { signes }).arcs.filter(a => a.r === 6).length;
  };
  assert.equal(points([DESSUS], null), 1, 'sans les signes, la forme d\'avant'); assert.equal(points([DESSUS], creerSignes()), 0);
  for (const a of [[2, G.raid, 60, 52, 1, 360], [2, G.trocPropose, 60, 52, 1, 360], [2, G.morsure, 60, 52, 3, 340]]) assert.equal(points([a], creerSignes()), 1, JSON.stringify(a));
});
test('219 d : la tienne est au même endroit : la sienne se met à côté, la tête en haut (238 c ; forme d\'avant : elle pendait dessous) ; un panneau ou une flèche la cache, son mot reste', () => {
  const q = pageDe(vue([DESSUS], { epingles: [{ numero: 1, x: 60, y: 52, t0: 100 }] })), [o] = ordres(q); assert.ok(o); assert.ok(Math.abs(o.y + o.h / 2 - o.ay) < 0.5, 'à la hauteur de sa case'); assert.ok(Math.abs(o.x - o.ax) >= o.l, 'à côté de la tienne');
  // jamais la tête en bas ; forme d'avant : [- 1, - 1]
  const sens = (page, s) => page.N.poses.filter(k => Math.hypot(k.x - s.x, k.y - s.y) < 0.5).map(k => Math.sign(k.sy)); assert.deepEqual(sens(q, o), [1, 1]); { const seule = pageDe(vue([DESSUS])), [s] = ordres(seule); assert.deepEqual(sens(seule, s), [1, 1]); }
  const libre = pageDe(vue([DESSUS])), [p] = ordres(libre), boite = { x: p.ax - 40, y: p.ay - 60, l: 80, h: 100 }, cachee = pageDe(vue([DESSUS]), { boites: [boite] }); assert.deepEqual(ordres(cachee), []); assert.match(net(cachee.au(60, 52)), /^Appel d'Azur\./);
});
test('219 d et 204-4 : son mot, à la souris sur sa tête comme sur sa pointe, et sa phrase la première fois : la même', () => {
  const q = pageDe(vue([DESSUS])), [o] = ordres(q), dit = 'Appel d\'Azur. Son corps pousse vers cette épingle.'; assert.equal(net(q.signes.phraseSous(o.x, o.y - o.h / 4)), dit); assert.equal(net(q.au(60, 52)), dit);
  const s = q.signes.premiers[rang('ordreAzur')]; assert.equal(s, o); assert.equal(net(q.signes.phraseDuSigne(s)), dit);
});
test('219 d : elle ne couvre pas un signe plus fort : contre les ciseaux d\'Azur, c\'est elle qui se tait ; plus loin, les deux sont là', () => {
  const genres = ou => pageDe(vue([[2, G.coupeEtrangere, 60, 52, 1, 350], [2, G.appelEtendue, ...ou, 0, -1]])).signes.pose.map(o => o.genre); assert.deepEqual(genres([61, 52]), ['coupeAzur']); assert.deepEqual(genres([60, 40]).sort(), ['coupeAzur', 'ordreAzur']);
});
test('206 b, 3 et 219 d : l\'épingle d\'Azur compte parmi les trois signes près d\'un contact, et passe la dernière', () => {
  const contacts = [[66, 52, 1], [67, 52, 2]], L = [[2, G.morsure, 66, 54, 1, 330], [2, G.coupeEtrangere, 64, 52, 1, 350], [2, G.appelEtendue, 69, 50, 0, -1], [2, G.poussee, 65, 55, 1, 350]], contact = (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0;
  const q = pageDe(vue(L, { j2: { ...codeAzur(CORPS.length, AZUR.length), contact, intentionsAutres: L } })), T = q.signes.pose.filter(o => o.genre !== 'combat' && o.proche).map(o => o.genre); assert.ok(T.length <= 3, T.join()); assert.ok(T.includes('coupeAzur') && T.includes('morsureAzur'));
});

// ---------------------------------------------------------------- les odeurs
const TACHE = { numero: 2, cx: 72, cy: 30, classe: 2 }, LOIN = { numero: 3, cx: 14, cy: 90, classe: 0 };
test('219 d : une tache dit ce qu\'elle est, à la souris et au doigt : l\'odeur d\'un flocon caché ; sa feuille, en entier : que tu ne vois pas encore', () => {
  assert.equal(net(motsTache(2)), 'Tache riche : l\'odeur d\'un flocon caché'); assert.equal(net(feuilleTache({ classe: 1, distance: 9 }).vu), 'Tache moyenne · l\'odeur d\'un flocon que tu ne vois pas encore'); for (const c of [0, 1, 2]) { conforme(motsTache(c)); conforme(feuilleTache({ classe: c }).vu); }
});
test('219 d : la première fois, sa phrase, et ses quatre coins autour de la tache ; la plus proche de ton cœur, et la même tant qu\'elle est là', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue([], { taches: [LOIN, TACHE] }), { l, h }), o = q.signes.premiers[rang('odeur')]; assert.ok(o, `${l}`); assert.deepEqual([o.wx, o.wy], [72, 30]); const dit = net(q.signes.phraseDuSigne(o)); assert.equal(dit, 'Un flocon caché. Pose un Appel ici pour le voir.', '(refondu, décision 251 c, 5) forme d\'avant : « Tache riche : l\'odeur d\'un flocon que tu ne vois pas encore. Pose un Appel ici pour le voir. » ; sa taille reste à sa carte de lecture'); conforme(dit);
    const bulle = { id: 'signe-odeur', titre: 'Tache jaune floue', texte: dit, partante: false, signe: rang('odeur'), ancre: { genre: 'monde', x: 72, y: 30, place: null } }, b = pageDe(vue([], { taches: [LOIN, TACHE] }), { l, h, bulle }), T = b.N.traits.filter(t => t.couleur === CREME && t.n === 4); assert.equal(T.length, 1);
    const P = T[0].chemins.flat(), p = versEcran(b.camera, 72.5, 30.5), r = 8 * b.camera.echelle, x = P.map(a => a[0]), y = P.map(a => a[1]); assert.ok(Math.min(...x) <= p.x - r && Math.max(...x) >= p.x + r && Math.min(...y) <= p.y - r && Math.max(...y) >= p.y + r, `${l} : autour d'elle`);
  }
  const signes = creerSignes(), la = taches => { const o = pageDe(vue([], { taches }), { signes }).signes.premiers[rang('odeur')]; return o === null ? null : [o.wx, o.wy]; };
  assert.deepEqual(la([LOIN]), [14, 90]); assert.deepEqual(la([LOIN, TACHE]), [14, 90], 'pas l\'autre'); assert.deepEqual(la([TACHE]), [72, 30], 'elle s\'est montrée : le flocon est là'); assert.equal(la([]), null);
  // sous un panneau, elle ne se montre pas : pas de phrase
  { const libre = pageDe(vue([], { taches: [TACHE] })), o = libre.signes.premiers[rang('odeur')], boite = { x: o.x - 60, y: o.y - 60, l: 120, h: 120 }; assert.equal(pageDe(vue([], { taches: [TACHE] }), { boites: [boite] }).signes.premiers[rang('odeur')], null); }
  // sans Appel libre, « Pose un Appel » dit d'abord d'où il viendra (199 d)
  const q = pageDe(vue([], { taches: [TACHE], jetons: { libres: 0 } })); assert.doesNotMatch(net(q.signes.phraseDuSigne(q.signes.premiers[rang('odeur')])), /Pose un Appel ici/);
});
test('219 d : l\'odeur parle la dernière, et jamais à la place d\'une ligne du carnet : les premières lignes de L\'éveil passent d\'abord', () => {
  const S = m => ({ premiers: SIGNES_DITS.map(cle => m[cle] ?? null), phraseDuSigne: o => o.texte }), O = { texte: 'une odeur', wx: 1, wy: 1 }, A = { texte: 'une goutte', wx: 1, wy: 1 };
  const jouer = (m, calme) => { const P = creerPremieres(); for (let k = 0; k <= VU + 5; k++) { P.trame(k, k / 10, S(m), calme); P.avancer(k / 10); } return P.bulle()?.texte ?? null; };
  assert.equal(jouer({ odeur: O }, true), 'une odeur'); assert.equal(jouer({ odeur: O }, false), null, 'le carnet parle'); assert.equal(jouer({ attend: A }, false), 'une goutte', 'un signe, lui, passe devant (206 d)'); assert.equal(jouer({ odeur: O, attend: A }, true), 'une goutte');
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /premieres\.trame\(vue\.tic, temps, signes, carnet\.ligne\(\) === null\)/);
});
test('219 d et 206 b, 5 : la légende de ces marques, à la page des gestes', () => {
  const l = cle => { const s = LEGENDE_SIGNES.find(q => q.cle === cle); return s === undefined ? null : `${s.nom} : ${s.dit}`; };
  assert.equal(l('odeur'), 'Tache jaune floue : l\'odeur d\'un flocon que tu ne vois pas encore.'); assert.equal(l('ordreAzur'), 'Épingle bleue : une rivale envoie son corps ici.', '(décision 232 d) forme d\'avant : « Épingle à tête en losange »');
  assert.ok(legendeSignes(['appel']).some(s => s.cle === 'odeur'), 'dès L\'éveil'); assert.ok(!legendeSignes(['appel']).some(s => s.cle === 'ordreAzur'), 'sans rivale, rien d\'elle');
});
