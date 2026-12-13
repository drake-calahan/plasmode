// J3-100, l'outil `npm run verifier-ecran` (tools/verifier-ecran.mjs ; cahier du jalon 3, partie 5 § 10.D ; décision 92 h,
// lot I2b ; corrections après la contre-épreuve docs/v2/j3/contre-i2b.md). Ces essais prennent l'outil lui-même, et non
// la seule partie qu'il joue (tests/automate-ecran-acte2.test.mjs prend la chaîne) :
// - D1 : pour chaque lieu de l'acte II livré, la politique écran du lieu joue la partie de la graine 1 et les seuils du
//   § 10.D s'y appliquent ; un lieu livré sans politique est un manquement ; le couloir des aides ne se joue qu'à la place
//   d'aucun lieu livré. `verifierLieux` reçoit les lieux, ce qui dit qu'un lieu est livré, le chargeur et les politiques :
//   les essais y posent un « dédale » livré, fait du couloir, sans toucher aux données des lieux.
// Mutations qui doivent faire échouer ces essais : un lieu livré avec sa politique non joué (la boucle d'avant, contre-
// épreuve D1) ; le couloir joué alors qu'un lieu est livré ; les seuils non appliqués à un lieu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifierLieux } from '../tools/verifier-ecran.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { creerPolitiqueCouloir } from './aides/politique-couloir.mjs';

const SUBSTITUT = Object.freeze({ nom: 'couloir', source: () => lieuCouloir(), politique: () => creerPolitiqueCouloir() });
// une politique qui ne décide rien : la partie ne peut pas se gagner
const inerte = () => (o, sortie) => { sortie.length = 0; return 0; };

test('J3-100 (D1) : un lieu livré avec sa politique écran est joué, graine 1, et une partie perdue est un manquement ; le couloir n\'est pas joué', () => {
  const charges = [], creees = [];
  const r = verifierLieux({
    lieux: ['carmin', 'dedale'], livre: nom => nom === 'dedale', charger: nom => { charges.push(nom); return lieuCouloir(); },
    politiques: { dedale: o => { creees.push(o); return inerte(); } }, duree: 200, substitut: SUBSTITUT,
  });
  assert.deepEqual(charges, ['dedale'], 'le chargeur lit le lieu livré, lui seul');
  assert.equal(creees.length, 1, 'la politique du lieu est créée une fois');
  assert.equal(creees[0].graine, 1, 'graine 1');
  assert.deepEqual(r.parties.map(p => p.nom), ['dedale'], 'le dédale est joué, le couloir ne l\'est pas');
  assert.equal(r.parties[0].graine, 1);
  assert.equal(r.parties[0].gagne, false);
  assert.ok(r.manquements.some(m => m.startsWith('dedale : partie non gagnée')), `manquements : ${r.manquements.join(' ; ')}`);
  assert.ok(!r.manquements.some(m => m.startsWith('couloir')), 'aucun manquement du couloir');
  assert.ok(r.lignes.some(l => l.lieu === 'carmin' && l.livre === false), 'carmin : pas encore livré');
  assert.ok(r.lignes.some(l => l.lieu === 'dedale' && l.livre === true && l.politique === true && Array.isArray(l.manquements)), 'la ligne du dédale joué');
});

test('J3-100 (D1) : un lieu livré gagné par sa politique tient les seuils ; un lieu livré sans politique est un manquement, sans partie', () => {
  const gagne = verifierLieux({ lieux: ['dedale'], livre: () => true, charger: () => lieuCouloir(), politiques: { dedale: () => creerPolitiqueCouloir() }, substitut: SUBSTITUT });
  assert.deepEqual(gagne.parties.map(p => [p.nom, p.gagne]), [['dedale', true]]);
  assert.deepEqual(gagne.manquements, [], `manquements : ${gagne.manquements.join(' ; ')}`);
  const sans = verifierLieux({ lieux: ['dedale'], livre: () => true, charger: () => { throw new Error('pas de partie sans politique'); }, politiques: {}, substitut: SUBSTITUT });
  assert.deepEqual(sans.parties, [], 'aucune partie : ni le dédale, ni le couloir (un lieu est livré)');
  assert.deepEqual(sans.manquements, ['dedale : politique écran absente (lot L2, tâche 4)']);
});

test('J3-100 (D1) : sans lieu livré, le couloir des aides se joue à leur place, et lui seul', () => {
  const r = verifierLieux({ lieux: ['carmin', 'dedale'], livre: () => false, charger: () => { throw new Error('aucun lieu livré'); }, politiques: { dedale: inerte }, duree: 200, substitut: SUBSTITUT });
  assert.deepEqual(r.parties.map(p => [p.nom, p.substitut]), [['couloir', true]]);
  assert.deepEqual(r.lignes.filter(l => l.livre === false).map(l => l.lieu), ['carmin', 'dedale']);
});

test('J3-100 (D1) : `npm run verifier-ecran` (principal) dit chaque lieu, joue le couloir faute de lieu livré, et rend 1 quand un seuil manque', () => {
  const outil = fileURLToPath(new URL('../tools/verifier-ecran.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [outil, '--duree', '200'], { encoding: 'utf8' });
  assert.equal(r.status, 1, `code ${r.status} ; ${r.stdout}${r.stderr}`);
  for (const nom of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']) assert.match(r.stdout, new RegExp(`^${nom} : pas encore livré`, 'm'));
  assert.match(r.stdout, /^couloir \(aucun lieu de l'acte II livré/m);
  assert.match(r.stdout, /manquements : couloir : partie non gagnée/);
});
