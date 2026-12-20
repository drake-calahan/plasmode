// Cahier du jalon 2, § 3.4 (Jeton d'une Morsure, commande mordre) et § 3.10.3 (couloir) : la Morsure prend un jeton libre,
// immobilisé (cause Morsure) tant que l'épingle vit ; elle n'est jamais « atteinte » ; son épingle tombe à la fin du pouls
// où sa cible n'est plus une cellule vivante de la souche visée (jeton libre, sans verrou), ou sur rappeler (jeton
// verrouillé 60 tics) ; son couloir (cellules à ≤ 3 cellules du plus court chemin de c_o à la cible) est recalculé à
// chaque fin de pouls, bit de la souche visée dans org.couloir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { IMMOBILISE, LIBRE, PRIS, VERROUILLE } from '../src/logique/intention.js';

function scene() {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  const ix = (x, y) => y * W + x;
  for (let x = 5; x <= 12; x++) naitre(monde, a, ix(x, 15), 1);
  placerCoeur(monde, a, ix(5, 15));
  for (let x = 20; x <= 25; x++) naitre(monde, b, ix(x, 15), 1);
  placerCoeur(monde, b, ix(25, 15));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  return { monde, a, b, ix };
}
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);
const finDePouls = monde => { monde.tic = 59; monde.etapes.find(x => x.nom === 'finDePouls').fonction(monde); };

