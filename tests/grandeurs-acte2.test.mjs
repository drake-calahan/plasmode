// J3-89, part du lot I2 (cahier du jalon 3, partie 5 § 5.1 et § 10 ; décision 92 h) : la comparaison de l'écran au monde
// (tools/grandeurs.mjs, acte2 et comparerActe2), corrections après la contre-épreuve d'I2b (m5) :
// - l'objectif des types 7 à 12 se calcule sur le monde d'après la définition du lieu et la décision 92 (b) (seuil :
//   quantite pour stock et sain, duree pour rive et pôles, l0 pour sortie, part1000 pour revenu ; fin : a, ou avant, ou
//   ronde·1 800, ou la fin du lieu ; R(2) lu comme le R de la ronde rondeRef), par objectifActe2, et non par
//   colonnesObjectifActe, la fonction même qui écrit le champ 44 de la trame (la comparaison ne vérifiait que le
//   transport) ;
// - comparerActe2 relève un écart dès qu'un côté est null et l'autre non : les traces (lentille Traces), et
//   l'autodigestion de la feuille du bilan (acte2(monde, { bilan }) : true par défaut, la feuille ouverte).
// Mutations qui doivent faire échouer ces essais : acte2().objectif rendu par colonnesObjectifActe ; un seuil ou une fin
// pris d'un autre champ du lieu ; les traces null d'un côté ignorées ; la feuille du bilan fermée ignorée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as PARTIE from '../src/jeu/partie.js';
import { colonnesObjectifActe } from '../src/logique/lieux/objectifs-acte2.js';
import { OBJECTIFS } from '../src/logique/trame-format.js';
import { acte2, comparerActe2, objectifActe2 } from '../tools/grandeurs.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

// un monde réduit à ce que lit l'objectif : le lieu (objectif, état de l'objectif, fin) et le cumul extrait du joueur
const mondeObjectif = (objectif, etatObjectif, { fin = 7200, extrait = [0, 0, 0] } = {}) => ({
  tic: 2000, etat: { lieu: { objectif, etatObjectif, fin } }, organismes: [null, { etat: { cumul: { extraitGisement: extrait } } }],
});
const CAS = [
  ['stock', mondeObjectif({ type: 'stock', k: 1, quantite: 100, a: 7200 }, { progres: 250 }, { fin: 9000 }),
    { type: 7, progres: 250, tenus: 0, seuil: 100, rRef: 0, rRonde: 0, iotaMax: 0, fin: 7200 }],
  ['rive', mondeObjectif({ type: 'rive', cellules: 30, duree: 300 }, { progres: 400, tenus: 120 }, { fin: 8400 }),
    { type: 8, progres: 400, tenus: 120, seuil: 300, rRef: 0, rRonde: 0, iotaMax: 0, fin: 8400 }],
  ['sain', mondeObjectif({ type: 'sain', iota: 0.5, quantite: 30, a: 7200 }, { progres: 600, iotaMax: 0.3125 }, { fin: 9000 }),
    { type: 9, progres: 600, tenus: 0, seuil: 30, rRef: 0, rRonde: 0, iotaMax: 313, fin: 7200 }],
  ['poles', mondeObjectif({ type: 'poles', n: 8, duree: 1800 }, { progres: 100, tenus: 600 }, { fin: 7210 }),
    { type: 10, progres: 100, tenus: 600, seuil: 1800, rRef: 0, rRonde: 0, iotaMax: 0, fin: 7210 }],
  ['sortie', mondeObjectif({ type: 'sortie', zone: { cx: 62, cy: 62, rayon: 42 } }, { progres: 333, l0: 57 }, { fin: 7200 }),
    { type: 11, progres: 333, tenus: 0, seuil: 57, rRef: 0, rRonde: 0, iotaMax: 0, fin: 7200 }],
  ['sortie (avant)', mondeObjectif({ type: 'sortie', zone: { cx: 52, cy: 52, rayon: 20 }, avant: 2400 }, { progres: 0, l0: 21 }, { fin: 3000 }),
    { type: 11, progres: 0, tenus: 0, seuil: 21, rRef: 0, rRonde: 0, iotaMax: 0, fin: 2400 }],
  ['revenu', mondeObjectif({ type: 'revenu', ronde: 5, rondeRef: 2, part1000: 600, plancher10: 5 }, { progres: 480, revenus: [0, 1.25, 0, 0, 0, 0], cumul0: 40 }, { fin: 9900, extrait: [70, 30, 0] }),
    { type: 12, progres: 480, tenus: 0, seuil: 600, rRef: 1250, rRonde: 2000, iotaMax: 0, fin: 9000 }],
];

