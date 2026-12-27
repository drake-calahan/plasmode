// Décisions 210-3, 212 (c) et 215 (b) du cahier du J3 (lot T2b-7) : une part détachée d'une rivale que l'adversaire touche recommence son attente. Le second cœur naît dix-huit secondes
// après la coupure (coeur.js) ; touchée, dix-huit secondes après le dernier contact. La part du joueur garde son heure, touchée ou non (215 b : avec la règle des deux camps, la politique à
// l'écran gagnait 18 parties sur 20, pour une borne de 19 ; et un compte qu'Azur remet à zéro arrive au joueur sans qu'il y puisse rien).
// Formes d'avant : l'attente partait de la coupure, quoi que fasse l'adversaire ; puis, dans le lot (212 c), la même règle valait pour les deux camps.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps, coeursProvisoires } from '../src/logique/coeur.js';
import { etapeContacts } from '../src/logique/contact.js';
import { poserGisement } from '../src/logique/sol.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const { SC_ORG, SC_ETAT, SC_X, SC_TIC, SC_LARGEUR, SC_LIGNES, ETATS_SECOND } = F, W = 120, ix = (x, y) => y * W + x;
/**
 * `q` (Azur, 2, ou le joueur, 1) a son cœur en (30, 20), une part de 36 cellules en (50 à 55, 17 à 22) sur un flocon, et une autre, pareille, en (80 à 85, 17 à 22). L'adversaire a le
 * sien en (6, 20). Aucune cellule ne porte de force : seul le contact est jugé.
 */
function scene(q = 2) {
  const monde = creerMonde({ largeur: W, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), lui = q === 2 ? azur : joueur, autre = q === 2 ? joueur : azur;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  poserGisement(monde, { k: 0, x: 52, y: 20, rayon: 1, quantite: 8, richesse: 1.5 }); poserGisement(monde, { k: 0, x: 82, y: 20, rayon: 1, quantite: 8, richesse: 1.5 });
  const bloc = (org, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) naitre(monde, org, ix(x, y), 1); };
  bloc(lui, 28, 18, 5, 5); bloc(lui, 50, 17, 6, 6); bloc(lui, 80, 17, 6, 6); bloc(autre, 4, 18, 5, 5);
  placerCoeur(monde, lui, ix(30, 20)); placerCoeur(monde, autre, ix(6, 20)); joueur.revele.fill(1);
  const s = { monde, joueur, azur, lui, autre };
  jusqua(s, 9); return s;
}
/** Le monde passe au tic t, avec les étapes de la règle, chacune à son tic : le contact (≡ 1), puis les corps et leurs seconds cœurs (≡ 9). */
function jusqua(s, t) {
  while (s.monde.tic < t) { s.monde.tic++; if (s.monde.tic % 10 === 1) etapeContacts(s.monde); if (s.monde.tic % 10 === 9) { composerCorps(s.monde); coeursProvisoires(s.monde); } }
}
const toucher = (s, x, y) => naitre(s.monde, s.autre, ix(x, y), 1), lacher = (s, x, y) => mourir(s.monde, s.autre, ix(x, y));
const seconds = s => s.lui.etat.coeurs.filter(c => c.provisoire === 1).map(c => c.cellule % W);
/** Les parts promises, dans la trame : [où, à quel tic]. */
function promises(s) {
  const tampon = new ArrayBuffer(F.tailleTrame(W, 60)); ecrireTrame(creerEcrivain(s.monde, [tampon]), 0); const T = creerLecteur().lire(tampon).seconds, l = [];
  for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) if (T[b + SC_ORG] === s.lui.id && T[b + SC_ETAT] === ETATS_SECOND.attend) l.push([T[b + SC_X] < 60 ? 'touchée' : 'autre', T[b + SC_TIC]]);
  return l;
}

