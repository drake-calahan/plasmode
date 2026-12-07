// Un corps sans cœur n'absorbe pas (arbitrage 1 a du directeur sur la correction du lot A, cahier du jalon 1, fin du
// § 7.5) : l'absorption d'un gisement demande une cellule d'un corps qui porte un cœur (de départ ou provisoire) ; un
// corps délié se nourrit seulement de ce qu'il contient, ses cellules maigrissent et meurent par les règles existantes, la
// matière reste exacte (pertesDelie). Un délié de 30 cellules ou plus garde son droit au cœur provisoire, et l'absorption
// revient avec lui.
// Tenir un gisement (arbitrage 1 b) : au moins une cellule vivante d'un corps qui porte un cœur est sur le gisement ; le
// drapeau « atteint » de sol.js reste pour la révélation et l'événement gisementAtteint, jamais pour tenir (J1-08 compte
// les gisements tenus, tools/morceaux.mjs, cibleJ108).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, gisementTenu } from '../src/logique/coeur.js';
import { cibleJ108 } from '../tools/morceaux.mjs';
import { poserGisement } from '../src/logique/sol.js';

const FIGE = { gExploratrice: 0 };   // aucune pointe ne pousse : les corps gardent leur forme
const jusquA = (monde, tic) => { while (monde.tic <= tic) avancer(monde); };
const ecartRelatif = (a, b) => Math.abs(a - b) / Math.abs(b);

/** Matière du sol posée sur les cellules du gisement g (son nutriment). */
function solDe(monde, g) {
  const f = monde.etat.gisements[g], r = monde.reserve[f.k];
  let s = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += r[i];
  return s;
}

/**
 * Bande x 2 à 40, y 4 à 6, nourrie, réserve à moitié pleine ; cœur en (4, 5) ; gisement A en (5, 5) sous le côté du cœur,
 * gisement B en (25, 5) sous l'autre côté ; la coupe en x = 9 (tic 1) délie le côté de B (31 × 3 = 93 cellules).
 */
function scene() {
  const monde = creerMonde({ largeur: 46, hauteur: 12, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  for (let y = 4; y <= 6; y++) for (let x = 2; x <= 40; x++) {
    const i = y * L + x;
    naitre(monde, org, i, 1);
    monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5;
  }
  placerCoeur(monde, org, 5 * L + 4);
  const A = poserGisement(monde, { x: 5, y: 5, rayon: 1, quantite: 20 });
  const B = poserGisement(monde, { x: 25, y: 5, rayon: 1, quantite: 20 });
  jusquA(monde, 0);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 10 });
  return { monde, org, L, A, B };
}

test('délié : un corps sans cœur n\'absorbe pas le gisement sur lequel il est posé ; le corps du cœur, lui, absorbe ; matière exacte', () => {
  const { monde, org, L, A, B } = scene();
  jusquA(monde, 9);                                        // premier calcul des corps : le côté de B est délié au tic 9
  const delies = org.liste.slice(0, org.n).filter(i => i % L > 9);
  assert.ok(delies.length >= 90 && delies.every(i => monde.tDelie[i] === 9), 'le côté de B est délié au tic 9');
  const depart = matiere(monde, 0), solA = solDe(monde, A), solB = solDe(monde, B);
  const extraitG = org.etat.cumul.extraitGisement[0];
  jusquA(monde, 99);
  assert.ok(org.etat.coeurs.length === 1, 'aucun cœur provisoire avant 180 tics de délié');
  assert.ok(solDe(monde, A) < solA - 1e-6, `le corps du cœur absorbe sur A (${solA} → ${solDe(monde, A)})`);
  assert.ok(solDe(monde, B) >= solB, `le corps délié n'absorbe pas sur B (${solB} → ${solDe(monde, B)})`);
  const extrait = org.etat.cumul.extraitGisement[0] - extraitG;
  assert.ok(Math.abs(extrait - (solA - solDe(monde, A))) <= 1e-9, 'tout l\'extrait des gisements vient de A');
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
});

test('délié : un délié de 30 cellules ou plus, posé sur un gisement depuis 180 tics, reçoit un cœur provisoire, et l\'absorption revient avec lui', () => {
  const { monde, org, B } = scene();
  jusquA(monde, 188);
  assert.equal(org.etat.coeurs.length, 1);
  const solB = solDe(monde, B);
  assert.ok(solB > 0);
  jusquA(monde, 189);                                      // tic 189 : délié depuis 180 tics, 93 cellules, sur B
  assert.equal(org.etat.coeurs.length, 2, 'cœur provisoire');
  assert.equal(org.etat.coeurs[1].provisoire, 1);
  const s0 = solDe(monde, B);
  jusquA(monde, 260);
  assert.ok(solDe(monde, B) < s0 - 1e-6, `l'absorption revient sur B avec le cœur provisoire (${s0} → ${solDe(monde, B)})`);
});

test('tenir : un gisement est tenu par une cellule vivante d\'un corps à cœur ; posé seulement sous un corps délié, il est « atteint » sans être tenu, et J1-08 ne le compte pas', () => {
  const { monde, org, A, B } = scene();
  jusquA(monde, 9);
  const G = monde.etat.gisements;
  assert.ok(G[A].atteint && G[B].atteint, 'les deux gisements sont « atteints » (drapeau de sol.js, gisementAtteint)');
  assert.equal(gisementTenu(monde, org, A), true, 'A, sous le corps du cœur, est tenu');
  assert.equal(gisementTenu(monde, org, B), false, 'B, sous le seul corps délié, n\'est pas tenu');
  assert.deepEqual(cibleJ108(monde, org), { cibles: 1, relies: 1 }, 'J1-08 : une cible (A), reliée');
  jusquA(monde, 189);                                      // cœur provisoire sur le délié
  assert.equal(org.etat.coeurs.length, 2);
  assert.equal(gisementTenu(monde, org, B), true, 'B est tenu par le corps du cœur provisoire');
  const lab0 = monde.corps[org.etat.coeurs[0].cellule];
  assert.equal(gisementTenu(monde, org, B, lab0), false, 'mais pas par le corps de coeurs[0]');
  assert.equal(gisementTenu(monde, org, A, lab0), true);
  assert.deepEqual(cibleJ108(monde, org), { cibles: 2, relies: 1 }, 'J1-08 : deux cibles, une reliée au corps de coeurs[0]');
});

test('tenir : un gisement épuisé ne compte pas dans J1-08, même tenu', () => {
  const { monde, org, A } = scene();
  jusquA(monde, 9);
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === A && monde.proprio[i] === org.id) monde.reserve[0][i] = 0;
  jusquA(monde, 19);                                      // le relevé de la seconde marque A épuisé
  assert.equal(monde.etat.gisements[A].epuise, true);
  assert.equal(gisementTenu(monde, org, A), true, 'A reste tenu');
  assert.deepEqual(cibleJ108(monde, org), { cibles: 0, relies: 0 });
});
