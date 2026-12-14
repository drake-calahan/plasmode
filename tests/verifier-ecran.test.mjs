// J3-100, l'outil `npm run verifier-ecran` (tools/verifier-ecran.mjs ; cahier du jalon 3, partie 5 § 10.D ; décision 92 h,
// lot I2b ; corrections après la contre-épreuve docs/v2/j3/contre-i2b.md). Ces essais prennent l'outil lui-même, et non
// la seule partie qu'il joue (tests/automate-ecran-acte2.test.mjs prend la chaîne) :
// - D1 : pour chaque lieu de l'acte II livré, la politique écran du lieu joue la partie de la graine 1 et les seuils du
//   § 10.D s'y appliquent ; un lieu livré sans politique est un manquement ; le couloir des aides ne se joue qu'à la place
//   d'aucun lieu livré. `verifierLieux` reçoit les lieux, ce qui dit qu'un lieu est livré, le chargeur et les politiques :
//   les essais y posent un « dédale » livré, fait du couloir, sans toucher aux données des lieux.
// - m2 : les refus « notion fermée » lus dans les événements de chaque trame sont comptés à part (compterRefus), car un
//   seuil du § 10.D en dépend (« aucun refus notion fermée ») ;
// - m3 : les commandes de l'acte II que le § 10.D veut voir paraître, avec la notion qui les ouvre : celles du § 5.3
//   (retenue, citerne, sphincter, deplacerCoeur, accepter → troc, ambition) et, pour Troc, Pacte, Tribut et Fusionner,
//   les noms des données des lieux (partie 4 § 3.2 et § 3.4 : notions `troc` et `pacte`, aides `tribut` et
//   `fusionner`). Troc, Tribut, Pacte et Fusionner se soumettent en `traiter { acte }` (partie 2), Passer en
//   `pioche { passer: true }` (partie 3) : une commande se compte par son libellé (libelleCommande), non par son type.
//   Passer n'a pas de notion au cahier (la pioche n'en est pas une) : elle est dite « notion non décidée » et non
//   comptée, au directeur ;
// - m6 : l'outil ne dépend pas des aides des essais : le couloir et sa politique écran sont des données de l'outil
//   (tools/couloir-ecran.mjs), que tests/aides/couloir-sortie.mjs et tests/aides/politique-couloir.mjs réexportent.
// Mutations qui doivent faire échouer ces essais : un lieu livré avec sa politique non joué (la boucle d'avant, contre-
// épreuve D1) ; le couloir joué alors qu'un lieu est livré ; les seuils non appliqués à un lieu ; le refus « notion
// fermée » compté parmi les autres (contre-épreuve N5) ; Passer rangé sous la notion du Troc ; un Troc compté par le type
// `traiter`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifierLieux, compterRefus, COMMANDES_ACTE2, libelleCommande, commandesAbsentes, partieEcranActe2 } from '../tools/verifier-ecran.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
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

