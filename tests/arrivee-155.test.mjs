// PLASMODE v2 — décision 155 (f) du J3 (défaut D5 du joueur neuf de S1-1 : « Mon bras s'arrête à deux doigts de l'autre,
// l'épingle s'efface comme si c'était fait, et le trou est toujours là. »). La cause, cherchée par le rejeu de ses ordres (Le
// détour, graine 11, tics 0 à 4 400 : tools/sondes/arrivees-155.mjs) :
// - ses épingles étaient bien atteintes : à chacune, une cellule de son corps relié est sur la cible. Le trou est entre cette
//   cellule et l'autre bras, que rien ne vise. La règle d'arrivée reste donc, et l'écran dit ce qui manque (seconde partie) ;
// - une cible couverte par un morceau DÉLIÉ (sans cœur, ses pointes gelées : rien n'y pousse) passait pour tenue : l'Appel que
//   la bulle Délié demande (« pose un Appel sur elle ») était refusé « déjà là », et une épingle s'y éteignait. Pour le joueur
//   d'un lieu où le corps ne pousse que sur ordre (`pousseChoisie`), elle tient jusqu'à ce que le corps relié occupe la cible.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const JOUEUR = 1;

// les ordres du joueur neuf au Détour, graine 11 : [tic, x, y] des Appels (relevés à la page, docs/v2/s1/neuf-s1-1.md, D5)
const ORDRES = [[0, 39, 35], [0, 80, 33], [300, 80, 38], [600, 37, 32], [660, 94, 63], [900, 18, 61], [900, 61, 68], [1650, 37, 72], [1950, 57, 72],
  [2150, 45, 72], [2450, 39, 73], [2600, 41, 71], [2753, 44, 71], [2753, 42, 71], [2903, 65, 41], [3153, 59, 41], [3453, 52, 41], [3453, 50, 41]];

/**
 * Le détour sous ces ordres, jusqu'au premier morceau délié d'au moins 5 cellules (une rupture, ou le scalpel), ses épingles
 * levées, et 61 tics (leurs verrous). Rend { P, M, org, cible, pos } : la cellule déliée la plus proche du corps relié.
 */
