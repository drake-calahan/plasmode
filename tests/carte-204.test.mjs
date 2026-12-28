// Décision 204 du J3 : la sonde de la carte (tools/sondes/carte-204.mjs) compte bien ce qu'elle dit : la zone de contact, ce qu'un texte en couvre, ce qui passe près d'elle, le genre d'une phrase.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellulesDeContact, zoneDeContact, partCouverte, presDuContact, genreDe, sujetsDe, resumer, chargerEcran204, ecranSansPage } from '../tools/sondes/carte-204.mjs';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { joueurDePlan } from '../tools/sondes/plans-contact.mjs';
import { versEcranDans } from '../src/interface/camera.js';

// une maille de 10 × 6 : ton corps en colonne 3, Azur en colonne 4 sur trois rangs, une cellule d'Azur cachée à la quatrième
const vue = () => { const W = 10, N = 60, proprio = new Uint8Array(N).fill(255), revele = new Uint8Array(N).fill(1); for (let y = 1; y <= 3; y++) { proprio[y * W + 3] = 1; proprio[y * W + 4] = 2; } proprio[5 * W + 3] = 1; proprio[5 * W + 4] = 2; revele[5 * W + 4] = 0; return { W, N, proprio, revele }; };
// 10 px par cellule, le coin de la maille au coin de l'écran
const camera = { largeurEcran: 100, hauteurEcran: 60, marges: { haut: 0, bas: 0, gauche: 0, droite: 0 }, cx: 5, cy: 3, echelle: 10 };

test('la zone de contact : les cellules révélées des deux corps qui se touchent, élargies d\'une cellule', () => {
  const v = vue(), C = cellulesDeContact(v); assert.deepEqual(C, [13, 14, 23, 24, 33, 34], 'une rivale cachée ne fait pas de contact');
  assert.equal(zoneDeContact(v, C).size, 4 * 5);
});
test('la part couverte est celle de l\'union des boîtes, et chaque boîte a la sienne', () => {
  const v = vue(), Z = zoneDeContact(v, cellulesDeContact(v)), T = [{ x: 20, y: 0, l: 40, h: 10 }, { x: 20, y: 0, l: 20, h: 20 }], r = partCouverte(v, Z, camera, T, versEcranDans);
  assert.ok(Math.abs(r.part - 6 / 20) < 1e-9, `${r.part}`); assert.deepEqual(r.seules.map(q => Math.round(20 * q)), [4, 4]);
  assert.equal(partCouverte(v, Z, camera, [], versEcranDans).part, 0);
});
test('près du contact : la boîte passe à moins de six cases du centre d\'une cellule de contact', () => {
  const v = vue(), C = cellulesDeContact(v);
  assert.equal(presDuContact(v, C, camera, { x: 100, y: 10, l: 5, h: 5 }, versEcranDans), true); assert.equal(presDuContact(v, C, camera, { x: 106, y: 10, l: 5, h: 5 }, versEcranDans), false);
});
test('le genre et le sujet d\'une phrase d\'aujourd\'hui', () => {
  for (const [module, texte, genre] of [['usure', '2 · il attend du sucre', 'bras.attend'], ['usure', "Ton Appel s'éteint dans 0:34 : ce bras est coupé de ton cœur", 'bras.coupe'], ['usure', "3 cellules sur 8 · Azur lui barre le passage", 'bras.barre'], ['service', '3 cellules sur 8', 'bras.avance'], ['service', '2', 'chiffre'], ['service', "d'abord", 'bras.dabord'],
    ['tombe', "Ta cellule tombe en moins de 12 s contre Azur", 'combat.soi'], ['tombe', "3 cellules à toi et 1 d'Azur s'usent, une d'Azur tombe en moins de 6 s", 'combat.soi'], ['tombe', "Une cellule d'Azur tombe en moins de 18 s contre toi", 'combat.elle'], ['reste', "Reste d'Azur : coupé de son cœur", 'reste'], ['reste', "Bras coupé d'Azur", 'reste']]) assert.equal(genreDe(module, texte), genre, texte);
  assert.deepEqual(sujetsDe("Ton Appel vers la droite n'avance plus : il attend du sucre."), ['attente']);
});
test('le résumé réunit les parties et tient les deux critères', () => {
  const b = (n, couvert) => ({ plan: 'vivres', graine: 1, taille: '1400x966', images: 10, contact: 10, carnet: 0, n, pres: { 0: 10 }, signes: { 0: 10 }, couvert, genres: {} }), [r] = resumer([b({ 2: 10 }, { 0: 10 }), b({ 3: 5, 4: 5 }, { 0: 5, 9: 5 })]);
  assert.equal(r['204-1'].tenu, 75); assert.equal(r['204-1'].pire, 4); assert.equal(r['204-2'].mediane, 0); assert.equal(r['204-2'].sous5, 75);
});
// (T2b-16) l'écran sans page ne disait pas à la carte où son cœur avait été vu : ni son losange évidé, ni son âge n'ont jamais été comptés par les sondes des mots
test('238 (a) : l\'écran sans page montre son cœur vu plus tôt, et son âge quand une épingle à toi est là, aux trois tailles, comme la page', async () => {
  const M = await chargerEcran204(), vus = new Set(), ages = [];
  const suivre = ({ k, vue, signes, scene }) => { const o = signes.pose.find(q => q.genre === 'coeurPerdu'); if (o === undefined) return; assert.equal(scene.azur.perdu, true); vus.add(k); const m = signes.pose.find(q => q.genre === 'motCoeur'); if (m !== undefined) ages.push([vue.tic, Number(/\d+/.exec(m.texte)[0])]); };   // (260 a, 4) son âge est un mot à part, à côté du losange
  const ecran = ecranSansPage(M, { signes: true, suivre, rendre() {} });
  partieEcranJ2('contact', 4, { duree: 3050, decider: joueurDePlan('assaut'), voir: v => { if (v.tic >= 2900) ecran(v); } });
  assert.deepEqual([...vus].sort(), [0, 1, 2]); assert.ok(ages.length > 0);
  const [t0] = ages[0], [t1, s1] = ages.at(-1); assert.ok(t1 - t0 >= 20 && Math.abs(s1 - (t1 - t0) / 10) <= 1, `perdu au tic ${t0}, il dit ${s1} s au tic ${t1}`);
});
