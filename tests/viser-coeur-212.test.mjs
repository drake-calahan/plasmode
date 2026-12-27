// Décision 212 (a) du cahier du J3 (lot T2b-7) : viser son cœur, c'est viser son cœur. Un Appel ou une Morsure du joueur posé sur le cœur d'une rivale vise ce cœur, pas la case où il
// était : tant que le joueur le voit, l'épingle marche avec lui (même numéro, même jeton) et le passage de l'Appel se retend ; hors de vue, elle reste à la dernière case vue, et
// l'événement coeurHorsDeVue (67) le dit une fois. Un Appel posé à côté ne suit rien ; l'ordre d'une rivale garde sa règle.
// Forme d'avant : l'épingle restait à la case touchée ; le cœur marchait, le bras arrivait où il n'était plus (docs/v2/s1/lot-t2b-7.md : 84 échecs sur 100 ne pressaient jamais).
// Le savoir, à part : l'épingle ne trahit jamais un cœur que le joueur ne voit pas, ni où il est, ni s'il vit.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, soumettre, avancer as unTic, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, tuerCoeur } from '../src/logique/coeur.js';
import { poserGisement, tache, gisementRevele } from '../src/logique/sol.js';
import { suiviDe } from '../src/logique/viser-coeur.js';
import { installerService, appelerEpingle, poserMorsure } from '../src/logique/intention.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { lireLieu } from './aides/s1.mjs';

const W = 64, H = 30, APPEL = 2, MORSURE = 5, VERROUILLE = 3, VUE = 40;
/** Écrit ici, l'essai ne le lit pas dans le code. */
const COEUR_HORS_DE_VUE = 67;
const ix = (x, y) => y * W + x;
/** Le joueur (1) en x 3..9, Azur (2) en x 20..60, y 12..18 ; cœurs en (4, 15) et (26, 15) ; le joueur voit x < VUE. */
function scene({ appelDroit = 1, gisement = null, cache = false } = {}) {
  const m = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(m, { structures: false });
  m.etat.acte = 1;
  const a = creerCorps(m, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), b = creerCorps(m, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1, usureMorsure: 300, ...(appelDroit === 1 ? { appelDroit } : {}) };
  installerService(m, { service: 'relatif', usure: 300 });
  const semer = (org, x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ix(x, y); naitre(m, org, i, 1); m.phi[0][i] = 0.5; m.provision[0][i] = 0.4; } };
  semer(a, 3, 9, 12, 18); semer(b, 20, 60, 12, 18);
  if (gisement !== null) poserGisement(m, { k: 0, quantite: 40, rayon: 2, ...gisement });
  placerCoeur(m, a, ix(4, 15)); placerCoeur(m, b, ix(26, 15));
  a.etat.coeurs[0].tresor[0] = 30; b.etat.coeurs[0].tresor[0] = 30;   // (ni l'un ni l'autre n'a faim : aucun cœur ne marche de lui-même)
  for (let i = 0; i < m.N; i++) { a.revele[i] = i % W < VUE ? 1 : 0; b.revele[i] = 1; }
  if (gisement !== null && !cache) m.etat.gisementsReveles[1] = 3;
  const s = { m, a, b, dits: [] };
  s.avancer = n => { for (let k = 0; k < n; k++) { m.evenements.length = 0; unTic(m); s.dits.push(...m.evenements.filter(e => e.type === 'coeurHorsDeVue').map(({ org, epingle, x, y }) => [org, epingle, x, y])); } };
  s.ordre = c => { soumettre(m, { org: 1, ...c }); s.avancer(1); assert.deepEqual(m.evenements.filter(e => e.type === 'refus').map(e => e.raison), [], 'posé sans refus'); };
  s.appel = (x, y, plus = {}) => s.ordre({ type: 'appeler', x, y, ...plus });
  s.morsure = (x, y) => s.ordre({ type: 'mordre', cible: 2, x, y });
  /** Le cœur de rang h d'Azur va en (x, y), puis une seconde passe. */
  s.marche = (x, y, h = 0) => { const c = b.etat.coeurs[h]; m.tissu[c.cellule] = 0; c.cellule = ix(x, y); m.tissu[c.cellule] = 1; s.avancer(10); assert.equal(c.cellule, ix(x, y), 'il n\'a pas marché de lui-même'); };
  return s;
}
const epingles = org => org.etat.intentions.map(t => [t.n, t.x, t.y, t.type]);