test('J3-89 (m5) : objectifActe2 — l\'objectif des types 7 à 12 calculé d\'après la définition du lieu (décision 92 b)', () => {
  for (const [nom, monde, attendu] of CAS) assert.deepEqual(objectifActe2(monde), attendu, nom);
  // hors des types 7 à 12, ou sans objectif : null
  assert.equal(objectifActe2(mondeObjectif({ type: 'flocons', n: 3 }, { progres: 0 })), null);
  assert.equal(objectifActe2({ etat: { lieu: null }, organismes: [] }), null);
  // l'écrivain du champ 44 dit la même chose (sinon la comparaison de J3-89 relèvera l'écart)
  for (const [nom, monde, attendu] of CAS) {
    const c = new Int32Array(8);
    colonnesObjectifActe(monde, monde.etat.lieu, OBJECTIFS[monde.etat.lieu.objectif.type], c, 0);
    assert.deepEqual(Array.from(c), Object.values(attendu), `${nom} : le champ 44 écrit`);
  }
  // acte2() ne passe plus par l'écrivain de la trame
  const source = readFileSync(new URL('../tools/grandeurs.mjs', import.meta.url), 'utf8');
  assert.ok(!source.includes('colonnesObjectifActe'), 'tools/grandeurs.mjs n\'appelle pas colonnesObjectifActe');
});

test('J3-89 (m5) : comparerActe2 relève un écart dès qu\'un côté est null et l\'autre non (traces, autodigestion de la feuille du bilan)', () => {
  const base = { K: 2, bandeau: null, objectif: null };
  const champs = e => e.map(x => x.champ);
  assert.ok(champs(comparerActe2({ ...base, traces: null, feuille: null }, { ...base, traces: { sel: [1], hab: [0.5] }, autodigestion: null })).includes('traces'), 'traces null à l\'écran, non nulles au monde');
  assert.ok(champs(comparerActe2({ ...base, traces: { sel: [1], hab: [0.5] }, feuille: null }, { ...base, traces: null, autodigestion: null })).includes('traces'), 'traces à l\'écran, null au monde');
  assert.ok(champs(comparerActe2({ ...base, traces: null, feuille: null }, { ...base, traces: null, autodigestion: [3, 0, 0] })).includes('feuille.autodigestion'), 'feuille du bilan fermée, autodigestion du monde attendue');
  assert.ok(champs(comparerActe2({ ...base, traces: null, feuille: { genre: 'bilan', autodigestion: [3, 0, 0] } }, { ...base, traces: null, autodigestion: null })).includes('feuille.autodigestion'), 'feuille ouverte, monde sans bilan');
  assert.deepEqual(comparerActe2({ ...base, traces: null, feuille: null }, { ...base, traces: null, autodigestion: null }), [], 'rien de montré, rien d\'attendu');
  // sur un monde réel : { bilan: false } rend l'autodigestion à null, le défaut (feuille ouverte) la rend
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P);
  PARTIE.avancerPartie(P, 60);
  assert.equal(acte2(monde, { bilan: false }).autodigestion, null);
  assert.deepEqual(acte2(monde).autodigestion, [0, 0, 0]);
  assert.deepEqual(acte2(monde).objectif, objectifActe2(monde), 'acte2().objectif est objectifActe2');
});