test('mordre : un jeton immobilisé (cause Morsure, sans fin), une épingle de type 5 qui vise la souche ; jamais atteinte', () => {
  const s = scene();
  exec(s.monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  assert.deepEqual(refus(s.monde), []);
  const j = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
  assert.ok(j >= 0);
  assert.deepEqual([s.a.etat.jetons[j].fin, s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [-1, 3, -1]);
  const e = s.a.etat.intentions;
  assert.equal(e.length, 1);
  assert.deepEqual([e[0].type, e[0].x, e[0].y, e[0].cible], [5, 20, 15, 2]);
  s.monde.tic = 9; s.monde.etapes.find(x => x.nom === 'intentions').fonction(s.monde);
  assert.equal(s.a.etat.intentions.length, 1, 'jamais atteinte');
  s.monde.tic = 500; s.monde.etapes.find(x => x.nom === 'jetons').fonction(s.monde);
  assert.equal(s.a.etat.jetons[j].etat, IMMOBILISE, 'sans durée maximale');
});

test('mordre : refus — cible qui n\'est pas une cellule vivante de la souche, cellule cachée, sans jeton ; état intact', () => {
  for (const [c, code, prep] of [
    [{ x: 15, y: 15 }, 5, null], [{ x: 6, y: 15 }, 5, null],
    [{ x: 20, y: 15 }, 5, s => { s.a.revele[s.ix(20, 15)] = 0; }],
    [{ x: 20, y: 15 }, 2, s => { for (const x of s.a.etat.jetons) x.etat = 1; }],
  ]) {
    const s = scene(); if (prep) prep(s);
    const avant = JSON.stringify((() => { const t = instantane(s.monde); delete t.evenements; return t; })());
    exec(s.monde, { type: 'mordre', org: 1, cible: 2, ...c });
    assert.deepEqual(refus(s.monde), [code], JSON.stringify(c));
    const apres = JSON.stringify((() => { const t = instantane(s.monde); delete t.evenements; return t; })());
    assert.equal(apres, avant, 'état intact');
  }
});

test('couloir : à la fin du pouls, cellules à ≤ 3 cellules du chemin de c_o (12, 15) à la cible (20, 15), bit de la souche', () => {
  const s = scene();
  exec(s.monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  finDePouls(s.monde);
  const bit = 1 << 2, dans = (x, y) => (s.a.couloir[s.ix(x, y)] & bit) !== 0;
  assert.ok(dans(16, 15) && dans(16, 18) && dans(12, 12) && dans(20, 12), 'sur le chemin et à 3 cellules');
  assert.ok(!dans(16, 19) && !dans(8, 15) && !dans(24, 15), 'à 4 cellules, ou au-delà des bouts');
  assert.equal(s.b.couloir.every(v => v === 0), true, 'aucun couloir pour la souche visée');
});

test('épingle de Morsure : tombe à la fin du pouls quand la cible meurt (jeton libre, sans verrou) ; rappeler verrouille 60 tics', () => {
  const s = scene();
  exec(s.monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  const n = s.a.etat.intentions[0].n;
  s.monde.executeurs.couper(s.monde, { type: 'couper', org: 2, x0: 20, y0: 14, x1: 20, y1: 16 });   // Azur se coupe
  assert.equal(s.monde.proprio[s.ix(20, 15)], 0);
  finDePouls(s.monde);
  assert.equal(s.a.etat.intentions.length, 0, 'l\'épingle tombe');
  assert.equal(s.a.etat.jetons.filter(x => x.etat === LIBRE).length, 2, 'jeton libre, sans verrou');
  assert.ok(s.a.etatJ2.jetons.every(x => x.cause === 0), 'cause remise à 0');
  assert.equal(s.a.couloir.every(v => v === 0), true, 'couloir effacé');
  const t = scene();
  exec(t.monde, { type: 'mordre', org: 1, cible: 2, x: 21, y: 15 });
  exec(t.monde, { type: 'rappeler', org: 1, epingle: t.a.etat.intentions[0].n });
  assert.equal(t.a.etat.intentions.length, 0);
  const j = t.a.etat.jetons.findIndex(x => x.etat === VERROUILLE);
  assert.ok(j >= 0 && t.a.etat.jetons[j].fin === 60, 'verrouillé 60 tics');
  assert.equal(t.a.etatJ2.jetons[j].cause, 0);
  void n;
});

// Décision 145 (a) du J3 (lot L3, tâche 5 ; D1 de lot-l3-3.md, D2 de lot-i5-carmin.md) : `remplacer` qui vise l'épingle
// d'une Morsure se traite comme `leverEpingle` — son jeton est le jeton immobilisé (cause Morsure) : cause remise à 0,
// verrouillé 60 tics, la cible du remplacement gardée (docs/v2/modele.md, `remplacer`). Avant, sans autre jeton pris,
// `remplacerEpingle` plantait (jetons[-1], graine 26 de Carmin, tic 4 560) ; avec un autre jeton pris, il verrouillait
// ce jeton-là et laissait celui de la Morsure immobilisé sans épingle.
test('décision 145 (a) : remplacer sur l\'épingle d\'une Morsure, sans autre jeton pris — le jeton de la Morsure verrouillé 60 tics, cible gardée, cause 0', () => {
  const s = scene();
  exec(s.monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  const n = s.a.etat.intentions[0].n, j = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
  exec(s.monde, { type: 'remplacer', org: 1, epingle: n, x: 14, y: 15 });
  assert.deepEqual(refus(s.monde), []);
  assert.equal(s.a.etat.intentions.length, 0, 'l\'épingle de Morsure part');
  const J = s.a.etat.jetons[j];
  assert.deepEqual([J.etat, J.fin, J.x, J.y], [VERROUILLE, 60, 14, 15], 'son jeton verrouillé 60 tics, la cible gardée');
  assert.deepEqual([s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [0, -1], 'cause remise à 0');
  assert.equal(s.a.etat.jetons.filter(x => x.etat === IMMOBILISE).length, 0, 'aucun jeton immobilisé sans épingle');
  // à la fin du verrou, l'épingle se pose sur la cible gardée
  s.monde.tic = 60; s.monde.etapes.find(x => x.nom === 'jetons').fonction(s.monde);
  assert.deepEqual(s.a.etat.intentions.map(e => [e.x, e.y]), [[14, 15]]);
});

test('décision 145 (a) : remplacer sur l\'épingle d\'une Morsure, avec un autre jeton pris — le jeton de l\'Appel reste pris, celui de la Morsure est verrouillé', () => {
  const s = scene();
  exec(s.monde, { type: 'appeler', org: 1, x: 15, y: 18 });
  exec(s.monde, { type: 'mordre', org: 1, cible: 2, x: 20, y: 15 });
  assert.deepEqual(refus(s.monde), []);
  const appel = s.a.etat.intentions.find(e => e.type !== 5), morsure = s.a.etat.intentions.find(e => e.type === 5);
  const jP = s.a.etat.jetons.findIndex(x => x.etat === PRIS), jM = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
  exec(s.monde, { type: 'remplacer', org: 1, epingle: morsure.n, x: 14, y: 15 });
  assert.deepEqual(refus(s.monde), []);
  assert.deepEqual(s.a.etat.intentions.map(e => e.n), [appel.n], 'seule l\'épingle de l\'Appel reste');
  assert.equal(s.a.etat.jetons[jP].etat, PRIS, 'le jeton de l\'Appel reste pris');
  const J = s.a.etat.jetons[jM];
  assert.deepEqual([J.etat, J.fin, J.x, J.y], [VERROUILLE, 60, 14, 15], 'le jeton de la Morsure verrouillé, cible gardée');
  assert.equal(s.a.etatJ2.jetons[jM].cause, 0);
});