test('212 (a) : l\'Appel posé sur son cœur le suit ; même numéro, même jeton, son passage finit où il est, son usure repart', () => {
  const s = scene(); s.appel(26, 15);
  assert.deepEqual(epingles(s.a), [[1, 26, 15, APPEL]]);
  const jetons = s.a.etat.jetons.map(j => j.etat); s.a.sansProgres[0] = 200;
  s.marche(27, 14);
  assert.deepEqual(epingles(s.a), [[1, 27, 14, APPEL]]);
  assert.deepEqual(s.a.etat.jetons.map(j => j.etat), jetons, 'aucun jeton de plus'); assert.ok(s.a.sansProgres[0] < 200, `usure ${s.a.sansProgres[0]}`);
  const P = s.a.etat.intentions[0].passage.filter(v => v >= 0); assert.deepEqual(P.slice(-2), [27, 14], 'le passage est retendu');
  // un saut de plusieurs cases (un refuge) aussi, en une seconde au plus
  s.marche(33, 17); assert.deepEqual(epingles(s.a), [[1, 33, 17, APPEL]]);
  assert.deepEqual(s.dits, [], 'rien à dire : le joueur voit son cœur marcher');
});

test('212 (a) : la Morsure posée sur son cœur le suit, et ne tombe pas quand la case qu\'il a quittée meurt ; son usure repart', () => {
  const s = scene(); s.morsure(26, 15); s.marche(28, 15);
  assert.deepEqual(epingles(s.a), [[1, 28, 15, MORSURE]]); assert.equal(s.a.etat.intentions[0].cible, 2);
  s.a.etat.intentions[0].vu = -200; s.marche(29, 15); assert.ok(s.a.etat.intentions[0].vu > 0, 'le compteur repart');
  s.m.executeurs.couper?.(s.m, { type: 'couper', org: 1, cible: 2, x0: 26, y0: 15, x1: 26, y1: 15 });
  s.avancer(60);
  assert.deepEqual(epingles(s.a), [[1, 29, 15, MORSURE]], 'elle tient à la fin du pouls');
});

test('212 (a) : un ordre posé à côté de son cœur ne suit rien ; ni un lieu où l\'Appel ne va pas droit', () => {
  const s = scene(); s.appel(27, 15); s.morsure(25, 15); s.marche(30, 15);
  assert.deepEqual(epingles(s.a), [[1, 27, 15, APPEL], [2, 25, 15, MORSURE]]);
  const u = scene({ appelDroit: 0 }); u.appel(26, 15); u.marche(30, 15); assert.deepEqual(epingles(u.a), [[1, 26, 15, APPEL]]);
});

test('212 (a) : son cœur sur un flocon : l\'Appel vise le cœur, sauf si l\'ordre nomme le flocon', () => {
  const flocon = { gisement: { x: 26, y: 15 } };
  for (const plus of [{}, { typeAppel: 'etendue' }, { ordre: 'explorer' }]) { const s = scene(flocon); s.appel(26, 15, plus); assert.equal(s.a.etat.intentions[0].type, APPEL, JSON.stringify(plus)); s.marche(30, 15); assert.deepEqual(epingles(s.a), [[1, 30, 15, APPEL]]); }
  for (const plus of [{ typeAppel: 'gisement' }, { ordre: 'prendre' }]) { const s = scene(flocon); s.appel(26, 15, plus); s.marche(30, 15); assert.deepEqual(epingles(s.a), [[1, 26, 15, 1]], JSON.stringify(plus)); }
});

test('212 (a) : posé dans l\'odeur d\'un flocon caché, l\'Appel sur son cœur reste sur son cœur quand le flocon se révèle (161 k n\'emmène que l\'Appel d\'à côté)', () => {
  for (const [x, attendu] of [[26, [1, 26, 15, APPEL]], [27, null]]) {
    const s = scene({ gisement: { x: 31, y: 15 }, cache: true }), t = tache(s.m, 1); assert.ok(Math.hypot(x - t.cx, 15 - t.cy) <= t.rayon, 'dans l\'odeur');
    s.appel(x, 15); assert.equal(gisementRevele(s.m, 1, s.a), false); naitre(s.m, s.a, ix(19, 15), 1); s.avancer(1); assert.equal(gisementRevele(s.m, 1, s.a), true, 'le flocon se révèle');
    if (attendu !== null) { assert.deepEqual(epingles(s.a), [attendu]); s.marche(28, 14); assert.deepEqual(epingles(s.a), [[1, 28, 14, APPEL]]); } else assert.equal(s.a.etat.intentions[0].type, 1, 'à côté : le flocon');
  }
});

