// Lot T2b-2, la passe des deux joueurs neufs (docs/v2/s1/lot-t2b-2.md, § 9), défaut 4 : « [Lever] montre un ordre annulé qui part quand même ». À la pause, une épingle « pas encore posée » qu'on lève
// disparaît de l'image, l'ancienne y reprend sa place, et le remplacement se faisait au premier tic : le bras et un Appel perdus.
// La règle : un ordre annulé à l'écran l'est dans la partie, au même tic. L'essai joue la vraie partie, et la compare à celle où rien n'a été donné : même journal, même empreinte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bancPartie } from './aides/partie-s2c1.mjs';
import { banc, resume, DEPART, EPINGLE, FLOCON, TOUT } from './aides/ordres-s2c1.mjs';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { empreintePartie, journal, mondeDe } from '../src/jeu/partie.js';

// trois Appels posés, aucun de libre ; ou deux, et un de libre (Premier contact, graine 1)
const POSES = [[34, 34], [48, 61], [60, 70]], AILLEURS = [40, 20], JALONS = [[30, 30], [30, 44], [44, 20]], NEUFS = [[70, 30], [80, 44], [70, 60]];
const pose = n => { const b = bancPartie({ tic: 161 }); for (const c of POSES.slice(0, n)) { b.clic(c); b.jouer(2); } assert.equal(b.epingles().length, n); assert.equal(b.libres(), 3 - n); return b.jouer(20); };
const lever = (b, c) => { b.clic(c); assert.equal(b.etat().feuille?.genre, 'attendue'); assert.ok(b.ctl.bouton('lever')); };
const demander = (b, n) => { assert.ok(b.etat().question, 'la question est posée'); assert.ok(b.ctl.bouton('remplacer', n)); };
const route = b => { b.ordre('route'); for (const j of JALONS) b.clic(j); b.ctl.bouton('envoyer'); };

/** Chaque cas : le nombre d'Appels posés, ce que le joueur donne et annule sans qu'un tic passe ; et ce qu'il a posé d'autre avant, s'il y a lieu. */
const CAS = {
  'un Appel posé à la pause': [2, b => { b.clic(AILLEURS); assert.equal(b.etat().attendus.length, 1); lever(b, AILLEURS); }],
  '[Remplacer] sur la feuille d\'une épingle': [3, b => { b.clic(POSES[1]); assert.ok(b.ctl.bouton('remplacerEpingle')); b.clic(AILLEURS); lever(b, AILLEURS); }],
  '[Remplacer] sur une Route, un Appel encore libre : la neuve le prend, et l\'ancienne se lève': [1, b => { b.clic(JALONS[0]); assert.ok(b.ctl.bouton('remplacerEpingle')); for (const j of NEUFS) b.clic(j); b.ctl.bouton('envoyer'); assert.deepEqual(mondeDe(b.P).attente.map(c => c.type), ['appeler', 'rappeler']); lever(b, NEUFS[0]); }, b => { route(b); b.jouer(20); assert.equal(b.libres(), 1); }],
  'la question « Remplacer quelle épingle ? »': [3, b => { b.clic(AILLEURS); demander(b, 2); lever(b, AILLEURS); }],
  'une Route, un Appel libre': [2, b => { route(b); lever(b, JALONS[0]); }],
  'une Route à la place d\'une épingle': [3, b => { route(b); demander(b, 2); lever(b, JALONS[0]); }],
  'la même épingle remplacée deux fois, puis la seconde annulée': [3, b => { for (const c of [AILLEURS, [80, 30]]) { b.clic(POSES[1]); assert.ok(b.ctl.bouton('remplacerEpingle')); b.clic(c); assert.equal(b.etat().attendus.length, 1, 'le dernier ordre seul'); } lever(b, [80, 30]); }],
  'un Appel promis à [D\'abord]': [2, b => { b.clic(AILLEURS); b.ordre('dabord'); b.clic(AILLEURS); b.ctl.bouton('fermer'); lever(b, AILLEURS); }],
  'un Appel promis à [Tenir]': [2, b => { b.clic(AILLEURS); b.ordre('tenir'); b.clic(AILLEURS); b.ctl.bouton('fermer'); lever(b, AILLEURS); }],
};

for (const [nom, [n, faire, avantTout = () => {}]] of Object.entries(CAS)) {
  test(`un ordre annulé à la pause ne part pas : ${nom}`, () => {
    const b = pose(n), temoin = pose(n); avantTout(b); avantTout(temoin); const avant = b.epingles();
    faire(b);
    assert.deepEqual([b.etat().attendus, b.etat().question, mondeDe(b.P).attente.length], [[], null, 0], 'rien d\'attendu à l\'écran, rien dans la file');
    assert.equal(mondeDe(b.P).etapeCommandes.periode, mondeDe(temoin.P).etapeCommandes.periode, 'l\'étape des commandes n\'est plus due');
    b.jouer(1); assert.deepEqual(b.epingles(), avant, 'l\'ancienne épingle garde sa place');
    b.jouer(119); temoin.jouer(120);
    assert.deepEqual(journal(b.P), journal(temoin.P)); assert.equal(empreintePartie(b.P), empreintePartie(temoin.P), 'la partie est celle où rien n\'a été donné');
  });
}

