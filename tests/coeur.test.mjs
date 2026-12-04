// Règles de la version finale du prototype : déplacement du cœur affamé (trois règles), barycentre de l'absorption,
// plaie sans mucus, départ extrapolé du solveur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { deplacerCoeurs } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { semer, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

// un corps de 13 cellules (disque de rayon 2) centré en (10, 10), cœur au centre
function petitCorps(surcharges = {}) {
  const monde = creerMonde({ largeur: 21, hauteur: 21, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges });
  semer(monde, org, 10, 10, 2);
  return { monde, org, L: monde.L, xy: i => [i % monde.L, (i / monde.L) | 0] };
}

test('cœur : affamé, il va vers le barycentre de l\'absorption (règle 3, par défaut), une cellule à la fois, sans quitter le corps', () => {
  const { monde, org, xy } = petitCorps();
  assert.equal(org.P.coeurMobile, 3);
  const E = org.etat, c0 = E.coeur;
  E.baryPoids = 2; E.baryX = 2 * 15; E.baryY = 2 * 10;     // barycentre en (15, 10), à l'est
  monde.phi[0][c0] = 1;                                    // rassasié : il ne bouge pas
  deplacerCoeurs(monde); assert.equal(E.coeur, c0);
  monde.phi[0].fill(0);                                    // affamé
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [11, 10]);
  assert.equal(monde.tissu[E.coeur], 1); assert.equal(monde.tissu[c0], 0);
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10], 'le bord du corps l\'arrête');
  E.baryX = 2 * 12; E.baryY = 2 * 10;                      // barycentre sur lui : il reste
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  E.baryPoids = 0;                                         // aucune absorption : il reste
  E.baryX = 0; deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  assert.equal(monde.proprio[E.coeur], org.id);
});

test('cœur : règle 1 (plus fort flux net entrant de sucre), règle 2 (voisine la plus riche), règle 0 (fixe)', () => {
  {
    const { monde, org, xy } = petitCorps({ coeurMobile: 1 }), c = org.etat.coeur, Qm = monde.Qm[0];
    monde.phi[0].fill(0);
    Qm[4 * c + 1] = -2;              // arête Sud de c : flux signé de c vers (10, 11) négatif = 2 entrent par le sud
    Qm[4 * (c - 1) + 0] = 1;         // arête Est de (9, 10) : 1 entre par l'ouest
    deplacerCoeurs(monde); assert.deepEqual(xy(org.etat.coeur), [10, 11]);
  }
  {
    const { monde, org, L, xy } = petitCorps({ coeurMobile: 2 }), c = org.etat.coeur;
    monde.phi[0].fill(0.1); monde.phi[0][c] = 0.2; monde.phi[0][c + 1 - L] = 0.5;
    deplacerCoeurs(monde); assert.deepEqual(xy(org.etat.coeur), [11, 9]);
  }
  {
    const { monde, org } = petitCorps({ coeurMobile: 0 }), c = org.etat.coeur;
    monde.phi[0].fill(0); org.etat.baryPoids = 1; org.etat.baryX = 15; org.etat.baryY = 10;
    deplacerCoeurs(monde); assert.equal(org.etat.coeur, c);
  }
  assert.throws(() => petitCorps({ coeurMobile: 4 }), RangeError);
});

test('cœur : le barycentre lissé de l\'absorption rejoint la seule cellule qui absorbe', () => {
  const { monde, org } = petitCorps({ coeurMobile: 0 });
  poserGisement(monde, { k: 0, x: 12, y: 10, rayon: 0, quantite: 1e6, richesse: 1.5, odorat: 0 });
  for (let t = 0; t < 2000; t++) avancer(monde);
  const E = org.etat;
  assert.ok(E.baryPoids > 0, 'le corps a absorbé');
  assert.ok(Math.abs(E.baryX / E.baryPoids - 12) < 1e-9 && Math.abs(E.baryY / E.baryPoids - 10) < 1e-9, `barycentre (${E.baryX / E.baryPoids}, ${E.baryY / E.baryPoids})`);
});

test('coupe : la plaie ne laisse pas de mucus, la matière va au sol', () => {
  const { monde, org } = petitCorps();
  const avant = matiere(monde, 0);
  const tues = couperSegment(monde, org, 8, 10, 12, 10, 0.5);
  assert.equal(tues, 5);
  for (let x = 8; x <= 12; x++) { const i = 10 * monde.L + x; assert.equal(monde.proprio[i], 0); assert.equal(monde.mucus[i], 0); }
  assert.ok(Math.abs(matiere(monde, 0) - avant) <= 1e-12 * avant);
});

test('solveur : le départ extrapolé économise des itérations (avec Jacobi comme avec le DIC), sans toucher à la matière', () => {
  const iterations = (ex, preconditionneur) => {
    const { monde, org } = sceneReference({ surcharges: { departExtrapole: ex, preconditionneur } }), j = creerJoueurPrototype(monde, org), depart = matiere(monde, 0);
    let it = 0;
    for (let t = 0; t < 1500; t++) { j.tic(); avancer(monde); if (t >= 300) it += org.etat.iterations; }
    assert.ok(Math.abs(matiere(monde, 0) - depart) <= 1e-9 * depart);
    return it / 1200;
  };
  const avecJ = iterations(1, 0), sansJ = iterations(0, 0), avec = iterations(1, 1), sans = iterations(0, 1);
  // (à la tolérance de production, 1e-3 : environ 22,2 contre 23,4 avec Jacobi, 6,15 contre 6,31 avec le DIC)
  assert.ok(avecJ < sansJ, `Jacobi, itérations par tic : ${avecJ.toFixed(2)} avec, ${sansJ.toFixed(2)} sans`);
  assert.ok(avec < sans, `DIC, itérations par tic : ${avec.toFixed(2)} avec, ${sans.toFixed(2)} sans`);
  assert.ok(avec < 0.5 * avecJ, `départ extrapolé, itérations par tic : DIC ${avec.toFixed(2)}, Jacobi ${avecJ.toFixed(2)}`);
});