test('212 (a) : hors de vue, l\'épingle reste à la dernière case vue, et l\'événement le dit une fois ; il revient en vue, elle repart avec lui', () => {
  const s = scene(); s.appel(26, 15); s.marche(38, 15); assert.deepEqual(epingles(s.a), [[1, 38, 15, APPEL]]);
  s.marche(45, 15); s.marche(50, 13); s.marche(47, 16);
  assert.deepEqual(epingles(s.a), [[1, 38, 15, APPEL]], 'la dernière case vue'); assert.deepEqual(s.dits, [[1, 1, 38, 15]], 'dit une seule fois');
  s.marche(36, 13); assert.deepEqual(epingles(s.a), [[1, 36, 13, APPEL]]); assert.equal(s.dits.length, 1);
  s.marche(44, 13); assert.deepEqual(epingles(s.a), [[1, 36, 13, APPEL]]); assert.deepEqual(s.dits[1], [1, 1, 36, 13], 'reperdu, redit');
});

test('212 (a), le savoir : rien de ce que fait un cœur caché ne se lit, ni où il est, ni s\'il meurt', () => {
  // trois vies d'un même cœur caché : il reste, il marche, il meurt ; l'épingle, ce qu'en dit la trame (suiviDe), l'événement et la place du joueur sont les mêmes
  const vie = suite => { const s = scene(); s.appel(26, 15); s.morsure(26, 15); s.marche(39, 15); s.marche(45, 15); suite(s); return { e: epingles(s.a), dits: s.dits, t: s.a.etat.intentions.map(t => t.passage ?? null), j: s.a.etat.jetons.map(j => j.etat), suit: [1, 2].map(n => suiviDe(s.a, n)) }; };
  const reste = vie(s => s.avancer(30)), marche = vie(s => { s.marche(50, 13); s.marche(56, 17); s.marche(47, 14); });
  const meurt = vie(s => { const c = s.b.etat.coeurs[0].cellule; s.b.etat.coeurs.push(nouveauCoeur(1, ix(58, 15), 0, 0)); s.m.tissu[ix(58, 15)] = 1; tuerCoeur(s.m, s.b, 0); s.m.tissu[c] = 0; s.avancer(30); });
  assert.deepEqual(reste.e, [[1, 39, 15, APPEL], [2, 39, 15, MORSURE]]); assert.equal(reste.dits.length, 2, 'un événement par épingle');
  assert.deepEqual(reste.suit, [0, 0], 'il est hors de vue, et rien d\'autre'); assert.deepEqual(marche, reste); assert.deepEqual(meurt, reste);
  // un ordre posé, sans le savoir, sur la case d'un cœur caché : il ne le vise pas, même quand il se montre
  const s = scene(); s.marche(41, 15); s.appel(41, 15); s.marche(35, 15);
  assert.deepEqual(epingles(s.a), [[1, 41, 15, APPEL]]); assert.deepEqual(s.dits, []);
});

test('212 (a) : le cœur visé meurt sous tes yeux : l\'ordre redevient ordinaire à sa case, et ne prend pas pour lui le cœur qui a pris son rang ; un autre meurt : il garde le sien', () => {
  const deux = () => { const s = scene(); s.b.etat.coeurs.push(nouveauCoeur(1, ix(34, 15), 0, 0)); s.m.tissu[ix(34, 15)] = 1; s.b.etat.coeurs[1].tresor[0] = 30; return s; };
  const s = deux(); s.appel(26, 15); tuerCoeur(s.m, s.b, 0); s.avancer(10); assert.equal(s.b.etat.coeurs[0].cellule, ix(34, 15)); s.marche(36, 15);
  assert.deepEqual(epingles(s.a), [[1, 26, 15, APPEL]]); assert.deepEqual(s.dits, []);
  const u = deux(); u.appel(34, 15); tuerCoeur(u.m, u.b, 0); u.marche(37, 14);
  assert.deepEqual(epingles(u.a), [[1, 37, 14, APPEL]], 'rang 1 devenu rang 0');
});

test('212 (a) : [Remplacer] vers son cœur : la cible qui attend la fin du verrou le suit, et l\'épingle se pose sur lui, puis le suit', () => {
  const s = scene(); s.appel(15, 15); s.ordre({ type: 'remplacer', epingle: 1, x: 26, y: 15 });
  const j = s.a.etat.jetons.find(v => v.etat === VERROUILLE); assert.deepEqual([j.x, j.y], [26, 15]);
  s.marche(30, 14); assert.deepEqual([j.x, j.y], [30, 14]); s.avancer(60); assert.deepEqual(epingles(s.a), [[2, 30, 14, APPEL]]);
  s.marche(32, 16); assert.deepEqual(epingles(s.a), [[2, 32, 16, APPEL]]);
});

