// Un cœur repu n'affame jamais sa propre cellule (arbitrage 2 du directeur sur la correction 2 du lot A, 07/12, 14 h 50) :
// le puits éteint (hK = 0) ne coupe que le prélèvement vers le trésor, pas l'entretien de la cellule du cœur, qui garde au
// moins sa cible d'empreinte (pEmpreinte : la biomasse visée d'une empreinte pleine). Scène de la contre-épreuve : la
// partie de référence et son joueur, graine 1, au plafond du jeu (15 S) : avant la règle, la cellule du cœur repu fondait
// avec son empreinte (m 0,08 au tic 6 500), six refuges, puis coeurPerdu au tic 6 692 et la partie était perdue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, evenements, mondeDe, etatPartie } from '../src/jeu/partie.js';

test('cœur repu : partie de référence, graine 1, plafond 15 S : le cœur de départ est vivant au tic 12 000, et la cellule d\'un cœur repu vise au moins pEmpreinte', () => {
  const P = creerPartie({ scene: 'reference', joueur: true }, { graine: 1, journal: [] }), m = mondeDe(P), org = m.organismes[1];
  assert.equal(org.P.plafondActeI, 15, 'plafond du jeu');
  const pI = org.P.pEmpreinte, perdus = [];
  let secondesRepu = 0, sousPlancher = 0, mMin = Infinity;
  for (let t = 0; t < 12000; t++) {
    avancerPartie(P, 1, { auDela: true });
    for (const e of evenements(P)) if (e.type === 'coeurPerdu' || (e.type === 'coeurTue' && e.coeur === 0)) perdus.push([m.tic, e.type]);
    const H = org.etat.coeurs[0];
    if (m.tic % 10 === 9 && H !== undefined && H.provisoire !== 1 && H.repu[0] === 1) {
      const c = H.cellule; secondesRepu++;
      if (m.cible[c] < pI - 1e-12) sousPlancher++;
      if (m.m[c] < mMin) mMin = m.m[c];
    }
  }
  assert.ok(secondesRepu > 100, `le cœur est repu une bonne part de la partie (${secondesRepu} s)`);
  assert.equal(sousPlancher, 0, `cible de la cellule du cœur repu sous pEmpreinte pendant ${sousPlancher} s`);
  assert.deepEqual(perdus, [], 'aucun cœur de départ perdu');
  const H = org.etat.coeurs[0];
  assert.ok(H !== undefined && H.provisoire !== 1 && m.proprio[H.cellule] === org.id, 'le cœur de départ vit au tic 12 000');
  assert.notEqual(etatPartie(P).etat, 'perdu');
  assert.ok(mMin > org.P.mMort, `cellule du cœur repu jamais à la mort (m min ${mMin.toFixed(3)})`);
});
