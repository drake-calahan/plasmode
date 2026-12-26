// Le joueur scripté à intentions (scenes.js) ne garde rien : il recompte ses stocks depuis le monde à chaque décision
// (mineur de la contre-épreuve, arbitrage 5 du directeur sur la correction du lot A). Un joueur neuf, posé sur un monde
// restauré d'un instantané, décide donc comme le joueur qui a joué depuis le début.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, instantane, restaurer } from '../src/logique/monde.js';
import { sceneDeuxNutriments, creerJoueurIntentions } from '../src/logique/scenes.js';
import { CORPS_J2 } from './aides.mjs';

// (Refonte du lot C1 du jalon 3, J3-01 et D-1 : la scène pose le corps du J2, CORPS_J2 de tests/aides.mjs, tissu à 0,5 du
// second nutriment, rien ne périt ; forme d'avant : sceneDeuxNutriments({ graine }) avec les valeurs par défaut d'alors,
// les mêmes. La propriété jugée est celle de ce corps ; les seuils ne changent pas.)
test('joueur à intentions : un joueur neuf sur un monde restauré décide comme celui qui a joué depuis le début (aucun état caché)', () => {
  const { monde, org, joueurs: [joueur] } = sceneDeuxNutriments({ graine: 7, surcharges: CORPS_J2 });
  let decisions = 0;
  for (let t = 0; t < 3000; t++) {
    if (monde.tic % 20 === 1 && monde.tic > 1) {
      // au tic de décision : la même décision par un joueur neuf, sur une copie restaurée
      const copie = sceneDeuxNutriments({ graine: 7, surcharges: CORPS_J2 });
      restaurer(copie.monde, instantane(monde));
      const neuf = creerJoueurIntentions(copie.monde, copie.org);
      const n0 = monde.attente.length, c0 = copie.monde.attente.length;
      joueur.tic(); neuf.tic();
      const a = monde.attente.slice(n0), b = copie.monde.attente.slice(c0);
      assert.deepEqual(b, a, `tic ${monde.tic} : même décision`);
      decisions += a.length;
    } else joueur.tic();
    avancer(monde);
  }
  assert.ok(decisions >= 3, `${decisions} décisions comparées`);
});

test('joueur à intentions : à sa première décision, il lit les stocks du corps dans le monde et va chercher le nutriment qui lui manque', () => {
  for (const manque of [0, 1]) {
    const { monde, org } = sceneDeuxNutriments({ graine: 7, surcharges: CORPS_J2 });
    avancer(monde);                                         // tic de décision (reste 1 modulo 20)
    org.etat.cumul.extrait[0] = 1; org.etat.cumul.extrait[1] = 1;   // les deux nutriments déjà extraits
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a];
      for (let k = 0; k < 2; k++) { monde.phi[k][i] = k === manque ? 0 : 2; monde.provision[k][i] = k === manque ? 0 : 5; }
    }
    const joueur = creerJoueurIntentions(monde, org), n0 = monde.attente.length;
    joueur.tic();
    const c = monde.attente.slice(n0);
    assert.equal(c.length, 1, 'un Appel');
    const g = monde.etat.gisements.find(f => f && f.x === c[0].x && f.y === c[0].y);
    assert.equal(g.k, manque, `il appelle un gisement du nutriment ${manque}, celui qui manque`);
  }
});