// Refondu au lot L2, tâche 4 (Le dédale livré, sa politique écran écrite : J3-100 joue chaque lieu livré). Forme d'avant
// (aucun lieu livré) : le nom « … joue le couloir faute de lieu livré, et rend 1 quand un seuil manque », et
//     for (const nom of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']) assert.match(r.stdout, new RegExp(`^${nom} : pas encore livré`, 'm'));
//     assert.match(r.stdout, /^couloir \(aucun lieu de l'acte II livré/m);
//     assert.match(r.stdout, /manquements : couloir : partie non gagnée/);
// Sur 200 tics, la partie du Dédale ne se gagne pas : le code 1 vient de ce seuil.
test('J3-100 (D1) : `npm run verifier-ecran` (principal) dit chaque lieu, joue Le dédale livré par sa politique écran (le couloir n\'est plus joué), et rend 1 quand un seuil manque', () => {
  const outil = fileURLToPath(new URL('../tools/verifier-ecran.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [outil, '--duree', '200'], { encoding: 'utf8' });
  assert.equal(r.status, 1, `code ${r.status} ; ${r.stdout}${r.stderr}`);
  for (const nom of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'etau']) assert.match(r.stdout, new RegExp(`^${nom} : pas encore livré`, 'm'));
  assert.match(r.stdout, /^dedale \(graine 1, politique écran du lieu\) : /m);
  assert.doesNotMatch(r.stdout, /^couloir/m);
  assert.match(r.stdout, /manquements : dedale : partie non gagnée/);
});

test('J3-100 (m2) : compterRefus compte les refus « notion fermée » des événements d\'une trame, à part des autres refus', () => {
  const vue = creerLecteur().lire(fabriquerTrame({ W: 8, H: 8, evenements: [
    { type: 'refus', a1: 6, a2: 1 }, { type: 'refus', a1: 1, a2: 2 }, { type: 'coupe', a1: 1, a2: 1 }, { type: 'refus', a1: 14, a2: 1 },
  ] }));
  const refus = { notion: 0, autres: 0 };
  compterRefus(vue, refus);
  assert.deepEqual(refus, { notion: 2, autres: 1 }, 'deux refus « notion fermée » (deplacerCoeur, retenue), un « aucun jeton » ; la coupe ne compte pas');
  compterRefus(vue, refus);
  assert.deepEqual(refus, { notion: 4, autres: 2 }, 'les comptes s\'ajoutent d\'une trame à l\'autre');
});

test('J3-100 (m3) : les commandes de l\'acte II du § 10.D, leur notion, et leur libellé lu sur la commande soumise', () => {
  assert.deepEqual({ ...COMMANDES_ACTE2 }, { retenue: 'retenue', vouer: 'citerne', fermer: 'sphincter', ouvrir: 'sphincter', deplacerCoeur: 'deplacerCoeur',
    troc: 'troc', accepter: 'troc', tribut: 'tribut', pacte: 'pacte', fusionner: 'fusionner', ambition: 'ambition', passer: null });
  assert.ok(Object.isFrozen(COMMANDES_ACTE2));
  const cas = [
    [{ type: 'traiter', cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1, y: 3 }, 'troc'], [{ type: 'traiter', cible: 2, acte: 'tribut', x: 40 }, 'tribut'],
    [{ type: 'traiter', cible: 2, acte: 'pacte' }, 'pacte'], [{ type: 'traiter', cible: 2, acte: 'fusionner' }, 'fusionner'],
    [{ type: 'traiter', cible: 2, acte: 'devorer' }, null], [{ type: 'pioche', passer: true }, 'passer'], [{ type: 'pioche', carte: 1 }, null],
    [{ type: 'accepter', rivale: 2 }, 'accepter'], [{ type: 'retenue', gisement: 0, cran: 1 }, 'retenue'], [{ type: 'vouer', site: 0, carte: 1 }, 'vouer'],
    [{ type: 'fermer', site: 0 }, 'fermer'], [{ type: 'ouvrir', site: 0 }, 'ouvrir'], [{ type: 'deplacerCoeur', coeur: 0, x: 1, y: 1 }, 'deplacerCoeur'],
    [{ type: 'ambition', indice: 0 }, 'ambition'], [{ type: 'appeler', x: 1, y: 1 }, null],
  ];
  for (const [c, attendu] of cas) assert.equal(libelleCommande(c), attendu, JSON.stringify(c));
  // un Troc et un Pacte soumis (type traiter) paraissent ; Accepter, ouvert par la notion troc, manque ; Passer, sans notion
  // décidée, n'est jamais compté absent
  assert.deepEqual(commandesAbsentes([{ notions: ['troc', 'pacte'], soumises: { traiter: 2 }, commandes: { troc: 1, pacte: 1 } }]), ['accepter']);
  assert.deepEqual(commandesAbsentes([{ notions: ['appel', 'troc'], soumises: { pioche: 1, traiter: 1, accepter: 1 }, commandes: { troc: 1, accepter: 1 } }]), []);
  const vide = verifierLieux({ lieux: [], substitut: null });
  assert.deepEqual(vide.nonDecidees, ['passer'], 'Passer : notion non décidée, dite à part');
  assert.ok(!vide.sansNotion.includes('passer'));
  // la partie compte ses commandes par libellé
  const r = partieEcranActe2({ source: lieuCouloir(), graine: 1, decider: creerPolitiqueCouloir(), duree: 400 });
  assert.deepEqual(r.commandes, r.soumises.deplacerCoeur ? { deplacerCoeur: r.soumises.deplacerCoeur } : {}, `soumises ${JSON.stringify(r.soumises)}`);
});

test('J3-100 (m6) : l\'outil ne dépend pas des aides des essais — le couloir et sa politique sont des données de l\'outil, que les aides réexportent', async () => {
  const imports = f => [...readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/^import .* from '([^']+)';/gm)].map(m => m[1]);
  for (const f of ['../tools/verifier-ecran.mjs', '../tools/couloir-ecran.mjs']) {
    assert.deepEqual(imports(f).filter(c => c.includes('tests/')), [], `${f} : aucun import de tests/`);
  }
  const outil = await import('../tools/couloir-ecran.mjs');
  assert.equal(lieuCouloir, outil.lieuCouloir, 'tests/aides/couloir-sortie.mjs réexporte le couloir de l\'outil');
  assert.equal(creerPolitiqueCouloir, outil.creerPolitiqueCouloir, 'tests/aides/politique-couloir.mjs réexporte sa politique');
});