function corpsDelie(graine = 11) {
  const P = creerPartie(lireLieu('detour'), { graine }), M = mondeDe(P), org = M.organismes[JOUEUR], L = M.L;
  const corps = () => [...org.liste.subarray(0, org.n)], ecart = (i, j) => Math.hypot(i % L - j % L, (i / L | 0) - (j / L | 0));
  let k = 0, delies = [];
  for (let t = 0; t < 4000 && delies.length < 5; t++) {
    while (k < ORDRES.length && ORDRES[k][0] <= t) { soumettreJoueur(P, { type: 'appeler', x: ORDRES[k][1], y: ORDRES[k][2] }); k++; }
    avancerPartie(P, 1);
    delies = corps().filter(i => M.tDelie[i] >= 0);
  }
  assert.ok(delies.length >= 5, `un morceau délié (${delies.length} cellules)`);
  const relies = corps().filter(i => M.tDelie[i] < 0), loin = i => relies.reduce((d, j) => Math.min(d, ecart(i, j)), Infinity);
  const cible = delies.map(i => [loin(i), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
  for (const e of [...org.etat.intentions]) soumettreJoueur(P, { type: 'rappeler', epingle: e.n });
  avancerPartie(P, 61);
  assert.ok(M.proprio[cible] === JOUEUR && M.tDelie[cible] >= 0, 'il est encore délié');
  M.evenements.length = 0;
  return { P, M, org, cible, pos: { x: cible % L, y: cible / L | 0 } };
}
const evenementsDe = (M, type) => M.evenements.filter(e => e.type === type);

test('155 f : un Appel sur la part déliée part (ce que la bulle Délié demande) ; l\'épingle tient tant que le corps relié n\'occupe pas la cible, puis elle est atteinte', () => {
  for (const graine of [11, 1, 2]) {
    const { P, M, org, cible, pos } = corpsDelie(graine);
    soumettreJoueur(P, { type: 'appeler', ...pos }); avancerPartie(P, 1);
    assert.deepEqual(evenementsDe(M, 'refus').map(e => e.raison), [], 'l\'Appel part');
    assert.deepEqual(evenementsDe(M, 'intentionAtteinte'), [], 'il n\'est pas atteint à la pose');
    assert.equal(org.etat.intentions.length, 1);
    const n = org.etat.intentions[0].n;
    let atteinte = -1, tenue = 0;
    for (let t = 0; t < 900 && atteinte < 0; t++) {
      M.evenements.length = 0; avancerPartie(P, 1);
      const a = evenementsDe(M, 'intentionAtteinte').find(e => e.epingle === n);
      if (a) { atteinte = M.tic; assert.ok(M.proprio[cible] === JOUEUR && M.tDelie[cible] < 0, 'atteinte : la cible est au corps relié'); }
      else if (org.etat.intentions.length > 0) tenue++;
      assert.deepEqual(evenementsDe(M, 'epingleUsee'), [], 'elle ne s\'use pas : le bras avance');
    }
    assert.ok(atteinte > 0, `graine ${graine} : le bras rejoint la part déliée`);
    assert.ok(tenue >= 10, `elle a tenu ${tenue} tics`);
  }
});

test('155 f : l\'épingle attire le bord du corps RELIÉ, à la pleine note (la part déliée, gelée, ne compte pas dans sa plus petite distance)', () => {
  const { P, M, org, pos } = corpsDelie();
  soumettreJoueur(P, { type: 'appeler', ...pos }); avancerPartie(P, 1);
  let plus = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.tDelie[i] < 0) plus = Math.max(plus, org.attrait[i]); }
  assert.ok(Math.abs(plus - org.P.porteeIntention) < 1e-9, `la meilleure note du corps relié : ${plus}, pour ${org.P.porteeIntention}`);
});

test('155 f : sans `pousseChoisie`, et pour une rivale, la règle d\'avant : l\'épingle sur un morceau délié est atteinte au même tic', () => {
  const lieu = lireLieu('contact'); delete lieu.pousseChoisie;
  const P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), org = M.organismes[JOUEUR];
  avancerPartie(P, 60);
  // (une cellule du corps rendue déliée à la main : le statut que composerCorps écrira au tic ≡ 9)
  while (M.tic % 10 !== 2) avancerPartie(P, 1);
  const libre = o => [...o.liste.subarray(0, o.n)].find(i => M.gisement[i] === 0);
  const i = libre(org); assert.ok(i !== undefined); M.tDelie[i] = M.tic; M.evenements.length = 0;
  soumettreJoueur(P, { type: 'appeler', x: i % M.L, y: i / M.L | 0 }); avancerPartie(P, 1);
  assert.equal(evenementsDe(M, 'intentionAtteinte').filter(e => e.org === JOUEUR).length, 1);
  const Q = creerPartie(lireLieu('contact'), { graine: 1 }), N = mondeDe(Q), azur = N.organismes[2];
  avancerPartie(Q, 60); while (N.tic % 10 !== 2) avancerPartie(Q, 1);
  const j = [...azur.liste.subarray(0, azur.n)].find(k => N.gisement[k] === 0); assert.ok(j !== undefined); N.tDelie[j] = N.tic; N.evenements.length = 0;
  for (const k of azur.etat.jetons) { k.etat = 0; k.fin = -1; k.x = -1; k.y = -1; } azur.etat.intentions.length = 0;
  N.executeurs.appeler(N, { type: 'appeler', org: 2, x: j % N.L, y: j / N.L | 0 });
  assert.equal(N.evenements.filter(e => e.type === 'intentionAtteinte' && e.org === 2).length, 1);
});
