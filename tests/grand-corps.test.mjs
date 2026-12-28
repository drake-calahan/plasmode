// La scène grandCorps (cahier du J3, partie 1 : J3-14 et § 5.1 ; lot C4) : la scène de mesure du tic à 5 000 cellules.
// Une maille de 100 × 100 (10 000 sites), un corps de `cellules` cellules nourri en S et en P (à K = 2 et plus) assez pour
// ne pas se résorber (J1-23 : le disque de 5 000 cellules tombait à 1 597) ; la mesure de J3-14 joue 600 tics de chauffe
// puis 600 tics mesurés, et est rejetée si le corps passe sous 4 900 cellules vivantes pendant la mesure. Ces essais
// gardent la forme de la scène et ce seuil, à la graine 1 (une partie de 1 200 tics à 5 000 cellules).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneGrandCorps } from '../src/logique/scenes.js';
import { avancer, empreinteMonde } from '../src/logique/monde.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const vivantes = (monde, org) => { let n = 0; for (let i = 0; i < monde.N; i++) n += monde.proprio[i] === org.id ? 1 : 0; return n; };

test('J3-14 : sceneGrandCorps pose 5 000 cellules sur une maille de 100 × 100, acte II, nourries en S et en P', () => {
  const { monde, org } = sceneGrandCorps({ graine: 1, cellules: 5000, K: 2 });
  assert.equal(monde.L, 100); assert.equal(monde.N, 10000);
  assert.equal(monde.K, 2);
  assert.equal(monde.etat.acte, 2);
  assert.equal(vivantes(monde, org), 5000);
  assert.deepEqual(org.etat.coeurs.map(c => c.cellule), [50 * 100 + 50], 'un cœur, au centre');
  // chaque cellule du corps est sur un gisement de chaque nutriment, nourrie (φ > 0)
  for (let i = 0; i < monde.N; i++) {
    if (monde.proprio[i] !== org.id) continue;
    for (let k = 0; k < 2; k++) assert.ok(monde.phi[k][i] > 0, `cellule ${i}, nutriment ${k} : φ`);
  }
  // K = 1 : acte I, S seul ; K = 3 : la scène de la partie 5 (J3-104), trois nutriments
  assert.equal(sceneGrandCorps({ graine: 1, cellules: 5000, K: 1 }).monde.etat.acte, 1);
  assert.equal(sceneGrandCorps({ graine: 1, cellules: 5000, K: 3 }).monde.K, 3);
  // la graine change la maille (bruit des longueurs), pas le nombre de cellules
  const b = sceneGrandCorps({ graine: 2, cellules: 5000, K: 2 });
  assert.equal(vivantes(b.monde, b.org), 5000);
  assert.notEqual(empreinteMonde(b.monde), empreinteMonde(monde));
});

test('J3-14 : sceneGrandCorps refuse un nombre de cellules ou un K hors des bornes', () => {
  assert.throws(() => sceneGrandCorps({ cellules: 9 }), RangeError);
  assert.throws(() => sceneGrandCorps({ cellules: 9000 }), RangeError);
  assert.throws(() => sceneGrandCorps({ cellules: 5000.5 }), RangeError);
  assert.throws(() => sceneGrandCorps({ K: 0 }), RangeError);
  assert.throws(() => sceneGrandCorps({ K: 4 }), RangeError);
});

test('J3-14 : à 5 000 cellules et K = 2, le corps garde au moins 4 900 cellules vivantes des tics 600 à 1 200 (graine 1)', () => {
  const { monde, org } = sceneGrandCorps({ graine: 1, cellules: 5000, K: 2 });
  let min = Infinity;
  for (let t = 0; t < 1200; t++) {
    avancer(monde);
    if (t >= 600) min = Math.min(min, vivantes(monde, org));
  }
  assert.ok(min >= 4900, `au plus bas ${min} cellules pendant la mesure`);
});

test('J3-14 : la scène grandCorps se joue par partie.js (source { scene: \'grandCorps\', cellules, K }) et publie sa trame', () => {
  const P = creerPartie({ scene: 'grandCorps', cellules: 5000, K: 2 }, { graine: 1 });
  assert.equal(avancerPartie(P, 3), 3);
  const t = prendreTrame(P), v = creerLecteur().lire(t.buffer);
  assert.equal(v.W, 100); assert.equal(v.H, 100); assert.equal(v.tic, 2);
  let n = 0; for (let i = 0; i < v.N; i++) n += v.proprio[i] === 1 ? 1 : 0;
  assert.equal(n, 5000);
  rendreTrame(P, t.buffer);
  assert.throws(() => creerPartie({ scene: 'grandCorps', cellules: 5000, K: 5 }, { graine: 1 }), RangeError);
});