test('212 (a) : l\'ordre d\'une rivale sur ton cœur garde sa règle : la case', () => {
  const s = scene(), { m, a, b } = s; appelerEpingle(m, b, 4, 15, APPEL); poserMorsure(m, b, 4, 15, 1);
  m.tissu[a.etat.coeurs[0].cellule] = 0; a.etat.coeurs[0].cellule = ix(6, 16); m.tissu[ix(6, 16)] = 1; s.avancer(20);
  assert.equal(a.etat.coeurs[0].cellule, ix(6, 16)); assert.deepEqual(epingles(b).map(e => e.slice(1)), [[4, 15, APPEL], [4, 15, MORSURE]]);
  // par la commande aussi, la même que celle du joueur
  const u = scene(); for (const c of [{ type: 'appeler', x: 4, y: 15 }, { type: 'mordre', cible: 1, x: 4, y: 15 }]) soumettre(u.m, { org: 2, ...c }); u.avancer(1); assert.equal(u.b.etat.intentions.length, 2);
  for (const o of [b, u.b]) assert.ok(o.etatJ2.visees.every(v => v.org === 0), 'rien n\'est noté de ses ordres');
});

test('212 (a) : l\'état se garde et se rejoue ; une sauvegarde d\'avant se relit sans rien viser', () => {
  const s = scene(), u = scene(); s.appel(26, 15); s.avancer(4);
  const photo = JSON.parse(JSON.stringify(instantane(s.m))); restaurer(u.m, photo); assert.equal(empreinteMonde(u.m), empreinteMonde(s.m));
  for (const v of [s, u]) { v.b = v.m.organismes[2]; const c = v.b.etat.coeurs[0]; v.m.tissu[c.cellule] = 0; c.cellule = ix(29, 15); v.m.tissu[c.cellule] = 1; v.avancer(20); }
  assert.deepEqual(epingles(u.m.organismes[1]), [[1, 29, 15, APPEL]]); assert.equal(empreinteMonde(u.m), empreinteMonde(s.m));
  for (const o of photo.organismes) if (o) delete (o.etatJ2 ?? {}).visees;
  const w = scene(); restaurer(w.m, photo); w.avancer(20); assert.deepEqual(epingles(w.m.organismes[1]).map(e => e.slice(1)), [[26, 15, APPEL]]);
});

test('212 (a) : la vraie partie : son cœur marche de lui-même et l\'épingle avec lui ; la trame porte l\'événement 67', () => {
  assert.equal(F.EVENEMENTS.coeurHorsDeVue, COEUR_HORS_DE_VUE);
  const P = creerPartie(lireLieu('contact'), { graine: 5 }), m = mondeDe(P), moi = m.organismes[1], azur = m.organismes[2], coeur = () => azur.etat.coeurs[0].cellule, dits = [], lecteur = creerLecteur();
  const pas = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); for (let q = prendreTrame(P); q; q = prendreTrame(P)) { const T = lecteur.lire(q.buffer).evenements; for (let b = 0; b < T.length; b += F.EV_LARGEUR) if (T[b + F.EV_TYPE] === COEUR_HORS_DE_VUE) dits.push([T[b + F.EV_A1], T[b + F.EV_A3]]); rendreTrame(P, q.buffer); } } };
  pas(20); moi.revele.fill(1); moi.P.porteeIntention = 400;   // (tout est vu, et tout à portée : seul le pas de son cœur est jugé ici)
  soumettreJoueur(P, { type: 'appeler', org: 1, x: coeur() % m.L, y: Math.floor(coeur() / m.L), typeAppel: 'etendue' }); pas(1);
  while (m.tic % 10 !== 0) pas(1);
  let change = 0, avant = coeur();
  for (let k = 0; k < 120 && change < 3; k++) {
    pas(10); if (coeur() !== avant) { change++; avant = coeur(); }
    const t = moi.etat.intentions[0]; assert.ok(t !== undefined, `seconde ${k} : l'épingle est tombée`); assert.equal(t.y * m.L + t.x, coeur(), `seconde ${k}`);
  }
  assert.equal(change, 3, 'son cœur a marché trois fois'); assert.deepEqual(dits, []);
  // il entre dans l'ombre : la trame le dit, a1 l'épingle, a3 la dernière case vue
  const vue = coeur(), n = moi.etat.intentions[0].n; moi.revele[vue] = 0; pas(10); assert.deepEqual(dits, [[n, vue]]);
});