test('210-3 : une part touchée recommence son attente ; son second cœur naît dix-huit secondes après le dernier contact, celui de l\'autre part à son heure', () => {
  const s = scene(); assert.deepEqual(promises(s), [['touchée', 189], ['autre', 189]]);
  jusqua(s, 100); toucher(s, 49, 20); jusqua(s, 189); assert.deepEqual(seconds(s).map(x => x >= 80), [true], 'l\'autre part a eu le sien');
  jusqua(s, 500); assert.equal(seconds(s).length, 1, 'tant que le contact dure, pas de second cœur');
  lacher(s, 49, 20); jusqua(s, 509); const [[ou, t], ...reste] = promises(s); assert.deepEqual([ou, reste], ['touchée', []]);
  // (dernier pas de contact au tic 491, juste après le calcul des corps du tic 489)
  assert.equal(t, 669); jusqua(s, 668); assert.equal(seconds(s).length, 1); jusqua(s, 669); assert.deepEqual(seconds(s).map(x => x < 60).sort(), [false, true], 'née au tic promis');
});

test('215 (b) : ta part, elle, garde son heure : Azur la touche, son second cœur naît dix-huit secondes après la coupure', () => {
  // forme d'avant (212 c, dans le lot) : le même essai que celui d'Azur, dans les deux camps
  const s = scene(1); jusqua(s, 100); toucher(s, 49, 20); jusqua(s, 151); assert.deepEqual(promises(s), [['touchée', 189], ['autre', 189]]);
  jusqua(s, 188); assert.equal(seconds(s).length, 0); jusqua(s, 189); assert.deepEqual(seconds(s).map(x => x < 60).sort(), [false, true]);
});

test('210-3 : un seul contact, d\'une cellule sans force, recommence l\'attente ; il suffit d\'un coin', () => {
  const s = scene(); jusqua(s, 100); toucher(s, 49, 16); jusqua(s, 101); assert.deepEqual(promises(s), [['touchée', 279], ['autre', 189]]);
  lacher(s, 49, 16); jusqua(s, 278); assert.equal(seconds(s).length, 1); jusqua(s, 279); assert.equal(seconds(s).length, 2);
});

test('210-3 : l\'une après l\'autre : la part lâchée n\'attend pas de nouveau quand tu touches l\'autre', () => {
  const s = scene(); jusqua(s, 95); toucher(s, 49, 20); jusqua(s, 105); lacher(s, 49, 20); toucher(s, 79, 20); jusqua(s, 151); assert.deepEqual(promises(s), [['touchée', 279], ['autre', 329]]);
});

test('210-3 : à une cellule d\'elle, on ne la touche pas ; une part reliée à son cœur n\'attend rien', () => {
  const s = scene(); toucher(s, 48, 20); jusqua(s, 189); assert.equal(seconds(s).length, 2);
  const r = scene(); toucher(r, 33, 20); jusqua(r, 111); const T = r.monde.tDelie; assert.deepEqual([T[ix(32, 20)], T[ix(30, 20)], T[ix(50, 20)]], [-1, -1, 9]);
});

test('210-3 : ses propres cellules ne la font pas attendre, et une part qui rejoint son corps est quitte', () => {
  const s = scene(); toucher(s, 49, 20); jusqua(s, 151); assert.ok(s.monde.tDelie[ix(55, 22)] > 100);
  lacher(s, 49, 20); for (let x = 33; x < 50; x++) naitre(s.monde, s.lui, ix(x, 20), 1); jusqua(s, 159);
  assert.equal(s.monde.tDelie[ix(55, 22)], -1); jusqua(s, 171); assert.equal(s.monde.tDelie[ix(55, 22)], -1);
});

test('210-3 : l\'attente est un état qui se garde : une sauvegarde au milieu finit au même tic', () => {
  const u = scene(); toucher(u, 49, 20); jusqua(u, 95); const v = scene(); restaurer(v.monde, JSON.parse(JSON.stringify(instantane(u.monde))));
  v.lui = v.azur = v.monde.organismes[2]; v.autre = v.joueur = v.monde.organismes[1];
  for (const s of [u, v]) { lacher(s, 49, 20); jusqua(s, 268); assert.equal(seconds(s).length, 1); jusqua(s, 269); assert.equal(seconds(s).length, 2); }
  assert.equal(empreinteMonde(v.monde), empreinteMonde(u.monde));
});
