// L'adaptateur de la peau (cahier du J1, § 7.7, lot C) : depuis la trame seule, il remplit le corps que lit le pilote
// (docs/v2/peau.md, « Le corps vu par la peau ») : W, H, tick, alive (propriétaire égal à 1), m, sat, food (reste du sol,
// nul hors du révélé), phi (champ 19), et pour chaque arête k (E, S, SE, SO) D = D_k et Q = |Qm_k| du champ 5. Il ne
// change pas de tableaux d'un tic à l'autre. Le monde (mondeDe) ne sert ici qu'à vérifier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, mondeDe } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerAdaptateur } from '../src/peau/adaptateur.js';
import { Peau } from '../src/v2/peau.js';

const EVEIL = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const DIRECTION_ARETE = [[1, 0], [0, 1], [1, 1], [-1, 1]];

function partieJouee(tics) {
  const P = creerPartie(EVEIL, { graine: 3 });
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' });
  avancerPartie(P, tics);
  return P;
}

test('adaptateur : le corps du pilote est celui de la trame (champs 2, 3, 5, 6, 19), arêtes dans l\'ordre E, S, SE, SO', () => {
  const P = partieJouee(400), lecteur = creerLecteur(), t = prendreTrame(P), vue = lecteur.lire(t.buffer);
  const A = creerAdaptateur(vue.W, vue.H), c = A.remplir(vue), M = mondeDe(P);
  assert.equal(c.W, 104); assert.equal(c.H, 104); assert.equal(c.tick, vue.tic); assert.equal(c.tick, 399);
  const W = c.W, N = W * c.H;
  let vivantes = 0, aretes = 0, contraires = 0, food = 0;
  for (let i = 0; i < N; i++) {
    // règle refondée au J2 (cahier du J2, § 7.8, tâche 3) : l'ancienne était « alive = 1 si le propriétaire est le joueur » ;
    // la nouvelle, « alive = le numéro de l'organisme propriétaire (1 à 4), 0 sinon ». À Éveil le joueur est seul : les deux
    // donnent les mêmes valeurs ; tests/peau-souches.test.mjs la juge sur la scène contact, où une faute dans la règle neuve
    // (Azur montré mort, ou avec le numéro du joueur) le fait échouer.
    const joueur = M.proprio[i] >= 1 && M.proprio[i] <= 4;
    assert.equal(c.alive[i], joueur ? M.proprio[i] : 0, `alive ${i}`);
    if (!joueur) {
      assert.equal(c.m[i], 0); assert.equal(c.phi[i], 0);
      for (let k = 0; k < 4; k++) { assert.equal(c.D[4 * i + k], 0); assert.equal(c.Q[4 * i + k], 0); }
    } else {
      vivantes++;
      assert.equal(c.m[i], Math.fround(M.m[i]));
      assert.equal(c.sat[i], Math.fround(M.sat[i]));
      assert.equal(c.phi[i], Math.fround(M.phi[0][i]));
    }
    const revele = M.organismes[1].revele[i] === 1;
    assert.equal(c.food[i], revele ? Math.fround(M.reserve[0][i]) : 0, `food ${i}`);
    if (c.food[i] > 0) food++;
    for (let k = 0; k < 4; k++) {
      const d = c.D[4 * i + k], q = c.Q[4 * i + k];
      assert.ok(q >= 0, 'débit positif');
      if (d > 0) {
        aretes++;
        const x = i % W, y = (i - x) / W, j = (y + DIRECTION_ARETE[k][1]) * W + x + DIRECTION_ARETE[k][0];
        assert.equal(M.proprio[j], 1, 'une arête relie deux cellules du joueur');
        const qm = vue.veines[8 * i + 4 + k];
        assert.equal(q, Math.abs(qm));
        if (qm !== 0 && (qm > 0) !== (c.phi[i] >= c.phi[j])) contraires++;
      }
    }
  }
  assert.ok(vivantes > 40, `${vivantes} cellules vivantes`);
  assert.ok(aretes > vivantes, `${aretes} arêtes`);
  assert.ok(food > 0, 'de la nourriture sur les cellules révélées');
  rendreTrame(P, t.buffer);
  // (pour l'information : les arêtes où le signe de Qm contredit phi, montrées dans le sens de phi par le pilote)
  assert.ok(contraires >= 0);
});

test('adaptateur : les mêmes tableaux d\'un tic à l\'autre, et une autre maille refusée', () => {
  const P = partieJouee(30), lecteur = creerLecteur();
  let t = prendreTrame(P), vue = lecteur.lire(t.buffer);
  const A = creerAdaptateur(vue.W, vue.H), c1 = A.remplir(vue), tableaux = [c1.alive, c1.m, c1.sat, c1.food, c1.phi, c1.D, c1.Q];
  rendreTrame(P, t.buffer);
  avancerPartie(P, 5);
  t = prendreTrame(P); vue = lecteur.lire(t.buffer);
  const c2 = A.remplir(vue);
  assert.equal(c2, c1);
  assert.deepEqual([c2.alive, c2.m, c2.sat, c2.food, c2.phi, c2.D, c2.Q], tableaux);
  assert.equal(c2.tick, 34);
  rendreTrame(P, t.buffer);
  const B = creerAdaptateur(50, 50);
  assert.throws(() => B.remplir(vue), RangeError);
});

test('adaptateur : le pilote lit le corps rempli (tic net puis tics lissés) et y voit des veines', () => {
  const P = partieJouee(600), lecteur = creerLecteur(), t = prendreTrame(P), vue = lecteur.lire(t.buffer);
  const A = creerAdaptateur(vue.W, vue.H), corps = A.remplir(vue);
  const peau = new Peau({ W: corps.W, H: corps.H, cell: 8, agents: 4096, finesse: 1, graine: 3 });
  peau.tic(corps, true);
  rendreTrame(P, t.buffer);
  for (let n = 0; n < 3; n++) {
    avancerPartie(P, 1);
    const u = prendreTrame(P);
    peau.tic(A.remplir(lecteur.lire(u.buffer)));
    rendreTrame(P, u.buffer);
  }
  assert.ok(peau.mesures.veines > 0, `${peau.mesures.veines} veines vues par le pilote`);
});