test('un ordre annulé n\'emporte que lui : l\'autre Appel donné à la même pause part, et l\'ordre d\'après aussi', () => {
  const b = pose(1); b.clic(AILLEURS); b.clic([80, 30]); lever(b, AILLEURS); b.clic([20, 60]); b.jouer(3);
  assert.deepEqual(b.epingles().map(e => e.slice(1, 3)), [POSES[0], [80, 30], [20, 60]]);
  // le même Appel, annulé puis redonné
  const c = pose(2); c.clic(AILLEURS); lever(c, AILLEURS); c.clic(AILLEURS); assert.equal(mondeDe(c.P).attente.length, 1, 'l\'Appel rendu sert tout de suite : l\'ordre part, il n\'est pas noté'); c.jouer(3); assert.deepEqual(c.epingles().map(e => e.slice(1, 3)), [...POSES.slice(0, 2), AILLEURS]);
});

test('un tic a passé : l\'ordre est joué, rien n\'est repris ; l\'épingle posée se lève comme une autre', () => {
  const b = pose(2); b.clic(AILLEURS); b.jouer(2); const n = journal(b.P).length; b.clic(AILLEURS); assert.equal(b.etat().feuille?.genre, 'epingle'); b.ctl.bouton('lever');
  assert.equal(journal(b.P).length, n + 1); b.jouer(2); assert.equal(b.epingles().length, 2);
});

test('une Morsure qui attend l\'Appel de l\'épingle levée pour elle : Échap à la pause, et l\'épingle reste ; un tic plus tard, elle est partie', () => {
  for (const [tics, reste] of [[0, []], [1, [{ type: 'rappeler', epingle: 3 }]]]) {
    const b = banc({ reprise: true, monde: { jetons: { libres: 0 } } }); b.glisser(DEPART, [78, 70]); assert.equal(resume(b), 'question');
    b.ctl.bouton('remplacer', 3); assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }]); for (let k = 0; k < tics; k++) b.trame();
    b.touche('Escape'); assert.deepEqual([b.soumis, b.etat().attendus, b.etat().message?.cle ?? null], [reste, [], null], `${tics} tic`);
  }
});

test('une page qui ne sait pas reprendre une commande (le banc du J1 au fil) lève l\'épingle une fois posée, comme avant', () => {
  const b = banc(); b.clic([40, 30]); b.clic([40, 30]); assert.equal(resume(b), 'feuille attendue'); b.ctl.bouton('lever'); assert.equal(b.soumis.length, 1);
  b.trame({ epingles: [{ numero: 12, x: 40, y: 30, t0: 301 }], jetons: { libres: 0 } }); assert.deepEqual(b.soumis.at(-1), { type: 'rappeler', epingle: 12 });
});

test('une épingle n\'a qu\'un ordre par tic, le dernier : changée en [Tenir] puis levée, elle se lève, et le Tenir ne part pas', () => {
  const b = banc({ reprise: true, monde: { jetons: { libres: 0 }, epingles: [{ numero: 3, x: FLOCON[0], y: FLOCON[1], t0: 100, type: TYPES_EPINGLE.gisement }, { numero: 9, x: 30, y: 84, t0: 200 }] } });
  b.clic(FLOCON); assert.equal(resume(b), 'feuille epingle'); assert.ok(b.ctl.bouton('tenir')); assert.deepEqual(b.soumis.map(c => [c.type, c.epingle, c.ordre]), [['remplacer', 3, 'tenir']]);
  b.clic(FLOCON); b.ctl.bouton('lever'); assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }]); assert.deepEqual(b.etat().attendus.map(a => a.genre), ['lever']);
});

test('une épingle dont un ordre vient de prendre la place n\'est plus proposée par la question ; toutes prises, l\'écran dit qu\'il n\'y a plus d\'Appel', () => {
  const b = banc({ reprise: true, monde: { jetons: { libres: 0 } } }); b.clic([40, 30]); b.ctl.bouton('remplacer', 3); b.clic([20, 30]);
  const q = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: TOUT }).question;
  assert.deepEqual(q().epingles.map(e => e.numero), [9]); assert.equal(b.ctl.bouton('remplacer', 3), false); b.clic(EPINGLE); assert.ok(b.etat().question, 'la question attend une autre réponse'); assert.equal(b.etat().message?.cle, 'questionDabord', 'et le toucher a sa réponse');
  assert.ok(b.ctl.bouton('remplacer', 9)); assert.equal(b.soumis.length, 2); b.clic([20, 50]); assert.equal(b.etat().question, null); assert.equal(b.etat().message?.cle, 'sansJeton'); assert.equal(b.soumis.length, 2);
});
