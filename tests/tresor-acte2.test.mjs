// J3-09 (cahier du jalon 3, partie 1 § 2.6 ; lot C2) : le trésor de l'acte II. Cinq points, à 1e-12 :
//   (1) à l'acte II, plafondCoeur vaut 120 en S et 60 en P, ou la valeur `plafond` du lieu si le JSON la donne ;
//   (2) au départ, le trésor vaut 0 en S et en P (§ 19 du modèle ; reprise M7, décision 5) ;
//   (3) le P du trésor pourrit de (1 − 0,00174)^60 par pouls ;
//   (4) repu est évalué par nutriment (bits repu_k du champ 11) ;
//   (5) un cœur provisoire garde PLAFOND_PROVISOIRE.
// Et la part du chargeur que porte le lot C2 (partie 1 § 5.1) : `nutriments` (1 ou 2) lu dans le JSON ; `colonie`
// ({ capacite, taux1000 }, entiers) pose un gisement de P qui repousse ; `plafond` ([s, p], entiers, à l'acte II) ; refus
// en français.
//
// Montage : le lieu d'Éveil passé à l'acte II, à deux nutriments, avec une colonie (numéro 5) ; la scène sceneColonie pour
// le repu. Le chargeur et coeur.js sont lus par leurs exports : un nom absent fait échouer l'essai sur sa valeur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { PLAFONDS, PLAFOND_PROVISOIRE, plafondCoeur, evaluerRepu } from '../src/logique/coeur.js';
import { perirHorsTissu } from '../src/logique/perir.js';
import { avancer, matiere } from '../src/logique/monde.js';
import { sceneColonie } from '../src/logique/scenes.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as F from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const COLONIE = { numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } };
function lieuActe2(o = {}) {
  const d = sansS1(eveil());  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.acte = 2; d.nutriments = 2; d.gisements.push({ ...COLONIE });
  return Object.assign(d, o);
}
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

test('J3-09 (1) : à l\'acte II, plafondCoeur vaut 120 S et 60 P (PLAFONDS[2]), ou le plafond [s, p] du lieu', () => {
  assert.deepEqual(PLAFONDS[2], [120, 60, 0]);
  const monde = chargerLieu(lieuActe2(), { graine: 1 }), org = monde.organismes[1];
  assert.equal(monde.etat.acte, 2);
  assert.equal(monde.K, 2, 'nutriments: 2 du lieu');
  assert.deepEqual([plafondCoeur(monde, org, 0), plafondCoeur(monde, org, 1)], [120, 60]);
  const autre = chargerLieu(lieuActe2({ plafond: [90, 45] }), { graine: 1 }), o2 = autre.organismes[1];
  assert.deepEqual([plafondCoeur(autre, o2, 0), plafondCoeur(autre, o2, 1)], [90, 45]);
  assert.deepEqual(autre.etatJ2.lieu.plafond, [90, 45]);
  // il passe par la trame (champ 11, CO_PLAFOND + k) et par l'instantané (état déclaré du lieu)
  for (let t = 0; t < 2; t++) avancer(autre);
  const tampon = new ArrayBuffer(F.tailleTrame(autre.L, autre.H)), E = creerEcrivain(autre, [tampon]);
  ecrireTrame(E, 0);
  const v = creerLecteur().lire(tampon);
  assert.deepEqual([v.coeurs[F.CO_PLAFOND], v.coeurs[F.CO_PLAFOND + 1]], [90, 45]);
});

test('J3-09 (2) : au départ d\'un lieu de l\'acte II, le trésor vaut 0 en S et en P', () => {
  const monde = chargerLieu(lieuActe2(), { graine: 1 });
  for (let o = 1; o < monde.organismes.length; o++) for (const H of monde.organismes[o].etat.coeurs) assert.deepEqual([...H.tresor], [0, 0]);
});

test('J3-09 (3) : le P du trésor pourrit de (1 − 0,00174)^60 par pouls ; le S ne pourrit pas ; le brûlé le reçoit', () => {
  const monde = chargerLieu(lieuActe2(), { graine: 1 }), H = monde.organismes[1].etat.coeurs[0];
  H.tresor[0] = 100; H.tresor[1] = 50;
  const M = [matiere(monde, 0), matiere(monde, 1)];
  for (let t = 0; t < 60; t++) perirHorsTissu(monde);
  assert.ok(proche(H.tresor[1], 50 * Math.pow(1 - 0.00174, 60)), `P : ${H.tresor[1]}`);
  assert.equal(H.tresor[0], 100);
  // (perirHorsTissu verse le périssable au brûlé de l'organisme, que transporter verse au monde : ici, le cumul)
  assert.ok(proche(monde.organismes[1].etat.cumul.perissable[1], 50 - H.tresor[1]));
  assert.ok(proche(matiere(monde, 0), M[0]));
});

test('J3-09 (4) : repu est évalué par nutriment (repu_k, bits 0 et 1 du champ 11)', () => {
  const { monde, org } = sceneColonie({ graine: 1, K: 2, cran: 2, delta: 6 });
  const H = org.etat.coeurs[0], P = org.P;
  // les réserves pleines partout (le Lobe gras compte 2·capR·m), puis le trésor plein en S seulement
  const remplir = () => { for (let a = 0; a < org.n; a++) { const i = org.liste[a]; for (let k = 0; k < 2; k++) monde.provision[k][i] = 2 * P.capaciteReserve[k] * monde.m[i]; } };
  avancer(monde);
  remplir(); H.tresor[0] = 120; H.tresor[1] = 0; H.repu[0] = 0; H.repu[1] = 0;
  evaluerRepu(monde, org);
  assert.deepEqual([H.repu[0], H.repu[1]], [1, 0]);
  remplir(); H.tresor[1] = 60;
  evaluerRepu(monde, org);
  assert.deepEqual([H.repu[0], H.repu[1]], [1, 1]);
  remplir(); H.tresor[0] = 50;
  evaluerRepu(monde, org);
  assert.deepEqual([H.repu[0], H.repu[1]], [0, 1]);
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  ecrireTrame(E, 0);
  assert.equal(creerLecteur().lire(tampon).coeurs[F.CO_REPU] & 3, 2, 'repu_P seul : bit 1');
});

test('J3-09 (5) : un cœur provisoire garde PLAFOND_PROVISOIRE à l\'acte II, plafond du lieu ou non', () => {
  assert.deepEqual(PLAFOND_PROVISOIRE, [40, 20, 15]);
  for (const o of [{}, { plafond: [90, 45] }]) {
    const monde = chargerLieu(lieuActe2(o), { graine: 1 }), org = monde.organismes[1];
    org.etat.coeurs[0].provisoire = 1;
    assert.deepEqual([plafondCoeur(monde, org, 0), plafondCoeur(monde, org, 1)], [40, 20]);
  }
});

test('J3-09, chargeur (partie 1 § 5.1) : nutriments, colonie et plafond lus et validés en entiers ; refus en français', () => {
  const monde = chargerLieu(lieuActe2(), { graine: 1 });
  // la colonie : le gisement 5 du lieu (6 du monde), de P, qui repousse, de N0 = capacite à parts égales
  const g = 6, f = monde.etat.gisements[g];
  assert.equal(f.k, 1);
  assert.equal(monde.etatJ2.colonieK[g], 120);
  assert.ok(proche(monde.etatJ2.colonieTaux[g], 0.15));
  let n = 0, s = 0;
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) { n++; s += monde.reserve[1][i]; }
  assert.ok(n > 0 && proche(s, 120), `colonie : ${n} cellules, N0 ${s}`);
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) assert.ok(proche(monde.reserve[1][i], 120 / n));
  // les autres gisements restent de S et ne repoussent pas
  for (let h = 1; h <= 5; h++) { assert.equal(monde.etat.gisements[h].k, 0); assert.equal(monde.etatJ2.colonieK[h], 0); }
  // un lieu sans nutriments reste à un nutriment
  assert.equal(chargerLieu(eveil(), { graine: 1 }).K, 1);
  const refus = (o, motif) => assert.throws(() => chargerLieu(o, { graine: 1 }), e => e instanceof RangeError && motif.test(e.message), JSON.stringify(motif));
  refus(lieuActe2({ nutriments: 3 }), /nutriments/);
  refus({ ...eveil(), gisements: [...eveil().gisements, { ...COLONIE }] }, /colonie.*nutriments|nutriments.*colonie/);
  refus(lieuActe2({ gisements: [...eveil().gisements, { ...COLONIE, colonie: { capacite: 0, taux1000: 150 } }] }), /colonie/);
  refus(lieuActe2({ gisements: [...eveil().gisements, { ...COLONIE, colonie: { capacite: 120 } }] }), /colonie/);
  refus(lieuActe2({ plafond: [90] }), /plafond/);
  refus(lieuActe2({ plafond: [90, -1] }), /plafond/);
  refus(lieuActe2({ plafond: [90.5, 45] }), /entier/);
  refus({ ...eveil(), plafond: [90, 45] }, /plafond/);
});
